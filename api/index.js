// Vercel serverless entrypoint. Vercel's @vercel/node runtime accepts an
// Express app as a request handler directly, so we just re-export the
// app built in server/app.js (no app.listen() here — Vercel manages that).

import app from '../server/app.js';

export default app;
