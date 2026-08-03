// /api/hazard — Visual Hazard & Safety Compliance Checker.
// Accepts a site photo (multipart 'photo' field, held in memory — never
// written to disk, so this works on ephemeral/serverless filesystems too)
// OR a base64 image in the JSON body. Uses a Groq vision model to flag
// safety violations (OSHA + Factories Ordinance No. 45 of 1942 style checks).

import express from 'express';
import { chatCompletion, safeJsonParse, DEFAULT_VISION_MODEL } from '../services/groqModels.js';

const router = express.Router();

const SYSTEM_PROMPT = `You are a site safety AI inspector. You are given a photograph from a
construction site. Your job is to identify safety violations visible in the image, referencing
OSHA-style construction standards and, where relevant, Sri Lanka's Factories Ordinance No. 45 of
1942 statutory safety mandates.

You MUST respond with ONLY a single JSON object of this shape (no prose, no markdown):

{
  "overall_risk": "low | medium | high | critical",
  "findings": [
    {
      "category": "PPE | Fall Protection | Scaffolding | Housekeeping | Electrical | Fire | Excavation | Other",
      "severity": "low | medium | high | critical",
      "title": "short headline",
      "description": "1-2 sentence description of what you see and which standard it may violate",
      "citation": "e.g. 'OSHA 1926.95 / 1926.100' or 'Factories Ordinance No. 45 of 1942' or 'Site rule'"
    }
  ],
  "positive_observations": ["string"],
  "summary": "1-2 sentence overall assessment for the safety officer"
}

Rules:
- Only flag things you can actually see in the image. Do not invent violations.
- If everything looks safe, return an empty "findings" array and a positive summary.
- Be specific. 'Hard hat missing on worker at left' is better than 'worker may lack PPE'.`;

router.post('/', async (req, res, next) => {
  try {
    let dataUrl = null;
    let filename = null;

    if (req.file) {
      // multer memoryStorage — file bytes are already a Buffer, no disk I/O.
      const mime = req.file.mimetype || 'image/jpeg';
      dataUrl = `data:${mime};base64,${req.file.buffer.toString('base64')}`;
      filename = req.file.originalname;
    } else if (req.body?.imageBase64) {
      const raw = req.body.imageBase64;
      // accept either a plain base64 or a data URL
      dataUrl = raw.startsWith('data:') ? raw : `data:image/jpeg;base64,${raw}`;
    } else {
      return res.status(400).json({ error: 'Upload a file under "photo" or send { imageBase64 } in JSON.' });
    }

    const userPrompt = `Inspect this construction site photograph. Identify any safety
violations visible. Respond with the JSON object only.`;

    const { content } = await chatCompletion({
      model: process.env.GROQ_VISION_MODEL || DEFAULT_VISION_MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: userPrompt },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
      temperature: 0.2,
      max_tokens: 1200,
    });

    let parsed = safeJsonParse(content);
    const ticketId = `SAF-${Date.now().toString(36).toUpperCase()}`;
    const model = process.env.GROQ_VISION_MODEL || DEFAULT_VISION_MODEL;
    if (!parsed) {
      return res.json({
        parsed: false,
        raw: content,
        ticket: { id: ticketId, status: 'open' },
        filename,
        model,
      });
    }
    res.json({
      parsed: true,
      report: parsed,
      ticket: { id: ticketId, status: 'open', createdAt: new Date().toISOString() },
      filename,
      model,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
