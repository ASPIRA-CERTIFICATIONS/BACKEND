/**
 * API tests with the Mongoose model layer stubbed, so they run without a database.
 * They cover routing, validation, auth, sanitising, SEO endpoints and response shapes.
 * Run: npm test
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-'.padEnd(40, 'x');
process.env.SITE_URL = 'https://www.example.com';
process.env.ENQUIRY_RATE_LIMIT = '1000';
process.env.APPLY_RATE_LIMIT = '1000';

const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const models = require('../src/models');
const { createApp } = require('../src/app');

// Chainable query stub: Model.find().select().sort().lean() -> result
const q = (result) => {
  const chain = {};
  for (const m of ['select', 'sort', 'skip', 'limit', 'lean', 'populate']) chain[m] = () => chain;
  chain.then = (res, rej) => Promise.resolve(result).then(res, rej);
  return chain;
};

const originals = new Map();
function stub(Model, method, impl) {
  const key = `${Model.modelName}.${method}`;
  if (!originals.has(key)) originals.set(key, [Model, method, Model[method]]);
  Model[method] = impl;
}
beforeEach(() => {
  for (const [, [Model, method, fn]] of originals) Model[method] = fn;
  originals.clear();
});

const app = createApp();

// Uploaded-file copies (utils/fileStore) live in their own collection – keep it in memory for the tests
const { StoredFile } = require('../src/utils/fileStore');
const stored = new Map();
StoredFile.updateOne = async (f, u) => (stored.set(f.name, { name: f.name, ...u.$set }), { acknowledged: true });
StoredFile.findOne = (f) => q(stored.get(f.name) || null);
StoredFile.deleteOne = async (f) => (stored.delete(f.name), { deletedCount: 1 });
const token = jwt.sign({ sub: '64b000000000000000000001', email: 'a@b.com', name: 'Admin', role: 'admin' }, process.env.JWT_SECRET);
const auth = { Authorization: `Bearer ${token}` };

test('health endpoint responds', async () => {
  const r = await request(app).get('/api/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
});

test('enquiry: rejects invalid input with a helpful message', async () => {
  const r = await request(app).post('/api/enquiries').send({ name: 'A', email: 'not-an-email' });
  assert.equal(r.status, 400);
  assert.match(r.body.error, /name|email/i);
  assert.ok(Array.isArray(r.body.details));
});

test('enquiry: saves a valid submission and returns a reference', async () => {
  let saved;
  stub(models.Enquiry, 'create', async (doc) => ((saved = doc), { _id: '64b0000000000000000abc12', ...doc }));
  stub(models.Enquiry, 'findOne', () => q(null));
  const r = await request(app)
    .post('/api/enquiries')
    .send({ name: 'Priya S', email: 'PRIYA@Example.com', phone: '+91 98765 43210', service: 'Green Audits', serviceSlug: 'green-audits', message: 'Need an audit' });
  assert.equal(r.status, 201);
  assert.equal(r.body.reference, 'ASP-0ABC12');
  assert.equal(saved.email, 'priya@example.com');
  assert.equal(saved.type, 'service');
  assert.equal(saved.phone, '+91 98765 43210');
  assert.equal(saved.channel, 'form');
});

test('enquiry: rejects invalid mobile numbers', async () => {
  for (const phone of ['12345', '5876543210', 'abcdefghij', '']) {
    const r = await request(app).post('/api/enquiries').send({ name: 'Priya S', email: 'p@x.com', phone });
    assert.equal(r.status, 400, phone);
  }
});

test('enquiry: duplicate submission within 10 minutes returns the original reference', async () => {
  let created = false;
  stub(models.Enquiry, 'findOne', () => q({ _id: '64b0000000000000000def34' }));
  stub(models.Enquiry, 'create', async () => ((created = true), {}));
  const r = await request(app).post('/api/enquiries').send({ name: 'Priya S', email: 'p@x.com', phone: '9876543210', service: 'Green Audits' });
  assert.equal(r.status, 200);
  assert.equal(r.body.duplicate, true);
  assert.equal(r.body.reference, 'ASP-0DEF34');
  assert.equal(created, false);
});

test('chat enquiries are stored with channel=chat', async () => {
  let saved;
  stub(models.Enquiry, 'findOne', () => q(null));
  stub(models.Enquiry, 'create', async (doc) => ((saved = doc), { _id: '64b000000000000000000777', ...doc }));
  const r = await request(app).post('/api/enquiries').send({ type: 'chat', name: 'Arun', email: 'a@b.in', phone: '09876543210', service: 'Hygiene Rating Audits', message: 'Need audit' });
  assert.equal(r.status, 201);
  assert.equal(saved.channel, 'chat');
  assert.equal(saved.type, 'chat');
});

test('enquiry: honeypot submissions are silently dropped', async () => {
  let called = false;
  stub(models.Enquiry, 'create', async () => ((called = true), {}));
  const r = await request(app).post('/api/enquiries').send({ name: 'Bot', email: 'bot@x.com', phone: '9876543210', website: 'http://spam' });
  assert.equal(r.status, 201);
  assert.equal(called, false);
});

test('enquiry: strips Mongo operators from the body', async () => {
  let saved;
  stub(models.Enquiry, 'create', async (doc) => ((saved = doc), { _id: '64b000000000000000000002', ...doc }));
  stub(models.Enquiry, 'findOne', () => q(null));
  const r = await request(app).post('/api/enquiries').send({ name: 'Ravi K', email: 'r@x.com', phone: '9876543210', $where: 'sleep(1000)' });
  assert.equal(r.status, 201);
  assert.equal(saved.$where, undefined);
});

test('admin routes require a valid token', async () => {
  assert.equal((await request(app).get('/api/enquiries')).status, 401);
  assert.equal((await request(app).get('/api/enquiries').set('Authorization', 'Bearer bad')).status, 401);
  assert.equal((await request(app).put('/api/settings').send({})).status, 401);
  assert.equal((await request(app).post('/api/services').send({ title: 'X' })).status, 401);
  assert.equal((await request(app).get('/api/dashboard/stats')).status, 401);
  assert.equal((await request(app).post('/api/media')).status, 401);
});

test('login: success returns a token, wrong password is rejected', async () => {
  const passwordHash = await bcrypt.hash('CorrectHorse42', 4);
  const admin = { _id: '64b000000000000000000009', name: 'Admin', email: 'admin@aspira.com', role: 'admin', passwordHash, save: async () => {} };
  stub(models.Admin, 'findOne', () => ({ select: async () => admin }));
  const ok = await request(app).post('/api/auth/login').send({ email: 'ADMIN@aspira.com', password: 'CorrectHorse42' });
  assert.equal(ok.status, 200);
  assert.ok(jwt.verify(ok.body.token, process.env.JWT_SECRET));
  assert.equal(ok.body.admin.passwordHash, undefined);
  const bad = await request(app).post('/api/auth/login').send({ email: 'admin@aspira.com', password: 'wrong' });
  assert.equal(bad.status, 401);
});

test('enquiries list: paginates and passes search filter', async () => {
  let filterSeen;
  stub(models.Enquiry, 'find', (f) => ((filterSeen = f), q([{ name: 'A' }, { name: 'B' }])));
  stub(models.Enquiry, 'countDocuments', async () => 42);
  const r = await request(app).get('/api/enquiries?page=2&limit=20&status=new&q=green').set(auth);
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 42);
  assert.equal(r.body.pages, 3);
  assert.equal(filterSeen.status, 'new');
  assert.ok(filterSeen.$or);
});

test('enquiries CSV export neutralises spreadsheet formulas', async () => {
  stub(models.Enquiry, 'find', () => q([{ createdAt: new Date('2026-01-01'), name: '=HYPERLINK("x")', email: 'a@b.com', message: 'Hi "there"' }]));
  const r = await request(app).get('/api/enquiries/export.csv').set(auth);
  assert.equal(r.status, 200);
  assert.match(r.headers['content-type'], /text\/csv/);
  assert.match(r.text, /"'=HYPERLINK\(""x""\)"/);
  assert.match(r.text, /"Hi ""there"""/);
});

test('enquiry status update adds a note', async () => {
  let update;
  stub(models.Enquiry, 'findByIdAndUpdate', (id, u) => ((update = u), q({ _id: id, status: 'contacted' })));
  const r = await request(app).patch('/api/enquiries/64b000000000000000000001').set(auth).send({ status: 'contacted', note: 'Called client' });
  assert.equal(r.status, 200);
  assert.equal(update.$set.status, 'contacted');
  assert.equal(update.$push.notes.text, 'Called client');
  const bad = await request(app).patch('/api/enquiries/64b000000000000000000001').set(auth).send({ status: 'bogus' });
  assert.equal(bad.status, 400);
});

test('services: public list only queries published services', async () => {
  let f;
  stub(models.Service, 'find', (filter) => ((f = filter), q([{ title: 'Green Audits', slug: 'green-audits' }])));
  const r = await request(app).get('/api/services');
  assert.equal(r.status, 200);
  assert.equal(f.status, 'published');
  assert.equal(r.body[0].slug, 'green-audits');
});

test('services: detail returns children + related, 404 when missing', async () => {
  stub(models.Service, 'findOne', (f) => q(f.slug === 'safety-audits' ? { title: 'Safety Audits', slug: 'safety-audits', category: 'Safety' } : null));
  stub(models.Service, 'find', (f) => q(f.parentSlug ? [{ slug: 'fire-safety-audits' }] : [{ slug: 'energy-audits' }]));
  const r = await request(app).get('/api/services/safety-audits');
  assert.equal(r.status, 200);
  assert.equal(r.body.children[0].slug, 'fire-safety-audits');
  assert.equal((await request(app).get('/api/services/nope')).status, 404);
});

test('services: create slugifies the title', async () => {
  let doc;
  stub(models.Service, 'create', async (d) => ((doc = d), d));
  const r = await request(app).post('/api/services').set(auth).send({ title: 'Fire & Life Safety Audits', status: 'draft' });
  assert.equal(r.status, 201);
  assert.equal(doc.slug, 'fire-and-life-safety-audits');
});

test('certificate verification hides private files and flags expiry', async () => {
  stub(models.Certificate, 'findOne', () => q({ certificateNo: 'ASP-001', organization: 'ABC College', status: 'valid', expiryDate: new Date('2020-01-01'), file: '/uploads/x.pdf', publicFile: false }));
  const r = await request(app).get('/api/certificates/verify/asp-001');
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'expired');
  assert.equal(r.body.file, undefined);
  stub(models.Certificate, 'findOne', () => q(null));
  assert.equal((await request(app).get('/api/certificates/verify/NOPE')).status, 404);
});

test('certificates have no public listing', async () => {
  assert.equal((await request(app).get('/api/certificates')).status, 404);
});

test('accreditations: public list filters published', async () => {
  let f;
  stub(models.Accreditation, 'find', (filter) => ((f = filter), q([])));
  const r = await request(app).get('/api/accreditations');
  assert.equal(r.status, 200);
  assert.equal(f.published, true);
});

test('sitemap.xml lists static pages and published services', async () => {
  stub(models.Service, 'find', () => q([{ slug: 'green-audits', updatedAt: new Date('2026-10-01') }]));
  stub(models.Post, 'find', () => q([{ slug: 'fssai-hygiene-rating-guide', updatedAt: new Date() }]));
  stub(models.CaseStudy, 'find', () => q([]));
  stub(models.Policy, 'find', () => q([{ slug: 'impartiality-policy', updatedAt: new Date() }]));
  const r = await request(app).get('/sitemap.xml');
  assert.match(r.text, /\/careers<\/loc>/);
  assert.match(r.text, /policies\/impartiality-policy/);
  assert.match(r.text, /blog\/fssai-hygiene-rating-guide/);
  assert.equal(r.status, 200);
  assert.match(r.headers['content-type'], /xml/);
  assert.match(r.text, /<loc>https:\/\/www\.example\.com\/<\/loc>/);
  assert.match(r.text, /services\/green-audits/);
});

test('robots.txt blocks admin and points to sitemap', async () => {
  const r = await request(app).get('/robots.txt');
  assert.equal(r.status, 200);
  assert.match(r.text, /Disallow: \/admin/);
  assert.match(r.text, /Sitemap: https:\/\/www\.example\.com\/sitemap\.xml/);
});

test('unknown API routes return JSON 404', async () => {
  const r = await request(app).get('/api/does-not-exist');
  assert.equal(r.status, 404);
  assert.ok(r.body.error);
});

test('seed data contains no unpublished claims marked as published', () => {
  const data = require('../src/seed/data');
  const published = data.accreditations.filter((a) => a.published).map((a) => a.shortName);
  assert.deepEqual(published, ['NABCB', 'QCI']); // QCI HRAA recognition is stated on the live hygiene page
  assert.equal(data.settings.stats.length, 0);
  for (const s of data.services.filter((s) => s.status === 'published')) {
    assert.ok(s.intro && s.scope?.length && s.faqs?.length && s.seo?.description, `incomplete: ${s.slug}`);
  }
});

test('media upload accepts images/PDFs and rejects other types', async () => {
  const fs = require('fs');
  const path = require('path');
  let docs;
  stub(models.Media, 'insertMany', async (d) => ((docs = d), d));
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da6364f8ff3f0005fe02fea7d6a4a50000000049454e44ae426082', 'hex');
  const ok = await request(app).post('/api/media').set(auth).attach('files', png, { filename: 'Site Photo 1.png', contentType: 'image/png' });
  assert.equal(ok.status, 201);
  assert.match(docs[0].url, /^\/uploads\/site-photo-1-\d+-[a-f0-9]{6}\.png$/);
  const saved = path.join(__dirname, '..', 'uploads', docs[0].filename);
  assert.ok(fs.existsSync(saved));
  fs.unlinkSync(saved);
  const bad = await request(app).post('/api/media').set(auth).attach('files', Buffer.from('MZ'), { filename: 'evil.exe', contentType: 'application/x-msdownload' });
  assert.equal(bad.status, 400);
});

test('blog: public list only published, detail 404s for drafts', async () => {
  let f;
  stub(models.Post, 'find', (filter) => ((f = filter), q([])));
  assert.equal((await request(app).get('/api/posts')).status, 200);
  assert.equal(f.status, 'published');
  stub(models.Post, 'findOne', () => q(null));
  assert.equal((await request(app).get('/api/posts/some-draft')).status, 404);
});

test('blog: creating a published post sets slug and publishedAt', async () => {
  let doc;
  stub(models.Post, 'create', async (d) => ((doc = d), d));
  const r = await request(app).post('/api/posts').set(auth).send({ title: 'Fire Safety: 5 Checks', status: 'published', content: 'x' });
  assert.equal(r.status, 201);
  assert.equal(doc.slug, 'fire-safety-5-checks');
  assert.ok(doc.publishedAt);
  assert.equal((await request(app).post('/api/posts').send({ title: 'No auth' })).status, 401);
});

test('case studies cannot be published without client permission', async () => {
  stub(models.CaseStudy, 'create', async (d) => d);
  const bad = await request(app).post('/api/case-studies').set(auth).send({ title: 'ABC College green audit', status: 'published' });
  assert.equal(bad.status, 400);
  const ok = await request(app).post('/api/case-studies').set(auth).send({ title: 'ABC College green audit', status: 'published', permissionConfirmed: true });
  assert.equal(ok.status, 201);
});

test('resources: list hides file paths and marks checklists vs guides', async () => {
  stub(models.Resource, 'find', () => q([
    { _id: '1', title: 'Green audit checklist', file: '/secret.pdf' },
    { _id: '2', title: 'NAAC green audit guide', file: '/guide.pdf' },
    { _id: '3', title: 'Kitchen hygiene', category: 'Checklists', file: '/k.docx', docType: '' },
    { _id: '4', title: 'Fire safety', file: '/f.pdf', docType: 'checklist' },
  ]));
  const list = await request(app).get('/api/resources');
  assert.equal(list.status, 200);
  assert.ok(list.body.every((r) => r.file === undefined));
  assert.deepEqual(list.body.map((r) => r.kind), ['checklist', 'guide', 'checklist', 'checklist']);
  assert.equal(list.body[1].viewable, true);
});

test('resources: checklist download needs name + email first', async () => {
  const jwt = require('jsonwebtoken');
  const id = '64b000000000000000000001';
  const doc = { _id: id, title: 'Green audit checklist', file: '/accreditation/cert.pdf', published: true };
  stub(models.Resource, 'findOne', () => q(doc));
  let upd;
  stub(models.Resource, 'updateOne', async (f, u) => ((upd = u), { modifiedCount: 1 }));
  assert.equal((await request(app).get(`/api/resources/${id}/download`)).status, 401); // no token
  let lead;
  stub(models.Enquiry, 'create', async (d) => ((lead = d), d));
  assert.equal((await request(app).post(`/api/resources/${id}/request`).send({ name: 'A', email: 'bad' })).status, 400);
  const ok = await request(app).post(`/api/resources/${id}/request`).send({ name: 'Asha K', email: 'asha@example.com' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.kind, 'checklist');
  assert.equal(lead.type, 'download');
  assert.match(lead.message, /checklist/i);
  const r = await request(app).get(ok.body.url);
  assert.equal(r.status, 302);
  assert.equal(r.headers.location, '/accreditation/cert.pdf');
  assert.deepEqual(upd, { $inc: { downloads: 1 } });
  const other = jwt.sign({ rid: 'x', k: 'dl' }, process.env.JWT_SECRET);
  assert.equal((await request(app).get(`/api/resources/${id}/download?t=${other}`)).status, 401);
  stub(models.Resource, 'findOne', () => q(null));
  assert.equal((await request(app).get(ok.body.url)).status, 404);
});

test('resources: guides are view-only – no download, viewing pass instead', async () => {
  const jwt = require('jsonwebtoken');
  const id = '64b000000000000000000002';
  stub(models.Resource, 'findOne', () => q({ _id: id, title: 'NAAC green audit guide', file: '/guide.pdf', published: true }));
  stub(models.Enquiry, 'create', async (d) => d);
  const ok = await request(app).post(`/api/resources/${id}/request`).send({ name: 'Asha K', email: 'asha@example.com' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.kind, 'guide');
  assert.equal(ok.body.url, undefined);
  assert.match(ok.body.view, /^\/resources\/view\//);
  const t = new URL(ok.body.view, 'http://x').searchParams.get('t');
  // a viewing pass cannot download, and even a download token cannot download a guide
  assert.equal((await request(app).get(`/api/resources/${id}/download?t=${t}`)).status, 401);
  const dl = jwt.sign({ rid: id, k: 'dl' }, process.env.JWT_SECRET);
  assert.equal((await request(app).get(`/api/resources/${id}/download?t=${dl}`)).status, 403);
  // the viewer gets the details with the pass, not without
  stub(models.Resource, 'findOneAndUpdate', () => q({ _id: id, title: 'NAAC green audit guide', file: '/guide.pdf' }));
  assert.equal((await request(app).get(`/api/resources/${id}/view`)).status, 401);
  const v = await request(app).get(`/api/resources/${id}/view?t=${t}`);
  assert.equal(v.status, 200);
  assert.equal(v.body.format, 'pdf');
  assert.equal(v.body.file, undefined);
});

/* ---------------- careers ---------------- */
const PDF = Buffer.from('%PDF-1.4\n%%EOF');
const applyForm = (req) =>
  req.field('name', 'Karthik S').field('email', 'k@example.com').field('phone', '9876543210').field('consent', 'true');

