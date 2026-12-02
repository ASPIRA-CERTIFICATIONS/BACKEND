/**
 * Loads the Google Doc copy (cms-doc-content.js) into Admin → Pages as an unpublished DRAFT.
 * Nothing changes on the live website until an admin previews and clicks Publish.
 * A page that already has unpublished draft changes is skipped (use --force to replace it).
 *   npm run cms:import-doc
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { Page } = require('../models');
const content = require('./cms-doc-content');

(async () => {
  const force = process.argv.includes('--force');
  await mongoose.connect(process.env.MONGODB_URI);
  for (const [slug, sections] of Object.entries(content)) {
    const page = await Page.findOne({ slug });
    const hasDraft = page && JSON.stringify(page.draft || []) !== JSON.stringify(page.published || []);
    if (hasDraft && !force) {
      console.log(`- ${slug}: has unpublished changes, skipped (use --force to replace)`);
      continue;
    }
    // keep any admin-added custom sections that are already live
    const customs = (page?.published || []).filter((s) => s.kind === 'custom');
    await Page.findOneAndUpdate(
      { slug },
      { $set: { draft: [...sections, ...customs], draftUpdatedAt: new Date(), updatedBy: 'import-doc-content' } },
      { upsert: true, setDefaultsOnInsert: true }
    );
    console.log(`✓ ${slug}: ${sections.length} sections saved as draft – preview and publish in Admin → Pages`);
  }
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
