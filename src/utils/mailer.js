/**
 * Outgoing email (nodemailer over SMTP).
 * Configure in Backend/.env:
 *   SMTP_HOST=smtp.gmail.com  SMTP_PORT=465  SMTP_SECURE=true
 *   SMTP_USER=aspiracertifications@gmail.com  SMTP_PASS=<Gmail app password>
 *   MAIL_FROM="Aspira Certifications <aspiracertifications@gmail.com>"
 *   CERT_STATUS_EMAIL=aspiracertifications@gmail.com
 * When SMTP is not configured the message is logged and the request still succeeds,
 * so forms never fail for visitors.
 */
const nodemailer = require('nodemailer');

let transport;
function getTransport() {
  if (transport !== undefined) return transport;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    transport = null;
    return transport;
  }
  transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 465,
    secure: SMTP_SECURE ? SMTP_SECURE === 'true' : Number(SMTP_PORT || 465) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return transport;
}

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Sends a simple table email. Returns { sent: boolean, reason? } – never throws. */
async function sendTableMail({ to, subject, intro, rows, replyTo }) {
  const text = [intro, '', ...rows.map(([k, v]) => `${k}: ${v || '-'}`)].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111827">
<p>${esc(intro)}</p>
<table cellpadding="8" style="border-collapse:collapse;border:1px solid #e5e7eb">
${rows.map(([k, v]) => `<tr><th align="left" style="background:#f3f6fb;border:1px solid #e5e7eb">${esc(k)}</th><td style="border:1px solid #e5e7eb">${esc(v || '-')}</td></tr>`).join('\n')}
</table>
<p style="color:#6b7280;font-size:12px">Sent from the Aspira Certifications website.</p></div>`;
  const t = getTransport();
  if (!t) {
    console.warn(`[mail] SMTP not configured – not sent to ${to}: ${subject}`);
    return { sent: false, reason: 'smtp-not-configured' };
  }
  try {
    await t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text, html, replyTo });
    return { sent: true };
  } catch (err) {
    console.error('[mail] failed:', err.message);
    return { sent: false, reason: 'send-failed' };
  }
}

module.exports = { sendTableMail, _reset: () => { transport = undefined; } };