test('careers: valid PDF application is saved with a reference and normalised phone', async () => {
  let saved;
  stub(models.Application, 'create', async (doc) => ((saved = doc), doc));
  const r = await applyForm(request(app).post('/api/careers/apply')).attach('resume', PDF, { filename: 'cv.pdf', contentType: 'application/pdf' });
  assert.equal(r.status, 201);
  assert.match(r.body.reference, /^APP-[0-9A-F]{6}$/);
  assert.equal(saved.phone, '+91 98765 43210');
  assert.equal(saved.position, 'General application');
  assert.ok(saved.resume.file.startsWith('resume-'));
  require('fs').unlinkSync(require('path').join(require('../src/routes/careers').RESUME_DIR, saved.resume.file));
});

test('careers: rejects a file that only pretends to be a PDF, and a missing resume', async () => {
  let called = false;
  stub(models.Application, 'create', async () => ((called = true), {}));
  const fake = await applyForm(request(app).post('/api/careers/apply')).attach('resume', Buffer.from('MZ fake'), { filename: 'cv.pdf', contentType: 'application/pdf' });
  assert.equal(fake.status, 400);
  const none = await applyForm(request(app).post('/api/careers/apply'));
  assert.equal(none.status, 400);
  assert.equal(called, false);
});

test('careers: honeypot submissions are not stored', async () => {
  let called = false;
  stub(models.Application, 'create', async () => ((called = true), {}));
  const r = await applyForm(request(app).post('/api/careers/apply')).field('website', 'spam').attach('resume', PDF, { filename: 'cv.pdf', contentType: 'application/pdf' });
  assert.equal(r.status, 201);
  assert.equal(called, false);
});

