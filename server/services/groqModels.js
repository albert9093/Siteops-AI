// Groq adapter — exposes an OpenAI-compatible client pointed at
// https://api.groq.com/openai/v1 so we can call Groq-hosted models
// (openai/gpt-oss-120b, qwen/qwen3.6-27b, etc.) the same way we would
// call OpenAI directly. Groq's LPU inference is used as the default
// LLM provider for the whole app.
//
// This keeps the rest of the codebase provider-agnostic; if you ever want
// to swap to OpenAI, Azure, Ollama, etc., you only swap this file.

import OpenAI from 'openai';

const ENDPOINT = process.env.GROQ_ENDPOINT || 'https://api.groq.com/openai/v1/chat/completions';
const BASE_URL = process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1';

// Text / reasoning default. gpt-oss-120b is Groq's recommended successor to
// the retired llama-3.3-70b-versatile — strong quality at LPU speed.
const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

// Vision-capable default, used for the photo hazard checker. Groq's
// multimodal lineup changes fairly often — check https://console.groq.com/docs/vision
// for the current recommended model if this one is deprecated.
const VISION_MODEL = process.env.GROQ_VISION_MODEL || 'qwen/qwen3.6-27b';

if (!process.env.GROQ_API_KEY) {
  console.warn('[groqModels] WARNING: GROQ_API_KEY is not set — API calls will fail.');
}

export const groqClient = new OpenAI({
  apiKey: process.env.GROQ_API_KEY || 'missing-key',
  baseURL: BASE_URL,
});

export const DEFAULT_MODEL = MODEL;
export const DEFAULT_VISION_MODEL = VISION_MODEL;
export const DEFAULT_ENDPOINT = ENDPOINT;

/**
 * Chat completion helper. Accepts an array of OpenAI-style messages
 * (including multimodal {type:'image_url'} content) plus options.
 */
export async function chatCompletion({ messages, model = MODEL, temperature = 0.3, max_tokens = 1200, response_format }) {
  const body = {
    model,
    messages,
    temperature,
    max_tokens,
  };
  if (response_format) body.response_format = response_format;

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Groq API error ${res.status}: ${text || res.statusText}`);
  }

  const data = await res.json();
  // OpenAI / Groq shape: { choices: [{ message: { content, role }, ... }], ... }
  const content = data?.choices?.[0]?.message?.content ?? '';
  return { content, raw: data };
}

/**
 * Try to parse JSON out of a model response, even if the model wrapped
 * the JSON in ```json fences. Falls back to raw text.
 */
export function safeJsonParse(text) {
  if (!text) return null;
  // Strip ```json ... ``` fences if present
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  // Find first {...} block
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) return null;
  const slice = candidate.slice(firstBrace, lastBrace + 1);
  try {
    return JSON.parse(slice);
  } catch {
    return null;
  }
}
