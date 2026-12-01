/* ============ SETTINGS: edit these to match your product ============ */
const API = {
  base: 'https://api.dataflow.ai/v1',
  live: false,      // set true once your API exists, to enable the Send button
  statusUrl: ''     // e.g. a Statuspage URL ending in /api/v2/status.json. Empty hides the status pill
};

// Example pricing in USD per 1,000 tokens. Replace with your real rates.
const MODELS = [
  { id: 'gpt-4-turbo', name: 'OpenAI GPT-4 Turbo', provider: 'OpenAI', type: 'closed', tags: ['text', 'code'], badge: 'Most popular', in: 0.01, out: 0.03,
    desc: 'Advanced language model for complex reasoning, coding and analysis.', features: ['Text generation', 'Code completion', 'Data analysis', 'Creative writing'] },
  { id: 'claude-3-opus', name: 'Claude 3 Opus', provider: 'Anthropic', type: 'closed', tags: ['text', 'code'], badge: 'Best reasoning', in: 0.015, out: 0.075,
    desc: 'Highly capable model with strong reasoning and safety features.', features: ['Complex reasoning', 'Document analysis', 'Creative tasks', 'Code review'] },
  { id: 'gemini-pro', name: 'Google Gemini Pro', provider: 'Google', type: 'closed', tags: ['text', 'code', 'multimodal'], badge: 'Multimodal', in: 0.0005, out: 0.0015,
    desc: 'Multimodal AI with strong performance across text, image and code.', features: ['Multimodal processing', 'Code generation', 'Mathematical reasoning', 'Image understanding'] },
  { id: 'llama-3-70b', name: 'Meta Llama 3', provider: 'Meta', type: 'open', tags: ['text'], badge: 'Open source', in: 0.0009, out: 0.0009,
    desc: 'Open-source model with excellent performance and customization options.', features: ['Text generation', 'Conversation', 'Summarization', 'Custom fine-tuning'] }
];
/* ==================================================================== */

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const usd = n => '$' + (n >= 1 ? n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : n.toFixed(n < 0.01 ? 5 : 4).replace(/0+$/, '').replace(/\.$/, ''));
const CHECK = '<svg class="check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

document.addEventListener('DOMContentLoaded', () => {
  $('#year').textContent = new Date().getFullYear();
  $('#base-url').textContent = API.base;
  initStars(); initNav(); initToc(); initStatus(); initToTop();
  initModels(); initSnippets(); initCopy(); initPlayground(); initCalc();
  initSpeechRecognition(); initSpeechSynthesis();
});

/* ---------- Small helpers ---------- */
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1800);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); }
  catch (e) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
}

/* ---------- Stars (fewer, and none if the visitor prefers less motion) ---------- */
function initStars() {
  const c = $('#stars-container');
  if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const n = innerWidth < 700 ? 40 : 90, frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const s = document.createElement('div'), size = Math.random() * 2 + 1;
    s.className = 'star';
    s.style.cssText = `width:${size}px;height:${size}px;top:${Math.random() * 100}vh;left:${Math.random() * 100}vw;animation-duration:${Math.random() * 3 + 2}s;animation-delay:${Math.random() * 3}s`;
    frag.appendChild(s);
  }
  c.appendChild(frag);
}

/* ---------- Nav ---------- */
function initNav() {
  const links = $('#navLinks'), burger = $('#hamburger');
  const set = open => { links.classList.toggle('active', open); burger.classList.toggle('active', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => set(!links.classList.contains('active')));
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', e => e.key === 'Escape' && set(false));
}

/* ---------- Sidebar highlight ---------- */
function initToc() {
  const links = $$('.toc a'), map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { links.forEach(a => a.classList.remove('on')); map.get(e.target.id)?.classList.add('on'); } });
  }, { rootMargin: '-20% 0px -70% 0px' });
  map.forEach((_, id) => { const el = document.getElementById(id); el && io.observe(el); });
}