test('careers: application list and resume download require admin login', async () => {
  assert.equal((await request(app).get('/api/careers')).status, 401);
  assert.equal((await request(app).get('/api/careers/64b000000000000000000001/resume')).status, 401);
});

test('policies: unpublished policy detail is not found', async () => {
  stub(models.Policy, 'findOne', () => q(null));
  assert.equal((await request(app).get('/api/policies/impartiality-policy')).status, 404);
});

/* ---------------- v51: certificate status + page content (CMS) ---------------- */
test('certificate status: validates required fields', async () => {
  const r = await request(app).post('/api/enquiries/certificate-status').send({ name: 'Ravi', email: 'bad', certificateNo: '' });
  assert.equal(r.status, 400);
  assert.ok(r.body.details.some((d) => d.field === 'email'));
});

test('certificate status: saves the request with the old-site fields and returns a reference', async () => {
  let saved;
  stub(models.Enquiry, 'create', async (doc) => ((saved = doc), { _id: '64b0000000000000000cert1', ...doc }));
  const r = await request(app).post('/api/enquiries/certificate-status').send({ name: 'Ravi Kumar', email: 'Ravi@Example.com', certificateNo: 'ASP/GA/2025/001', issueDate: '2025-03-10' });
  assert.equal(r.status, 201);
  assert.match(r.body.reference, /^ASP-[A-Z0-9]{6}$/);
  assert.equal(r.body.emailed, false); // SMTP not configured in tests – never throws
  assert.equal(saved.type, 'certificate');
  assert.equal(saved.email, 'ravi@example.com');
  assert.match(saved.message, /ASP\/GA\/2025\/001/);
  assert.match(saved.message, /2025-03-10/);
});

