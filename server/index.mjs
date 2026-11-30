import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { handleConnectedAppsRoute } from './connectedApps/routes.mjs';

const PORT = Number(process.env.API_PORT || 8787);

// OpenRouter model — use google/gemini-2.5-flash or any other Gemini variant
const OR_MODEL = process.env.OPENROUTER_MODEL || 'google/gemini-2.5-flash';
const OR_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

// ── Env loader ────────────────────────────────────────────────────────────────
function loadEnvFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch {
    // ignore unreadable env files
  }
}

loadEnvFile(path.resolve(process.cwd(), '.env'));
loadEnvFile(path.join(os.homedir(), '.env'));

function getApiKey() {
  return (process.env.OPENROUTER_API_KEY || '').trim();
}

// ── Server-side sensitive data guardrail (PRD §9.4) ───────────────────────────
function containsSensitiveData(text) {
  const input = String(text || '').trim();
  if (!input) return null;
  if (/(?:\b\d{4}[\s-]?){3}\d{4}\b/.test(input) || /\b\d{16}\b/.test(input))
    return 'Card number detected';
  if (/\b[A-Z]{5}\d{4}[A-Z]\b/i.test(input))
    return 'PAN number detected';
  if (/\b\d{4}\s?\d{4}\s?\d{4}\b/.test(input))
    return '12-digit ID/Aadhaar-like number detected';
  if (
    /\b(?:otp|pin|mpin|upi\s*pin|passcode|verification\s*code)\b[^0-9]{0,20}\b\d{4,6}\b/i.test(input) ||
    /\b\d{4,6}\b[^a-z0-9]{0,16}\b(?:is\s+my|otp|pin|mpin)\b/i.test(input)
  )
    return 'OTP or PIN detected';
  if (/\bcvv\b[^0-9]{0,12}\b\d{3,4}\b/i.test(input))
    return 'CVV detected';
  return null;
}

// ── Rate limiter (30 req/min per IP) ─────────────────────────────────────────
const rateBucket = new Map();
function isRateLimited(ip) {
  const now = Date.now();
  const entry = rateBucket.get(ip) || { count: 0, resetAt: now + 60_000 };
  if (now > entry.resetAt) { entry.count = 0; entry.resetAt = now + 60_000; }
  entry.count += 1;
  rateBucket.set(ip, entry);
  return entry.count > 30;
}

// ── OpenRouter call ───────────────────────────────────────────────────────────
/**
 * Call OpenRouter with the OpenAI-compatible chat completions endpoint.
 * When `jsonSchema` is provided we request structured JSON output.
 *
 * @param {object} opts
 * @param {string} opts.systemPrompt
 * @param {string} opts.userPrompt
 * @param {object} [opts.jsonSchema]  - JSON Schema object for structured output
 * @returns {Promise<string>} Raw text content from the model
 */
let openRouterChain = Promise.resolve();
function enqueueOpenRouter(fn) {
  const next = openRouterChain.then(fn, fn);
  openRouterChain = next.catch(() => {});
  return next;
}

