const mongoose = require('mongoose');
const { Schema } = mongoose;

/* ---------------- Admin ---------------- */
const adminSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'editor'], default: 'admin' },
    lastLoginAt: Date,
  },
  { timestamps: true }
);

/* ---------------- Enquiry ---------------- */
const noteSchema = new Schema(
  { text: { type: String, required: true }, by: String, at: { type: Date, default: Date.now } },
  { _id: false }
);

const enquirySchema = new Schema(
  {
    type: { type: String, enum: ['general', 'service', 'quote', 'booking', 'consultation', 'certificate', 'complaint', 'chat', 'download'], default: 'general' },
    channel: { type: String, enum: ['form', 'chat', 'whatsapp'], default: 'form' }, // where the lead came from
    category: { type: String, trim: true, maxlength: 80 }, // service category, e.g. Sustainability / Food Safety
    segment: { type: String, trim: true, maxlength: 80 }, // e.g. College, School, Restaurant, Hotel
    location: { type: String, trim: true, maxlength: 120 },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, trim: true, lowercase: true, maxlength: 160, default: '' }, // optional for chat (Spira) leads
    phone: { type: String, trim: true, maxlength: 30 },
    organization: { type: String, trim: true, maxlength: 160 },
    city: { type: String, trim: true, maxlength: 80 },
    service: { type: String, trim: true, maxlength: 160 },
    serviceSlug: { type: String, trim: true, maxlength: 160 },
    message: { type: String, trim: true, maxlength: 4000 },
    sourcePage: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: ['new', 'contacted', 'in-progress', 'converted', 'closed', 'spam'], default: 'new' },
    notes: [noteSchema],
    ip: { type: String, select: false },
    userAgent: { type: String, select: false },
  },
  { timestamps: true }
);
enquirySchema.index({ createdAt: -1 });
enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ channel: 1, createdAt: -1 });
enquirySchema.index({ email: 1, createdAt: -1 });

/* ---------------- Service ---------------- */
const faqSchema = new Schema({ question: String, answer: String }, { _id: false });
const stepSchema = new Schema({ title: String, description: String }, { _id: false });
const standardSchema = new Schema({ name: String, description: String }, { _id: false });

const serviceSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: { type: String, trim: true, default: 'Audits' }, // e.g. Sustainability, Safety, Food
    parentSlug: { type: String, trim: true, default: '' }, // e.g. sub-audits of "safety-audits"
    icon: { type: String, default: 'ShieldCheck' }, // lucide icon name used by the frontend
    shortDescription: { type: String, trim: true, maxlength: 300 },
    audience: { type: String, trim: true, default: '' }, // who the service is for, e.g. "For schools, colleges & universities"
    ctaLabel: { type: String, trim: true, default: '' }, // main enquiry button, e.g. "Book a Green Audit for Your Institution"
    whatsappMessage: { type: String, trim: true, default: '' }, // pre-filled WhatsApp text on this service page
    formType: { type: String, enum: ['default', 'institution', 'restaurant'], default: 'default' },
    intro: { type: String, trim: true },
    purpose: { type: String, trim: true },
    benefits: [String],
    scope: [String],
    standards: [standardSchema],
    industries: [String],
    process: [stepSchema],
    // optional published fee table (e.g. hygiene rating audits) – { intro, columns[], rows[[...]], footnote, notes[] }
    fees: { type: Schema.Types.Mixed, default: undefined },
    copy: { type: Schema.Types.Mixed, default: undefined }, // page headings & short texts (Google Doc copy)
    whyChoose: [String],
    faqs: [faqSchema],
    image: { type: String, default: '' },
    gallery: [String], // extra photos shown on the service page
    brochure: { type: String, default: '' },
    seo: {
      title: { type: String, trim: true },
      description: { type: String, trim: true },
      keywords: { type: String, trim: true },
    },
    order: { type: Number, default: 100 },
    featured: { type: Boolean, default: false },
    status: { type: String, enum: ['published', 'draft'], default: 'draft' },
    adminNote: { type: String, trim: true, default: '' }, // internal, never sent publicly
  },
  { timestamps: true }
);
serviceSchema.index({ status: 1, order: 1 });