test('certificate status: honeypot submissions are dropped', async () => {
  let called = false;
  stub(models.Enquiry, 'create', async () => ((called = true), {}));
  const r = await request(app).post('/api/enquiries/certificate-status').send({ name: 'Bot', email: 'b@b.com', certificateNo: 'X1', website: 'spam' });
  assert.equal(r.status, 201);
  assert.equal(called, false);
});

test('pages: public read returns published sections only; draft needs an admin', async () => {
  const page = { slug: 'home', draft: [{ key: 'hero', kind: 'builtin', heading: 'Draft' }], published: [{ key: 'hero', kind: 'builtin', heading: 'Live' }] };
  stub(models.Page, 'findOne', () => q(page));
  const pub = await request(app).get('/api/pages/home?draft=1');
  assert.equal(pub.status, 200);
  assert.equal(pub.body.sections[0].heading, 'Live');
  const prev = await request(app).get('/api/pages/home?draft=1').set(auth);
  assert.equal(prev.body.sections[0].heading, 'Draft');
});

test('pages: unknown page returns empty content; bad slug is rejected', async () => {
  stub(models.Page, 'findOne', () => q(null));
  const r = await request(app).get('/api/pages/careers');
  assert.deepEqual(r.body.sections, []);
  assert.equal((await request(app).get('/api/pages/BAD_slug!')).status, 400);
});