/* ---------- Live status pill (hidden unless you set statusUrl) ---------- */
async function initStatus() {
  if (!API.statusUrl) return;
  const pill = $('#status-pill');
  try {
    const d = await (await fetch(API.statusUrl)).json();
    const ok = (d.status?.indicator || d.indicator) === 'none';
    pill.querySelector('span').textContent = d.status?.description || (ok ? 'All systems operational' : 'Service issue');
    pill.className = 'status-pill ' + (ok ? 'ok' : 'bad'); pill.href = API.statusUrl.replace(/\/api\/.*$/, ''); pill.hidden = false;
  } catch (e) { /* stay hidden rather than show a wrong status */ }
}

function initToTop() {
  const b = $('#to-top');
  addEventListener('scroll', () => { b.hidden = scrollY < 800; }, { passive: true });
  b.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ---------- Models: cards, filter, sortable table ---------- */
let filter = 'all', sortKey = 'name', sortDir = 1;
function matches(m) { return filter === 'all' || m.type === filter || m.tags.includes(filter); }

function initModels() {
  const filters = [['all', 'All'], ['closed', 'Hosted'], ['open', 'Open source'], ['multimodal', 'Multimodal'], ['code', 'Code']];
  $('#model-filters').innerHTML = filters.map(([k, l]) => `<button class="chip" data-f="${k}" aria-pressed="${k === 'all'}">${l}</button>`).join('');
  $('#model-filters').addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    filter = b.dataset.f; $$('#model-filters .chip').forEach(c => c.setAttribute('aria-pressed', c === b)); renderModels();
  });
  $$('#model-table th[data-sort]').forEach(th => {
    const go = () => { sortDir = sortKey === th.dataset.sort ? -sortDir : 1; sortKey = th.dataset.sort; renderModels(); };
    th.addEventListener('click', go); th.addEventListener('keydown', e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), go()));
  });
  $('#cards').addEventListener('click', e => {
    const b = e.target.closest('[data-try]'); if (!b) return;
    $('#pg-model').value = b.dataset.try; updateBody(); $('#playground').scrollIntoView({ behavior: 'smooth' });
  });
  renderModels();
}

function renderModels() {
  const list = MODELS.filter(matches);
  $('#cards').innerHTML = list.length ? list.map(m => `
    <article class="card">
      <span class="badge">${esc(m.badge)}</span>
      <div class="card-title"><h3>${esc(m.name)}</h3><span class="provider">${esc(m.provider)}</span></div>
      <p class="card-desc">${esc(m.desc)}</p>
      <div class="price-line"><span>Input <b>${usd(m.in)}</b></span><span>Output <b>${usd(m.out)}</b></span><span>per 1K tokens</span></div>
      <ul class="features-list">${m.features.map(f => `<li>${CHECK}${esc(f)}</li>`).join('')}</ul>
      <button class="btn-try" type="button" data-try="${esc(m.id)}"><span>Try ${esc(m.name.split(' ').slice(-2).join(' '))}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></button>
    </article>`).join('') : '<p class="fine">No models match that filter.</p>';
  const sorted = [...list].sort((a, b) => (a[sortKey] > b[sortKey] ? 1 : a[sortKey] < b[sortKey] ? -1 : 0) * sortDir);
  $('#model-table tbody').innerHTML = sorted.map(m =>
    `<tr><td>${esc(m.name)}</td><td>${esc(m.provider)}</td><td>${m.type === 'open' ? 'Open source' : 'Hosted'}</td><td>${usd(m.in)}</td><td>${usd(m.out)}</td><td><code>${esc(m.id)}</code></td></tr>`).join('');
  $$('#model-table th[data-sort]').forEach(th => th.setAttribute('aria-sort', th.dataset.sort === sortKey ? (sortDir > 0 ? 'ascending' : 'descending') : 'none'));
}

