const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { Admin } = require('../models');
const { ah, HttpError, requireAuth, validate } = require('../middleware');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Try again in 15 minutes.' },
});

const sign = (admin) =>
  jwt.sign(
    { sub: String(admin._id), email: admin.email, name: admin.name, role: admin.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

router.post(
  '/login',
  loginLimiter,
  validate(loginSchema),
  ah(async (req, res) => {
    const admin = await Admin.findOne({ email: req.body.email }).select('+passwordHash');
    const ok = admin && (await bcrypt.compare(req.body.password, admin.passwordHash));
    if (!ok) throw new HttpError(401, 'Invalid email or password');
    admin.lastLoginAt = new Date();
    await admin.save();
    res.json({ token: sign(admin), admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role } });
  })
);

router.get(
  '/me',
  requireAuth,
  ah(async (req, res) => {
    const admin = await Admin.findById(req.admin.id);
    if (!admin) throw new HttpError(401, 'Account no longer exists');
    res.json({ admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role } });
  })
);

const pwSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(10, 'New password must be at least 10 characters')
    .regex(/[A-Za-z]/, 'Include a letter')
    .regex(/[0-9]/, 'Include a number'),
});

router.post(
  '/change-password',
  requireAuth,
  validate(pwSchema),
  ah(async (req, res) => {
    const admin = await Admin.findById(req.admin.id).select('+passwordHash');
    if (!admin || !(await bcrypt.compare(req.body.currentPassword, admin.passwordHash)))
      throw new HttpError(400, 'Current password is incorrect');
    admin.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
    await admin.save();
    res.json({ ok: true });
  })
);

module.exports = router;