test('pages: editing requires admin login', async () => {
  assert.equal((await request(app).put('/api/pages/home/draft').send({ sections: [] })).status, 401);
  assert.equal((await request(app).post('/api/pages/home/publish')).status, 401);
  assert.equal((await request(app).get('/api/pages')).status, 401);
});

test('pages: draft is validated (links, duplicate keys, layouts)', async () => {
  const bad = async (sections) => (await request(app).put('/api/pages/home/draft').set(auth).send({ sections })).status;
  assert.equal(await bad([{ key: 'x', kind: 'custom', buttons: [{ label: 'Go', href: 'javascript:alert(1)' }] }]), 400);
  assert.equal(await bad([{ key: 'a', kind: 'custom' }, { key: 'a', kind: 'custom' }]), 400);
  assert.equal(await bad([{ key: 'a', kind: 'custom', layout: 'carousel' }]), 400);
  assert.equal(await bad([{ key: 'a', kind: 'custom', image: 'data:image/png;base64,xx' }]), 400);
});

test('pages: save draft then publish copies draft to published', async () => {
  let update;
  stub(models.Page, 'findOneAndUpdate', (f, u) => ((update = u), q({ slug: f.slug, draft: u.$set.draft })));
  const sections = [{ key: 'hero', kind: 'builtin', heading: 'Independent audits', extra: 'stripped' }, { key: 'custom-1', kind: 'custom', layout: 'cards', after: 'about', heading: 'New', items: [{ title: 'One', text: 'Text' }] }];
  const r = await request(app).put('/api/pages/home/draft').set(auth).send({ sections });
  assert.equal(r.status, 200);
  assert.equal(update.$set.draft.length, 2);
  assert.equal(update.$set.draft[0].extra, undefined);
  assert.equal(update.$set.updatedBy, 'a@b.com');

  const doc = { slug: 'home', draft: update.$set.draft, published: [], markModified() {}, async save() { return this; }, toObject() { return { slug: this.slug, draft: this.draft, published: this.published, publishedAt: this.publishedAt }; } };
  stub(models.Page, 'findOne', async () => doc);
  const p = await request(app).post('/api/pages/home/publish').set(auth);
  assert.equal(p.status, 200);
  assert.equal(p.body.published.length, 2);
  assert.ok(p.body.publishedAt);
});

