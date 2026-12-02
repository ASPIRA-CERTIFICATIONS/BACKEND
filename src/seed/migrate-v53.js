/**
 * Applies the client's Google Doc copy ("website content_Aspira") to an existing database:
 *  - every service page: headings, hero text, overview, who we audit, benefits, scope,
 *    standards, process, why-choose points, FAQs, SEO title/description and button text
 *  - policy card descriptions (Quality, Impartiality, Confidentiality)
 *  - YouTube and Instagram links for the social icons
 *  - removes the 3 starter blog articles (NAAC 7.1.6, FSSAI guide, accredited inspection body)
 * Home, About, Accreditation, Careers, Gallery, Policies and Blog page text is built into
 * the website (Admin → Pages can still change it) – nothing to migrate for those.
 * Also the hygiene fee table, worded as in the doc. Safe to run again: npm run migrate:v53
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { Service, Policy, Setting, Post } = require('../models');
const DOC = require('./doc-services');
const { DOC_POLICY_SUMMARIES } = require('./data');

const FIELDS = ['fees', 'intro', 'purpose', 'benefits', 'scope', 'standards', 'industries', 'process', 'whyChoose', 'faqs', 'ctaLabel', 'shortDescription'];

(async () => {
  await connectDB();
  for (const [slug, d] of Object.entries(DOC)) {
    const svc = await Service.findOne({ slug });
    if (!svc) { console.log(`[v53] ${slug}: not in database – skipped`); continue; }
    for (const f of FIELDS) if (d[f] !== undefined) svc.set(f, d[f]);
    svc.set('copy', { ...(svc.copy || {}), ...d.copy });
    if (d.seo) { svc.set('seo.title', d.seo.title); svc.set('seo.description', d.seo.description); }
    svc.markModified('copy');
    await svc.save();
    console.log(`[v53] ${slug}: updated`);
  }
  for (const [slug, summary] of Object.entries(DOC_POLICY_SUMMARIES)) {
    const r = await Policy.updateOne({ slug }, { $set: { summary } });
    console.log(`[v53] policy ${slug}: ${r.modifiedCount ? 'updated' : 'unchanged'}`);
  }
  // YouTube channel in the footer social icons (added Dec 2026)
  const yt = await Setting.updateOne({ key: 'site' }, { $set: { 'social.youtube': 'https://www.youtube.com/@aspiracertifications' } });
  console.log(`[v53] YouTube link: ${yt.modifiedCount ? 'added' : 'already set'}`);
  // Instagram account corrected (Dec 2026): aspiracertifications.official
  const ig = await Setting.updateOne({ key: 'site' }, { $set: {
    'social.instagram': 'https://www.instagram.com/aspiracertifications.official/',
    'social.facebook': 'https://www.facebook.com/p/Aspira-Certifications-61581005900023/',
    'social.linkedin': 'https://www.linkedin.com/company/aspira-certifications/',
    'social.twitter': '', // X (Twitter) removed
  } });
  console.log(`[v53] Instagram, Facebook, LinkedIn links / X removed: ${ig.modifiedCount ? 'updated' : 'already set'}`);
  // The 3 starter blog articles were removed at the client's request (Dec 2026)
  const gone = await Post.deleteMany({ slug: { $in: ['green-audit-for-colleges-naac-metric-7-1-6', 'fssai-hygiene-rating-guide-for-restaurants', 'why-choose-an-accredited-inspection-body'] } });
  console.log(`[v53] starter blog articles removed: ${gone.deletedCount}`);
  await mongoose.disconnect();
  console.log('[v53] done');
})().catch(async (e) => {
  console.error('[v53] failed:', e.message);
  await mongoose.disconnect();
  process.exit(1);
});
