/**
 * Runs once when the server starts. Adds built-in content that a deploy expects but the live
 * database may not have yet (so nobody has to run `npm run blog:import` by hand).
 * Each step runs only ONCE per database (remembered in the `migrations` collection), so anything
 * the admin edits or deletes afterwards is never brought back.
 */
const mongoose = require('mongoose');
const { Post } = require('../models');
const { INSIGHTS } = require('./insights');

const Migration =
  mongoose.models.Migration ||
  mongoose.model('Migration', new mongoose.Schema({ key: { type: String, unique: true } }, { timestamps: true }));

const STEPS = {
  // the "What is a green audit?" guide (Admin → Insights articles)
  'insights-v1': async () => {
    let added = 0;
    for (const p of INSIGHTS) {
      const r = await Post.updateOne({ slug: p.slug }, { $setOnInsert: p }, { upsert: true });
      if (r.upsertedCount) added += 1;
    }
    return `${added} insight article(s) added`;
  },
};

async function ensureContent() {
  for (const [key, run] of Object.entries(STEPS)) {
    try {
      if (await Migration.findOne({ key }).lean()) continue;
      const msg = await run();
      await Migration.create({ key });
      console.log(`[content] ${key}: ${msg}`);
    } catch (e) {
      console.error(`[content] ${key} skipped:`, e.message);
    }
  }
}

module.exports = { ensureContent, Migration };