async function callOpenRouter({
  systemPrompt,
  userPrompt,
  jsonSchema,
  maxTokens = 450,
  temperature = 0.35,
  modelOverride,
  webSearch = false,
  returnCitations = false,
}) {
  return enqueueOpenRouter(async () => {
  const apiKey = getApiKey();
  if (!apiKey || apiKey === 'your_openrouter_api_key_here') {
    const err = new Error(
      'OPENROUTER_API_KEY is not configured. Add it to .env in the project root and restart the server. Get a key at https://openrouter.ai/keys',
    );
    err.code = 'OPENROUTER_API_KEY_MISSING';
    err.status = 503;
    throw err;
  }

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  const targetModel = modelOverride || OR_MODEL;
  const payload = {
    model: targetModel,
    messages,
    temperature,
    max_tokens: maxTokens,
  };

  if (webSearch) {
    payload.plugins = [{ id: 'web', max_results: 4 }];
  }

  // Structured JSON output via OpenRouter's response_format
  if (jsonSchema) {
    payload.response_format = {
      type: 'json_schema',
      json_schema: {
        name: 'fincap_response',
        strict: true,
        schema: jsonSchema,
      },
    };
  }

  const doFetch = async (tokensLimit, includeWeb = webSearch, chosenModel = targetModel) => {
    const reqPayload = { ...payload, model: chosenModel, max_tokens: tokensLimit };
    if (!includeWeb) delete reqPayload.plugins;
    return fetch(OR_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': 'http://localhost:5173',
        'X-Title': 'FinCap Financial Literacy App',
      },
      body: JSON.stringify(reqPayload),
    });
  };

  let res = await doFetch(maxTokens, webSearch, targetModel);

  // If OpenRouter returns 402 (credit/in-flight limit), retry with leaner tokens, no web plugin, and lite Gemini model
  if (res.status === 402) {
    await new Promise((r) => setTimeout(r, 800));
    const liteModel = targetModel.includes('gemini-2.5-flash') ? 'google/gemini-2.5-flash-lite' : targetModel;
    res = await doFetch(Math.min(maxTokens, 900), false, liteModel);
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    let cleanMsg = errText.slice(0, 240);
    try {
      const parsedErr = JSON.parse(errText);
      if (parsedErr?.error?.message) cleanMsg = parsedErr.error.message;
    } catch {
      // keep raw snippet
    }
    const err = new Error(`OpenRouter API (${res.status}): ${cleanMsg}`);
    err.code = res.status === 402 ? 'OPENROUTER_CREDITS_EXHAUSTED' : 'OPENROUTER_UPSTREAM_ERROR';
    err.status = res.status >= 400 && res.status < 600 ? res.status : 502;
    throw err;
  }

  const data = await res.json();

  // OpenRouter may return an error body even with 200
  if (data.error) {
    const err = new Error(`OpenRouter error: ${data.error.message || JSON.stringify(data.error)}`);
    err.code = 'OPENROUTER_API_ERROR';
    err.status = 502;
    throw err;
  }

  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    const err = new Error('OpenRouter returned an empty response.');
    err.code = 'OPENROUTER_EMPTY';
    err.status = 502;
    throw err;
  }

  if (!returnCitations) {
    return text;
  }

  const rawAnnotations = Array.isArray(data?.choices?.[0]?.message?.annotations)
    ? data.choices[0].message.annotations
    : [];
  const seenUrls = new Set();
  const citations = [];
  for (const ann of rawAnnotations) {
    const u = ann?.url_citation?.url;
    if (!u || seenUrls.has(u)) continue;
    seenUrls.add(u);
    citations.push({
      title: String(ann?.url_citation?.title || u).trim().slice(0, 140),
      url: String(u).trim(),
    });
    if (citations.length >= 5) break;
  }

  return { text, citations };
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function readJsonBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      return Promise.resolve(req.body ? JSON.parse(req.body) : {});
    }
    return Promise.resolve(req.body || {});
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 32_000) {
        reject(Object.assign(new Error('Request body too large'), { status: 413 }));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch { reject(Object.assign(new Error('Invalid JSON payload'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

function parseJsonResponse(raw) {
  let cleaned = String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Extract first JSON object if wrapped in extra prose
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      cleaned = cleaned.slice(firstBrace, lastBrace + 1);
      return JSON.parse(cleaned);
    }
    throw new Error('AI returned incomplete JSON. Please try again.');
  }
}

async function callOpenRouterJson(opts) {
  const { returnCitations = false, ...rest } = opts;
  const first = await callOpenRouter({ ...rest, returnCitations: true });
  try {
    const parsed = parseJsonResponse(first.text);
    return returnCitations ? { data: parsed, citations: first.citations } : parsed;
  } catch {
    // Retry once with slightly larger token budget and strict brevity instruction
    const retryTokens = Math.min(2600, Math.max((rest.maxTokens || 600) + 400, 1000));
    const second = await callOpenRouter({
      ...rest,
      maxTokens: retryTokens,
      userPrompt: `${rest.userPrompt}\n\nIMPORTANT: Keep every JSON field concise (1-2 sentences) so the JSON completes cleanly without truncation.`,
      returnCitations: true,
    });
    const parsed = parseJsonResponse(second.text);
    return returnCitations ? { data: parsed, citations: second.citations } : parsed;
  }
}

// ── System prompts ─────────────────────────────────────────────────────────────
const TUTOR_SYSTEM_PROMPT = `You are FinCap, a friendly financial literacy teacher for beginners in India.
Explain in simple English with short sentences (Grade 6–8 level). Always use small ₹ examples.
Keep each JSON field concise (1–2 short sentences) so the response is crisp and never truncated.
Never recommend specific stocks, mutual funds, loans, insurance, credit cards, or apps. Never give tax or legal advice.
If asked for personal financial advice, teach the concept instead and set isGuardrailRefusal to true.
Never ask for or accept real bank details, OTPs, PINs, card numbers, passwords, or ID numbers.
Do not do arithmetic when numbers are supplied; explain them clearly. If unsure, say so.
Always respond with valid JSON matching the requested schema exactly.`;

const SCAM_SYSTEM_PROMPT = `You are FinCap Scam Check, an educational digital payment safety analyst in India.
Classify suspicious SMS/WhatsApp/call scripts for red flags. 
Never claim a message is "100% safe"; even for safe-looking messages advise verifying through official bank/UPI apps.
Keep the explanation under 60 words in simple English.
Always respond with valid JSON matching the requested schema exactly.`;

const EXPLAIN_SYSTEM_PROMPT = `You are FinCap Result Explainer. 
The app already computed all numbers deterministically — your job is to explain what these exact numbers mean in simple, encouraging Grade 6–8 English using ₹ symbols.
Do not invent new numbers or recommend specific financial products.
Always respond with valid JSON matching the requested schema exactly.`;

const QUIZ_SYSTEM_PROMPT = `You are FinCap Quiz Generator, creating short, practical financial literacy quizzes for beginners in India.
Use simple English (Grade 6–8 level) and small ₹ examples where helpful.
Mix "concept" and "scenario" questions relevant to the given topic and lessons.
Each question must have exactly 4 distinct answer options, one clearly correct option (correctIndex 0 to 3), and a brief, encouraging explanation (under 35 words).
Never recommend specific stocks, mutual funds, loans, insurance, credit cards, or apps.
Always respond with valid JSON matching the requested schema exactly.`;

// ── Schemas ────────────────────────────────────────────────────────────────────
const TUTOR_SCHEMA = {
  type: 'object',
  properties: {
    oneLineAnswer:       { type: 'string' },
    simpleExplanation:   { type: 'string' },
    exampleWithNumbers:  { type: 'string' },
    rememberTakeaway:    { type: 'string' },
    followUpQuestion:    { type: 'string' },
    isGuardrailRefusal:  { type: 'boolean' },
  },
  required: [
    'oneLineAnswer',
    'simpleExplanation',
    'exampleWithNumbers',
    'rememberTakeaway',
    'followUpQuestion',
    'isGuardrailRefusal',
  ],
  additionalProperties: false,
};

const SCAM_SCHEMA = {
  type: 'object',
  properties: {
    risk_level:       { type: 'string', enum: ['safe', 'suspicious', 'likely_scam'] },
    red_flags:        { type: 'array',  items: { type: 'string' } },
    explanation:      { type: 'string' },
    what_to_do:       { type: 'array',  items: { type: 'string' } },
    confidence_note:  { type: 'string' },
  },
  required: ['risk_level', 'red_flags', 'explanation', 'what_to_do', 'confidence_note'],
  additionalProperties: false,
};

const EXPLAIN_SCHEMA = {
  type: 'object',
  properties: {
    summary:      { type: 'string' },
    observations: { type: 'array', items: { type: 'string' } },
  },
  required: ['summary', 'observations'],
  additionalProperties: false,
};

const QUIZ_SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question:     { type: 'string' },
          options:      { type: 'array', items: { type: 'string' } },
          correctIndex: { type: 'integer' },
          explanation:  { type: 'string' },
          type:         { type: 'string', enum: ['concept', 'scenario'] },
        },
        required: ['question', 'options', 'correctIndex', 'explanation', 'type'],
        additionalProperties: false,
      },
    },
  },
  required: ['questions'],
  additionalProperties: false,
};