/* ---------------- Accreditation / affiliation ---------------- */
const accreditationSchema = new Schema(
  {
    title: { type: String, required: true, trim: true }, // e.g. NABCB Accredited Inspection Body
    body: { type: String, trim: true }, // e.g. National Accreditation Board for Certification Bodies
    shortName: { type: String, trim: true }, // NABCB
    registrationNo: { type: String, trim: true },
    standard: { type: String, trim: true },
    scope: { type: String, trim: true },
    validFrom: Date,
    validUntil: Date,
    description: { type: String, trim: true },
    logo: { type: String, default: '' },
    certificateFiles: [String],
    verifyUrl: { type: String, trim: true },
    order: { type: Number, default: 100 },
    published: { type: Boolean, default: false },
    adminNote: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

/* ---------------- Testimonial ---------------- */
const testimonialSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    designation: { type: String, trim: true },
    organization: { type: String, trim: true },
    quote: { type: String, trim: true, maxlength: 1500 },
    letter: { type: String, default: '' }, // scanned testimonial letter (image)
    rating: { type: Number, min: 1, max: 5 },
    photo: { type: String, default: '' },
    logo: { type: String, default: '' },
    videoUrl: { type: String, trim: true, default: '' }, // YouTube / Vimeo link or uploaded MP4
    serviceSlug: { type: String, trim: true },
    order: { type: Number, default: 100 },
    published: { type: Boolean, default: false },
  },
  { timestamps: true }
);

/* ---------------- Client logo ---------------- */
const clientSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    logo: { type: String, required: true },
    website: { type: String, trim: true },
    order: { type: Number, default: 100 },
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

/* ---------------- Issued certificate / inspection report (public status lookup) ---------------- */
const certificateSchema = new Schema(
  {
    certificateNo: { type: String, required: true, unique: true, trim: true, uppercase: true },
    organization: { type: String, required: true, trim: true },
    location: { type: String, trim: true },
    service: { type: String, trim: true },
    scope: { type: String, trim: true },
    rating: { type: String, trim: true }, // e.g. hygiene rating outcome
    issueDate: Date,
    expiryDate: Date,
    status: { type: String, enum: ['valid', 'suspended', 'withdrawn', 'expired'], default: 'valid' },
    file: { type: String, default: '' },
    publicFile: { type: Boolean, default: false },
  },
  { timestamps: true }
);

/* ---------------- Media library ---------------- */
const mediaSchema = new Schema(
  {
    url: { type: String, required: true },
    filename: String,
    originalName: String,
    mimeType: String,
    size: Number,
    alt: { type: String, trim: true, default: '' },
    folder: { type: String, default: 'general' },
    publicId: String, // Cloudinary id, when uploads go to Cloudinary
    resourceType: String,
  },
  { timestamps: true }
);

/* ---------------- Blog post ---------------- */
const postSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: { type: String, trim: true, default: 'General' },
    subtitle: { type: String, trim: true, maxlength: 300, default: '' }, // line shown under the title on the article page
    excerpt: { type: String, trim: true, maxlength: 400 },
    content: { type: String, default: '' }, // simple Markdown: ## headings, - lists, **bold**, [links](url)
    coverImage: { type: String, default: '' },
    author: { type: String, trim: true, default: 'Aspira Certifications Team' },
    tags: [String],
    serviceSlug: { type: String, trim: true, default: '' }, // related service for the CTA
    publishedAt: { type: Date },
    status: { type: String, enum: ['published', 'draft'], default: 'draft' },
    seo: { title: String, description: String },
    // 'insights' = long-form guide on /insights/<slug> (readers give their email to read past the preview)
    section: { type: String, enum: ['blog', 'insights'], default: 'blog' },
    series: { type: String, trim: true, maxlength: 120, default: '' }, // e.g. "Green audit guide · Part 1 of 2"
    gate: { type: Boolean, default: true }, // insights only: ask for an email to read the rest
    readMinutes: { type: Number }, // worked out from the text on save
  },
  { timestamps: true }
);
postSchema.index({ status: 1, publishedAt: -1 });
postSchema.index({ section: 1, status: 1, publishedAt: -1 });

