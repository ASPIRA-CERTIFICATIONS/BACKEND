/**
 * Seed content for Aspira Certifications.
 *
 * SOURCE: every service description, standard, scope item and benefit below was taken from
 * Aspira's own live website (aspiracertifications.com, reviewed Nov 2026). Nothing has been
 * added that the existing site does not state.
 *
 * - Audit "process" steps are a generic outline because the existing pages do not publish a
 *   step-by-step procedure. They are flagged with adminNote so the team can confirm/edit them.
 * - FAQs are written only from facts already stated on the existing pages.
 * - Accreditation scope is shown exactly as stated: NABCB IB 159 covers green audits for
 *   educational institutions (IAF Scope 28). It is NOT presented as covering other services.
 * - WSO and IGBC claims appear on the current site without certificate numbers, so they are
 *   seeded as UNPUBLISHED for the team to verify before going live.
 * - No testimonials, client logos or statistics are seeded: none are verifiable from the site.
 */

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&q=70`;

const NABCB_NOTE =
  'Aspira Certifications Private Limited is accredited by NABCB as an Inspection Body (Reg. No. IB 159) for green audits for educational institutions (IAF Scope 28).';

const GENERIC_PROCESS = [
  { title: 'Enquiry & scoping', description: 'Share your requirements. We confirm the audit scope, sites, applicable standards and timelines.' },
  { title: 'Proposal & planning', description: 'You receive a clear proposal. Once accepted, we schedule the audit and share a document checklist.' },
  { title: 'Document review', description: 'Our auditors review your records, policies and previous reports ahead of the site visit.' },
  { title: 'On-site inspection', description: 'Independent, impartial assessment of your facilities, systems and practices against the agreed criteria.' },
  { title: 'Report & recommendations', description: 'A clear, accurate report with findings and practical, improvement-focused recommendations.' },
  { title: 'Follow-up', description: 'Guidance on closing gaps and, where applicable, a follow-up inspection.' },
];

const GREEN_PROCESS = [
  { title: 'Submit an enquiry', description: 'Your school, college or university submits an enquiry through our website, phone or WhatsApp.' },
  { title: 'Institution details collected', description: 'Our team collects your campus details – size, buildings, facilities and the areas to be audited.' },
  { title: 'Audit scheduled', description: 'We agree a convenient audit date with your institution and share the document checklist.' },
  { title: 'On-campus visit', description: 'Our auditors visit your campus in person to carry out the inspection.' },
  { title: 'Inspection', description: 'Water use, electricity consumption, waste management, solar/renewable energy, green cover and environmental practices are inspected.' },
  { title: 'Audit report', description: 'A detailed green audit report is prepared with findings and practical recommendations – supporting your NAAC documentation.' },
  { title: 'Audit outcome / certificate', description: 'Where the applicable standards are met, the audit outcome and certificate are issued to your institution.' },
];

const HYGIENE_PROCESS = [
  { title: 'Apply for the audit', description: 'Your restaurant, hotel, canteen or food business applies through our website, phone or WhatsApp.' },
  { title: 'Auditor visits your outlet', description: 'An Aspira auditor visits your premises on the scheduled date.' },
  { title: 'Kitchen & practices inspected', description: 'Kitchen cleanliness, food storage and handling, pest control, sanitation and drinking-water hygiene are inspected.' },
  { title: 'Assessment', description: 'Your outlet is assessed against the applicable FSSAI Hygiene Rating requirements and checklist.' },
  { title: 'Report & rating outcome', description: 'You receive the audit report and the applicable hygiene rating process is completed.' },
];

const PROCESS_NOTE = 'Process steps are a generic outline (the old site did not publish one). Please confirm against Aspira\'s documented procedure.';

const WHY_ASPIRA = [
  'Independent, impartial audits carried out by experienced professionals',
  'Assessments aligned with national and global standards',
  'Tailored audits focused on practical, measurable improvement',
  'Clear, accurate inspection reports you can act on',
  'Client information handled with strict confidentiality',
];

/* Hygiene rating audit fee structure – copied word for word from aspiracertifications.com/hygiene-rating-audits */
const HYGIENE_FEES = {
  title: 'Fee structure',
  intro:
    'Aspira Certifications Private Limited (HRAA) is committed to maintaining a fair, transparent, and non-discriminatory fee structure for all Food Business Operators (FBOs) seeking Hygiene Rating audits. Our pricing is based on the number of food handlers present in the establishment, ensuring that audit effort and resources are aligned with the scale of operations.',
  columns: ['Food Business Type (Food Handlers)', 'Criteria (Man-Days)', 'Audit Fee (INR)'],
  rows: [
    ['1 – 50', '0.5 Man-Day', '4,000'],
    ['51 – 100', '1.0 Man-Day', '8,000'],
    ['100+', '1.5 Man-Days', '12,000'],
  ],
  footnote: '(*Taxes as applicable under prevailing law)',
  notes: [
    'The term “Food Handlers” includes all individuals involved in food operations, such as managers, chefs, assistant chefs, waiters, cleaners, and support staff.',
    'In cases where the Hygiene Rating audit outcome is unsatisfactory, a re-audit may be conducted only after a minimum of three months from the previous audit date.',
    'Payment Terms: 100% advance payment is mandatory. GST is applicable as per law.',
    'Additional Costs: Auditor travel, boarding, and lodging expenses will be billed separately on actuals.',
  ],
};

const SAFETY_INDUSTRIES = ['Industrial operations', 'Commercial facilities', 'Infrastructure projects', 'Construction companies', 'Logistics & storage operations'];

const services = [
  /* ---------------- Green Audits ---------------- */
  {
    title: 'Green Audits',
    slug: 'green-audits',
    gallery: [img('photo-1583373834259-46cc92173cb7'), img('photo-1611284446314-60a58ac0deb9'), img('photo-1696273877223-23b990455f63'), img('photo-1613665813446-82a78c468a1d')],
    image: img('photo-1772418028359-823f2eb333d4'),
    category: 'Sustainability',
    icon: 'Leaf',
    order: 1,
    featured: true,
    status: 'published',
    audience: 'For schools, colleges, universities and all educational institutions',
    ctaLabel: 'Book a Green Audit for Your Institution',
    formType: 'institution',
    whatsappMessage: 'Hello Aspira, I would like to book a Green Audit for our educational institution. Please share the details.',
    shortDescription:
      'NABCB-accredited green audits for schools, colleges and universities — independent campus sustainability assessments that support NAAC and ranking documentation.',
    intro:
      'Aspira\'s green audits are designed exclusively for educational institutions — schools, colleges, universities and other campuses. Our auditors inspect campus operations and infrastructure to help your institution become eco-friendly, energy-efficient and NAAC accreditation-ready.\n\n' +
      NABCB_NOTE +
      ' The scope of accreditation covers in-service green audits of educational institutions against the National Building Code of India 2016, Part 11 (Approach to Sustainability), as per NAAC advisory.',
    purpose:
      'Under NAAC Criterion 7, metric 7.1.6 asks institutions to show that quality audits on environment and energy are regularly undertaken — through green or environment audits, energy audits, clean and green campus recognitions and beyond-campus activities — supported by the audit reports and a certificate from the auditing agency. An independent, accredited green audit gives your institution credible evidence for this metric and a clear plan to reduce energy, water and waste on campus.',
    scope: [
      'Water usage – consumption, conservation, rainwater harvesting and recharge',
      'Electricity consumption – energy use, efficiency and savings',
      'Solar & renewable energy – solar installations and clean-energy adoption',
      'Waste management – segregation, recycling and safe disposal',
      'Tree plantation & green cover – campus greenery and biodiversity',
      'Environmental practices – eco-friendly policies, awareness and compliance',
      'Air quality – indoor and outdoor air monitoring',
      'Campus hygiene – sanitation and cleanliness',
    ],
    standards: [
      { name: 'NABCB accreditation – IAF Scope 28', description: 'Accredited Inspection Body (Reg. No. IB 159) for green audits for educational institutions.' },
      { name: 'National Building Code (NBC) Part 11', description: 'Approach to sustainability.' },
      { name: 'NAAC criteria', description: 'Audits support the environmental criteria considered in NAAC accreditation.' },
      { name: 'NBA, NIRF, QS Sustainability, THE Impact, UI GreenMetric', description: 'Audit outcomes support institutional performance in these frameworks.' },
    ],
    benefits: [
      'Shows your institution is environmentally friendly',
      'Reduced energy, water and waste use',
      'Stronger green campus initiatives',
      'Support for regulatory and sustainability compliance',
      'Better positioning in accreditation and ranking frameworks (NAAC, NBA, NIRF and others)',
      'Recognised credibility through NABCB accreditation',
      'Clear, accurate inspection reports',
    ],
    process: GREEN_PROCESS,
    industries: ['Schools', 'Arts & science colleges', 'Engineering & technology colleges', 'Medical, nursing & allied health colleges', 'Management & professional institutes', 'Universities & deemed universities', 'Polytechnics & other educational institutions'],
    whyChoose: ['NABCB-accredited Inspection Body for green audits of educational institutions (Reg. No. IB 159)', ...WHY_ASPIRA],
    faqs: [
      { question: 'Who are your green audits for?', answer: 'Our green audits are designed for educational institutions — schools, colleges, universities and other educational campuses.' },
      { question: 'Which NAAC metric does a green audit relate to?', answer: 'NAAC metric 7.1.6 (Criterion 7) asks whether quality audits on environment and energy are regularly undertaken, confirmed through green/environment audits, energy audits, clean and green campus recognitions and beyond-campus activities. Institutions typically submit the audit reports and the certificate from the auditing agency as evidence.' },
      { question: 'Is Aspira accredited for green audits?', answer: 'Yes. Aspira Certifications Private Limited is accredited by the National Accreditation Board for Certification Bodies (NABCB) as an Inspection Body, Reg. No. IB 159, for green audits for educational institutions (IAF Scope 28).' },
      { question: 'What areas does a green audit cover?', answer: 'Overall sustainability, environmental compliance, energy, waste management, soil and water quality, air quality and campus hygiene.' },
      { question: 'Does a green audit help with NAAC?', answer: 'Yes. The audit supports NAAC criteria and also helps with frameworks such as NBA, NIRF, QS Sustainability, THE Impact and UI GreenMetric.' },
    ],
    seo: {
      title: 'Green Audit for Colleges & Universities | NABCB Accredited | Aspira',
      description:
        'NABCB-accredited green audits (Reg. No. IB 159) for colleges, universities and schools. Energy, waste, water, air and hygiene audits that support NAAC readiness.',
      keywords: 'green audit, green audit for colleges, NAAC green audit, environment audit, NABCB inspection body',
    },
    adminNote: '',
  },

  /* ---------------- Hygiene Rating Audits ---------------- */
  {
    title: 'Hygiene Rating Audits',
    slug: 'hygiene-rating-audits',
    gallery: [img('photo-1771574207826-02f0d845e3a7'), img('photo-1789566164611-ade8ff181baf'), img('photo-1589109807644-924edf14ee09'), img('photo-1517248135467-4c7edcad34c4')],
    image: img('photo-1622021142947-da7dedc7c39a'),
    category: 'Food Safety',
    icon: 'UtensilsCrossed',
    order: 2,
    featured: true,
    status: 'published',
    audience: 'For restaurants, hotels, canteens and food businesses',
    ctaLabel: 'Get Your Restaurant Audited',
    formType: 'restaurant',
    whatsappMessage: 'Hello Aspira, I would like a Hygiene Rating Audit for my restaurant / food business. Please share the details and fees.',
    shortDescription:
      'Independent hygiene rating audits for restaurants, hotels, canteens and food businesses under the FSSAI Hygiene Rating Scheme — build customer confidence with a visible rating.',
    intro:
      'Aspira provides independent and impartial hygiene rating audits for restaurants, hotels, canteens and other food businesses under the FSSAI Hygiene Rating Scheme. Our auditors check kitchen cleanliness, food storage and handling practices, pest control, sanitation and drinking-water hygiene to evaluate whether your outlet follows food safety standards. We work with food businesses of every size, from small eateries and canteens to large restaurants and hotel kitchens.\n\n' +
      'Under the scheme, an FSSAI-recognised third-party audit agency assesses your outlet against a hygiene checklist and the outlet is rated on a scale of 1 to 5 (shown as smileys), where 5 indicates excellent compliance. The hygiene rating certificate is displayed prominently at your premises so customers can see your standards before they order.',
    purpose:
      'Diners increasingly choose where to eat based on visible hygiene. A hygiene rating audit shows exactly where your kitchen, storage, staff hygiene and cleaning practices stand, gives your team a clear improvement checklist, and lets you display a rating that builds customer confidence — in the restaurant and on food-delivery platforms.',
    scope: [
      'Kitchen cleanliness – food preparation areas, equipment and surfaces',
      'Food storage – raw and cooked food storage, temperature and segregation',
      'Food handling practices – preparation, cooking and serving',
      'Pest control – prevention measures and pest-control records',
      'Sanitation – cleaning schedules, washing facilities and waste disposal',
      'Drinking water hygiene – safe water for drinking and food preparation',
      'Food safety standards – compliance with FSSAI hygiene rating requirements',
      'Infrastructure compliance – premises, ventilation, lighting and drainage',
    ],
    standards: [
      { name: 'FSSAI Hygiene Rating Scheme', description: '' },
      { name: 'Schedule 4, FSS (Licensing & Registration of Food Businesses) Regulations', description: 'General hygienic and sanitary practices to be followed by food business operators.' },
      { name: 'Auditor competence', description: 'Auditors trained and qualified as per FSSAI & QCI guidelines.' },
    ],
    benefits: [
      'Builds consumer trust through transparent hygiene practices',
      'Strengthens brand reputation and attracts customers',
      'Demonstrates compliance during FSSAI inspections',
      'Improves visibility on Swiggy, Zomato and other delivery platforms',
    ],
    industries: ['Restaurants', 'Hotels & resort kitchens', 'Canteens (college, office & industrial)', 'Cafes & coffee shops', 'Quick-service & food outlets', 'Cloud kitchens', 'Bakeries & sweet shops', 'Catering services', 'Food courts & cafeterias'],
    process: HYGIENE_PROCESS,
    whyChoose: WHY_ASPIRA,
    faqs: [
      { question: 'Which food businesses can get a hygiene rating audit?', answer: 'Restaurants, hotels, canteens, cafes, food outlets, cloud kitchens, bakeries, sweet shops, caterers and food courts — of every size.' },
      { question: 'What does the auditor check?', answer: 'Kitchen cleanliness, food storage and food handling practices, pest control, sanitation and drinking-water hygiene, assessed against the applicable FSSAI hygiene rating requirements.' },
      { question: 'How is the hygiene rating shown?', answer: 'Outlets are rated on a scale of 1 to 5, shown as smileys, where 5 indicates excellent compliance. The certificate is displayed prominently in the customer-facing area of your premises.' },
      { question: 'What do we need before the audit?', answer: 'Your food business should be licensed or registered with FSSAI. It helps to carry out a self-assessment against the hygiene rating checklist and fix gaps before the audit.' },
      {
        question: 'How much does a hygiene rating audit cost?',
        answer:
          'Fees depend on the number of food handlers (managers, chefs, assistant chefs, waiters, cleaners and support staff): 1–50 handlers – ₹4,000 (0.5 man-day); 51–100 – ₹8,000 (1 man-day); above 100 – ₹12,000 (1.5 man-days). Taxes are extra. Travel, boarding and lodging are billed at actuals.',
      },
      { question: 'What are the payment terms?', answer: '100% advance payment, with GST applicable as per law.' },
      { question: 'Can we be re-audited if the result is unsatisfactory?', answer: 'Yes. A re-audit can be scheduled after a minimum of three months from the previous audit.' },
      { question: 'How do I appeal a hygiene rating decision?', answer: 'Appeals can be submitted in writing or online and receive a unique reference number. See our Complaints & Appeals page for the full escalation process.' },
    ],
    seo: {
      title: 'FSSAI Hygiene Rating Audit for Restaurants & Food Businesses | Aspira',
      description:
        'Independent FSSAI hygiene rating audits for restaurants, hotels, bakeries, caterers and cloud kitchens. Transparent fees based on number of food handlers.',
      keywords: 'hygiene rating audit, FSSAI hygiene rating, restaurant hygiene audit, food safety audit Chennai',
    },
    fees: HYGIENE_FEES,
    adminNote: 'Fees are copied from the old site – please confirm they are current.',
  },

  /* ---------------- Safety Audits (parent) ---------------- */
  {
    title: 'Safety Audits',
    slug: 'safety-audits',
    audience: 'For builders, factories, offices, hotels, warehouses and institutions',
    gallery: [img('photo-1774599730788-a74cd9253b56'), img('photo-1748027869634-fc2e545cfb0c'), img('photo-1712640379137-6d2532f887a7'), img('photo-1697163253622-91902b24a271')],
    ctaLabel: 'Book a Safety Audit',
    whatsappMessage: 'Hello Aspira, I would like to enquire about Safety Audit. Please share the details.',
    image: img('photo-1742112125567-3e8967bad60f'),
    category: 'Safety',
    icon: 'ShieldCheck',
    order: 3,
    featured: true,
    status: 'published',
    shortDescription:
      'Third-party workplace, construction, fire, electrical and warehouse safety audits that strengthen safety culture and reduce operational risk.',
    intro:
      'Aspira\'s safety audits take a systematic approach that combines compliance, behaviour and risk elements, and end with practical, improvement-focused recommendations. We audit industrial, commercial and infrastructure operations, from single sites to multi-site organisations.',
    purpose:
      'Independent safety audits identify hazards before they cause harm, verify compliance with legal and industry requirements and help build a stronger safety culture.',
    scope: [
      'Workplace safety – working conditions, ergonomics, machine safety, chemical storage',
      'Construction safety – scaffolding, fall protection, PPE, equipment, contractor management',
      'Electrical safety – installations, wiring, load balancing, earthing and grounding',
      'Fire safety – detection, exits, suppression, evacuation planning, fire load',
      'Warehouse safety – racking, material handling, MHE & forklifts, traffic routes',
    ],
    standards: [
      { name: 'Legal and industry requirements', description: 'Statutory fire safety requirements, national electrical standards and applicable occupational safety requirements.' },
      { name: 'Globally recognised safety principles', description: 'Assessments aligned with global safety expectations, ESG frameworks and governance needs.' },
    ],
    benefits: [
      'Stronger safety culture and lower incident rates',
      'Fewer operational risks and accidents',
      'Reduced fire vulnerabilities and prevention of electrical hazards',
      'Safer workflows and uninterrupted operations',
      'Consistency across single-site and multi-site operations',
      'Alignment with global safety expectations, ESG frameworks and governance needs',
    ],
    industries: SAFETY_INDUSTRIES,
    process: GENERIC_PROCESS,
    whyChoose: WHY_ASPIRA,
    faqs: [
      { question: 'What types of safety audits do you offer?', answer: 'Workplace, construction, electrical, fire and warehouse safety audits.' },
      { question: 'Can you audit multiple sites?', answer: 'Yes. Our audits are designed to give consistent results across single-site and multi-site operations.' },
      { question: 'What do we receive after the audit?', answer: 'A clear report with findings and practical, improvement-focused recommendations.' },
    ],
    seo: {
      title: 'Third-Party Safety Audits – Workplace, Fire, Electrical, Construction | Aspira',
      description:
        'Independent safety audits for workplaces, construction sites, warehouses, electrical systems and fire safety. Practical recommendations to reduce risk.',
      keywords: 'safety audit, third party safety audit, workplace safety audit, fire safety audit, electrical safety audit',
    },
    adminNote: PROCESS_NOTE + ' The old site states safety audits are "WSO-accredited" – see the unpublished WSO entry under Accreditations.',
  },
  {
    title: 'Workplace Safety Audits',
    slug: 'workplace-safety-audits',
    audience: 'For factories, offices and commercial workplaces',
    gallery: [img('photo-1747999461210-a56f72294428'), img('photo-1748027869634-fc2e545cfb0c'), img('photo-1646082276009-bb35409086ed')],
    ctaLabel: 'Book a Workplace Safety Audit',
    whatsappMessage: 'Hello Aspira, I would like to enquire about Workplace Safety Audit. Please share the details.',
    image: img('photo-1598299803204-b73796f43289'),
    category: 'Safety',
    parentSlug: 'safety-audits',
    icon: 'HardHat',
    order: 4,
    status: 'published',
    shortDescription: 'Assess working conditions, ergonomics, machine safety, chemical storage, hazard identification and emergency response.',
    intro:
      'Our workplace safety audits examine how safely your people work every day — from working conditions and ergonomics to machine safety, chemical storage and the way hazards are identified and controlled.',
    purpose: 'To identify workplace hazards, verify that occupational health and safety (OHS) processes are working, and help build a stronger safety culture.',
    scope: ['Working conditions', 'Ergonomics', 'Machine safety', 'Chemical storage', 'Hazard identification practices', 'Emergency response systems', 'OHS processes'],
    standards: [{ name: 'Legal and industry OHS requirements', description: 'Assessment aligned with applicable occupational health and safety requirements and globally recognised safety principles.' }],
    benefits: ['Stronger safety culture', 'Lower incident rates', 'Fewer operational risks', 'Safer workflows and uninterrupted operations'],
    industries: ['Industrial operations', 'Commercial facilities', 'Offices & workplaces'],
    process: GENERIC_PROCESS,
    whyChoose: WHY_ASPIRA,
    faqs: [{ question: 'What does a workplace safety audit cover?', answer: 'Working conditions, ergonomics, machine safety, chemical storage, hazard identification, emergency response systems and OHS processes.' }],
    seo: { title: 'Workplace Safety Audit | Aspira Certifications', description: 'Independent workplace safety audits covering ergonomics, machine safety, chemical storage, hazard identification and emergency response.' },
    adminNote: PROCESS_NOTE,
  },
  {
    title: 'Construction Safety Audits',
    slug: 'construction-safety-audits',
    audience: 'For builders, contractors and construction companies',
    gallery: [img('photo-1737874960921-d1205a4f55da'), img('photo-1774599730788-a74cd9253b56'), img('photo-1742112125567-3e8967bad60f')],
    ctaLabel: 'Book a Construction Safety Audit',
    whatsappMessage: 'Hello Aspira, I would like to enquire about Construction Safety Audit. Please share the details.',
    image: img('photo-1659353586512-bcc4c7182d01'),
    category: 'Safety',
    parentSlug: 'safety-audits',
    icon: 'Construction',
    order: 5,
    status: 'published',
    shortDescription: 'For builders, contractors and construction companies – audits of workers’ safety, scaffolding, helmets and PPE, safety equipment and site electrical safety.',
    intro: 'Our construction safety audits are compliance-driven audits for project sites, designed to reduce accidents and keep your site ready for inspection.',
    purpose: 'To reduce accidents, improve site readiness and support regulatory compliance on construction projects.',
    scope: ['Workers’ safety practices on site', 'Scaffolding integrity', 'Helmets and personal protective equipment (PPE)', 'Safety equipment and fall-protection systems', 'Site electrical safety', 'Equipment safety', 'Contractor management'],
    standards: [{ name: 'Legal and industry requirements', description: 'Assessment against applicable construction safety requirements.' }],
    benefits: ['Fewer accidents on site', 'Improved site readiness', 'Regulatory compliance'],
    industries: ['Builders & real estate developers', 'Contractors & sub-contractors', 'Construction companies', 'Infrastructure projects'],
    process: GENERIC_PROCESS,
    whyChoose: WHY_ASPIRA,
    faqs: [{ question: 'What do you check on a construction site?', answer: 'Scaffolding integrity, fall-protection systems, PPE use, equipment safety and contractor management.' }],
    seo: { title: 'Construction Site Safety Audit | Aspira Certifications', description: 'Compliance-driven construction safety audits: scaffolding, fall protection, PPE, equipment safety and contractor management.' },
    adminNote: PROCESS_NOTE,
  },
  {
    title: 'Electrical Safety Audits',
    slug: 'electrical-safety-audits',
    audience: 'For factories, industries and commercial buildings',
    gallery: [img('photo-1780034766312-73825064806c'), img('photo-1780444745115-a58369e913ee'), img('photo-1604177420682-0c840feb01de')],
    ctaLabel: 'Book an Electrical Safety Audit',
    whatsappMessage: 'Hello Aspira, I would like to enquire about Electrical Safety Audit. Please share the details.',
    image: img('photo-1758101755915-462eddc23f57'),
    category: 'Safety',
    parentSlug: 'safety-audits',
    icon: 'Zap',
    order: 6,
    status: 'published',
    shortDescription: 'Electrical safety checks for buildings, factories and commercial establishments – installations, wiring, load balancing, earthing and shock prevention.',
    intro: 'Our electrical safety audits keep your electrical systems safe and compliant by examining installations, wiring, loads, earthing and shock-prevention controls.',
    purpose: 'To prevent electrical hazards and confirm adherence to national electrical standards.',
    scope: ['Electrical installations', 'Wiring systems', 'Load balancing', 'Earthing and grounding', 'Shock-prevention controls'],
    standards: [{ name: 'National electrical standards', description: 'Adherence to applicable national electrical safety standards.' }],
    benefits: ['Prevention of electrical hazards', 'Compliance with national electrical standards', 'Safer, uninterrupted operations'],
    industries: ['Factories & manufacturing units', 'Industries', 'Commercial buildings & establishments', 'Offices & institutional buildings'],
    process: GENERIC_PROCESS,
    whyChoose: WHY_ASPIRA,
    faqs: [{ question: 'What is covered in an electrical safety audit?', answer: 'Electrical installations, wiring systems, load balancing, earthing and grounding, and shock-prevention controls.' }],
    seo: { title: 'Electrical Safety Audit | Aspira Certifications', description: 'Electrical safety audits covering installations, wiring, load balancing, earthing and shock prevention to national standards.' },
    adminNote: PROCESS_NOTE,
  },
  {
    title: 'Fire Safety Audits',
    slug: 'fire-safety-audits',
    audience: 'For offices, hotels, industries and institutions',
    gallery: [img('photo-1712640379137-6d2532f887a7'), img('photo-1625958936686-a9343dc35b5b'), img('photo-1748027869634-fc2e545cfb0c')],
    ctaLabel: 'Book a Fire Safety Audit',
    whatsappMessage: 'Hello Aspira, I would like to enquire about Fire Safety Audit. Please share the details.',
    image: img('photo-1595306394931-b35768661692'),
    category: 'Safety',
    parentSlug: 'safety-audits',
    icon: 'Flame',
    order: 7,
    status: 'published',
    shortDescription: 'Checks of fire extinguishers, emergency exits, fire alarms and evacuation systems for offices, hotels, industries and institutions.',
    intro: 'Our fire safety audits assess your overall fire-risk preparedness, from detection and suppression systems to emergency exits and evacuation planning.',
    purpose: 'To reduce fire vulnerabilities and confirm compliance with statutory fire safety requirements.',
    scope: ['Fire extinguishers – type, placement and maintenance', 'Emergency exits and escape routes', 'Fire alarms and detection systems', 'Suppression equipment', 'Evacuation systems and planning', 'Fire load calculations', 'Overall fire-risk preparedness'],
    standards: [{ name: 'Statutory fire safety requirements', description: 'Compliance with applicable statutory fire safety requirements.' }],
    benefits: ['Fewer fire vulnerabilities', 'Statutory compliance', 'Better emergency preparedness'],
    industries: ['Offices & commercial buildings', 'Hotels', 'Industries & factories', 'Educational & other institutions', 'Warehouses'],
    process: GENERIC_PROCESS,
    whyChoose: WHY_ASPIRA,
    faqs: [{ question: 'What does a fire safety audit include?', answer: 'Fire detection systems, emergency exits, suppression equipment, evacuation planning, fire load calculations and overall fire-risk preparedness.' }],
    seo: { title: 'Fire Safety Audit | Aspira Certifications', description: 'Fire safety audits covering detection, exits, suppression, evacuation planning and fire load for statutory compliance.' },
    adminNote: PROCESS_NOTE,
  },
  {
    title: 'Warehouse Safety Audits',
    slug: 'warehouse-safety-audits',
    audience: 'For warehouses, logistics and storage operations',
    gallery: [img('photo-1697163253622-91902b24a271'), img('photo-1532635042-a6f6ad4745f9'), img('photo-1689942010216-dc412bb1e7a9')],
    ctaLabel: 'Book a Warehouse Safety Audit',
    whatsappMessage: 'Hello Aspira, I would like to enquire about Warehouse Safety Audit. Please share the details.',
    image: img('photo-1689942010216-dc412bb1e7a9'),
    category: 'Safety',
    parentSlug: 'safety-audits',
    icon: 'Warehouse',
    order: 8,
    status: 'published',
    shortDescription: 'Audit racking, material handling, MHE and forklift operations, traffic routes, fire safety and warehouse layout.',
    intro: 'Our warehouse safety audits look at the systems and practices that keep storage and logistics operations safe, from racking and forklifts to traffic routes and layout.',
    purpose: 'To reduce accidents and keep warehouse operations running safely and without interruption.',
    scope: ['Racking systems', 'Material handling practices', 'Material handling equipment (MHE) and forklift operations', 'Traffic routes', 'Fire safety', 'Warehouse layout'],
    standards: [{ name: 'Legal and industry requirements', description: 'Assessment against applicable warehouse and material-handling safety requirements.' }],
    benefits: ['Fewer accidents', 'Safer material handling', 'Uninterrupted operations'],
    industries: ['Warehouses', 'Logistics & storage operations', 'Distribution centres'],
    process: GENERIC_PROCESS,
    whyChoose: WHY_ASPIRA,
    faqs: [{ question: 'What do you check in a warehouse safety audit?', answer: 'Racking systems, material handling practices, MHE and forklift operations, traffic routes, fire safety and layout.' }],
    seo: { title: 'Warehouse Safety Audit | Aspira Certifications', description: 'Warehouse safety audits covering racking, forklifts and MHE, traffic routes, fire safety and layout.' },
    adminNote: PROCESS_NOTE,
  },

  /* ---------------- Energy Audits ---------------- */
  {
    title: 'Energy Audits',
    slug: 'energy-audits',
    audience: 'For industries, colleges and commercial buildings',
    gallery: [img('photo-1613665813446-82a78c468a1d'), img('photo-1604177420682-0c840feb01de'), img('photo-1780444745115-a58369e913ee')],
    ctaLabel: 'Book an Energy Audit',
    whatsappMessage: 'Hello Aspira, I would like to enquire about Energy Audit. Please share the details.',
    image: img('photo-1509391366360-2e959784a276'),
    category: 'Sustainability',
    icon: 'Gauge',
    order: 9,
    featured: true,
    status: 'published',
    shortDescription: 'Analyse electricity and energy consumption and get practical recommendations to reduce wastage – for industries, colleges and commercial buildings. Aligned with BEE guidelines and ISO 50001:2018.',
    intro:
      'Aspira\'s independent energy audits are aligned with Bureau of Energy Efficiency (BEE) guidelines and ISO 50001:2018. A structured, evidence-based approach uncovers hidden consumption patterns, benchmarks performance and documents accountability.',
    purpose: 'To identify wastage, reduce unnecessary expenditure and set performance baselines for continuous improvement.',
    scope: [
      'Energy use – electricity, fuel, HVAC, lighting and equipment performance',
      'Efficiency – systems, processes and operational changes',
      'Renewables – solar, wind and other clean energy options',
      'Monitoring – metrics, KPIs and continuous tracking practices',
    ],
    standards: [
      { name: 'Bureau of Energy Efficiency (BEE) guidelines', description: '' },
      { name: 'ISO 50001:2018', description: 'Energy management systems.' },
    ],
    benefits: [
      'Cost savings – identify wastage and reduce unnecessary expenditure',
      'Regulatory alignment with BEE and ISO 50001 requirements',
      'Lower carbon emissions and support for ESG goals',
      'Improved equipment and system performance',
      'Benchmarks and validated results for continuous improvement',
    ],
    industries: ['Industries & factories', 'Colleges & educational institutions', 'Commercial buildings', 'Hotels & hospitals'],
    process: GENERIC_PROCESS,
    whyChoose: WHY_ASPIRA,
    faqs: [
      { question: 'Which standards are your energy audits aligned with?', answer: 'Bureau of Energy Efficiency (BEE) guidelines and ISO 50001:2018.' },
      { question: 'What areas are examined?', answer: 'Electricity, fuel, HVAC, lighting and equipment performance; efficiency of systems and processes; renewable options; and monitoring practices.' },
    ],
    seo: {
      title: 'Energy Audit Services – BEE & ISO 50001 Aligned | Aspira',
      description: 'Independent energy audits aligned with BEE guidelines and ISO 50001:2018. Reduce energy costs, benchmark performance and support ESG goals.',
      keywords: 'energy audit, BEE energy audit, ISO 50001 energy audit, energy audit Chennai',
    },
    adminNote: PROCESS_NOTE,
  },

  /* ---------------- Water Audits ---------------- */
  {
    title: 'Water Audits',
    slug: 'water-audits',
    audience: 'For schools, colleges, factories and industries',
    gallery: [img('photo-1770941326576-eb1520695ec8'), img('photo-1610278764397-388d11c35ddb')],
    ctaLabel: 'Book a Water Audit',
    whatsappMessage: 'Hello Aspira, I would like to enquire about Water Audit. Please share the details.',
    image: img('photo-1610278764397-388d11c35ddb'),
    category: 'Sustainability',
    icon: 'Droplets',
    order: 10,
    status: 'published',
    shortDescription: 'Analyse water consumption, detect leaks and reduce wastage for schools, colleges, factories and industries – aligned with CGWA guidelines and IS 10500:2012.',
    intro: 'Aspira\'s water audits help industries, institutions and commercial facilities optimise water usage, reduce wastage, detect leaks and ensure compliance.',
    purpose: 'To improve water efficiency, lower utility costs and support long-term water resilience and ESG commitments.',
    scope: [
      'Water usage assessment across operations',
      'Leak detection and loss prevention in pipelines, storage and fixtures',
      'Efficiency recommendations for conservation',
      'Compliance and reporting',
      'Monitoring and optimisation, including metrics and long-term tracking',
    ],
    standards: [
      { name: 'CGWA guidelines', description: 'Central Ground Water Authority, India.' },
      { name: 'IS 10500:2012', description: 'Drinking water specification.' },
      { name: 'Local water regulations and international best practices', description: '' },
    ],
    benefits: [
      'Lower utility costs and resource waste',
      'Improved operational efficiency',
      'Evidence-based, transparent findings',
      'Regulatory compliance',
      'Support for ESG commitments and sustainability goals',
      'Long-term water resilience and stewardship',
    ],
    industries: ['Schools', 'Colleges & universities', 'Factories', 'Industries', 'Commercial facilities'],
    process: GENERIC_PROCESS,
    whyChoose: WHY_ASPIRA,
    faqs: [
      { question: 'Who needs a water audit?', answer: 'Industries, institutions and commercial facilities that want to reduce water use, detect leaks and stay compliant.' },
      { question: 'Which guidelines do you follow?', answer: 'CGWA guidelines, IS 10500:2012, local water regulations and international best practices.' },
    ],
    seo: {
      title: 'Water Audit Services – CGWA & IS 10500 | Aspira Certifications',
      description: 'Water audits for industries, institutions and commercial facilities: usage assessment, leak detection, conservation and compliance.',
      keywords: 'water audit, CGWA water audit, IS 10500, water audit for industries',
    },
    adminNote: PROCESS_NOTE,
  },

  /* ---------------- Green Building Assessments ---------------- */
  {
    title: 'Green Building Assessments',
    slug: 'green-building-assessments',
    audience: 'For educational, commercial and industrial buildings',
    gallery: [img('photo-1527690499469-ef2eff9c6735'), img('photo-1517544181962-9157536e648b'), img('photo-1765572810664-f2504b7b9dc4')],
    ctaLabel: 'Request a Green Building Assessment',
    whatsappMessage: 'Hello Aspira, I would like to enquire about Green Building Assessment. Please share the details.',
    image: img('photo-1765572810664-f2504b7b9dc4'),
    category: 'Sustainability',
    icon: 'Building2',
    order: 11,
    featured: true,
    status: 'published',
    shortDescription: 'Building performance assessments benchmarked to IGBC and GRIHA for educational, commercial and industrial facilities.',
    intro:
      'Aspira\'s green building assessments measure building performance, identify inefficiencies and recommend improvements for educational, commercial and industrial facilities, using benchmarks from the Indian Green Building Council (IGBC) and GRIHA.',
    purpose: 'To improve resource efficiency, reduce environmental impact and create healthier spaces for occupants.',
    scope: [
      'Energy and water efficiency',
      'Waste management – reduction, reuse and recycling',
      'Indoor environmental quality – air, lighting and comfort',
      'Site sustainability – land use and landscaping',
      'Sustainable construction materials',
    ],
    standards: [
      { name: 'IGBC benchmarks', description: 'Indian Green Building Council.' },
      { name: 'GRIHA', description: 'Green Rating for Integrated Habitat Assessment.' },
    ],
    benefits: [
      'Lower operating costs through better resource management',
      'Stronger sustainability credentials and compliance',
      'Better building performance and occupant comfort',
      'Visible environmental leadership for stakeholders',
    ],
    industries: ['Educational campuses', 'Commercial buildings', 'Industrial facilities'],
    process: GENERIC_PROCESS,
    whyChoose: WHY_ASPIRA,
    faqs: [
      { question: 'Which benchmarks do you use?', answer: 'Benchmarks from the Indian Green Building Council (IGBC) and GRIHA.' },
      { question: 'What types of buildings do you assess?', answer: 'Educational, commercial and industrial facilities.' },
    ],
    seo: {
      title: 'Green Building Assessment – IGBC & GRIHA Benchmarks | Aspira',
      description: 'Green building assessments for educational, commercial and industrial buildings: energy, water, waste, indoor quality and materials.',
      keywords: 'green building assessment, IGBC, GRIHA, building performance audit',
    },
    adminNote: PROCESS_NOTE + ' The old site says Aspira is an IGBC member – see the unpublished IGBC entry under Accreditations.',
  },

  /* ---------------- Drafts requested in the brief but not on the current site ---------------- */
  {
    title: 'Food Safety Audits',
    slug: 'food-safety-audits',
    category: 'Food Safety',
    icon: 'ClipboardCheck',
    order: 12,
    status: 'draft',
    shortDescription: '',
    intro: '',
    adminNote:
      'DRAFT – requested in the redesign brief but not described on the current website. Add verified scope, standards and any approvals before publishing.',
  },
  {
    title: 'ISO 45001:2018 Occupational Health & Safety',
    slug: 'iso-45001-occupational-health-and-safety',
    category: 'Safety',
    icon: 'BadgeCheck',
    order: 13,
    status: 'draft',
    shortDescription: '',
    intro: '',
    adminNote:
      'DRAFT – the old site links to an ISO 45001:2018 page with no content. Confirm what Aspira offers (gap assessment / internal audit / training) and that it is permitted before publishing. Do not describe it as certification unless Aspira is accredited for it.',
  },
  {
    title: 'Training Services',
    slug: 'training-and-certification-services',
    category: 'Training',
    icon: 'GraduationCap',
    order: 14,
    status: 'draft',
    shortDescription: '',
    intro: '',
    adminNote: 'DO NOT PUBLISH without management approval – Aspira\u2019s Impartiality Policy states that it does not provide consultancy, training or internal audits to clients. Publishing a training service would contradict that policy (and ISO/IEC 17020 impartiality requirements).',
  },
];

const accreditations = [
  {
    title: 'NABCB Accredited Inspection Body',
    body: 'National Accreditation Board for Certification Bodies (NABCB), Quality Council of India',
    shortName: 'NABCB',
    registrationNo: 'IB 159',
    standard: 'NABCB Accreditation Criteria for Inspection Bodies (ISO/IEC 17020:2012) – Type ‘A’ Inspection Body',
    scope:
      'IAF Scope 28 (Construction): in-service Green Audit of Educational Institutions against NBC 2016 Part 11 – Approach to Sustainability (National Building Code of India 2016, as per NAAC Advisory)',
    validFrom: new Date('2025-09-12'),
    validUntil: new Date('2028-09-11'),
    description:
      'Aspira Certifications Private Limited is accredited by the National Accreditation Board for Certification Bodies (NABCB), India\'s national accreditation authority under the Quality Council of India, as a Type ‘A’ Inspection Body.',
    logo: '/accreditation/aspira-nabcb-badge.webp',
    certificateFiles: ['/accreditation/nabcb-ib159-certificate-page1.jpg', '/accreditation/nabcb-ib159-certificate-page2.jpg', '/accreditation/nabcb-ib159-certificate-page3.jpg'],
    verifyUrl: 'https://nabcb.qci.org.in/ib-159/',
    order: 1,
    published: true,
    adminNote: 'Details copied from the NABCB certificate (issued 12 Sep 2025). The certificate images were captured from the old website – upload the original PDF in Resources for best print quality. Check NABCB rules on use of the accreditation symbol before using any NABCB logo.',
  },
  {
    title: 'QCI Recognised Hygiene Rating Audit Agency (HRAA)',
    body: 'Quality Council of India (QCI)',
    shortName: 'QCI',
    description:
      'Aspira Certifications Private Limited is a Hygiene Rating Audit Agency (HRAA) recognised by the Quality Council of India (QCI) to conduct Hygiene Rating Audits under the FSSAI Hygiene Rating Scheme.',
    scope: 'Hygiene Rating Audits of food establishments under the FSSAI Hygiene Rating Scheme',
    order: 2,
    published: true,
    adminNote: 'Wording copied from the old site (Hygiene Rating Audits page). Add the QCI recognition number, validity and certificate when available.',
  },
  {
    title: 'World Safety Organization (WSO)',
    body: 'World Safety Organization',
    shortName: 'WSO',
    description: 'The current website states that Aspira\'s safety audits are WSO-accredited.',
    order: 2,
    published: false,
    adminNote: 'UNPUBLISHED – the old site gives no certificate number, scope or date for this claim. Add verified details and the certificate before publishing.',
  },
  {
    title: 'Indian Green Building Council (IGBC) Membership',
    body: 'Indian Green Building Council',
    shortName: 'IGBC',
    description: 'The current website states that Aspira is a member of IGBC.',
    order: 3,
    published: false,
    adminNote: 'UNPUBLISHED – add membership number/validity before publishing.',
  },
];

const settings = {
  key: 'site',
  companyName: 'Aspira Certifications',
  legalName: 'Aspira Certifications Private Limited',
  tagline: 'Audits · Inspections · Assessments',
  heroTitle: 'Independent audits & inspections for institutions, restaurants and businesses',
  heroImage: img('photo-1737874960921-d1205a4f55da'),
  aboutImage: img('photo-1551135049-8a33b5883817'),
  heroSubtitle:
    'Aspira Certifications helps educational institutions, restaurants and businesses improve environmental sustainability, hygiene, safety and regulatory compliance through professional audits and inspections.',
  aboutShort:
    'Aspira Certifications is an audit and inspection company. We check whether schools, colleges, restaurants, construction companies and other organisations follow the required safety, hygiene and environmental standards.',
  aboutLong:
    'Aspira Certifications helps educational institutions, restaurants and businesses improve environmental sustainability, hygiene, safety and regulatory compliance through professional audits and inspections.\n\n' +
    'We are a business-to-business (B2B) service company — our clients are organisations, not individual consumers: schools, colleges and universities; restaurants, hotels and canteens; builders and contractors; factories, industries and commercial buildings.\n\n' +
    'Aspira Certifications Private Limited is a Chennai-based inspection body. Our experienced professionals carry out independent audits, inspections and assessments in green and sustainability performance, food hygiene and workplace safety. We serve government departments, large corporations and small and medium enterprises, aligning our services with national and international standards so that every report we issue is impartial, transparent and technically sound.',
  vision: 'A world where every organisation contributes to a safer, healthier and more sustainable future.',
  mission:
    'To help organisations meet global benchmarks in quality, safety and sustainability through impartial, transparent and technically sound inspection practices.',
  values: [
    { title: 'Integrity', description: 'Honest, transparent audits.' },
    { title: 'Fairness', description: 'Equal treatment of every client and unbiased outcomes.' },
    { title: 'Quality', description: 'Precise, reliable and consistent results.' },
    { title: 'Confidentiality', description: 'Client information is kept secure.' },
    { title: 'Innovation for growth', description: 'Combining global expertise with modern practices.' },
  ],
  pillars: [
    { title: 'People', description: 'Safer workplaces and healthier environments.' },
    { title: 'Processes', description: 'Efficiency, accountability and compliance.' },
    { title: 'Planet', description: 'Eco-conscious assessments for a sustainable future.' },
  ],
  differentiators: [
    { title: 'Expertise & global standards', description: 'Experienced professionals with deep industry knowledge, working to national and international standards.' },
    { title: 'Tailored, impactful audits', description: 'Every audit is scoped to your operations and focused on practical, measurable improvement.' },
    { title: 'Scalable, future-ready frameworks', description: 'Consistent assessment from a single site to multi-site organisations, aligned with ESG and governance needs.' },
    { title: 'Impartial & confidential', description: 'Independent outcomes with strict protection of client information.' },
  ],
  industries: [
    { name: 'Educational Institutions', description: 'Colleges, universities and schools', icon: 'GraduationCap' },
    { name: 'Restaurants & Food Businesses', description: 'Restaurants, hotels, canteens, caterers, bakeries, cloud kitchens', icon: 'UtensilsCrossed' },
    { name: 'Builders & Construction', description: 'Builders, contractors and construction companies', icon: 'Construction' },
    { name: 'Manufacturing & Industry', description: 'Industrial plants and operations', icon: 'Factory' },
    { name: 'Warehousing & Logistics', description: 'Storage and distribution operations', icon: 'Warehouse' },
    { name: 'Commercial Facilities', description: 'Offices, malls and commercial buildings', icon: 'Building2' },
    { name: 'Government Departments', description: 'Public sector bodies and departments', icon: 'Landmark' },
    { name: 'Corporates & SMEs', description: 'Large corporations and small and medium enterprises', icon: 'Briefcase' },
  ],
  process: [
    { title: 'Enquiry', description: 'Your organisation submits an enquiry on our website, by phone or on WhatsApp.' },
    { title: 'Details & scope', description: 'Our team collects your details and confirms the audit scope and applicable standards.' },
    { title: 'Audit scheduled', description: 'We fix a convenient audit date and share a document checklist.' },
    { title: 'On-site inspection', description: 'Our auditors visit your site and carry out an independent, impartial inspection.' },
    { title: 'Audit report', description: 'You receive a clear report with findings and practical recommendations.' },
    { title: 'Inspection outcome', description: 'Where applicable standards are met, the audit outcome is issued with the inspection report.' },
  ],
  stats: [],
  contact: {
    address:
      'New No. 111, Old No. 141, Rajiv Gandhi Salai (OMR), Kottivakkam Village, Thiruvanmiyur, Chennai – 600 041, Tamil Nadu, India',
    phones: ['+91 96267 76868'],
    emails: ['info@aspiracertifications.com'],
    whatsapp: '919626776868',
    mapEmbedUrl: '',
    hours: '', // not stated on the old site – add in Admin › Settings
    complaintsEmail: 'complaintsaspira@gmail.com',
    complaintsCcEmail: 'karthiga.aspira@gmail.com',
  },
  social: {
    facebook: 'https://www.facebook.com/p/Aspira-Certifications-61581005900023/',
    instagram: 'https://www.instagram.com/aspiracertifications.official/',
    linkedin: 'https://www.linkedin.com/company/aspira-certifications/',
    twitter: '', // X (Twitter) removed at the client's request (Dec 2026)
    youtube: 'https://www.youtube.com/@aspiracertifications',
  },
  logo: '/brand/aspira-logo.png',
  footerText: 'Aspiring to improve the quality of lives.',
  seo: {
    defaultTitle: 'Aspira Certifications – Audit & Inspection Services | NABCB Accredited Inspection Body (IB 159)',
    titleTemplate: '%s | Aspira Certifications',
    defaultDescription:
      'Aspira Certifications is an audit and inspection company in Chennai – NABCB-accredited Inspection Body (Reg. No. IB 159) for green audits of educational institutions. Hygiene rating audits for restaurants, plus construction, electrical, fire, energy and water audits.',
    ogImage: '/brand/og-image.png',
  },
};


/* ---------------- Downloadable resources (approved company documents only) ---------------- */
const resources = [
  {
    title: 'NABCB Accreditation Certificate – IB 159',
    description:
      'Accreditation certificate with Schedule I (scope of accreditation) and Schedule II (office under accreditation). Not shown on the website – verify on https://nabcb.qci.org.in/ib-159/.',
    category: 'Accreditation',
    file: '/accreditation/NABCB-IB159-Accreditation-Certificate.pdf',
    fileType: 'PDF',
    fileSize: '0.4 MB',
    serviceSlug: 'green-audits',
    order: 1,
    published: false, // client: certificate download not needed on the website
  },
];

/* ---------------- Blog articles ---------------- */
// The 3 starter articles were removed at the client's request (Dec 2026); the blog now has the old site's articles.
const posts = [];

// The 12 articles from the old WordPress blog (text unchanged; see wp-posts.js)
posts.push(...require('./wp-posts').WP_POSTS);
// Insights & guides articles (HTML guides on /insights/<slug>, email to read past the preview)
posts.push(...require('./insights').INSIGHTS);

/* Policies.
 * Quality, Impartiality and Confidentiality: copied word-for-word from the live WordPress site
 * (aspiracertifications.com/policies, signed "The Top Management") – i.e. Aspira's own approved text.
 * The website privacy notice is a DRAFT (unpublished) for Aspira to review. */
const FROM_LIVE = 'Copied word-for-word from the policies page of the old WordPress site. Update here if the approved text changes.';
const SIGN = '\n\n**The Top Management**\n\nAspira Certifications Private Limited';
const policies = [
  {
    title: 'Quality Policy',
    slug: 'quality-policy',
    summary: 'Our commitment to impartial, independent and reliable inspection services.',
    content:
      'Aspira Certifications Private Limited is committed to delivering impartial, independent, and reliable inspection services while upholding the highest standards of integrity, professionalism, and compliance with national and international regulations.\n\n' +
      'We ensure technical competence, transparency, and ethical practices in all our assessments, striving to safeguard life, property, and the environment through rigorous quality assurance.\n\n' +
      'We work collaboratively with our clients to drive continuous improvement, business excellence, and sustainability, providing cost-effective and timely inspection services.\n\n' +
      'Our commitment to ongoing enhancement of systems, processes, and resources ensures the highest level of trust, credibility, and value in our services.' + SIGN,
    order: 1,
    published: true,
    adminNote: FROM_LIVE,
  },
  {
    title: 'Impartiality Policy',
    slug: 'impartiality-policy',
    summary: 'How we keep every inspection decision independent and free from conflicts of interest.',
    content:
      'Aspira Certifications Private Limited is fully committed to maintaining impartiality, independence, and integrity in all its inspection and conformity assessment activities. We ensure that decisions are based solely on objective evidence, free from commercial, financial, or external influence. Our organization does not provide consultancy, training, or internal audits to clients under any assessment scheme to avoid conflicts of interest. A dedicated Impartiality Committee regularly reviews and monitors impartiality risks and ensures transparency in operations. All personnel act with integrity, declare potential conflicts, and uphold confidentiality. Continuous monitoring through audits and reviews ensures compliance with ISO/IEC 17020:2012 and PADD-QCI HRAA requirements, reinforcing trust and confidence among clients and stakeholders.' + SIGN,
    order: 2,
    published: true,
    adminNote: FROM_LIVE,
  },
  {
    title: 'Confidentiality Policy',
    slug: 'confidentiality-policy',
    summary: 'How we protect the information our clients, employees and stakeholders share with us.',
    content:
      'Aspira Certifications Private Limited is committed to maintaining the highest standards of confidentiality to protect sensitive and proprietary information of our clients, employees, and stakeholders. Our organization acknowledges that the trust placed in us depends on our ability to safeguard confidential information against unauthorized access, disclosure, and misuse.\n\n' +
      'This policy ensures compliance with ISO/IEC 17020, relevant legal requirements, and applicable data protection laws such as India\u2019s DPDP Act 2023 where applicable. We uphold impartiality and independence by ensuring confidential information is not used in a manner that compromises audit integrity or decision-making. All personnel, including auditors and field inspectors engaged in on-site operations, must handle information with the utmost discretion and diligence to prevent any compromise that could result in reputational, legal, or financial consequences.\n\n' +
      'Our confidentiality commitment extends to all forms of information received, stored, processed, and shared, irrespective of its medium\u2014physical, digital, or verbal. We enforce strict access controls, data protection measures, and contractual agreements to uphold confidentiality in every aspect of our operations.' + SIGN,
    order: 3,
    published: true,
    adminNote: FROM_LIVE,
  },
  {
    title: 'Website Privacy Notice',
    slug: 'privacy-policy',
    summary: 'What personal information this website collects, why, and how you can contact us about it.',
    order: 4,
    published: false,
    adminNote: 'DRAFT written from what the website actually collects. Have it reviewed (and add retention periods / grievance officer details if applicable) before publishing.',
    content: `## What we collect

