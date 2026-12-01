const SYSTEM = `Explain facial-landmark measurements in a neutral, educational way. For each measurement explain what geometric landmarks it compares and how camera angle, pose, expression, perspective, image quality, and landmark detection can affect it. Do not rate attractiveness, give a beauty/PSL score, rank features, label values good/bad/ideal, or recommend changing a person's body or face. Emphasize that measurements are not objective standards and cannot determine a person's worth. Keep the response concise, accessible, and non-judgmental. Plain text only.`;
export default async function handler(req, res) {
  if (req.method !== 'POST') { res.statusCode = 405; res.setHeader('Allow','POST'); return res.end(JSON.stringify({error:'Method not allowed'})); }
  const key = process.env.OPENAI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;
  if (!key) { res.statusCode=503; return res.end(JSON.stringify({error:'AI provider is not configured. Add an API key in Vercel environment settings.'})); }
  let body; try { body = typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}'); } catch { res.statusCode=400; return res.end(JSON.stringify({error:'Invalid JSON'})); }
  const metrics = Array.isArray(body.metrics) ? body.metrics.slice(0,10) : [];
  const google = !process.env.OPENAI_API_KEY && Boolean(key);
  const model = process.env.OPENAI_MODEL || (google ? 'gemini-2.0-flash' : 'gpt-4o-mini');
  const base = (process.env.OPENAI_BASE_URL || (google ? 'https://generativelanguage.googleapis.com/v1beta/openai' : 'https://api.openai.com/v1')).replace(/\/$/,'');
  try {
    const call = (format) => fetch(base+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({model,temperature:0.4,messages:[{role:'system',content:SYSTEM},{role:'user',content:'Explain these measurements and limitations: '+JSON.stringify(metrics)}],...(format?{response_format:{type:'json_object'}}:{})})});
    let upstream=await call(true); if(upstream.status===400) upstream=await call(false);
    if(!upstream.ok){res.statusCode=502;return res.end(JSON.stringify({error:'AI provider returned an error.'}));}
    const data=await upstream.json(); const explanation=data?.choices?.[0]?.message?.content || '';
    res.statusCode=200;res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({explanation}));
  } catch { res.statusCode=500; return res.end(JSON.stringify({error:'AI request failed.'})); }
}
