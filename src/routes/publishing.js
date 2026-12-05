/**
 * Blog posts, case studies and downloadable resources.
 * Public endpoints return published items only; everything else requires admin auth.
 */
const express = require('express');
const slugify = require('slugify');
const { z } = require('zod');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const rateLimit = require('express-rate-limit');
const { Post, CaseStudy, Resource, Enquiry } = require('../models');
const { ah, HttpError, requireAuth, validate, UPLOAD_DIR } = require('../middleware');
const { readStored } = require('../utils/fileStore');

const s = z.string().trim();
const optStr = s.optional().or(z.literal(''));
const blankToUndef = (schema) => z.preprocess((v) => (v === '' || v === null ? undefined : v), schema);
const dateOpt = z.union([z.coerce.date(), z.literal(''), z.null()]).optional().transform((v) => (v ? v : null));
const toSlug = (v) => slugify(String(v || ''), { lower: true, strict: true, trim: true }).slice(0, 120);

/* ======================= Blog ======================= */
const posts = express.Router();
const postSchema = z.object({
  title: s.min(3, 'Title is required').max(200),
  slug: optStr,
  category: optStr,
  subtitle: s.max(300).optional().or(z.literal('')),
  excerpt: s.max(400).optional().or(z.literal('')),
  content: z.string().max(100000).optional(),
  coverImage: optStr,
  author: optStr,
  tags: z.array(s).optional(),
  serviceSlug: optStr,
  publishedAt: dateOpt,
  status: z.enum(['published', 'draft']).optional(),
  seo: z.object({ title: optStr, description: optStr }).optional(),
  section: z.enum(['blog', 'insights']).optional(),
  series: s.max(120).optional().or(z.literal('')),
  gate: z.boolean().optional(),
});
/** reading time at ~200 words a minute */
const readMinutes = (md) => Math.max(1, Math.round(String(md || '').replace(/[#>*|_\[\]()-]/g, ' ').split(/\s+/).filter(Boolean).length / 200));
const prepPost = (b) => {
  const out = { ...b, slug: toSlug(b.slug || b.title) };
  if (out.status === 'published' && !out.publishedAt) out.publishedAt = new Date();
  if (out.content != null) out.readMinutes = readMinutes(out.content);
  return out;
};
/** blog list = everything that is not an insights guide (older posts have no section) */
const sectionFilter = (q) => (q === 'insights' ? { section: 'insights' } : { section: { $ne: 'insights' } });

posts.get(
  '/',
  ah(async (req, res) => {
    const filter = { status: 'published', ...sectionFilter(req.query.section) };
    if (req.query.category) filter.category = String(req.query.category);
    const limit = Math.min(50, parseInt(req.query.limit, 10) || 50);
    const items = await Post.find(filter).select('-content -__v').sort({ publishedAt: -1 }).limit(limit).lean();
    res.json(items);
  })
);
posts.get('/admin/all', requireAuth, ah(async (req, res) => res.json(await Post.find().select('-__v').sort({ createdAt: -1 }).lean())));
posts.post('/', requireAuth, validate(postSchema), ah(async (req, res) => res.status(201).json(await Post.create(prepPost(req.body)))));
posts.put(
  '/:id',
  requireAuth,
  validate(postSchema),
  ah(async (req, res) => {
    const item = await Post.findByIdAndUpdate(req.params.id, prepPost(req.body), { new: true, runValidators: true });
    if (!item) throw new HttpError(404, 'Post not found');
    res.json(item);
  })
);
posts.delete(
  '/:id',
  requireAuth,
  ah(async (req, res) => {
    if (!(await Post.findByIdAndDelete(req.params.id))) throw new HttpError(404, 'Post not found');
    res.json({ ok: true });
  })
);
posts.get(
  '/:slug',
  ah(async (req, res) => {
    const item = await Post.findOne({ slug: String(req.params.slug).toLowerCase(), status: 'published' }).select('-__v').lean();
    if (!item) throw new HttpError(404, 'Article not found');
    const related = await Post.find({ status: 'published', slug: { $ne: item.slug }, ...(item.section === 'insights' ? { section: 'insights' } : { category: item.category, ...sectionFilter() }) })
      .select('title slug excerpt coverImage publishedAt category section series readMinutes')
      .sort({ publishedAt: -1 })
      .limit(3)
      .lean();
    res.json({ ...item, related });
  })
);

/* Insights guides: the reader gives an email to read past the preview – recorded as a lead */
const unlockLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: Number(process.env.DOWNLOAD_RATE_LIMIT) || 20, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many requests. Please try again shortly.' } });
const unlockSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(160),
  name: s.max(120).optional().or(z.literal('')),
  website: z.string().max(200).optional(), // honeypot – real people leave it empty
});
posts.post(
  '/:slug/unlock',
  unlockLimiter,
  validate(unlockSchema),
  ah(async (req, res) => {
    const item = await Post.findOne({ slug: String(req.params.slug).toLowerCase(), status: 'published' }).select('title slug section').lean();
    if (!item) throw new HttpError(404, 'Article not found');
    if (!req.body.website) {
      const message = `Read the article: ${item.title}`;
      const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
      // one lead per reader per article per month
      const seen = await Enquiry.findOne({ type: 'download', email: req.body.email, message, createdAt: { $gte: since } }).select('_id').lean();
      if (!seen) {
        await Enquiry.create({
          type: 'download',
          channel: 'form',
          name: req.body.name || req.body.email.split('@')[0],
          email: req.body.email,
          service: item.title,
          message,
          sourcePage: `/${item.section === 'insights' ? 'insights' : 'blog'}/${item.slug}`,
          ip: req.ip,
          userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
        });
      }
    }
    res.json({ ok: true });
  })
);

/* ======================= Case studies ======================= */
const caseStudies = express.Router();
const caseSchema = z.object({
  title: s.min(3).max(200),
  slug: optStr,
  client: optStr,
  clientType: optStr,
  location: optStr,
  serviceSlug: optStr,
  summary: s.max(400).optional().or(z.literal('')),
  requirement: z.string().optional(),
  approach: z.string().optional(),
  findings: z.string().optional(),
  outcomes: z.array(s).optional(),
  coverImage: optStr,
  gallery: z.array(s).optional(),
  completedOn: dateOpt,
  permissionConfirmed: z.boolean().optional(),
  status: z.enum(['published', 'draft']).optional(),
  order: blankToUndef(z.coerce.number().optional()),
});
const prepCase = (b) => {
  if (b.status === 'published' && !b.permissionConfirmed)
    throw new HttpError(400, 'Confirm that the client has given permission before publishing this case study.');
  return { ...b, slug: toSlug(b.slug || b.title) };
};

caseStudies.get(
  '/',
  ah(async (req, res) => {
    const filter = { status: 'published' };
    if (req.query.service) filter.serviceSlug = String(req.query.service);
    res.json(await CaseStudy.find(filter).select('-__v -requirement -approach -findings').sort({ order: 1, completedOn: -1 }).lean());
  })
);
caseStudies.get('/admin/all', requireAuth, ah(async (req, res) => res.json(await CaseStudy.find().sort({ order: 1, createdAt: -1 }).lean())));
caseStudies.post('/', requireAuth, validate(caseSchema), ah(async (req, res) => res.status(201).json(await CaseStudy.create(prepCase(req.body)))));
caseStudies.put(
  '/:id',
  requireAuth,
  validate(caseSchema),
  ah(async (req, res) => {
    const item = await CaseStudy.findByIdAndUpdate(req.params.id, prepCase(req.body), { new: true, runValidators: true });
    if (!item) throw new HttpError(404, 'Case study not found');
    res.json(item);
  })
);
caseStudies.delete(
  '/:id',
  requireAuth,
  ah(async (req, res) => {
    if (!(await CaseStudy.findByIdAndDelete(req.params.id))) throw new HttpError(404, 'Case study not found');
    res.json({ ok: true });
  })
);
caseStudies.get(
  '/:slug',
  ah(async (req, res) => {
    const item = await CaseStudy.findOne({ slug: String(req.params.slug).toLowerCase(), status: 'published' }).select('-__v').lean();
    if (!item) throw new HttpError(404, 'Case study not found');
    res.json(item);
  })
);

/* ======================= Resources / downloads ======================= */
const resources = express.Router();
const resourceSchema = z.object({
  title: s.min(2).max(200),
  description: s.max(600).optional().or(z.literal('')),
  category: optStr,
  file: s.min(1, 'Upload or choose a file'),
  fileType: optStr,
  fileSize: optStr,
  docType: z.enum(['', 'checklist', 'guide']).optional(),
  serviceSlug: optStr,
  order: blankToUndef(z.coerce.number().optional()),
  published: z.boolean().optional(),
});

/** checklist = downloadable, guide = online viewing only. Automatic when the admin hasn't chosen. */
const kindOf = (r) => r.docType || (/checklist/i.test(`${r.title || ''} ${r.category || ''}`) ? 'checklist' : 'guide');
const extOf = (file) => (String(file).split('?')[0].match(/\.([a-z0-9]{2,5})$/i) || [])[1]?.toLowerCase() || '';
const VIEWABLE = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
/** Uploaded files live in /uploads – resolve to a path on disk (never outside the folder) */
function localPath(file) {
  if (!String(file).startsWith('/uploads/')) return null;
  const name = path.basename(decodeURIComponent(String(file).split('?')[0]));
  const p = path.join(UPLOAD_DIR, name);
  return fs.existsSync(p) ? p : null;
}
const safeName = (t) => String(t || 'document').replace(/[^\w\s&()-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'document';

resources.get(
  '/',
  ah(async (req, res) => {
    const filter = { published: true };
    if (req.query.category) filter.category = String(req.query.category);
    if (req.query.service) filter.serviceSlug = String(req.query.service);
    const list = await Resource.find(filter).select('-__v -file').sort({ order: 1, createdAt: -1 }).lean();
    // never expose the file path publicly – downloads go through /request (name + email) first
    res.json(list.map(({ file, ...r }) => ({ ...r, kind: kindOf(r), viewable: !!VIEWABLE[extOf(file)] })));
  })
);
resources.get('/admin/all', requireAuth, ah(async (req, res) => res.json(await Resource.find().sort({ order: 1, createdAt: -1 }).lean())));
resources.post('/', requireAuth, validate(resourceSchema), ah(async (req, res) => res.status(201).json(await Resource.create(req.body))));
resources.put(
  '/:id',
  requireAuth,
  validate(resourceSchema),
  ah(async (req, res) => {
    const item = await Resource.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) throw new HttpError(404, 'Resource not found');
    res.json(item);
  })
);
resources.delete(
  '/:id',
  requireAuth,
  ah(async (req, res) => {
    if (!(await Resource.findByIdAndDelete(req.params.id))) throw new HttpError(404, 'Resource not found');
    res.json({ ok: true });
  })
);
/*
 * Gated downloads: visitors give their name + email first (saved as a "download" lead
 * in Enquiries), then receive a short-lived link. Admins can download directly.
 */
const requestLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: Number(process.env.DOWNLOAD_RATE_LIMIT) || 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again shortly.' },
});
const requestSchema = z.object({
  name: s.min(2, 'Please enter your name').max(120),
  email: s.email('Please enter a valid email').max(160),
  organization: s.max(160).optional().or(z.literal('')),
  website: s.max(0).optional().or(z.literal('')), // honeypot
});
resources.post(
  '/:id/request',
  requestLimiter,
  validate(requestSchema),
  ah(async (req, res) => {
    const item = await Resource.findOne({ _id: req.params.id, published: true }).select('title category docType file').lean();
    if (!item) throw new HttpError(404, 'This document is not available');
    const kind = kindOf(item);
    if (!req.body.website) {
      await Enquiry.create({
        type: 'download',
        channel: 'form',
        name: req.body.name,
        email: req.body.email,
        organization: req.body.organization || undefined,
        service: item.title,
        message: kind === 'guide' ? `Viewed the guide online: ${item.title}` : `Downloaded the checklist: ${item.title}`,
        sourcePage: '/resources',
        ip: req.ip,
        userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
      });
    }
    if (kind === 'guide') {
      // guides are never downloadable – the visitor gets a viewing pass for the on-site viewer
      const t = jwt.sign({ rid: String(item._id), k: 'view' }, process.env.JWT_SECRET, { expiresIn: '6h' });
      return res.json({ kind, view: `/resources/view/${item._id}?t=${encodeURIComponent(t)}` });
    }
    const t = jwt.sign({ rid: String(item._id), k: 'dl' }, process.env.JWT_SECRET, { expiresIn: '15m' });
    res.json({ kind, url: `/api/resources/${item._id}/download?t=${encodeURIComponent(t)}` });
  })
);

function hasPass(req, id, kind) {
  const header = req.headers.authorization || '';
  const tokens = [req.query.t, header.startsWith('Bearer ') ? header.slice(7) : null].filter(Boolean);
  for (const t of tokens) {
    try {
      const p = jwt.verify(String(t), process.env.JWT_SECRET);
      if (p.role) return 'admin';
      if (p.k === kind && p.rid === String(id)) return 'visitor';
    } catch { /* try next */ }
  }
  return false;
}
const canDownload = (req, id) => hasPass(req, id, 'dl');

// Download (checklists only): needs a token from /request (or an admin session).
// Local files are sent as an attachment named after the document, exactly as uploaded (layout & branding intact).
resources.get(
  '/:id/download',
  ah(async (req, res) => {
    const who = canDownload(req, req.params.id);
    if (!who) throw new HttpError(401, 'Please enter your name and email to download this document.');
    const found = await Resource.findOne({ _id: req.params.id, published: true }).lean();
    if (!found) throw new HttpError(404, 'This document is not available');
    if (kindOf(found) === 'guide' && who !== 'admin') throw new HttpError(403, 'This guide is available to view online only.');
    await Resource.updateOne({ _id: found._id }, { $inc: { downloads: 1 } });
    const file = String(found.file);
    const local = localPath(file);
    const ext = path.extname(file.split('?')[0]);
    if (local) return res.download(local, `Aspira - ${safeName(found.title)}${path.extname(local)}`);
    const stored = file.startsWith('/uploads/') ? await readStored(file) : null;
    if (stored) return res.attachment(`Aspira - ${safeName(found.title)}${ext}`).type(stored.mime).end(stored.data);
    if (!/^(\/|https:\/\/)/.test(file)) throw new HttpError(400, 'Invalid file location');
    if (!file.startsWith('https://')) return res.redirect(302, file); // a file on the website itself, e.g. /accreditation/…
    const up = await fetch(file);
    if (!up.ok) return res.redirect(302, file);
    res.attachment(`Aspira - ${safeName(found.title)}${ext}`).type(up.headers.get('content-type') || 'application/octet-stream').end(Buffer.from(await up.arrayBuffer()));
  })
);

// Guide viewer: details for the on-site viewer (needs the viewing pass from /request)
resources.get(
  '/:id/view',
  ah(async (req, res) => {
    if (!hasPass(req, req.params.id, 'view')) throw new HttpError(401, 'Please enter your name and email to view this guide.');
    const r = await Resource.findOneAndUpdate({ _id: req.params.id, published: true }, { $inc: { views: 1 } }, { new: true }).lean();
    if (!r) throw new HttpError(404, 'This document is not available');
    const ext = extOf(r.file);
    res.set('Cache-Control', 'no-store');
    res.json({ _id: r._id, title: r.title, description: r.description, category: r.category, format: ext === 'pdf' ? 'pdf' : VIEWABLE[ext] ? 'image' : 'other' });
  })
);

// Guide file for the viewer – sent inline, never as a download, and not cached
resources.get(
  '/:id/view-file',
  ah(async (req, res) => {
    if (!hasPass(req, req.params.id, 'view')) throw new HttpError(401, 'Viewing pass expired – please open the guide again.');
    const r = await Resource.findOne({ _id: req.params.id, published: true }).lean();
    if (!r) throw new HttpError(404, 'This document is not available');
    const type = VIEWABLE[extOf(r.file)];
    if (!type) throw new HttpError(415, 'This document cannot be shown online.');
    res.set({ 'Content-Type': type, 'Content-Disposition': 'inline', 'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff' });
    const local = localPath(r.file);
    if (local) return fs.createReadStream(local).pipe(res);
    const stored = String(r.file).startsWith('/uploads/') ? await readStored(r.file) : null;
    if (stored) return res.end(stored.data);
    if (!/^https:\/\//.test(r.file)) throw new HttpError(404, 'File not found');
    const up = await fetch(r.file);
    if (!up.ok) throw new HttpError(502, 'Could not load the document');
    res.end(Buffer.from(await up.arrayBuffer()));
  })
);

module.exports = { posts, caseStudies, resources };
