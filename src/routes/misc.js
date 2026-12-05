const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const { z } = require('zod');
const { Setting, Media, Enquiry, Service, Testimonial, Client, Certificate, Accreditation, Post, CaseStudy, Resource, Application, Job, GalleryItem, Policy } = require('../models');
const { ah, HttpError, requireAuth, validate, upload, UPLOAD_DIR } = require('../middleware');
const { saveUpload, removeStored } = require('../utils/fileStore');

/* ================= Settings ================= */
const settings = express.Router();

settings.get(
  '/',
  ah(async (req, res) => {
    const doc = await Setting.findOne({ key: 'site' }).select('-__v -_id -key').lean();
    res.json(doc || {});
  })
);

settings.put(
  '/',
  requireAuth,
  ah(async (req, res) => {
    const { _id, key, createdAt, updatedAt, __v, ...data } = req.body || {};
    if (typeof data !== 'object') throw new HttpError(400, 'Invalid settings');
    const doc = await Setting.findOneAndUpdate({ key: 'site' }, { $set: data }, { new: true, upsert: true, runValidators: true }).lean();
    res.json(doc);
  })
);

/* ================= Media ================= */
const media = express.Router();
media.use(requireAuth);

media.get(
  '/',
  ah(async (req, res) => {
    const filter = {};
    if (req.query.type === 'image') filter.mimeType = /^image\//;
    if (req.query.type === 'document') filter.mimeType = { $not: /^image\// };
    res.json(await Media.find(filter).sort({ createdAt: -1 }).limit(500).lean());
  })
);

media.post(
  '/',
  upload.array('files', 10),
  ah(async (req, res) => {
    if (!req.files?.length) throw new HttpError(400, 'No files received');
    const saved = [];
    for (const f of req.files) saved.push(await saveUpload(f));
    const docs = await Media.insertMany(
      req.files.map((f, i) => ({
        url: saved[i].url,
        publicId: saved[i].publicId,
        resourceType: saved[i].resourceType,
        filename: f.filename,
        originalName: f.originalname,
        mimeType: f.mimetype,
        size: f.size,
        folder: String(req.body.folder || 'general').slice(0, 40),
        alt: String(req.body.alt || '').slice(0, 200),
      }))
    );
    res.status(201).json(docs);
  })
);

media.patch(
  '/:id',
  validate(z.object({ alt: z.string().trim().max(200) })),
  ah(async (req, res) => {
    const doc = await Media.findByIdAndUpdate(req.params.id, { alt: req.body.alt }, { new: true });
    if (!doc) throw new HttpError(404, 'File not found');
    res.json(doc);
  })
);

media.delete(
  '/:id',
  ah(async (req, res) => {
    const doc = await Media.findByIdAndDelete(req.params.id);
    if (!doc) throw new HttpError(404, 'File not found');
    const file = path.join(UPLOAD_DIR, path.basename(doc.filename || ''));
    await fs.unlink(file).catch(() => {});
    await removeStored(doc);
    res.json({ ok: true });
  })
);

/* ================= Dashboard ================= */
const dashboard = express.Router();
dashboard.get(
  '/stats',
  requireAuth,
  ah(async (req, res) => {
    const since30 = new Date(Date.now() - 30 * 864e5);
    const [total, fresh, last30, byStatus, byService, recent, services, testimonials, clients, certificates, accreditations, posts, caseStudies, resources, byChannel, chatNew, appsNew, appsTotal, openJobs, galleryCount, policyCount] =
      await Promise.all([
        Enquiry.countDocuments(),
        Enquiry.countDocuments({ status: 'new' }),
        Enquiry.countDocuments({ createdAt: { $gte: since30 } }),
        Enquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
        Enquiry.aggregate([
          { $match: { service: { $nin: [null, ''] } } },
          { $group: { _id: '$service', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 6 },
        ]),
        Enquiry.find().sort({ createdAt: -1 }).limit(6).lean(),
        Service.countDocuments({ status: 'published' }),
        Testimonial.countDocuments({ published: true }),
        Client.countDocuments({ published: true }),
        Certificate.countDocuments(),
        Accreditation.countDocuments({ published: true }),
        Post.countDocuments({ status: 'published' }),
        CaseStudy.countDocuments({ status: 'published' }),
        Resource.countDocuments({ published: true }),
        Enquiry.aggregate([{ $group: { _id: '$channel', count: { $sum: 1 } } }]),
        Enquiry.countDocuments({ channel: 'chat', status: 'new' }),
        Application.countDocuments({ status: 'new' }),
        Application.countDocuments(),
        Job.countDocuments({ published: true, status: 'open' }),
        GalleryItem.countDocuments({ published: true }),
        Policy.countDocuments({ published: true }),
      ]);
    res.json({
      enquiries: { total, new: fresh, last30, byStatus, byService, byChannel, chatNew, recent },
      applications: { new: appsNew, total: appsTotal, openJobs },
      content: { services, posts, 'case-studies': caseStudies, resources, testimonials, clients, certificates, accreditations, gallery: galleryCount, policies: policyCount },
    });
  })
);

/* ================= SEO: sitemap.xml + robots.txt ================= */
const seo = express.Router();
const STATIC_PATHS = [
  ['/', '1.0', 'weekly'],
  ['/about', '0.8', 'monthly'],
  ['/services', '0.9', 'weekly'],
  ['/accreditations', '0.8', 'monthly'],
  ['/industries', '0.7', 'monthly'],
  ['/certificate-status', '0.6', 'monthly'],
  ['/complaints-and-appeals', '0.5', 'yearly'],
  ['/contact', '0.8', 'yearly'],
  ['/blog', '0.7', 'weekly'],
  ['/case-studies', '0.6', 'monthly'],
  ['/resources', '0.6', 'monthly'],
  ['/careers', '0.6', 'weekly'],
  ['/gallery', '0.5', 'monthly'],
  ['/policies', '0.5', 'yearly'],
];

const siteUrl = () => String(process.env.SITE_URL || 'http://localhost:5173').replace(/\/$/, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

seo.get(
  '/sitemap.xml',
  ah(async (req, res) => {
    const base = siteUrl();
    const [services, posts, cases, policyDocs] = await Promise.all([
      Service.find({ status: 'published' }).select('slug updatedAt').lean(),
      Post.find({ status: 'published' }).select('slug section updatedAt').lean(),
      CaseStudy.find({ status: 'published' }).select('slug updatedAt').lean(),
      Policy.find({ published: true }).select('slug updatedAt').lean(),
    ]);
    const entry = (path, d, pr) =>
      `<url><loc>${esc(base + path)}</loc><lastmod>${new Date(d || Date.now()).toISOString().slice(0, 10)}</lastmod><changefreq>monthly</changefreq><priority>${pr}</priority></url>`;
    const today = new Date().toISOString().slice(0, 10);
    const urls = STATIC_PATHS.map(
      ([p, pr, cf]) => `<url><loc>${esc(base + p)}</loc><lastmod>${today}</lastmod><changefreq>${cf}</changefreq><priority>${pr}</priority></url>`
    ).concat(
      services.map((x) => entry(`/services/${x.slug}`, x.updatedAt, '0.9')),
      posts.map((x) => entry(`/${x.section === 'insights' ? 'insights' : 'blog'}/${x.slug}`, x.updatedAt, x.section === 'insights' ? '0.8' : '0.6')),
      cases.map((x) => entry(`/case-studies/${x.slug}`, x.updatedAt, '0.6')),
      policyDocs.map((x) => entry(`/policies/${x.slug}`, x.updatedAt, '0.4'))
    );
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`);
  })
);

seo.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${siteUrl()}/sitemap.xml\n`);
});

module.exports = { settings, media, dashboard, seo };
