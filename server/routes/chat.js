// /api/chat — Building Code & Spec Q&A with RAG over a curated code corpus,
// optionally grounded in any documents the user has uploaded via /api/documents
// (site logs, PDFs, spec sheets, etc.).

import express from 'express';
import { chatCompletion } from '../services/groqModels.js';
import { retrieveRelevantCodes, BUILDING_CODES } from '../data/buildingCodes.js';
import { getDocuments } from './documents.js';

const router = express.Router();

const SYSTEM_PROMPT = `You are SiteSpec Copilot, a senior construction engineer assistant for site
supervisors and project managers. You answer questions about local building codes, structural
regulations, safety standards, and project blueprint specifications.

Rules:
1. If "Uploaded documents" are provided, treat them as the user's own project data (site logs,
   specs, drawings, reports) and prioritize them when the question is about the user's project.
2. Use the "Code excerpts" as your PRIMARY source of truth for regulatory questions. Quote the
   clause ID (e.g. "SCA/1", "SLS 107", "UDA Reg. 45") when you cite a value.
3. If neither the uploaded documents nor the excerpts fully cover the question, say clearly what
   is NOT covered and suggest what to verify with the local Authority Having Jurisdiction (AHJ).
4. Be concise, structured, and use bullet points. Always include a short
   "Cited references" section at the end listing the document IDs / uploaded filenames you used.
5. If the question is unrelated to construction/engineering, politely redirect.
6. Never fabricate clause numbers — only use IDs from the provided excerpts or uploaded documents.`;

router.post('/', async (req, res, next) => {
  try {
    const { question, history = [], documentIds = [] } = req.body || {};
    if (!question || typeof question !== 'string') {
      return res.status(400).json({ error: 'Provide a "question" string.' });
    }

    // 1) Retrieve regulatory excerpts
    const relevant = retrieveRelevantCodes(question, 4);
    const context = relevant
      .map(
        (c, i) =>
          `--- Excerpt ${i + 1} [${c.id}] ${c.title} (${c.category}, ${c.region}) ---\n${c.content}`
      )
      .join('\n\n');

    // 2) Pull in any uploaded documents (logs / PDFs / spec sheets)
    const uploaded = Array.isArray(documentIds) ? getDocuments(documentIds) : [];
    const uploadedContext = uploaded
      .map((d, i) => `--- Uploaded document ${i + 1}: ${d.filename} ---\n${d.text}`)
      .join('\n\n');

    // 3) Build messages
    const userSections = [
      uploadedContext ? `Uploaded documents (from the user's project):\n\n${uploadedContext}` : null,
      `Code excerpts (from RAG retrieval):\n\n${context}`,
      `---\nQuestion: ${question}\n\nAnswer in a structured, site-supervisor friendly format. End with a "Cited references:" list.`,
    ].filter(Boolean);

    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: userSections.join('\n\n') },
    ];

    // 4) Call the model
    const { content } = await chatCompletion({ messages, temperature: 0.2, max_tokens: 900 });

    res.json({
      answer: content,
      sources: relevant.map((c) => ({ id: c.id, title: c.title, category: c.category, region: c.region })),
      usedDocuments: uploaded.map((d) => ({ id: d.id, filename: d.filename })),
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
    });
  } catch (err) {
    next(err);
  }
});

// Helper endpoint to inspect the corpus (handy for the UI sidebar / autocomplete)
router.get('/corpus', (req, res) => {
  res.json({
    count: BUILDING_CODES.length,
    docs: BUILDING_CODES.map(({ id, title, category, region }) => ({ id, title, category, region })),
  });
});

export default router;