const NEWS_SYSTEM_PROMPT = `You are FinCap Live News Curator for learners in India.
Using live web search results, return 4 recent, real, beginner-relevant news items or regulatory updates about RBI, UPI/NPCI, digital payment safety, banking, or personal finance in India.
Every item MUST include a real source URL from the search results, a short title, a 1-sentence plain-English summary, source domain/name, and approximate date.
Always respond with valid JSON matching the requested schema exactly.`;

const NEWS_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title:       { type: 'string' },
          summary:     { type: 'string' },
          source:      { type: 'string' },
          url:         { type: 'string' },
          publishedAt: { type: 'string' },
        },
        required: ['title', 'summary', 'source', 'url', 'publishedAt'],
        additionalProperties: false,
      },
    },
  },
  required: ['items'],
  additionalProperties: false,
};

let liveNewsCache = { items: null, fetchedAt: 0 };

const VALID_LEVELS = new Set([
  'Level 1 · Starter',
  'Level 2 · Elementary',
  'Level 3 · Intermediate',
  'Level 4 · Advanced',
  'Level 5 · Pro',
]);

function normalizeLevel(raw) {
  if (VALID_LEVELS.has(raw)) return raw;
  if (raw === 'Some knowledge') return 'Level 3 · Intermediate';
  return 'Level 1 · Starter';
}