/* ---------- Quickstart code samples ---------- */
const SNIPPETS = {
  curl: m => `curl ${API.base}/chat/completions \\
  -H "Authorization: Bearer $DATAFLOW_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "${m}",
    "messages": [{ "role": "user", "content": "Hello!" }]
  }'`,
  js: m => `const res = await fetch("${API.base}/chat/completions", {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${process.env.DATAFLOW_API_KEY}\`,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    model: "${m}",
    messages: [{ role: "user", content: "Hello!" }]
  })
});
if (!res.ok) throw new Error(\`Request failed: \${res.status}\`);
const data = await res.json();
console.log(data.choices[0].message.content);`,
  py: m => `import os, requests

res = requests.post(
    "${API.base}/chat/completions",
    headers={"Authorization": f"Bearer {os.environ['DATAFLOW_API_KEY']}"},
    json={
        "model": "${m}",
        "messages": [{"role": "user", "content": "Hello!"}],
    },
    timeout=30,
)
res.raise_for_status()
print(res.json()["choices"][0]["message"]["content"])`
};
function initSnippets() {
  const show = lang => {
    $('#qs-code code').textContent = SNIPPETS[lang](MODELS[0].id);
    $$('.tab').forEach(t => { const on = t.dataset.lang === lang; t.classList.toggle('active', on); t.setAttribute('aria-selected', on); });
  };
  $$('.tab').forEach(t => t.addEventListener('click', () => show(t.dataset.lang)));
  show('curl');
}

/* ---------- Copy buttons ---------- */
function initCopy() {
  document.addEventListener('click', async e => {
    const b = e.target.closest('.copy'); if (!b) return;
    const target = $(b.dataset.copy); if (!target) return;
    await copyText(target.innerText.trim());
    b.textContent = 'Copied'; b.classList.add('done');
    setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('done'); }, 1500);
  });
}

/* ---------- Playground ---------- */
function bodyObj() {
  return { model: $('#pg-model').value, messages: [{ role: 'user', content: $('#pg-prompt').value }],
    temperature: Number($('#pg-temp').value), max_tokens: Math.max(1, parseInt($('#pg-max').value, 10) || 256) };
}
function updateBody() { $('#pg-body code').textContent = JSON.stringify(bodyObj(), null, 2); }

