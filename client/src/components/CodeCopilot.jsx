import { useEffect, useRef, useState } from 'react';
import { askCodeCopilot, getCorpus, uploadDocument } from '../lib/api.js';

const SUGGESTIONS = [
  'What is the minimum live load for a residential bedroom per IBC?',
  'When is fall protection required on a construction site?',
  'What cover is required for #5 rebar in a slab?',
  'What is the max unbalanced backfill for an 8" plain concrete foundation wall?',
  'Hot work permit rules under NFPA 241?',
  'When do I need a protective system in a trench?',
];

export default function CodeCopilot() {
  const [history, setHistory] = useState([
    {
      role: 'assistant',
      content:
        "Hi — I'm SiteSpec Copilot. Ask me about building codes, structural regs, OSHA standards, or your project specs. Every answer cites the source clauses.",
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [corpus, setCorpus] = useState([]);
  const [uploadedDocs, setUploadedDocs] = useState([]);
  const [uploading, setUploading] = useState(false);
  const scrollerRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    getCorpus().then((d) => setCorpus(d.docs || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
    }
  }, [history, busy]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const doc = await uploadDocument(file);
      setUploadedDocs((docs) => [...docs, doc]);
      setHistory((h) => [
        ...h,
        {
          role: 'assistant',
          content: `📎 Loaded **${doc.filename}** (${doc.chars.toLocaleString()} chars). I'll use it to answer your next questions.`,
        },
      ]);
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const send = async (q) => {
    const question = (q ?? input).trim();
    if (!question || busy) return;
    setError(null);
    setInput('');
    const next = [...history, { role: 'user', content: question }];
    setHistory(next);
    setBusy(true);
    try {
      const res = await askCodeCopilot({
        question,
        history: next.slice(0, -1).map(({ role, content }) => ({ role, content })),
        documentIds: uploadedDocs.map((d) => d.id),
      });
      setHistory((h) => [
        ...h,
        {
          role: 'assistant',
          content: res.answer,
          sources: res.sources,
        },
      ]);
    } catch (e) {
      setError(e.message || 'Something went wrong.');
      setHistory((h) => [
        ...h,
        { role: 'assistant', content: `⚠️ ${e.message || 'Request failed.'} — check that GROQ_API_KEY is set in .env.` },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <section className="lg:col-span-2 card-lift p-0 flex flex-col h-[78vh] min-h-[560px]">
        <div ref={scrollerRef} className="flex-1 overflow-y-auto p-5 lg:p-7 space-y-5">
          {history.map((m, i) => (
            <Bubble key={i} message={m} />
          ))}
          {busy && (
            <div className="flex gap-3 items-start">
              <Avatar role="assistant" />
              <div className="rounded-2xl bg-cream-100 border border-cream-200 px-4 py-3 max-w-[80%]">
                <div className="h-3 w-44 rounded shimmer" />
                <div className="h-3 w-72 rounded shimmer mt-2" />
              </div>
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-brown-200 bg-brown-50 text-brown-700 text-sm p-3">
              {error}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="border-t border-cream-200 p-4 bg-white rounded-b-2xl"
        >
          <div className="flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.log,.md,.csv,.json,application/pdf,text/plain"
              className="hidden"
              onChange={handleUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="h-[46px] px-3 rounded-xl border border-cream-200 text-brown-600 hover:border-moss-300 hover:bg-moss-50 transition text-sm shrink-0"
              title="Upload a site log, PDF, or spec file for the copilot to reference"
            >
              {uploading ? '…' : '📎'}
            </button>
            <textarea
              className="textarea resize-none"
              rows={2}
              placeholder="Ask a code, spec, or safety question…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <button type="submit" className="btn-primary h-[46px] px-5" disabled={busy || !input.trim()}>
              {busy ? '…' : 'Ask'}
            </button>
          </div>
          <p className="text-[11px] text-brown-400 mt-2">
            Press Enter to send · Shift+Enter for newline. 📎 attaches a site log / PDF / spec file
            {uploadedDocs.length > 0 ? ` (${uploadedDocs.length} loaded)` : ''}. Answers cite clause IDs.
          </p>
        </form>
      </section>

      <aside className="space-y-4">
        <div className="card p-5">
          <p className="section-title">Try a prompt</p>
          <ul className="mt-3 space-y-2">
            {SUGGESTIONS.map((s) => (
              <li key={s}>
                <button
                  onClick={() => send(s)}
                  className="w-full text-left text-sm rounded-xl border border-cream-200 hover:border-moss-300 hover:bg-moss-50 px-3 py-2 transition text-brown-700"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {uploadedDocs.length > 0 && (
          <div className="card p-5">
            <p className="section-title">Your uploaded documents</p>
            <p className="text-xs text-brown-500 mt-1">Used as extra context for every answer below.</p>
            <ul className="mt-3 space-y-1.5">
              {uploadedDocs.map((d) => (
                <li key={d.id} className="text-xs flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-brown-500" />
                  <span className="text-brown-700 truncate">{d.filename}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="card p-5">
          <p className="section-title">Indexed references</p>
          <p className="text-xs text-brown-500 mt-1">{corpus.length} documents in the RAG corpus.</p>
          <ul className="mt-3 space-y-1.5 max-h-64 overflow-y-auto pr-1">
            {corpus.map((c) => (
              <li key={c.id} className="text-xs flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-moss-500" />
                <span className="font-medium text-brown-700">{c.id}</span>
                <span className="text-brown-500 truncate">{c.title}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

function Avatar({ role }) {
  const isUser = role === 'user';
  return (
    <div
      className={`h-8 w-8 rounded-xl grid place-items-center text-[11px] font-semibold shrink-0 ${
        isUser ? 'bg-brown-600 text-white' : 'bg-moss-600 text-white'
      }`}
    >
      {isUser ? 'YOU' : 'AI'}
    </div>
  );
}

function Bubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex gap-3 items-start ${isUser ? 'flex-row-reverse' : ''}`}>
      <Avatar role={message.role} />
      <div className={`max-w-[85%] ${isUser ? 'text-right' : ''}`}>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
            isUser
              ? 'bg-brown-600 text-white'
              : 'bg-white border border-cream-200 text-brown-800 shadow-soft'
          }`}
        >
          {message.content}
        </div>
        {message.sources && message.sources.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {message.sources.map((s) => (
              <span
                key={s.id}
                className="pill bg-moss-50 text-moss-700 border-moss-100"
                title={`${s.title} · ${s.region}`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-moss-500" />
                {s.id}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