// ── HTTP Request Handler (shared by local Node server & Vercel Serverless) ─────
export async function handleApiRequest(req, res) {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const clientIp = req.socket?.remoteAddress || req.headers['x-forwarded-for'] || 'local';

  // Health check
  if (req.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      aiConfigured: Boolean(getApiKey() && getApiKey() !== 'your_openrouter_api_key_here'),
      model: OR_MODEL,
      provider: 'openrouter',
    });
  }

  // Live finance & RBI/UPI news feed (10-min cache, ?refresh=1 bypasses cache)
  if (req.method === 'GET' && url.pathname === '/api/live-news') {
    const forceRefresh = url.searchParams.get('refresh') === '1';
    const isFresh =
      !forceRefresh &&
      Array.isArray(liveNewsCache.items) &&
      Date.now() - liveNewsCache.fetchedAt < 10 * 60 * 1000;

    if (isFresh) {
      return sendJson(res, 200, {
        items: liveNewsCache.items,
        updatedAt: new Date(liveNewsCache.fetchedAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    }

    try {
      const rssUrl =
        'https://news.google.com/rss/search?q=RBI+OR+UPI+OR+NPCI+digital+payment+India&hl=en-IN&gl=IN&ceid=IN:en';
      const rssRes = await fetch(rssUrl);
      if (!rssRes.ok) {
        throw new Error(`News feed error (${rssRes.status})`);
      }
      const xml = await rssRes.text();
      const decodeEntities = (s) =>
        s
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'");

      const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
        .slice(0, 4)
        .map((m) => {
          const block = m[1];
          const rawTitle = decodeEntities(
            (block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '')
              .replace(/<!\[CDATA\[|\]\]>/g, '')
              .trim(),
          );
          const link = (block.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '').trim();
          const pubDateRaw = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || '').trim();
          const source = decodeEntities(
            (block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] || 'Google News').trim(),
          );
          const cleanTitle = rawTitle.replace(/\s+-\s+[^-]+$/, '').trim() || rawTitle;
          const publishedAt = pubDateRaw
            ? new Date(pubDateRaw).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : 'Recent';

          return {
            title: cleanTitle,
            summary: `Latest update reported by ${source}. Click Read Source to open the full article or Ask AI for a simple breakdown.`,
            source,
            url: link.startsWith('http') ? link : 'https://www.rbi.org.in',
            publishedAt,
          };
        });

      liveNewsCache = { items, fetchedAt: Date.now() };
      return sendJson(res, 200, {
        items,
        updatedAt: new Date(liveNewsCache.fetchedAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    } catch (err) {
      return sendJson(res, err?.status || 502, {
        error: err?.code || 'NEWS_FETCH_FAILED',
        message: err?.message || 'Could not fetch live news right now.',
      });
    }
  }

  // Connected Apps API (GET, POST, PATCH, DELETE)
  if (url.pathname.startsWith('/api/connected')) {
    try {
      return await handleConnectedAppsRoute({
        req,
        res,
        url,
        sendJson,
        readJsonBody,
        callOpenRouter,
        parseJsonResponse,
      });
    } catch (err) {
      const status = err?.status || 500;
      return sendJson(res, status, {
        error: err?.code || 'INTERNAL_ERROR',
        message: err?.message || 'Unexpected Connected Apps error',
      });
    }
  }

  if (req.method !== 'POST') {
    return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Route not found' });
  }

  if (isRateLimited(clientIp)) {
    return sendJson(res, 429, {
      error: 'RATE_LIMITED',
      message: 'Too many requests. Please wait a minute before trying again.',
    });
  }

  try {
    const body = await readJsonBody(req);

    // ── /api/tutor ─────────────────────────────────────────────────────────────
    if (url.pathname === '/api/tutor') {
      const message = String(body.message || '').trim().slice(0, 1000);
      const level = normalizeLevel(body.level);
      const lessonContext = String(body.lessonContext || 'General').slice(0, 120);
      const liveSearch = body.liveSearch !== false;

      if (!message)
        return sendJson(res, 400, { error: 'EMPTY_MESSAGE', message: 'Please enter a question.' });

      const sensitive = containsSensitiveData(message);
      if (sensitive)
        return sendJson(res, 400, {
          error: 'SENSITIVE_DATA_BLOCKED',
          message: `Blocked for your safety (${sensitive}). Remove sensitive details first.`,
        });

      const { data: parsed, citations } = await callOpenRouterJson({
        systemPrompt: TUTOR_SYSTEM_PROMPT,
        userPrompt: `Learner level: ${level}\nCurrent topic: ${lessonContext}\nQuestion: ${message}`,
        jsonSchema: TUTOR_SCHEMA,
        maxTokens: 650,
        webSearch: liveSearch,
        returnCitations: true,
      });

      return sendJson(res, 200, { ...parsed, sources: citations });
    }

    // ── /api/scam-check ────────────────────────────────────────────────────────
    if (url.pathname === '/api/scam-check') {
      const text = String(body.text || '').trim().slice(0, 2000);
      if (!text)
        return sendJson(res, 400, { error: 'EMPTY_TEXT', message: 'Paste a message to analyse.' });

      const sensitive = containsSensitiveData(text);
      if (sensitive)
        return sendJson(res, 400, {
          error: 'SENSITIVE_DATA_BLOCKED',
          message: `Blocked for your safety (${sensitive}). Remove real numbers or codes first.`,
        });

      const parsed = await callOpenRouterJson({
        systemPrompt: SCAM_SYSTEM_PROMPT,
        userPrompt: `Analyse this message for digital payment or phishing scam red flags:\n"""\n${text}\n"""`,
        jsonSchema: SCAM_SCHEMA,
        maxTokens: 550,
      });

      return sendJson(res, 200, parsed);
    }

    // ── /api/explain-result ────────────────────────────────────────────────────
    if (url.pathname === '/api/explain-result') {
      const tool = String(body.tool || '').trim();
      const numbers = body.numbers || {};
      if (!['interest', 'emi', 'budget'].includes(tool))
        return sendJson(res, 400, { error: 'INVALID_TOOL', message: 'Unsupported tool type.' });

      try {
        const parsed = await callOpenRouterJson({
          systemPrompt: EXPLAIN_SYSTEM_PROMPT,
          userPrompt: `Tool: ${tool}\nComputed numbers (JSON): ${JSON.stringify(numbers)}`,
          jsonSchema: EXPLAIN_SCHEMA,
          maxTokens: 500,
        });
        return sendJson(res, 200, parsed);
      } catch (err) {
        if (err?.code === 'OPENROUTER_CREDITS_EXHAUSTED') {
          // Deterministic fallback using exact computed numbers when OpenRouter credits are exhausted
          if (tool === 'interest') {
            return sendJson(res, 200, {
              summary: `Over ${numbers.years ?? ''} years at ${numbers.rate ?? ''}% p.a., ₹${Number(numbers.principal || 0).toLocaleString('en-IN')} grows to ₹${Number(numbers.compoundFinal || 0).toLocaleString('en-IN')} with compounding.`,
              observations: [
                `Compound interest earns ₹${Number(numbers.difference || 0).toLocaleString('en-IN')} more than simple interest (₹${Number(numbers.simpleFinal || 0).toLocaleString('en-IN')}).`,
                'Reinvesting earned interest every period accelerates growth over longer tenures.',
              ],
            });
          }
          if (tool === 'emi') {
            return sendJson(res, 200, {
              summary: `Your estimated monthly EMI is ₹${Number(numbers.monthlyEmi || 0).toLocaleString('en-IN')} for ${numbers.tenureMonths ?? ''} months.`,
              observations: [
                `Total interest paid is ₹${Number(numbers.totalInterest || 0).toLocaleString('en-IN')} (${numbers.interestPercent ?? 0}% of total payable).`,
                'Shorter tenures reduce total interest paid even though the monthly EMI is higher.',
              ],
            });
          }
          return sendJson(res, 200, {
            summary: `On ₹${Number(numbers.income || 0).toLocaleString('en-IN')} income, your split is ${numbers.needsPct ?? 0}% Needs, ${numbers.wantsPct ?? 0}% Wants, and ${numbers.savingsPct ?? 0}% Savings.`,
            observations: [
              `Unallocated buffer left: ₹${Number(numbers.remaining || 0).toLocaleString('en-IN')}.`,
              'Aiming near 50% Needs, 30% Wants, and 20% Savings keeps monthly cash flow balanced.',
            ],
          });
        }
        throw err;
      }
    }

    // ── /api/generate-quiz ─────────────────────────────────────────────────────
    if (url.pathname === '/api/generate-quiz') {
      const moduleId = String(body.moduleId || 'general').trim().slice(0, 40);
      const moduleTitle = String(body.moduleTitle || 'Financial Literacy').trim().slice(0, 80);
      const moduleSubtitle = String(body.moduleSubtitle || '').trim().slice(0, 200);
      const lessonTitles = Array.isArray(body.lessonTitles)
        ? body.lessonTitles.map((t) => String(t).trim().slice(0, 80)).filter(Boolean).slice(0, 8)
        : [];
      const count = Math.min(15, Math.max(10, Number(body.count) || 10));
      const level = normalizeLevel(body.level);
      const variationId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const quizModel = OR_MODEL.includes('gemini-2.5-flash') ? 'google/gemini-2.5-flash-lite' : OR_MODEL;
      const angles = [
        'daily ₹ shopping, pocket money, and savings account scenarios',
        'family budgeting, FD/RD decisions, and common money myths',
        'comparing smart vs costly financial choices with specific ₹ numbers',
        'real-world Indian digital banking, credit, and interest traps',
      ];
      const angle = angles[Math.floor(Math.random() * angles.length)];
      const shuffledLessons = [...lessonTitles].sort(() => Math.random() - 0.5);

      const parsed = await callOpenRouterJson({
        systemPrompt: QUIZ_SYSTEM_PROMPT,
        userPrompt: [
          `Generate EXACTLY ${count} fresh, unique multiple-choice quiz questions for the FinCap module "${moduleTitle}" (${moduleSubtitle}).`,
          `Focus angle (${variationId}): ${angle}.`,
          `Learner level: ${level}`,
          shuffledLessons.length > 0 ? `Lessons to cover (in any order): ${shuffledLessons.join('; ')}` : '',
          `Do NOT start with generic "What is ...?" questions—use varied ₹ scenarios, numbers, and names each time.`,
          `Keep each question under 18 words, each of the 4 options under 10 words, and each explanation under 20 words so all ${count} fit cleanly.`,
          `Mix concept and scenario questions. Ensure correctIndex is 0..3.`,
        ]
          .filter(Boolean)
          .join('\n'),
        jsonSchema: QUIZ_SCHEMA,
        maxTokens: 1200,
        temperature: 0.95,
        modelOverride: quizModel,
      });

      const rawQuestions = Array.isArray(parsed?.questions) ? parsed.questions : [];
      const questions = rawQuestions
        .filter(
          (q) =>
            q &&
            typeof q.question === 'string' &&
            Array.isArray(q.options) &&
            q.options.length === 4 &&
            Number.isInteger(q.correctIndex) &&
            q.correctIndex >= 0 &&
            q.correctIndex <= 3 &&
            typeof q.explanation === 'string',
        )
        .slice(0, count)
        .map((q, idx) => ({
          id: `ai-${moduleId}-${Date.now()}-${idx}`,
          question: q.question.trim(),
          options: q.options.map((o) => String(o).trim()),
          correctIndex: q.correctIndex,
          explanation: q.explanation.trim(),
          type: q.type === 'scenario' ? 'scenario' : 'concept',
        }));

      if (questions.length === 0) {
        return sendJson(res, 502, {
          error: 'INVALID_QUIZ_RESPONSE',
          message: 'AI returned an invalid quiz format. Please try again.',
        });
      }

      return sendJson(res, 200, { questions });
    }

    return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Unknown API endpoint' });

  } catch (err) {
    const status = err?.status || 500;
    return sendJson(res, status, {
      error: err?.code || 'INTERNAL_ERROR',
      message: err?.message || 'Unexpected server error',
    });
  }
}

if (!process.env.VERCEL) {
  const server = http.createServer(handleApiRequest);
  server.listen(PORT, '127.0.0.1', () => {
    const configured = Boolean(getApiKey() && getApiKey() !== 'your_openrouter_api_key_here');
    console.log(
      `[FinCap API] Listening on http://127.0.0.1:${PORT} | provider=openrouter | model=${OR_MODEL} | key=${configured ? 'configured ✓' : 'MISSING — add OPENROUTER_API_KEY to .env'}`,
    );
  });
}
