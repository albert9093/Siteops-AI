// Local / traditional-host entrypoint. Vercel deployments use
// /api/index.js instead, which imports the same `app` but never calls
// .listen() (Vercel's Node runtime handles that).

import app from './app.js';

const PORT = process.env.PORT || 5050;

app.listen(PORT, () => {
  console.log('');
  console.log('🏗️  Construction Copilot API running');
  console.log(`   → http://localhost:${PORT}`);
  console.log(`   → provider: Groq`);
  console.log(`   → model: ${process.env.GROQ_MODEL || 'openai/gpt-oss-120b'}`);
  console.log(`   → vision model: ${process.env.GROQ_VISION_MODEL || 'qwen/qwen3.6-27b'}`);
  console.log(`   → key present: ${Boolean(process.env.GROQ_API_KEY)}`);
  console.log('');
});
