/**
 * Careers: job openings (admin-managed) + resume applications.
 *
 * Resumes are personal data, so they are stored in a PRIVATE folder (Backend/private/resumes)
 * that is never served by express.static. Admins download them through an authenticated route.
 */
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { savePrivate, removeStored, readStored } = require('../utils/fileStore');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { Job, Application } = require('../models');
const { ah, HttpError, requireAuth, validate } = require('../middleware');
const { crud } = require('./content');

const RESUME_DIR = process.env.RESUME_DIR || path.join(__dirname, '..', '..', 'private', 'resumes');
fs.mkdirSync(RESUME_DIR, { recursive: true });

const MAX_RESUME_MB = 5;
const RESUME_TYPES = {
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

const s = z.string().trim();
const blankToUndef = (schema) => z.preprocess((v) => (v === '' || v === null ? undefined : v), schema);

/* ---------------- Job openings ---------------- */
const jobSchema = z.object({
  title: s.min(2).max(160),
  department: s.max(120).optional(),
  location: s.max(160).optional(),
  employmentType: s.max(60).optional(),
  experience: s.max(80).optional(),
  summary: s.max(600).optional(),
  description: z.string().max(20000).optional(),
  requirements: z.array(s.max(300)).max(40).optional(),
  status: z.enum(['open', 'closed']).optional(),
  order: blankToUndef(z.coerce.number().optional()),
  published: z.boolean().optional(),
});
const jobs = crud(Job, jobSchema, { publicFilter: { published: true, status: 'open' }, publicSelect: '-__v' });

/* ---------------- Applications ---------------- */
const applications = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, RESUME_DIR),
  filename: (req, file, cb) => cb(null, `resume-${Date.now()}-${crypto.randomBytes(8).toString('hex')}${RESUME_TYPES[file.mimetype]}`),
});
const resumeUpload = multer({
  storage,
  limits: { fileSize: MAX_RESUME_MB * 1024 * 1024, files: 1, fields: 20 },
  fileFilter: (req, file, cb) =>
    RESUME_TYPES[file.mimetype] ? cb(null, true) : cb(new HttpError(400, 'Please upload your resume as a PDF, DOC or DOCX file.')),
});

// Check the file really is what its type claims (magic bytes), not just its name/MIME header.
function looksLikeDocument(filePath, mime) {
  const fd = fs.openSync(filePath, 'r');
  const buf = Buffer.alloc(8);
  fs.readSync(fd, buf, 0, 8, 0);
  fs.closeSync(fd);
  if (mime === 'application/pdf') return buf.slice(0, 5).toString() === '%PDF-';
  if (mime === 'application/msword') return buf.equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  return buf[0] === 0x50 && buf[1] === 0x4b; // .docx is a ZIP container ("PK")
}
const removeFile = async (f) => {
  if (!f) return;
  await fs.promises.unlink(path.join(RESUME_DIR, path.basename(f))).catch(() => {});
  await removeStored({ filename: f });
};

const normaliseMobile = (v) => {
  const d = String(v || '').replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(d) ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : null;
};

const applySchema = z.object({
  name: s.min(2, 'Please enter your full name').max(120),
  email: s.email('Please enter a valid email address').max(160),
  phone: s.max(30),
  job: s.max(40).optional(),
  experience: s.max(80).optional(),
  location: s.max(120).optional(),
  qualification: s.max(160).optional(),
  linkedin: s.max(300).optional(),
  message: s.max(3000).optional(),
  consent: z.preprocess((v) => v === true || v === 'true' || v === 'on', z.literal(true, { message: 'Please agree to the privacy terms' })),
  website: z.string().optional(), // honeypot
});

const applyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: Number(process.env.APPLY_RATE_LIMIT) || 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many applications from this connection. Please try again later or email your resume to us.' },
});

