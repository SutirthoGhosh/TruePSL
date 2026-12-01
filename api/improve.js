// Vercel serverless function — AI looks-improvement coaching.
// Accepts the measured facial ratios (never the photo) and returns tailored,
// actionable advice. The API key lives in env vars only — never in source.
//
// Works with any OpenAI-compatible endpoint. Examples:
//   OpenAI:   OPENAI_API_KEY=sk-...            OPENAI_MODEL=gpt-4o-mini
//   Gemini:   OPENAI_API_KEY=<google-ai-key>
//             OPENAI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
//             OPENAI_MODEL=gemini-2.0-flash
//   Groq:     OPENAI_API_KEY=gsk-...           OPENAI_BASE_URL=https://api.groq.com/openai/v1
//
// Env:
//   OPENAI_API_KEY   (required)  provider secret
//   OPENAI_MODEL     (optional)  default "gpt-4o-mini"
//   OPENAI_BASE_URL  (optional)  OpenAI-compatible endpoint
//                               default "https://api.openai.com/v1"

const SYSTEM_PROMPT = `You are a concise, science-minded grooming and self-improvement coach.
You are given a person's measured facial geometry ratios (0-100 sub-scores, 100 = ideal)
and their overall PSL-style score. Give practical, non-toxic, realistic advice on how to
improve their appearance through things they can actually control: skincare, grooming,
hair, facial hair, body composition, posture, sleep, style and photography.
Do NOT promise bone changes. Do NOT be cruel. Be specific and prioritized.
Respond with STRICT JSON only, shaped as:
{"tips":[{"category":string,"title":string,"body":string}]}
Return 4 to 6 tips, ordered by impact. Each "body" is 1-3 sentences.`;

function stripFences(text) {
  if (typeof text !== 'string') return '{}';
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return (fenced ? fenced[1] : text).trim();
}

function buildUserPrompt(payload) {
  const { psl, tier, metrics } = payload || {};
  const lines = (Array.isArray(metrics) ? metrics : [])
    .map(
      (m) =>
        `- ${m.label}: value ${m.formatted}, ideal ${m.idealLabel}, sub-score ${Math.round(
          m.subScore,
        )}/100`,
    )
    .join('\n');
  return `Overall PSL-style score: ${psl} (${tier}).\nMeasured metrics:\n${lines}\n\nPrioritize the lowest sub-scores. Give the highest-impact improvements first.`;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'POST');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  // Accept whichever provider key name is configured. A Google/Gemini key
  // auto-selects the Gemini OpenAI-compatible endpoint and a sensible model.
  const apiKey =
    process.env.OPENAI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.statusCode = 503;
    res.end(
      JSON.stringify({
        error:
          'AI coaching is not configured (set OPENAI_API_KEY, GOOGLE_API_KEY, or GEMINI_API_KEY).',
      }),
    );
    return;
  }

  let payload;
  try {
    payload = req.body && typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');
  } catch {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Invalid JSON body.' }));
    return;
  }

  const isGoogleKey = !process.env.OPENAI_API_KEY && Boolean(apiKey);
  const model =
    process.env.OPENAI_MODEL || (isGoogleKey ? 'gemini-2.0-flash' : 'gpt-4o-mini');
  const baseUrl = (
    process.env.OPENAI_BASE_URL ||
    (isGoogleKey
      ? 'https://generativelanguage.googleapis.com/v1beta/openai'
      : 'https://api.openai.com/v1')
  ).replace(/\/$/, '');

  try {
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: buildUserPrompt(payload) },
    ];

    const call = (body) =>
      fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
      });

    // Prefer JSON mode; some providers/models reject response_format, so retry
    // once without it on a 400 before giving up.
    let upstream = await call({ model, temperature: 0.7, response_format: { type: 'json_object' }, messages });
    if (upstream.status === 400) {
      upstream = await call({ model, temperature: 0.7, messages });
    }

    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => '');
      res.statusCode = 502;
      res.end(
        JSON.stringify({
          error: `AI provider error (${upstream.status}).`,
          detail: detail.slice(0, 300),
        }),
      );
      return;
    }

    const data = await upstream.json();
    const content = data?.choices?.[0]?.message?.content || '{}';
    let parsed;
    try {
      parsed = JSON.parse(stripFences(content));
    } catch {
      res.statusCode = 502;
      res.end(JSON.stringify({ error: 'AI returned an unparseable response.' }));
      return;
    }

    const tips = Array.isArray(parsed.tips) ? parsed.tips.slice(0, 6) : [];
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ tips }));
  } catch (error) {
    res.statusCode = 500;
    res.end(
      JSON.stringify({
        error: 'AI request failed.',
        detail: error instanceof Error ? error.message : String(error),
      }),
    );
  }
}