When you use the enquiry form, the chat assistant or the careers form on this website, we collect the details you type in, such as your name, email address, mobile number, organisation, location and your message. If you apply for a job, we also receive the resume file you upload.

## Why we use it

- To respond to your enquiry, prepare a quotation or arrange an audit or inspection.
- To consider your job application.
- To keep a record of our communication with you.

We do not sell your personal information.

## Who can see it

Your details are available only to authorised Aspira Certifications staff through our secure admin system. Resumes are stored in a private area of our server and are not publicly accessible.

## Your choices

You can ask us to update or delete the information you sent through this website by contacting us at info@aspiracertifications.com.

## Contact

Aspira Certifications Private Limited – info@aspiracertifications.com`,
  },
];

// v53: website copy from the client's Google Doc (service pages)
const DOC_SERVICES = require('./doc-services');
for (const s of services) {
  const d = DOC_SERVICES[s.slug];
  if (d) Object.assign(s, { ...d, copy: { ...(s.copy || {}), ...d.copy }, seo: { ...(s.seo || {}), ...(d.seo || {}) } });
}

// v53: policy card descriptions from the Google Doc (policy texts themselves are unchanged)
const DOC_POLICY_SUMMARIES = {
  'quality-policy': 'How we plan, conduct and review every audit to get it right.',
  'impartiality-policy': 'How we keep personal and commercial interests out of every audit decision.',
  'confidentiality-policy': 'How we look after the information clients, staff and partners share with us.',
};
for (const p of policies) if (DOC_POLICY_SUMMARIES[p.slug]) p.summary = DOC_POLICY_SUMMARIES[p.slug];

module.exports = { services, accreditations, settings, resources, posts, policies, DOC_POLICY_SUMMARIES };
