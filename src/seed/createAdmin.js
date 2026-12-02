/**
 * Creates (or resets the password of) the admin account defined in .env:
 *   ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD
 * Run: npm run create-admin
 * After running, remove ADMIN_PASSWORD from .env.
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { Admin } = require('../models');

(async () => {
  const { ADMIN_NAME = 'Aspira Admin', ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first');
  if (ADMIN_PASSWORD.length < 10) throw new Error('ADMIN_PASSWORD must be at least 10 characters');
  await connectDB();
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const existing = await Admin.findOne({ email: ADMIN_EMAIL.toLowerCase() });
  if (existing) {
    existing.passwordHash = passwordHash;
    existing.name = ADMIN_NAME;
    await existing.save();
    console.log(`[admin] password reset for ${existing.email}`);
  } else {
    await Admin.create({ name: ADMIN_NAME, email: ADMIN_EMAIL, passwordHash, role: 'admin' });
    console.log(`[admin] created ${ADMIN_EMAIL}`);
  }
  console.log('[admin] Now remove ADMIN_PASSWORD from .env');
  await mongoose.disconnect();
})().catch(async (e) => {
  console.error('[admin] failed:', e.message);
  await mongoose.disconnect();
  process.exit(1);
});
