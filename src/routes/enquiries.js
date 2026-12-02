const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { Enquiry } = require('../models');
const { ah, HttpError, requireAuth, validate } = require('../middleware');
const { sendTableMail } = require('../utils/mailer');

const submitLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: Number(process.env.ENQUIRY_RATE_LIMIT) || 8, // submissions per IP per 10 minutes
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many submissions. Please try again shortly or call us.' },
});

const opt = (max) => z.string().trim().max(max).optional().or(z.literal(''));

/** Normalise an Indian mobile number to +91XXXXXXXXXX, or return null if invalid. */
function normaliseMobile(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : null;
}

const submitSchema = z.object({
  type: z.enum(['general', 'service', 'quote', 'booking', 'consultation', 'certificate', 'complaint', 'chat']).optional(),
  channel: z.enum(['form', 'chat', 'whatsapp']).optional(),
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  // email is optional only for chat (Spira) leads – the website forms still require it
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').optional().or(z.literal('')),
  phone: z
    .string()
    .trim()
    .min(1, 'Please enter your mobile number')
    .refine((v) => normaliseMobile(v), 'Please enter a valid 10-digit Indian mobile number'),
  organization: opt(160),
  location: opt(120),
  city: opt(80),
  segment: opt(80),
  category: opt(80),
  service: opt(160),
  serviceSlug: opt(160),
  message: z.string().trim().max(4000).optional().or(z.literal('')),
  sourcePage: opt(300),
  website: z.string().optional(), // honeypot – must stay empty
}).superRefine((d, ctx) => {
  if (!d.email && d.channel !== 'chat') ctx.addIssue({ code: 'custom', path: ['email'], message: 'Please enter a valid email address' });
});

const reference = (id) => `ASP-${String(id).slice(-6).toUpperCase()}`;

/* Public: certificate status request (same fields as the old website's form).
   Saved under Enquiries (type "certificate") and emailed to CERT_STATUS_EMAIL. */
const certStatusSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  certificateNo: z.string().trim().min(2, 'Please enter the certificate number').max(80),
  issueDate: opt(40),
  website: z.string().optional(), // honeypot
});
router.post(
  '/certificate-status',
  submitLimiter,
  validate(certStatusSchema),
  ah(async (req, res) => {
    const { website, name, email, certificateNo, issueDate } = req.body;
    if (website) return res.status(201).json({ ok: true });
    const doc = await Enquiry.create({
      type: 'certificate',
      channel: 'form',
      name,
      email,
      service: 'Certificate status',
      message: `Certificate number: ${certificateNo}\nDate of issue: ${issueDate || '-'}`,
      sourcePage: '/certificate-status',
      ip: req.ip,
      userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
    });
    const ref = reference(doc._id);
    const mail = await sendTableMail({
      to: process.env.CERT_STATUS_EMAIL || 'aspiracertifications@gmail.com',
      subject: `Certificate status request – ${certificateNo} (${ref})`,
      intro: 'A certificate status request was submitted on the website.',
      replyTo: email,
      rows: [['Reference', ref], ['Name', name], ['Email', email], ['Certificate number', certificateNo], ['Date of issue of certificate', issueDate], ['Submitted', new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })]],
    });
    res.status(201).json({ ok: true, reference: ref, emailed: mail.sent });
  })
);
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

/* Public: submit an enquiry (website forms and chat widget) */
router.post(
  '/',
  submitLimiter,
  validate(submitSchema),
  ah(async (req, res) => {
    const { website, ...data } = req.body;
    if (website) return res.status(201).json({ ok: true }); // silently drop bots
    data.phone = normaliseMobile(data.phone);
    data.channel = data.channel || (data.type === 'chat' ? 'chat' : 'form');
    data.type = data.type || (data.channel === 'chat' ? 'chat' : data.serviceSlug ? 'service' : 'general');

    // Duplicate guard: same person + same service within 10 minutes -> return the original reference
    const recent = await Enquiry.findOne({
      createdAt: { $gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
      $or: [...(data.email ? [{ email: data.email }] : []), { phone: data.phone }],
      service: data.service || '',
    }).lean();
    if (recent) return res.status(200).json({ ok: true, duplicate: true, id: recent._id, reference: reference(recent._id) });

    const enquiry = await Enquiry.create({
      ...data,
      service: data.service || '',
      ip: req.ip,
      userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
    });
    res.status(201).json({ ok: true, id: enquiry._id, reference: reference(enquiry._id) });
  })
);

/* ---------- Admin ---------- */
router.use(requireAuth);

function buildFilter(q) {
  const filter = {};
  if (q.status && q.status !== 'all') filter.status = q.status;
  if (q.type && q.type !== 'all') filter.type = q.type;
  if (q.channel && q.channel !== 'all') filter.channel = q.channel;
  if (q.category && q.category !== 'all') filter.category = q.category;
  if (q.service) filter.serviceSlug = q.service;
  if (q.from || q.to) {
    filter.createdAt = {};
    if (q.from) filter.createdAt.$gte = new Date(q.from);
    if (q.to) filter.createdAt.$lte = new Date(`${q.to}T23:59:59.999Z`);
  }
  if (q.q) {
    const rx = new RegExp(String(q.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 80), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { organization: rx }, { service: rx }, { message: rx }, { location: rx }];
  }
  return filter;
}

router.get(
  '/',
  ah(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const filter = buildFilter(req.query);
    const [items, total] = await Promise.all([
      Enquiry.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Enquiry.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  })
);

const csvCell = (v) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // avoid spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

router.get(
  '/export.csv',
  ah(async (req, res) => {
    const items = await Enquiry.find(buildFilter(req.query)).sort({ createdAt: -1 }).limit(10000).lean();
    const cols = ['createdAt', 'status', 'channel', 'type', 'category', 'service', 'name', 'email', 'phone', 'organization', 'segment', 'location', 'message', 'sourcePage'];
    const rows = [cols.join(',')].concat(
      items.map((e) => cols.map((c) => csvCell(c === 'createdAt' ? new Date(e.createdAt).toISOString() : e[c])).join(','))
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="aspira-enquiries-${Date.now()}.csv"`);
    res.send('﻿' + rows.join('\n'));
  })
);

router.get(
  '/:id',
  ah(async (req, res) => {
    const item = await Enquiry.findById(req.params.id).lean();
    if (!item) throw new HttpError(404, 'Enquiry not found');
    res.json(item);
  })
);

const updateSchema = z.object({
  status: z.enum(['new', 'contacted', 'in-progress', 'converted', 'closed', 'spam']).optional(),
  note: z.string().trim().min(1).max(2000).optional(),
});

router.patch(
  '/:id',
  validate(updateSchema),
  ah(async (req, res) => {
    const update = {};
    if (req.body.status) update.$set = { status: req.body.status };
    if (req.body.note) update.$push = { notes: { text: req.body.note, by: req.admin.name || req.admin.email, at: new Date() } };
    if (!Object.keys(update).length) throw new HttpError(400, 'Nothing to update');
    const item = await Enquiry.findByIdAndUpdate(req.params.id, update, { new: true }).lean();
    if (!item) throw new HttpError(404, 'Enquiry not found');
    res.json(item);
  })
);

router.delete(
  '/:id',
  ah(async (req, res) => {
    const item = await Enquiry.findByIdAndDelete(req.params.id);
    if (!item) throw new HttpError(404, 'Enquiry not found');
    res.json({ ok: true });
  })
);

module.exports = router;
module.exports.normaliseMobile = normaliseMobile;
