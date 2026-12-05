/**
 * Keeps uploaded files safe when the server's own disk is wiped (Render's free plan deletes
 * the /uploads folder on every restart or deploy).
 *
 * - If Cloudinary keys are set (CLOUDINARY_URL=cloudinary://KEY:SECRET@CLOUD_NAME, or
 *   CLOUDINARY_CLOUD_NAME + CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET), public uploads go to
 *   Cloudinary and their full https address is saved.
 * - Otherwise a copy of each file is kept in MongoDB (StoredFile) and served from /uploads/<name>
 *   exactly as before, so nothing changes for the website or the admin.
 * - Resumes are always kept in MongoDB as PRIVATE files: they are never served from /uploads,
 *   only through the logged-in admin download.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const storedFileSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true }, // file name as used in /uploads/<name>
    mime: String,
    size: Number,
    private: { type: Boolean, default: false },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);
const StoredFile = mongoose.models.StoredFile || mongoose.model('StoredFile', storedFileSchema);

function cloudinaryConfig() {
  const url = process.env.CLOUDINARY_URL;
  if (url) {
    const m = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec(url.trim());
    if (m) return { apiKey: m[1], apiSecret: m[2], cloud: m[3] };
  }
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret } = process.env;
  return cloud && apiKey && apiSecret ? { cloud, apiKey, apiSecret } : null;
}
const mode = () => (cloudinaryConfig() ? 'cloudinary' : 'database');

// Cloudinary signature: sha1 of the sorted params (without file/api_key/resource_type) + secret
function sign(params, secret) {
  const s = Object.keys(params).sort().filter((k) => params[k] !== undefined && params[k] !== '').map((k) => `${k}=${params[k]}`).join('&');
  return crypto.createHash('sha1').update(s + secret).digest('hex');
}

async function toCloudinary(filePath, filename, mime) {
  const c = cloudinaryConfig();
  const resourceType = /^image\//.test(mime) && mime !== 'image/svg+xml' ? 'image' : 'raw';
  const publicId = resourceType === 'image' ? filename.replace(/\.[^.]+$/, '') : filename; // raw files keep their extension
  const params = { folder: 'aspira', public_id: publicId, timestamp: Math.floor(Date.now() / 1000) };
  const fd = new FormData();
  fd.append('file', new Blob([await fs.promises.readFile(filePath)], { type: mime }), filename);
  for (const [k, v] of Object.entries(params)) fd.append(k, String(v));
  fd.append('api_key', c.apiKey);
  fd.append('signature', sign(params, c.apiSecret));
  const r = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/${resourceType}/upload`, { method: 'POST', body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.secure_url) throw new Error(`Cloudinary upload failed: ${j?.error?.message || r.status}`);
  return { url: j.secure_url, publicId: j.public_id, resourceType };
}

async function removeFromCloudinary(publicId, resourceType = 'image') {
  const c = cloudinaryConfig();
  if (!c || !publicId) return;
  const params = { public_id: publicId, timestamp: Math.floor(Date.now() / 1000) };
  const fd = new FormData();
  for (const [k, v] of Object.entries(params)) fd.append(k, String(v));
  fd.append('api_key', c.apiKey);
  fd.append('signature', sign(params, c.apiSecret));
  await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/${resourceType}/destroy`, { method: 'POST', body: fd }).catch(() => {});
}

/** Save a public upload (a multer file on disk). Returns { url, publicId?, resourceType? }. */
async function saveUpload(file) {
  if (mode() === 'cloudinary') {
    const out = await toCloudinary(file.path, file.filename, file.mimetype);
    await fs.promises.unlink(file.path).catch(() => {});
    return out;
  }
  const data = await fs.promises.readFile(file.path);
  await StoredFile.updateOne({ name: file.filename }, { $set: { mime: file.mimetype, size: file.size, private: false, data } }, { upsert: true });
  return { url: `/uploads/${file.filename}` };
}

/** Keep a private copy (resumes). */
async function savePrivate(file) {
  const data = await fs.promises.readFile(file.path);
  await StoredFile.updateOne({ name: file.filename }, { $set: { mime: file.mimetype, size: file.size, private: true, data } }, { upsert: true });
}

async function removeStored({ filename, publicId, resourceType } = {}) {
  if (publicId) await removeFromCloudinary(publicId, resourceType);
  if (filename) await StoredFile.deleteOne({ name: path.basename(filename) }).catch(() => {});
}

/** Read a stored file by name. `allowPrivate` only for logged-in admin routes. */
async function readStored(name, { allowPrivate = false } = {}) {
  const doc = await StoredFile.findOne({ name: path.basename(String(name)) }).lean();
  if (!doc || (doc.private && !allowPrivate)) return null;
  return { data: Buffer.from(doc.data.buffer || doc.data), mime: doc.mime || 'application/octet-stream', size: doc.size };
}

/** Express handler for /uploads/<name> when the file is not on disk (e.g. after a restart). */
function serveStored() {
  return async (req, res, next) => {
    try {
      const name = decodeURIComponent(req.path.replace(/^\/+/, ''));
      if (!name || name.includes('/') || name.includes('..')) return next();
      const f = await readStored(name);
      if (!f) return next();
      res.set({ 'Content-Type': f.mime, 'Cache-Control': 'public, max-age=2592000', 'X-Content-Type-Options': 'nosniff' });
      res.end(f.data);
    } catch (e) {
      next();
    }
  };
}

module.exports = { mode, saveUpload, savePrivate, removeStored, readStored, serveStored, StoredFile, sign };
