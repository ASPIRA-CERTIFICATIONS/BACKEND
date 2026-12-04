/**
 * Adds the 12 articles from the old WordPress blog (Admin → Blog) and the Insights & guides articles (Admin → Insights articles).
 * Only adds posts that are not there yet – an article you already edited in the admin is left alone.
 * Safe to run again:  npm run blog:import
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { Post } = require('../models');
const { WP_POSTS } = require('./wp-posts');
const { INSIGHTS } = require('./insights');

(async () => {
  await connectDB();
  let added = 0;
  for (const p of [...WP_POSTS, ...INSIGHTS]) {
    const r = await Post.updateOne({ slug: p.slug }, { $setOnInsert: p }, { upsert: true });
    if (r.upsertedCount) added += 1;
    // posts imported before subtitles were added: fill in the subtitle (only when it is still empty)
    else await Post.updateOne({ slug: p.slug, $or: [{ subtitle: { $exists: false } }, { subtitle: '' }] }, { $set: { subtitle: p.subtitle } });
    console.log(`[blog] ${p.slug}: ${r.upsertedCount ? 'added' : 'already there'}`);
  }
  await mongoose.disconnect();
  console.log(`[blog] done – ${added} article(s) added`);
})().catch(async (e) => {
  console.error('[blog] failed:', e.message);
  await mongoose.disconnect();
  process.exit(1);
});
