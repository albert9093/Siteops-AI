// /api/documents — Upload site logs / PDFs / text files so the Code
// Copilot chat can answer questions grounded in the uploaded data
// (in addition to the built-in UDA / CIDA / SLS RAG corpus).
//
// Storage is a simple in-memory Map — good enough for a single-process
// prototype. For production, swap `store` for Redis / a database / S3 +
// a metadata table so uploads survive restarts and work across multiple
// serverless invocations.

import express from 'express';
import multer from 'multer';
import crypto from 'crypto';
import pdfParse from 'pdf-parse';

const router = express.Router();

// Memory storage — no disk writes, so this also works unmodified on
// read-only / ephemeral filesystems (e.g. Vercel serverless functions).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

const MAX_STORED_CHARS = 60000; // keep prompts bounded

// id -> { id, filename, mimetype, text, chars, uploadedAt }
const store = new Map();

function isPdf(file) {
  return file.mimetype === 'application/pdf' || /\.pdf$/i.test(file.originalname);
}

function isPlainText(file) {
  return (
    file.mimetype.startsWith('text/') ||
    /\.(txt|log|md|csv|json)$/i.test(file.originalname)
  );
}

function isImage(file) {
  return file.mimetype.startsWith('image/') || /\.(png|jpg|jpeg|webp)$/i.test(file.originalname);
}

router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Upload a file under the "file" field (pdf, txt, log, md, csv).' });
    }

    let text = '';
    if (isPdf(req.file)) {
      const parsed = await pdfParse(req.file.buffer);
      text = parsed.text || '';
    } else if (isPlainText(req.file)) {
      text = req.file.buffer.toString('utf-8');
    } else if (isImage(req.file)) {
      text = `Image attachment: ${req.file.originalname}\nThis file is a visual site reference for the daily log. Use it to cross-check site conditions and progress manually when reviewing the schedule.\nFile type: ${req.file.mimetype || 'image'}\n`;
    } else {
      return res.status(400).json({
        error: `Unsupported file type "${req.file.mimetype}". Upload a PDF, image, .txt, .log, .md, .csv, or .json file.`,
      });
    }

    text = text.trim();
    if (!text) {
      return res.status(422).json({ error: 'Could not extract any text from that file.' });
    }
    if (text.length > MAX_STORED_CHARS) {
      text = `${text.slice(0, MAX_STORED_CHARS)}\n\n[...truncated, document continues...]`;
    }

    const id = crypto.randomUUID();
    const record = {
      id,
      filename: req.file.originalname,
      mimetype: req.file.mimetype,
      text,
      chars: text.length,
      uploadedAt: new Date().toISOString(),
    };
    store.set(id, record);

    res.json({
      id,
      filename: record.filename,
      chars: record.chars,
      preview: text.slice(0, 300),
      uploadedAt: record.uploadedAt,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', (req, res) => {
  res.json({
    docs: Array.from(store.values()).map(({ id, filename, chars, uploadedAt }) => ({
      id,
      filename,
      chars,
      uploadedAt,
    })),
  });
});

router.delete('/:id', (req, res) => {
  const existed = store.delete(req.params.id);
  res.json({ deleted: existed });
});

// Used internally by routes/chat.js to pull document text into context.
export function getDocument(id) {
  return store.get(id) || null;
}

export function getDocuments(ids = []) {
  return ids.map((id) => store.get(id)).filter(Boolean);
}

export default router;