test('uploads: a copy is kept in the database and served after the disk is wiped', async () => {
  const fs = require('fs');
  const path = require('path');
  const { UPLOAD_DIR } = require('../src/middleware');
  stub(models.Media, 'insertMany', async (docs) => docs);
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a5d20000000049454e44ae426082', 'hex');
  const up = await request(app).post('/api/media').set('Authorization', `Bearer ${token}`).attach('files', png, { filename: 'dot.png', contentType: 'image/png' });
  assert.equal(up.status, 201);
  const url = up.body[0].url;
  assert.match(url, /^\/uploads\//);
  fs.unlinkSync(path.join(UPLOAD_DIR, path.basename(url))); // simulate Render wiping the disk
  const r = await request(app).get(url);
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-type'], 'image/png');
  assert.ok(Buffer.compare(r.body, png) === 0);
});

test('uploads: private files (resumes) are never served publicly', async () => {
  const { savePrivate, readStored } = require('../src/utils/fileStore');
  const fs = require('fs');
  const tmp = require('os').tmpdir() + '/resume-test.pdf';
  fs.writeFileSync(tmp, '%PDF-1.4 test');
  await savePrivate({ path: tmp, filename: 'resume-test.pdf', mimetype: 'application/pdf', size: 13 });
  assert.equal((await request(app).get('/uploads/resume-test.pdf')).status, 404);
  assert.ok(await readStored('resume-test.pdf', { allowPrivate: true }));
});

test('uploads: Cloudinary is used when its keys are set', async () => {
  const { saveUpload, sign } = require('../src/utils/fileStore');
  const fs = require('fs');
  const tmp = require('os').tmpdir() + '/cloud-test.png';
  fs.writeFileSync(tmp, 'x');
  process.env.CLOUDINARY_URL = 'cloudinary://123:secretABC@democloud';
  const realFetch = global.fetch;
  let call;
  global.fetch = async (url, opts) => ((call = { url, body: opts.body }), { ok: true, json: async () => ({ secure_url: 'https://res.cloudinary.com/democloud/image/upload/v1/aspira/cloud-test.png', public_id: 'aspira/cloud-test' }) });
  try {
    const out = await saveUpload({ path: tmp, filename: 'cloud-test.png', mimetype: 'image/png', size: 1 });
    assert.equal(out.url, 'https://res.cloudinary.com/democloud/image/upload/v1/aspira/cloud-test.png');
    assert.equal(call.url, 'https://api.cloudinary.com/v1_1/democloud/image/upload');
    const ts = call.body.get('timestamp');
    assert.equal(call.body.get('signature'), sign({ folder: 'aspira', public_id: 'cloud-test', timestamp: ts }, 'secretABC'));
    assert.equal(call.body.get('api_key'), '123');
    assert.equal(fs.existsSync(tmp), false); // temp file removed
  } finally {
    global.fetch = realFetch;
    delete process.env.CLOUDINARY_URL;
  }
});


test('startup: the green audit guide is added once, and never brought back after that', async () => {
  const { ensureContent, Migration } = require('../src/seed/ensure-content');
  const done = new Set();
  Migration.findOne = (f) => q(done.has(f.key) ? { key: f.key } : null);
  Migration.create = async (d) => (done.add(d.key), d);
  const upserts = [];
  stub(models.Post, 'updateOne', async (f, u) => (upserts.push(f.slug), { upsertedCount: 1 }));
  await ensureContent();
  assert.deepEqual(upserts, ['what-is-a-green-audit']);
  await ensureContent(); // second start: nothing happens
  assert.equal(upserts.length, 1);
});
