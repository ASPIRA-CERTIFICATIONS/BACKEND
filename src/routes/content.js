/**
 * Generic content collections: testimonials, clients, accreditations, certificates.
 * Public GET returns only published records; admin routes allow full CRUD.
 */
const express = require('express');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { Testimonial, Client, Accreditation, Certificate } = require('../models');
const { ah, HttpError, requireAuth, validate } = require('../middleware');

const s = z.string().trim();
const blankToUndef = (schema) => z.preprocess((v) => (v === '' || v === null ? undefined : v), schema);
const dateOpt = z.union([z.coerce.date(), z.literal(''), z.null()]).optional().transform((v) => (v ? v : null));

function crud(Model, schema, { publicFilter = { published: true }, publicSelect = '-__v -adminNote', sort = { order: 1, createdAt: -1 } } = {}) {
  const r = express.Router();

  if (publicFilter) {
    r.get('/', ah(async (req, res) => res.json(await Model.find(publicFilter).select(publicSelect).sort(sort).lean())));
  }
  r.get('/admin/all', requireAuth, ah(async (req, res) => res.json(await Model.find().sort(sort).lean())));
  r.post('/', requireAuth, validate(schema), ah(async (req, res) => res.status(201).json(await Model.create(req.body))));
  r.put(
    '/:id',
    requireAuth,
    validate(schema),
    ah(async (req, res) => {
      const item = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      if (!item) throw new HttpError(404, 'Not found');
      res.json(item);
    })
  );
  r.delete(
    '/:id',
    requireAuth,
    ah(async (req, res) => {
      const item = await Model.findByIdAndDelete(req.params.id);
      if (!item) throw new HttpError(404, 'Not found');
      res.json({ ok: true });
    })
  );
  return r;
}

const testimonials = crud(
  Testimonial,
  z.object({
    name: s.min(2).max(120),
    designation: s.max(120).optional(),
    organization: s.max(160).optional(),
    quote: s.max(1500).optional().or(z.literal('')),
    letter: s.optional(), // scanned testimonial letter (image)
    rating: blankToUndef(z.coerce.number().min(1).max(5).optional()),
    photo: s.optional(),
    logo: s.optional(),
    videoUrl: s.optional(),
    serviceSlug: s.optional(),
    order: blankToUndef(z.coerce.number().optional()),
    published: z.boolean().optional(),
  }).refine((v) => (v.quote && v.quote.length >= 10) || v.letter, { message: 'Add the testimonial text (at least 10 characters) or upload the testimonial letter', path: ['quote'] })
);

const clients = crud(
  Client,
  z.object({
    name: s.min(1).max(160),
    logo: s.min(1, 'Logo is required'),
    website: s.optional(),
    order: blankToUndef(z.coerce.number().optional()),
    published: z.boolean().optional(),
  })
);

const accreditations = crud(
  Accreditation,
  z.object({
    title: s.min(2).max(200),
    body: s.optional(),
    shortName: s.optional(),
    registrationNo: s.optional(),
    standard: s.optional(),
    scope: s.optional(),
    validFrom: dateOpt,
    validUntil: dateOpt,
    description: s.optional(),
    logo: s.optional(),
    certificateFiles: z.array(s).optional(),
    verifyUrl: s.optional(),
    order: blankToUndef(z.coerce.number().optional()),
    published: z.boolean().optional(),
    adminNote: s.optional(),
  })
);

const certSchema = z.object({
  certificateNo: s.min(2).max(80),
  organization: s.min(2).max(200),
  location: s.optional(),
  service: s.optional(),
  scope: s.optional(),
  rating: s.optional(),
  issueDate: dateOpt,
  expiryDate: dateOpt,
  status: z.enum(['valid', 'suspended', 'withdrawn', 'expired']).optional(),
  file: s.optional(),
  publicFile: z.boolean().optional(),
});
const certificates = crud(Certificate, certSchema, { publicFilter: null, sort: { createdAt: -1 } });

const verifyLimiter = rateLimit({ windowMs: 5 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });

// Public certificate status lookup (exact number match only – no listing)
certificates.get(
  '/verify/:no',
  verifyLimiter,
  ah(async (req, res) => {
    const no = String(req.params.no || '').trim().toUpperCase().slice(0, 80);
    const c = await Certificate.findOne({ certificateNo: no }).lean();
    if (!c) throw new HttpError(404, 'No certificate found with this number. Please check the number or contact us.');
    const expired = c.expiryDate && new Date(c.expiryDate) < new Date();
    res.json({
      certificateNo: c.certificateNo,
      organization: c.organization,
      location: c.location,
      service: c.service,
      scope: c.scope,
      rating: c.rating,
      issueDate: c.issueDate,
      expiryDate: c.expiryDate,
      status: c.status === 'valid' && expired ? 'expired' : c.status,
      file: c.publicFile ? c.file : undefined,
    });
  })
);

module.exports = { testimonials, clients, accreditations, certificates, crud };
