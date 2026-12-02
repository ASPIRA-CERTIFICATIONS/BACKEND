/**
 * Seeds verified company content (services, accreditations, site settings).
 * Safe to re-run: existing records (matched by slug / shortName / key) are NOT overwritten
 * unless you pass --force, so edits made in the admin dashboard are preserved.
 *
 *   npm run seed            -> insert missing records only
 *   npm run seed -- --force -> overwrite seeded records with the defaults
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { Service, Accreditation, Setting, Resource, Post, Policy } = require('../models');
const data = require('./data');

const force = process.argv.includes('--force');

async function upsert(Model, filter, doc) {
  const exists = await Model.exists(filter);
  if (exists && !force) return 'kept';
  await Model.findOneAndUpdate(filter, doc, { upsert: true, new: true, setDefaultsOnInsert: true, overwrite: false });
  return exists ? 'updated' : 'created';
}

(async () => {
  await connectDB();
  const log = { created: 0, updated: 0, kept: 0 };
  for (const s of data.services) log[await upsert(Service, { slug: s.slug }, s)]++;
  for (const a of data.accreditations) log[await upsert(Accreditation, { shortName: a.shortName }, a)]++;
  log[await upsert(Setting, { key: 'site' }, data.settings)]++;
  for (const r of data.resources) log[await upsert(Resource, { title: r.title }, r)]++;
  for (const p of data.policies) log[await upsert(Policy, { slug: p.slug }, p)]++;
  for (const p of data.posts) log[await upsert(Post, { slug: p.slug }, p)]++;
  console.log(`[seed] done – created ${log.created}, updated ${log.updated}, kept ${log.kept}${force ? ' (force)' : ''}`);
  await mongoose.disconnect();
})().catch(async (e) => {
  console.error('[seed] failed:', e.message);
  await mongoose.disconnect();
  process.exit(1);
});
