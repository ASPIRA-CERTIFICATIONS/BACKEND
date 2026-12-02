/**
 * Page content API (CMS).
 *  GET    /api/pages/:slug            public – published sections (admins can add ?draft=1)
 *  GET    /api/pages                  admin  – status of every page
 *  PUT    /api/pages/:slug/draft      admin  – save draft sections
 *  POST   /api/pages/:slug/publish    admin  – publish the draft
 *  POST   /api/pages/:slug/discard    admin  – throw away the draft (back to published)
 */
const router = require('express').Router();
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { Page } = require('../models');
const { ah, HttpError, requireAuth, validate } = require('../middleware');

const SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/;
const txt = (max) => z.string().trim().max(max).optional().or(z.literal(''));
// links: site paths, anchors, http(s), tel: and mailto: only
const href = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^(\/|#|https?:\/\/|tel:|mailto:)/i.test(v), 'Links must start with /, #, https://, tel: or mailto:')
  .optional();
const img = z
  .string()
  .trim()
  .max(600)
  .refine((v) => v === '' || /^(\/|https?:\/\/)/i.test(v), 'Images must be an uploaded file or https:// link')
  .optional();

const LAYOUTS = ['text', 'text-image', 'image-text', 'cards', 'list', 'cta', 'faq', 'gallery', 'quote'];

const sectionSchema = z.object({
  key: z.string().trim().regex(/^[a-z0-9][a-z0-9-_]{0,59}$/i, 'Invalid section key'),
  kind: z.enum(['builtin', 'custom']),
  hidden: z.boolean().optional(),
  layout: z.enum(LAYOUTS).optional(),
  after: z.string().trim().max(60).optional(),
  label: txt(120),
  eyebrow: txt(120),
  heading: txt(240),
  intro: txt(1200),
  body: txt(8000),
  image: img,
  imageAlt: txt(240),
  buttons: z.array(z.object({ label: txt(60), href })).max(4).optional(),
  items: z
    .array(z.object({ title: txt(200), text: txt(1500), image: img, href }))
    .max(40)
    .optional(),
});
const draftSchema = z.object({ sections: z.array(sectionSchema).max(80) }).refine(
  (v) => new Set(v.sections.map((s) => s.key)).size === v.sections.length,
  { message: 'Two sections have the same key', path: ['sections'] }
);

const isAdmin = (req) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return false;
  try {
    return !!jwt.verify(h.slice(7), process.env.JWT_SECRET).role;
  } catch {
    return false;
  }
};
const checkSlug = (slug) => {
  if (!SLUG.test(slug)) throw new HttpError(400, 'Invalid page');
  return slug;
};

/* Public: published content (or the draft, for a signed-in admin previewing) */
router.get(
  '/:slug',
  ah(async (req, res) => {
    const slug = checkSlug(req.params.slug);
    const page = await Page.findOne({ slug }).lean();
    const wantDraft = req.query.draft === '1' && isAdmin(req);
    res.set('Cache-Control', wantDraft ? 'no-store' : 'public, max-age=30');
    if (!page) return res.json({ slug, sections: [] });
    res.json({ slug, sections: (wantDraft ? page.draft : page.published) || [], draft: wantDraft, publishedAt: page.publishedAt });
  })
);

/* Admin: overview of all pages */
router.get(
  '/',
  requireAuth,
  ah(async (req, res) => {
    const pages = await Page.find().select('slug draftUpdatedAt publishedAt updatedBy publishedBy draft published').lean();
    res.json(
      pages.map((p) => ({
        slug: p.slug,
        draftUpdatedAt: p.draftUpdatedAt,
        publishedAt: p.publishedAt,
        updatedBy: p.updatedBy,
        publishedBy: p.publishedBy,
        sections: (p.published || []).length,
        unpublished: JSON.stringify(p.draft || []) !== JSON.stringify(p.published || []),
      }))
    );
  })
);

/* Admin: full page (draft + published) for the editor */
router.get(
  '/:slug/edit',
  requireAuth,
  ah(async (req, res) => {
    const slug = checkSlug(req.params.slug);
    const page = await Page.findOne({ slug }).lean();
    res.json(page || { slug, draft: [], published: [] });
  })
);

router.put(
  '/:slug/draft',
  requireAuth,
  validate(draftSchema),
  ah(async (req, res) => {
    const slug = checkSlug(req.params.slug);
    const page = await Page.findOneAndUpdate(
      { slug },
      { $set: { draft: req.body.sections, draftUpdatedAt: new Date(), updatedBy: req.admin?.email } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();
    res.json(page);
  })
);

router.post(
  '/:slug/publish',
  requireAuth,
  ah(async (req, res) => {
    const slug = checkSlug(req.params.slug);
    const page = await Page.findOne({ slug });
    if (!page) throw new HttpError(404, 'Save a draft before publishing');
    page.published = page.draft;
    page.publishedAt = new Date();
    page.publishedBy = req.admin?.email;
    page.markModified('published');
    await page.save();
    res.json(page.toObject());
  })
);

router.post(
  '/:slug/discard',
  requireAuth,
  ah(async (req, res) => {
    const slug = checkSlug(req.params.slug);
    const page = await Page.findOne({ slug });
    if (!page) return res.json({ slug, draft: [], published: [] });
    page.draft = page.published;
    page.draftUpdatedAt = new Date();
    page.markModified('draft');
    await page.save();
    res.json(page.toObject());
  })
);

module.exports = router;
module.exports.LAYOUTS = LAYOUTS;