function initPlayground() {
  const opts = MODELS.map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
  $('#pg-model').innerHTML = opts; $('#c-model').innerHTML = opts;
  ['#pg-model', '#pg-prompt', '#pg-temp', '#pg-max'].forEach(s => $(s).addEventListener('input', () => { $('#pg-temp-v').textContent = $('#pg-temp').value; updateBody(); }));
  updateBody();

  $('#pg-copy-curl').addEventListener('click', async () => {
    const json = JSON.stringify(bodyObj()).replace(/'/g, "'\\''");
    await copyText(`curl ${API.base}/chat/completions \\\n  -H "Authorization: Bearer $DATAFLOW_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '${json}'`);
    toast('cURL command copied');
  });

  const ERR = { 400: 'Bad request. Check the JSON.', 401: 'Invalid or missing API key.', 403: 'Your key cannot use this model.', 404: 'Endpoint or model not found.', 429: 'Rate limit reached. Wait and retry.', 500: 'Server error. Try again shortly.', 503: 'Provider unavailable. Try another model.' };
  $('#pg-send').addEventListener('click', async () => {
    const out = $('#pg-resp code'), key = $('#pg-key').value.trim();
    if (!API.live) { out.textContent = 'Sending is switched off. Set API.live = true in api.js once your API is running.\nUntil then, copy the request and run it from your terminal.'; return; }
    if (!key) { out.textContent = 'Enter your API key first.'; return; }
    const btn = $('#pg-send'), t0 = performance.now(); btn.disabled = true; btn.textContent = 'Sending…'; out.textContent = '';
    try {
      const r = await fetch(API.base + '/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(bodyObj()) });
      const text = await r.text(); let shown = text;
      try { shown = JSON.stringify(JSON.parse(text), null, 2); } catch (e) {}
      out.textContent = r.ok ? shown : `${r.status}: ${ERR[r.status] || 'Request failed.'}\n\n${shown}`;
    } catch (e) { out.textContent = 'Network error. Check your connection and that the API allows requests from this site (CORS).'; }
    finally { btn.disabled = false; btn.textContent = 'Send request'; $('#pg-time').textContent = Math.round(performance.now() - t0) + ' ms'; }
  });
}

/* ---------- Cost calculator ---------- */
function initCalc() {
  const calc = () => {
    const m = MODELS.find(x => x.id === $('#c-model').value) || MODELS[0];
    const i = Math.max(0, +$('#c-in').value || 0), o = Math.max(0, +$('#c-out').value || 0), r = Math.max(0, +$('#c-req').value || 0);
    const one = i / 1000 * m.in + o / 1000 * m.out;
    $('#r-one').textContent = usd(one); $('#r-day').textContent = usd(one * r); $('#r-month').textContent = usd(one * r * 30);
  };
  ['#c-model', '#c-in', '#c-out', '#c-req'].forEach(s => $(s).addEventListener('input', calc)); calc();
}

/* ---------- Speech recognition (browser feature) ---------- */
function initSpeechRecognition() {
  const output = $('#recognition-output'), hintsEl = $('#hints'), preview = $('#color-preview'), startBtn = $('#start-btn');
  const colors = ['aqua','azure','beige','bisque','black','blue','brown','chocolate','coral','crimson','cyan','fuchsia','gold','goldenrod','gray','green','indigo','ivory','khaki','lavender','lime','magenta','maroon','navy','olive','orange','orchid','pink','plum','purple','red','salmon','silver','teal','tomato','turquoise','violet','wheat','white','yellow'];
  hintsEl.innerHTML = colors.map(c => `<span class="hint"><i style="background:${c}"></i>${c}</span>`).join('');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { output.textContent = 'Speech recognition works in Chrome, Edge and Safari. Try one of those.'; startBtn.disabled = true; return; }
  const rec = new SR(); rec.lang = 'en-US'; rec.continuous = false; rec.interimResults = false; rec.maxAlternatives = 1;
  startBtn.addEventListener('click', () => {
    try { rec.start(); output.textContent = 'Listening…'; startBtn.disabled = true; }
    catch (e) { output.textContent = 'Could not start listening. Try again.'; startBtn.disabled = false; }
  });
  rec.onresult = ev => {
    const raw = ev.results[0][0].transcript.trim().toLowerCase(), color = raw.replace(/[^\w\s]|_/g, '').trim();
    if (colors.includes(color)) { output.textContent = `Recognized: ${color}`; preview.style.backgroundColor = color; speak(`Color changed to ${color}`); }
    else output.textContent = `Unrecognized color: "${raw}"`;
  };
  rec.onspeechend = () => rec.stop();
  rec.onnomatch = () => { output.textContent = 'No match found.'; };
  rec.onerror = e => { output.textContent = e.error === 'not-allowed' ? 'Microphone access was blocked. Allow it in your browser settings.' : `Error: ${e.error}`; };
  rec.onend = () => { startBtn.disabled = false; };
}

/* ---------- Speech synthesis (browser feature) ---------- */
function initSpeechSynthesis() {
  const form = $('#tts-form'), input = $('#tts-input'), rate = $('#rate'), pitch = $('#pitch'), sel = $('#voiceSelect');
  if (!('speechSynthesis' in window)) { form.querySelector('button').disabled = true; return; }
  const synth = speechSynthesis; let voices = [];
  const fill = () => { voices = synth.getVoices(); sel.innerHTML = voices.map(v => `<option value="${esc(v.name)}">${esc(v.name)} (${esc(v.lang)})${v.default ? ' — default' : ''}</option>`).join(''); };
  fill(); synth.onvoiceschanged = fill;
  rate.addEventListener('input', () => { $('#rate-value').textContent = rate.value; });
  pitch.addEventListener('input', () => { $('#pitch-value').textContent = pitch.value; });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const u = new SpeechSynthesisUtterance(input.value), v = voices.find(x => x.name === sel.value);
    if (v) u.voice = v; u.rate = +rate.value; u.pitch = +pitch.value;
    synth.cancel(); synth.speak(u);
  });
}
function speak(text) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text); speechSynthesis.cancel(); speechSynthesis.speak(u);
}