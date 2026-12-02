/**
 * One-off update for existing databases (client review, 26 Nov 2026):
 *  - adds the published fee table to Hygiene Rating Audits (if it has none)
 *  - adds the QCI (Hygiene Rating Audit Agency) recognition to Accreditations (if missing)
 * Nothing you have already edited in the admin is overwritten.
 * Run once: npm run migrate:v46
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { Service, Accreditation } = require('../models');
const data = require('./data');

(async () => {
  await connectDB();
  const hy = data.services.find((s) => s.slug === 'hygiene-rating-audits');
  const r1 = await Service.updateOne({ slug: 'hygiene-rating-audits', fees: { $exists: false } }, { $set: { fees: hy.fees } });
  console.log(`[v46] hygiene fee table ${r1.modifiedCount ? 'added' : 'already present'}`);
  const qci = data.accreditations.find((a) => a.shortName === 'QCI');
  if (!(await Accreditation.exists({ shortName: 'QCI' }))) {
    await Accreditation.create(qci);
    console.log('[v46] QCI recognition added');
  } else console.log('[v46] QCI recognition already present');
  await mongoose.disconnect();
  console.log('[v46] done');
})().catch(async (e) => {
  console.error('[v46] failed:', e.message);
  await mongoose.disconnect();
  process.exit(1);
});