/* ---------------- Case study (verified projects only) ---------------- */
const caseStudySchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    client: { type: String, trim: true }, // shown only with permission
    clientType: { type: String, trim: true }, // e.g. Engineering college, Restaurant
    location: { type: String, trim: true },
    serviceSlug: { type: String, trim: true },
    summary: { type: String, trim: true, maxlength: 400 },
    requirement: { type: String, default: '' },
    approach: { type: String, default: '' },
    findings: { type: String, default: '' },
    outcomes: [String],
    coverImage: { type: String, default: '' },
    gallery: [String],
    completedOn: Date,
    permissionConfirmed: { type: Boolean, default: false },
    status: { type: String, enum: ['published', 'draft'], default: 'draft' },
    order: { type: Number, default: 100 },
  },
  { timestamps: true }
);

/* ---------------- Downloadable resource ---------------- */
const resourceSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, maxlength: 600 },
    category: { type: String, trim: true, default: 'General' },
    file: { type: String, required: true },
    fileType: { type: String, trim: true, default: 'PDF' },
    fileSize: { type: String, trim: true },
    // checklist = downloadable; guide = view online only (watermarked). Empty = automatic (title/category says "checklist")
    docType: { type: String, enum: ['', 'checklist', 'guide'], default: '' },
    serviceSlug: { type: String, trim: true },
    downloads: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    order: { type: Number, default: 100 },
    published: { type: Boolean, default: false },
  },
  { timestamps: true }
);

/* ---------------- Site settings (single document) ---------------- */
const settingSchema = new Schema(
  {
    key: { type: String, default: 'site', unique: true },
    companyName: String,
    legalName: String,
    tagline: String,
    heroTitle: String,
    heroSubtitle: String,
    heroImage: String,
    heroVideo: String, // optional MP4 URL for the homepage hero background
    aboutImage: String,
    // Optional header photos for inner pages (services, industries, contact, blog, caseStudies, complaints)
    pageImages: { services: String, industries: String, contact: String, blog: String, caseStudies: String, complaints: String },
    aboutShort: String,
    aboutLong: String,
    vision: String,
    mission: String,
    values: [{ _id: false, title: String, description: String }],
    pillars: [{ _id: false, title: String, description: String }],
    differentiators: [{ _id: false, title: String, description: String }],
    industries: [{ _id: false, name: String, description: String, icon: String }],
    process: [{ _id: false, title: String, description: String }],
    stats: [{ _id: false, label: String, value: String }], // only real, verified figures
    contact: {
      address: String,
      phones: [String],
      emails: [String],
      whatsapp: String,
      mapEmbedUrl: String,
      hours: String,
      complaintsEmail: String,
      complaintsCcEmail: String,
    },
    social: { facebook: String, instagram: String, linkedin: String, twitter: String, youtube: String },
    logo: String,
    footerText: String,
    announcement: String,
    seo: { defaultTitle: String, titleTemplate: String, defaultDescription: String, ogImage: String },
  },
  { timestamps: true }
);

/* ---------- Careers ---------- */
const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    department: { type: String, trim: true, maxlength: 120 },
    location: { type: String, trim: true, maxlength: 160 },
    employmentType: { type: String, trim: true, maxlength: 60 }, // Full-time, Part-time, Contract, Internship
    experience: { type: String, trim: true, maxlength: 80 },
    summary: { type: String, trim: true, maxlength: 600 },
    description: { type: String, maxlength: 20000 }, // markdown
    requirements: [{ type: String, trim: true, maxlength: 300 }],
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    published: { type: Boolean, default: false },
    order: { type: Number, default: 100 },
  },
  { timestamps: true }
);

