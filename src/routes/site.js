/**
 * Policies (impartiality, confidentiality, privacy …) and the photo gallery.
 * Both are admin-managed; the public only sees published records.
 */
const { z } = require('zod');
const { Policy, GalleryItem } = require('../models');
const { ah, HttpError } = require('../middleware');
const { crud } = require('./content');

const s = z.string().trim();
const blankToUndef = (schema) => z.preprocess((v) => (v === '' || v === null ? undefined : v), schema);
const dateOpt = z.union([z.coerce.date(), z.literal(''), z.null()]).optional().transform((v) => (v ? v : null));
const slugify = (t) =>
  String(t || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

const policySchema = z
  .object({
    title: s.min(2).max(160),
    slug: s.max(90).optional(),
    summary: s.max(400).optional(),
    content: z.string().max(60000).optional(),
    file: s.optional(),
    effectiveDate: dateOpt,
    version: s.max(40).optional(),
    order: blankToUndef(z.coerce.number().optional()),
    published: z.boolean().optional(),
    adminNote: s.max(1000).optional(),
  })
  .transform((v) => ({ ...v, slug: slugify(v.slug || v.title) }));

const policies = crud(Policy, policySchema, { publicSelect: '-__v -adminNote -content' });
policies.get(
  '/:slug',
  ah(async (req, res) => {
    const p = await Policy.findOne({ slug: String(req.params.slug).toLowerCase(), published: true }).select('-__v -adminNote').lean();
    if (!p) throw new HttpError(404, 'Policy not found');
    res.json(p);
  })
);

const gallery = crud(
  GalleryItem,
  z.object({
    title: s.max(160).optional(),
    caption: s.max(400).optional(),
    image: s.min(1, 'Please upload an image'),
    category: s.max(60).optional(),
    takenAt: dateOpt,
    order: blankToUndef(z.coerce.number().optional()),
    published: z.boolean().optional(),
  })
);

module.exports = { policies, gallery };
