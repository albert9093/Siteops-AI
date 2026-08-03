// Construction & Engineering: Site Safety & Specs Copilot
// Express app — uses Groq (openai/gpt-oss-120b + qwen/qwen3.6-27b vision) as
// the default LLM provider.
//
// This file only builds and exports the Express `app`; it never calls
// `app.listen()`. That keeps it usable both as a normal Node server
// (see index.js) and as a Vercel serverless function (see /api/index.js),
// which needs a request handler rather than a long-running process.

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';

import chatRouter from './routes/chat.js';
import delayRouter from './routes/delay.js';
import hazardRouter from './routes/hazard.js';
import documentsRouter from './routes/documents.js';
import snowflakeRouter from './routes/snowflake.js';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Hazard-photo uploads are held in memory (never written to disk) so this
// works unmodified on read-only / ephemeral filesystems like Vercel.
const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'Construction Copilot API',
    provider: 'groq',
    model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
    visionModel: process.env.GROQ_VISION_MODEL || 'qwen/qwen3.6-27b',
    hasKey: Boolean(process.env.GROQ_API_KEY),
    time: new Date().toISOString(),
  });
});

// API routes
app.use('/api/chat', chatRouter);
app.use('/api/delay', delayRouter);
app.use('/api/hazard', photoUpload.single('photo'), hazardRouter);
app.use('/api/documents', documentsRouter);
app.use('/api/snowflake', snowflakeRouter);

// 404 + error handler
app.use((req, res) => res.status(404).json({ error: 'Not Found' }));
app.use((err, req, res, _next) => {
  console.error('[server error]', err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

export default app;