const applicationSchema = new mongoose.Schema(
  {
    reference: { type: String, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
    position: { type: String, trim: true, maxlength: 160 }, // job title snapshot, or "General application"
    experience: { type: String, trim: true, maxlength: 80 },
    location: { type: String, trim: true, maxlength: 120 },
    qualification: { type: String, trim: true, maxlength: 160 },
    linkedin: { type: String, trim: true, maxlength: 300 },
    message: { type: String, trim: true, maxlength: 3000 },
    resume: {
      file: String, // stored name inside the PRIVATE resumes folder (never served publicly)
      originalName: String,
      size: Number,
      mime: String,
    },
    status: { type: String, enum: ['new', 'reviewing', 'shortlisted', 'rejected', 'hired'], default: 'new', index: true },
    notes: [{ text: String, by: String, at: { type: Date, default: Date.now } }],
    consent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

/* ---------- Policies ---------- */
const policySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    summary: { type: String, trim: true, maxlength: 400 },
    content: { type: String, maxlength: 60000 }, // markdown
    file: String, // optional PDF of the signed/approved policy
    effectiveDate: Date,
    version: { type: String, trim: true, maxlength: 40 },
    published: { type: Boolean, default: false },
    order: { type: Number, default: 100 },
    adminNote: String,
  },
  { timestamps: true }
);

/* ---------- Gallery ---------- */
const galleryItemSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, maxlength: 160 },
    caption: { type: String, trim: true, maxlength: 400 },
    image: { type: String, required: true },
    category: { type: String, trim: true, maxlength: 60 },
    takenAt: Date,
    published: { type: Boolean, default: true },
    order: { type: Number, default: 100 },
  },
  { timestamps: true }
);

/* ---------------- Page content (admin-editable CMS) ----------------
 * One document per website page. `draft` is what admins edit; `published` is what visitors see.
 * Each section: { key, kind: 'builtin'|'custom', hidden, layout, after, eyebrow, heading, intro, body,
 *                 image, imageAlt, buttons: [{label, href}], items: [{title, text, image, href}] }
 */
const pageSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
    draft: { type: [Schema.Types.Mixed], default: [] },
    published: { type: [Schema.Types.Mixed], default: [] },
    draftUpdatedAt: Date,
    publishedAt: Date,
    updatedBy: { type: String, trim: true },
    publishedBy: { type: String, trim: true },
  },
  { timestamps: true, minimize: false }
);

module.exports = {
  Page: mongoose.models.Page || mongoose.model('Page', pageSchema),
  Job: mongoose.models.Job || mongoose.model('Job', jobSchema),
  Application: mongoose.models.Application || mongoose.model('Application', applicationSchema),
  Policy: mongoose.models.Policy || mongoose.model('Policy', policySchema),
  GalleryItem: mongoose.models.GalleryItem || mongoose.model('GalleryItem', galleryItemSchema),
  Admin: mongoose.models.Admin || mongoose.model('Admin', adminSchema),
  Enquiry: mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema),
  Service: mongoose.models.Service || mongoose.model('Service', serviceSchema),
  Accreditation: mongoose.models.Accreditation || mongoose.model('Accreditation', accreditationSchema),
  Testimonial: mongoose.models.Testimonial || mongoose.model('Testimonial', testimonialSchema),
  Client: mongoose.models.Client || mongoose.model('Client', clientSchema),
  Certificate: mongoose.models.Certificate || mongoose.model('Certificate', certificateSchema),
  Media: mongoose.models.Media || mongoose.model('Media', mediaSchema),
  Post: mongoose.models.Post || mongoose.model('Post', postSchema),
  CaseStudy: mongoose.models.CaseStudy || mongoose.model('CaseStudy', caseStudySchema),
  Resource: mongoose.models.Resource || mongoose.model('Resource', resourceSchema),
  Setting: mongoose.models.Setting || mongoose.model('Setting', settingSchema),
};
