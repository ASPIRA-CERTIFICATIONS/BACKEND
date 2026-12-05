require('dotenv').config();
const { createApp } = require('./src/app');
const { connectDB } = require('./src/config/db');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.startsWith('change-me')) {
  console.error('[config] Set a strong JWT_SECRET in Backend/.env before starting the server.');
  process.exit(1);
}

const PORT = Number(process.env.PORT) || 5000;

connectDB()
  .then(async () => {
    await require('./src/seed/ensure-content').ensureContent(); // one-time content additions (never fatal)
    createApp().listen(PORT, () => console.log(`[api] Aspira API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('[db] Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