applications.post(
  '/apply',
  applyLimiter,
  (req, res, next) =>
    resumeUpload.single('resume')(req, res, (err) => {
      if (!err) return next();
      if (err.code === 'LIMIT_FILE_SIZE') return next(new HttpError(400, `Resume must be smaller than ${MAX_RESUME_MB} MB.`));
      next(err);
    }),
  ah(async (req, res) => {
    const file = req.file;
    try {
      const parsed = applySchema.safeParse(req.body || {});
      if (!parsed.success) {
        const first = parsed.error.issues[0];
        throw new HttpError(400, first?.message || 'Please check the form', parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })));
      }
      const b = parsed.data;
      if (b.website) return res.status(201).json({ ok: true, reference: 'APP-000000' }); // bot – pretend success
      if (!file) throw new HttpError(400, 'Please attach your resume (PDF, DOC or DOCX).');
      if (!looksLikeDocument(file.path, file.mimetype)) throw new HttpError(400, 'This file does not look like a valid PDF or Word document.');
      const phone = normaliseMobile(b.phone);
      if (!phone) throw new HttpError(400, 'Please enter a valid 10-digit Indian mobile number.');

      let job;
      if (b.job && /^[a-f0-9]{24}$/i.test(b.job)) job = await Job.findOne({ _id: b.job, published: true }).lean();

      await savePrivate(file); // the server disk is wiped on restart – keep a private copy in the database
      const reference = `APP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      await Application.create({
        reference,
        name: b.name,
        email: b.email.toLowerCase(),
        phone,
        job: job?._id,
        position: job?.title || 'General application',
        experience: b.experience,
        location: b.location,
        qualification: b.qualification,
        linkedin: b.linkedin,
        message: b.message,
        consent: true,
        resume: { file: file.filename, originalName: String(file.originalname).slice(0, 160), size: file.size, mime: file.mimetype },
      });
      res.status(201).json({ ok: true, reference });
    } catch (e) {
      if (file) await removeFile(file.filename);
      throw e;
    }
  })
);

// ---- admin ----
applications.get(
  '/',
  requireAuth,
  ah(async (req, res) => {
    const { status, q, job } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const filter = {};
    if (status && status !== 'all') filter.status = String(status);
    if (job && /^[a-f0-9]{24}$/i.test(String(job))) filter.job = String(job);
    if (q) {
      const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 80), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { position: rx }, { reference: rx }, { location: rx }];
    }
    const [items, total] = await Promise.all([
      Application.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Application.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  })
);

applications.get(
  '/:id',
  requireAuth,
  ah(async (req, res) => {
    const a = await Application.findById(req.params.id).lean();
    if (!a) throw new HttpError(404, 'Application not found');
    res.json(a);
  })
);

applications.get(
  '/:id/resume',
  requireAuth,
  ah(async (req, res) => {
    const a = await Application.findById(req.params.id).lean();
    if (!a?.resume?.file) throw new HttpError(404, 'Resume not found');
    const full = path.join(RESUME_DIR, path.basename(a.resume.file));
    const ext = path.extname(a.resume.file);
    const safeName = `${String(a.name).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'applicant'}-resume${ext}`;
    res.setHeader('Cache-Control', 'no-store');
    if (fs.existsSync(full)) return res.download(full, safeName);
    const stored = await readStored(a.resume.file, { allowPrivate: true });
    if (!stored) throw new HttpError(404, 'Resume file is missing on the server');
    res.attachment(safeName).type(stored.mime).end(stored.data);
  })
);

applications.patch(
  '/:id',
  requireAuth,
  validate(z.object({ status: z.enum(['new', 'reviewing', 'shortlisted', 'rejected', 'hired']).optional(), note: s.max(2000).optional() })),
  ah(async (req, res) => {
    const update = {};
    if (req.body.status) update.$set = { status: req.body.status };
    if (req.body.note) update.$push = { notes: { text: req.body.note, by: req.admin?.name || req.admin?.email } };
    const a = await Application.findByIdAndUpdate(req.params.id, update, { new: true }).lean();
    if (!a) throw new HttpError(404, 'Application not found');
    res.json(a);
  })
);

applications.delete(
  '/:id',
  requireAuth,
  ah(async (req, res) => {
    const a = await Application.findByIdAndDelete(req.params.id);
    if (!a) throw new HttpError(404, 'Application not found');
    await removeFile(a.resume?.file);
    res.json({ ok: true });
  })
);

module.exports = { jobs, applications, RESUME_DIR };
