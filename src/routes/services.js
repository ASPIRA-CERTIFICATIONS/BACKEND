const router = require('express').Router();
const slugify = require('slugify');
const { z } = require('zod');
const { Service } = require('../models');
const { ah, HttpError, requireAuth, validate } = require('../middleware');

const str = z.string().trim();
const strList = z.array(str).optional();

const serviceSchema = z.object({
  title: str.min(2, 'Title is required').max(160),
  slug: str.max(160).optional().or(z.literal('')),
  category: str.max(80).optional(),
  parentSlug: str.max(160).optional().or(z.literal('')),
  icon: str.max(60).optional(),
  shortDescription: str.max(300).optional(),
  audience: str.max(200).optional(),
  ctaLabel: str.max(80).optional(),
  whatsappMessage: str.max(500).optional(),
  formType: z.enum(['default', 'institution', 'restaurant']).optional(),
  intro: str.optional(),
  purpose: str.optional(),
  benefits: strList,
  scope: strList,
  standards: z.array(z.object({ name: str, description: str.optional() })).optional(),
  industries: strList,
  process: z.array(z.object({ title: str, description: str.optional() })).optional(),
  fees: z.any().optional(), // published fee table (hygiene rating audits)
  copy: z.record(z.string(), z.any()).optional().refine((v) => !v || JSON.stringify(v).length < 40000, 'Page text is too long'), // page headings, short texts & form set-up
  whyChoose: strList,
  faqs: z.array(z.object({ question: str, answer: str })).optional(),
  image: str.optional(),
  gallery: z.array(str).optional(),
  brochure: str.optional(),
  seo: z.object({ title: str.optional(), description: str.optional(), keywords: str.optional() }).optional(),
  order: z.coerce.number().optional(),
  featured: z.boolean().optional(),
  status: z.enum(['published', 'draft']).optional(),
  adminNote: str.optional(),
});

const toSlug = (s) => slugify(s, { lower: true, strict: true, trim: true });
const clean = (arr) => (Array.isArray(arr) ? arr.filter((x) => (typeof x === 'string' ? x.trim() : true)) : arr);
const PUBLIC_EXCLUDE = '-adminNote -__v';

/* ---------- Public ---------- */
router.get(
  '/',
  ah(async (req, res) => {
    const filter = { status: 'published' };
    if (req.query.featured === 'true') filter.featured = true;
    if (req.query.category) filter.category = req.query.category;
    const items = await Service.find(filter)
      .select('title slug category parentSlug icon shortDescription audience ctaLabel whatsappMessage formType scope image featured order updatedAt copy.cardText copy.cardPoints')
      .sort({ order: 1, title: 1 })
      .lean();
    res.json(items);
  })
);

/* ---------- Admin (declared before /:slug so they don't collide) ---------- */
router.get(
  '/admin/all',
  requireAuth,
  ah(async (req, res) => {
    res.json(await Service.find().sort({ order: 1, title: 1 }).lean());
  })
);

router.get(
  '/admin/:id',
  requireAuth,
  ah(async (req, res) => {
    const item = await Service.findById(req.params.id).lean();
    if (!item) throw new HttpError(404, 'Service not found');
    res.json(item);
  })
);

router.post(
  '/',
  requireAuth,
  validate(serviceSchema),
  ah(async (req, res) => {
    const data = { ...req.body, slug: toSlug(req.body.slug || req.body.title) };
    ['benefits', 'scope', 'industries', 'whyChoose'].forEach((k) => (data[k] = clean(data[k])));
    res.status(201).json(await Service.create(data));
  })
);

router.put(
  '/:id',
  requireAuth,
  validate(serviceSchema),
  ah(async (req, res) => {
    const data = { ...req.body, slug: toSlug(req.body.slug || req.body.title) };
    ['benefits', 'scope', 'industries', 'whyChoose'].forEach((k) => (data[k] = clean(data[k])));
    const item = await Service.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!item) throw new HttpError(404, 'Service not found');
    res.json(item);
  })
);

router.delete(
  '/:id',
  requireAuth,
  ah(async (req, res) => {
    const item = await Service.findByIdAndDelete(req.params.id);
    if (!item) throw new HttpError(404, 'Service not found');
    res.json({ ok: true });
  })
);

/* ---------- Public detail ---------- */
router.get(
  '/:slug',
  ah(async (req, res) => {
    const item = await Service.findOne({ slug: String(req.params.slug).toLowerCase(), status: 'published' })
      .select(PUBLIC_EXCLUDE)
      .lean();
    if (!item) throw new HttpError(404, 'Service not found');
    const [children, related] = await Promise.all([
      Service.find({ parentSlug: item.slug, status: 'published' })
        .select('title slug icon shortDescription image')
        .sort({ order: 1 })
        .lean(),
      Service.find({ status: 'published', slug: { $ne: item.slug }, category: item.category })
        .select('title slug icon shortDescription')
        .sort({ order: 1 })
        .limit(4)
        .lean(),
    ]);
    res.json({ ...item, children, related });
  })
);

module.exports = router;
