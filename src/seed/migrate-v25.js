/**
 * One-off update for databases seeded before v25 (client review, Nov 2026):
 *  - wording: "certification" → "inspection" in the hero, tagline, about text, process and SEO
 *  - removes the second phone number (+91 86106 71733)
 *  - NABCB verify link → https://nabcb.qci.org.in/ib-159/
 *  - hides the NABCB certificate from Downloads
 * Only replaces the exact old seed wording – text you have edited in the admin is left alone.
 * Run once: npm run migrate:v25
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { Setting, Accreditation, Resource, Post, Service } = require('../models');

const SWAPS = [
  ['Audit · Inspection · Certification', 'Audits · Inspections · Assessments'],
  ['Audit, inspection & certification for institutions, restaurants and businesses', 'Independent audits & inspections for institutions, restaurants and businesses'],
  ['through professional audits, inspections and certification services.', 'through professional audits and inspections.'],
  ['is an audit, inspection and certification company', 'is an audit and inspection company'],
  ['Aspira Certifications – Audit, Inspection & Certification | NABCB Accredited (IB 159)', 'Aspira Certifications – Audit & Inspection Services | NABCB Accredited Inspection Body (IB 159)'],
  ['re-assessment or certification support.', 'a follow-up inspection.'],
  ['hygiene rating / certification process is completed.', 'hygiene rating process is completed.'],
  ['Certification / outcome', 'Inspection outcome'],
  ['photo-1723721198216-ecb4b6f2f4bb', 'photo-1737874960921-d1205a4f55da'], // restore the original hero photo if the green-campus trial was applied
  ['Where applicable standards are met, the audit outcome or certificate is issued.', 'Where applicable standards are met, the audit outcome is issued with the inspection report.'],
  ['You can view and download our accreditation certificate, including the scope schedule, on our Accreditation page.', 'You can verify our accreditation directly on the NABCB website (nabcb.qci.org.in/ib-159).'],
];
const swap = (v) => {
  if (typeof v === 'string') return SWAPS.reduce((s, [a, b]) => s.split(a).join(b), v);
  if (Array.isArray(v)) return v.map(swap);
  if (v && typeof v === 'object' && !(v instanceof Date) && !(v instanceof mongoose.Types.ObjectId)) {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)]));
  }
  return v;
};

(async () => {
  await connectDB();
  const s = await Setting.findOne({ key: 'site' }).lean();
  if (s) {
    const { _id, __v, createdAt, updatedAt, ...rest } = s;
    const next = swap(rest);
    if (next.contact?.phones) next.contact.phones = next.contact.phones.filter((p) => p.replace(/\D/g, '') !== '918610671733');
    await Setting.updateOne({ _id }, { $set: next });
    console.log('[v25] settings updated');
  }
  const a = await Accreditation.updateMany({ shortName: 'NABCB' }, { $set: { verifyUrl: 'https://nabcb.qci.org.in/ib-159/' } });
  console.log(`[v25] NABCB verify link updated (${a.modifiedCount})`);
  const r = await Resource.updateMany({ file: /NABCB-IB159-Accreditation-Certificate/i }, { $set: { published: false } });
  console.log(`[v25] NABCB certificate hidden from Downloads (${r.modifiedCount})`);
  for (const M of [Post, Service]) {
    const docs = await M.find({}).lean();
    let n = 0;
    for (const d of docs) {
      const { _id, __v, createdAt, updatedAt, ...rest } = d;
      const next = swap(rest);
      if (JSON.stringify(next) !== JSON.stringify(rest)) {
        await M.updateOne({ _id }, { $set: next }); n += 1;
      }
    }
    console.log(`[v25] ${M.modelName}: ${n} updated`);
  }
  await Service.updateOne({ slug: 'training-and-certification-services', title: 'Training & Certification Services' }, { $set: { title: 'Training Services' } });
  await mongoose.disconnect();
  console.log('[v25] done');
})().catch(async (e) => {
  console.error('[v25] failed:', e.message);
  await mongoose.disconnect();
  process.exit(1);
});
