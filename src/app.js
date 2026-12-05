const express = require('express');
const path = require('path');
const fs = require('fs');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const mongoose = require('mongoose');
const { notFound, errorHandler, UPLOAD_DIR } = require('./middleware');
const content = require('./routes/content');
const misc = require('./routes/misc');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const origins = String(process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'img-src': ["'self'", 'data:', 'blob:', 'https:'],
          'frame-src': ["'self'", 'https://www.google.com', 'https://maps.google.com'],
          'script-src': ["'self'"],
          'worker-src': ["'self'", 'blob:'], // PDF viewer for guides
          'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
          'connect-src': ["'self'", ...origins],
          'upgrade-insecure-requests': process.env.NODE_ENV === 'production' ? [] : null,
        },
      },
    })
  );
  app.use(cors({ origin: (o, cb) => cb(null, !o || origins.includes(o)), credentials: false }));
  app.use(compression());
  if (process.env.NODE_ENV !== 'test') app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  // Strip Mongo operators ($, .) from incoming keys to prevent NoSQL injection
  const sanitize = (obj) => {
    if (obj && typeof obj === 'object') {
      for (const k of Object.keys(obj)) {
        if (k.startsWith('$') || k.includes('.')) delete obj[k];
        else sanitize(obj[k]);
      }
    }
    return obj;
  };
  app.use((req, res, next) => {
    sanitize(req.body);
    sanitize(req.params);
    for (const k of Object.keys(req.query)) if (typeof req.query[k] === 'object') delete req.query[k];
    next();
  });

  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', index: false }));
  app.use('/uploads', require('./utils/fileStore').serveStored()); // copies kept in MongoDB survive server restarts
  app.use('/uploads', (req, res) => res.status(404).type('text/plain').send('Not found'));

  app.get('/api/health', (req, res) =>
    res.json({ ok: true, db: ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] })
  );
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/enquiries', require('./routes/enquiries'));
  app.use('/api/services', require('./routes/services'));
  app.use('/api/testimonials', content.testimonials);
  app.use('/api/clients', content.clients);
  app.use('/api/accreditations', content.accreditations);
  app.use('/api/certificates', content.certificates);
  const pub = require('./routes/publishing');
  app.use('/api/posts', pub.posts);
  app.use('/api/case-studies', pub.caseStudies);
  app.use('/api/resources', pub.resources);
  const careers = require('./routes/careers');
  const site = require('./routes/site');
  app.use('/api/jobs', careers.jobs);
  app.use('/api/careers', careers.applications);
  app.use('/api/policies', site.policies);
  app.use('/api/gallery', site.gallery);
  app.use('/api/pages', require('./routes/pages'));
  app.use('/api/settings', misc.settings);
  app.use('/api/media', misc.media);
  app.use('/api/dashboard', misc.dashboard);
  app.use('/', misc.seo);

  // 301 redirects from the old WordPress URLs (with or without trailing slash)
  const legacy = require('./legacy');
  app.use((req, res, next) => {
    const p = req.path.replace(/\/+$/, '') || '/';
    if ((req.method === 'GET' || req.method === 'HEAD') && legacy[p]) return res.redirect(301, legacy[p]);
    next();
  });
  app.use('/api', notFound);

  // Optional: serve the production React build from the same server
  const dist = path.join(__dirname, '..', '..', 'Frontend', 'dist');
  if (process.env.SERVE_FRONTEND === 'true' && fs.existsSync(dist)) {
    app.use(express.static(dist, { index: false, redirect: false, maxAge: '7d' }));
    // pre-rendered article pages (dist/insights/<slug>/index.html, written at build time) – full HTML for crawlers
    app.get('*', (req, res) => {
      const page = path.join(dist, path.normalize(decodeURIComponent(req.path)).replace(/^([/\\]*\.\.)+/, ''), 'index.html');
      if (page.startsWith(dist + path.sep) && fs.existsSync(page)) return res.sendFile(page);
      res.sendFile(path.join(dist, 'index.html'));
    });
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
