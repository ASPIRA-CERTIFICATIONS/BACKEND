/**
 * The 12 articles from the old WordPress blog (aspiracertifications.com), ready for the new site.
 * - Text is exactly as published on WordPress (checked line by line against the old site).
 * - Images live in Frontend/public/blog/ – run `npm run blog-images` in the Frontend folder once to download them.
 * - Old addresses (aspiracertifications.com/<slug>/) redirect to /blog/<slug> (see src/legacy.js).
 */
const RAW = [...require('./wp-posts-1'), ...require('./wp-posts-2')];
const SLUGS = new Set(RAW.map((p) => p.slug));

/** Subtitle shown under each title on the old site (kept exactly as published there). */
const SUBTITLES = {
  'why-green-audits-reveal-institutional-maturity': 'How Green Audits are becoming indicators of governance and institutional effectiveness.',
  '5-sustainability-areas-institutions-often-overlook-during-green-audit-preparation': 'Why some sustainability gaps become visible only during Green Audits',
  'the-illusion-of-perfect-compliance-why-checklists-dont-solve-real-problems': 'Compliance Alone Is a Mirage',
  'from-global-climate-commitments-to-campus-action-the-role-of-green-audits': 'How structured health and safety audits reduce risk, control hidden costs, and strengthen operational performance',
  'green-audit-for-universities-india': 'Understanding the role of green audits in advancing sustainable campus initiatives',
  'esg-reporting-frameworks': 'Hygiene Ratings: The New Standard of Dining',
  'esg-and-employee-retention': 'Employee Retention Meets ESG: Strategies for Sustainable Growth',
  'hygiene-rating-audits-for-fod-businesses': 'Hygiene Ratings: The New Standard of Dining',
  'rethinking-fire-safety-audits': 'Turning Safety Checks into Strategic Advantages for Your Organization',
  'turning-un-sdg-goals-into-measurable-campus-action-through-green-audits': 'How Green Audits Help Universities Track and Achieve UN Sustainable Development Goals',
  'how-student-engagement-can-transform-campus-sustainability': 'Your first step to a greener, smarter campus.',
  'green-audit-what-every-institution-should-know': 'Your first step to a greener, smarter campus.'
};

const tidy = (md) =>
  md
    // links between the old posts -> new blog addresses
    .replace(/\]\(\/([a-z0-9-]+)\/?\)/g, (m, s) => (SLUGS.has(s) ? `](/blog/${s})` : m))
    // "## **Heading**" -> "## Heading"
    .replace(/^(#{2,4} )\*\*(.+)\*\*\s*$/gm, '$1$2');

const WP_POSTS = RAW.map(({ images, seoDesc, publishedAt, ...p }) => ({
  ...p,
  subtitle: SUBTITLES[p.slug] || '',
  content: tidy(p.content),
  coverImage: images[0] ? `/blog/${images[0][1]}` : '',
  publishedAt: new Date(publishedAt),
  status: 'published',
  tags: [p.category],
  seo: { title: p.title, description: (seoDesc || p.excerpt).slice(0, 300) },
}));

/** [remote WordPress URL, local file name in Frontend/public/blog] for every image used by the posts */
const WP_IMAGES = RAW.flatMap((p) => p.images);

module.exports = { WP_POSTS, WP_IMAGES };
