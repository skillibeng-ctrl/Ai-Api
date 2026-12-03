/* ============ SETTINGS: edit these to match your product ============ */
const API = {
  base: 'https://api.dataflow.ai/v1',
  live: false,      // set true once your API exists, to enable the Send button
  statusUrl: ''     // e.g. a Statuspage URL ending in /api/v2/status.json. Empty hides the status pill
};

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

// FIX: usd() now always trims trailing zeros consistently and handles 0
const usd = n => {
  if (!n) return '$0';
  const s = n >= 1
    ? n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : n.toFixed(n < 0.01 ? 5 : 4).replace(/0+$/, '').replace(/\.$/, '');
  return '$' + s;
};

const CHECK = '<svg class="check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

document.addEventListener('DOMContentLoaded', () => {
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
  const base = $('#base-url'); if (base) base.textContent = API.base;
  initStars(); initNav(); initToc(); initStatus(); initToTop();
  initModels(); initSnippets(); initCopy(); initPlayground(); initCalc();
  initSpeechRecognition(); initSpeechSynthesis();
});

/* ---------- helpers ---------- */
function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1800);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); }
  catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    ta.remove();
  }
}

/* ---------- stars ---------- */
function initStars() {
  const c = $('#stars-container');
  if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const n = innerWidth < 700 ? 40 : 90, frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const s = document.createElement('div'), size = Math.random() * 2 + 1;
    s.className = 'star';
    // FIX: negative delay so animation is already mid-cycle on load
    s.style.cssText = `width:${size}px;height:${size}px;top:${Math.random() * 100}vh;left:${Math.random() * 100}vw;animation-duration:${Math.random() * 3 + 2}s;animation-delay:-${Math.random() * 3}s`;
    frag.appendChild(s);
  }
  c.appendChild(frag);
}

/* ---------- nav ---------- */
function initNav() {
  const links = $('#navLinks'), burger = $('#hamburger');
  if (!links || !burger) return;
  const set = open => {
    links.classList.toggle('active', open);
    burger.classList.toggle('active', open);
    burger.setAttribute('aria-expanded', String(open));
  };
  burger.addEventListener('click', () => set(!links.classList.contains('active')));
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', e => e.key === 'Escape' && set(false));
}

/* ---------- toc highlight ---------- */
function initToc() {
  const links = $$('.toc a');
  if (!links.length) return;
  const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        links.forEach(a => a.classList.remove('on'));
        map.get(e.target.id)?.classList.add('on');
      }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  map.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });
}

/* ---------- status pill ---------- */
async function initStatus() {
  if (!API.statusUrl) return;
  const pill = $('#status-pill'); if (!pill) return;
  try {
    const d = await (await fetch(API.statusUrl)).json();
    const ok = (d.status?.indicator || d.indicator) === 'none';
    pill.querySelector('span').textContent =
      d.status?.description || (ok ? 'All systems operational' : 'Service issue');
    // FIX: use classList so we don't wipe other classes
    pill.classList.add(ok ? 'ok' : 'bad');
    pill.href = API.statusUrl.replace(/\/api\/.*$/, '');
    pill.hidden = false;
  } catch (e) { /* stay hidden */ }
}

function initToTop() {
  const b = $('#to-top'); if (!b) return;
  addEventListener('scroll', () => { b.hidden = scrollY < 800; }, { passive: true });
  b.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ---------- models ---------- */
let activeFilter = 'all';   // FIX: was `filter` (shadowed Array#filter)
let sortKey = 'name', sortDir = 1;
const matches = m => activeFilter === 'all' || m.type === activeFilter || m.tags.includes(activeFilter);

function initModels() {
  const filtersHost = $('#model-filters');
  const filters = [['all', 'All'], ['closed', 'Hosted'], ['open', 'Open source'], ['multimodal', 'Multimodal'], ['code', 'Code']];
  if (filtersHost) {
    filtersHost.innerHTML = filters.map(([k, l]) =>
      `<button class="chip" data-f="${k}" aria-pressed="${k === 'all'}">${l}</button>`).join('');
    filtersHost.addEventListener('click', e => {
      const b = e.target.closest('[data-f]'); if (!b) return;
      activeFilter = b.dataset.f;
      $$('#model-filters .chip').forEach(c => c.setAttribute('aria-pressed', String(c === b)));
      renderModels();
    });
  }
  $$('#model-table th[data-sort]').forEach(th => {
    const go = () => {
      sortDir = sortKey === th.dataset.sort ? -sortDir : 1;
      sortKey = th.dataset.sort;
      renderModels();
    };
    th.addEventListener('click', go);
    th.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
    });
  });
  const cards = $('#cards');
  if (cards) {
    cards.addEventListener('click', e => {
      const b = e.target.closest('[data-try]'); if (!b) return;
      const sel = $('#pg-model'); if (sel) sel.value = b.dataset.try;
      updateBody();
      $('#playground')?.scrollIntoView({ behavior: 'smooth' });
    });
  }
  renderModels();
}

function renderModels() {
  const list = MODELS.filter(matches);
  const cards = $('#cards');
  if (cards) {
    cards.innerHTML = list.length ? list.map(m => `
      <article class="card">
        <span class="badge">${esc(m.badge)}</span>
        <div class="card-title"><h3>${esc(m.name)}</h3><span class="provider">${esc(m.provider)}</span></div>
        <p class="card-desc">${esc(m.desc)}</p>
        <div class="price-line"><span>Input <b>${usd(m.in)}</b></span><span>Output <b>${usd(m.out)}</b></span><span>per 1K tokens</span></div>
        <ul class="features-list">${m.features.map(f => `<li>${CHECK}${esc(f)}</li>`).join('')}</ul>
        <button class="btn-try" type="button" data-try="${esc(m.id)}"><span>Try ${esc(m.name.split(' ').slice(-2).join(' '))}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></button>
      </article>`).join('') : '<p class="fine">No models match that filter.</p>';
  }
  const sorted = [...list].sort((a, b) => {
    const av = a[sortKey], bv = b[sortKey];
    return (av > bv ? 1 : av < bv ? -1 : 0) * sortDir;
  });
  const tbody = $('#model-table tbody');
  if (tbody) {
    tbody.innerHTML = sorted.map(m =>
      `<tr><td>${esc(m.name)}</td><td>${esc(m.provider)}</td><td>${m.type === 'open' ? 'Open source' : 'Hosted'}</td><td>${usd(m.in)}</td><td>${usd(m.out)}</td><td><code>${esc(m.id)}</code></td></tr>`
    ).join('');
  }
  $$('#model-table th[data-sort]').forEach(th =>
    th.setAttribute('aria-sort',
      th.dataset.sort === sortKey ? (sortDir > 0 ? 'ascending' : 'descending') : 'none'));
}

/* ---------- snippets ---------- */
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
    const codeEl = $('#qs-code code');
    if (codeEl) codeEl.textContent = SNIPPETS[lang](MODELS[0].id);
    $$('.tab').forEach(t => {
      const on = t.dataset.lang === lang;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', String(on));
    });
  };
  $$('.tab').forEach(t => t.addEventListener('click', () => show(t.dataset.lang)));
  show('curl');
}

/* ---------- copy buttons ---------- */
function initCopy() {
  document.addEventListener('click', async e => {
    const b = e.target.closest('.copy'); if (!b) return;
    const target = $(b.dataset.copy); if (!target) return;
    // FIX: textContent preserves whitespace better than innerText across browsers
    await copyText(target.textContent.trim());
    const prev = b.textContent;
    b.textContent = 'Copied'; b.classList.add('done');
    setTimeout(() => { b.textContent = prev; b.classList.remove('done'); }, 1500);
  });
}

/* ---------- playground ---------- */
function bodyObj() {
  const promptEl = $('#pg-prompt'), tempEl = $('#pg-temp'), maxEl = $('#pg-max'), modelEl = $('#pg-model');
  if (!promptEl || !tempEl || !maxEl || !modelEl) return {};
  return {
    model: modelEl.value,
    messages: [{ role: 'user', content: promptEl.value }],
    temperature: Number(tempEl.value),
    max_tokens: Math.max(1, parseInt(maxEl.value, 10) || 256)
  };
}
function updateBody() {
  const codeEl = $('#pg-body code'); if (!codeEl) return;
  codeEl.textContent = JSON.stringify(bodyObj(), null, 2);
}

function initPlayground() {
  const opts = MODELS.map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
  const pgModel = $('#pg-model'), cModel = $('#c-model');
  if (pgModel) pgModel.innerHTML = opts;
  if (cModel) cModel.innerHTML = opts;

  const ids = ['#pg-model', '#pg-prompt', '#pg-temp', '#pg-max'];
  // FIX: also listen for 'change' — Safari doesn't always fire 'input' on range
  ids.forEach(s => {
    const el = $(s); if (!el) return;
    ['input', 'change'].forEach(evt => el.addEventListener(evt, () => {
      const tv = $('#pg-temp-v'); if (tv) tv.textContent = $('#pg-temp').value;
      updateBody();
    }));
  });
  updateBody();

  const copyCurl = $('#pg-copy-curl');
  if (copyCurl) copyCurl.addEventListener('click', async () => {
    const json = JSON.stringify(bodyObj()).replace(/'/g, "'\\''");
    await copyText(`curl ${API.base}/chat/completions \\\n  -H "Authorization: Bearer $DATAFLOW_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '${json}'`);
    toast('cURL command copied');
  });

  const ERR = {
    400: 'Bad request. Check the JSON.',
    401: 'Invalid or missing API key.',
    403: 'Your key cannot use this model.',
    404: 'Endpoint or model not found.',
    429: 'Rate limit reached. Wait and retry.',
    500: 'Server error. Try again shortly.',
    503: 'Provider unavailable. Try another model.'
  };

  const send = $('#pg-send');
  if (send) send.addEventListener('click', async () => {
    const out = $('#pg-resp code'); if (!out) return;
    const keyEl = $('#pg-key'); const key = keyEl ? keyEl.value.trim() : '';

    if (!API.live) {
      out.textContent = 'Sending is switched off. Set API.live = true in api.js once your API is running.\nUntil then, copy the request and run it from your terminal.';
      return;
    }
    if (!key) { out.textContent = 'Enter your API key first.'; return; }

    const t0 = performance.now();
    send.disabled = true; send.textContent = 'Sending…'; out.textContent = '';
    try {
      const r = await fetch(API.base + '/chat/completions', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyObj())
      });
      const text = await r.text();
      let shown = text;
      try { shown = JSON.stringify(JSON.parse(text), null, 2); } catch (_) {}
      out.textContent = r.ok ? shown : `${r.status}: ${ERR[r.status] || 'Request failed.'}\n\n${shown}`;
    } catch (e) {
      out.textContent = 'Network error. Check your connection and that the API allows requests from this site (CORS).';
    } finally {
      send.disabled = false; send.textContent = 'Send request';
      const tEl = $('#pg-time'); if (tEl) tEl.textContent = Math.round(performance.now() - t0) + ' ms';
    }
  });
}

/* ---------- calculator ---------- */
function initCalc() {
  const calc = () => {
    const modelEl = $('#c-model'); if (!modelEl) return;
    const m = MODELS.find(x => x.id === modelEl.value) || MODELS[0];
    const i = Math.max(0, +($('#c-in')?.value || 0));
    const o = Math.max(0, +($('#c-out')?.value || 0));
    const r = Math.max(0, +($('#c-req')?.value || 0));
    const one = i / 1000 * m.in + o / 1000 * m.out;
    const rOne = $('#r-one'), rDay = $('#r-day'), rMon = $('#r-month');
    if (rOne) rOne.textContent = usd(one);
    if (rDay) rDay.textContent = usd(one * r);
    if (rMon) rMon.textContent = usd(one * r * 30);
  };
  ['#c-model', '#c-in', '#c-out', '#c-req'].forEach(s => {
    const el = $(s); if (el) el.addEventListener('input', calc);
  });
  calc();
}

/* ---------- speech recognition ---------- */
function initSpeechRecognition() {
  const output = $('#recognition-output');
  const hintsEl = $('#hints');
  const preview = $('#color-preview');
  const startBtn = $('#start-btn');
  if (!output || !hintsEl || !preview || !startBtn) return;

  const colors = ['aqua','azure','beige','bisque','black','blue','brown','chocolate','coral','crimson','cyan','fuchsia','gold','goldenrod','gray','green','indigo','ivory','khaki','lavender','lime','magenta','maroon','navy','olive','orange','orchid','pink','plum','purple','red','salmon','silver','teal','tomato','turquoise','violet','wheat','white','yellow'];

  // FIX: alias map so "light blue", "sky blue", "grey" etc. resolve
  const aliases = {
    'grey': 'gray', 'light blue': 'lightskyblue', 'sky blue': 'skyblue',
    'light green': 'lightgreen', 'dark green': 'darkgreen',
    'dark blue': 'darkblue', 'dark red': 'darkred',
    'hot pink': 'hotpink', 'light pink': 'lightpink',
    'sea green': 'seagreen', 'forest green': 'forestgreen',
    'royal blue': 'royalblue', 'steel blue': 'steelblue',
    'light gray': 'lightgray', 'dark gray': 'darkgray'
  };

  hintsEl.innerHTML = colors.map(c => `<span class="hint"><i style="background:${c}"></i>${c}</span>`).join('');

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    output.textContent = 'Speech recognition works in Chrome, Edge and Safari. Try one of those.';
    startBtn.disabled = true;
    return;
  }

  const rec = new SR();
  rec.lang = 'en-US'; rec.continuous = false; rec.interimResults = false; rec.maxAlternatives = 1;

  startBtn.addEventListener('click', () => {
    try { rec.start(); output.textContent = 'Listening…'; startBtn.disabled = true; }
    catch (e) { output.textContent = 'Could not start listening. Try again.'; startBtn.disabled = false; }
  });

  rec.onresult = ev => {
    const raw = ev.results[0][0].transcript.trim().toLowerCase();
    const cleaned = raw.replace(/[^\w\s]|_/g, '').replace(/\s+/g, ' ').trim();
    const resolved = aliases[cleaned] || (colors.includes(cleaned) ? cleaned : null);
    if (resolved) {
      output.textContent = `Recognized: ${resolved}`;
      preview.style.backgroundColor = resolved;
      speak(`Color changed to ${resolved}`);
    } else {
      output.textContent = `Unrecognized color: "${raw}"`;
    }
  };
  rec.onspeechend = () => rec.stop();
  rec.onnomatch = () => { output.textContent = 'No match found.'; };
  rec.onerror = e => {
    output.textContent = e.error === 'not-allowed'
      ? 'Microphone access was blocked. Allow it in your browser settings.'
      : `Error: ${e.error}`;
  };
  rec.onend = () => { startBtn.disabled = false; };
}

/* ---------- speech synthesis ---------- */
function initSpeechSynthesis() {
  const form = $('#tts-form'), input = $('#tts-input'),
        rate = $('#rate'), pitch = $('#pitch'), sel = $('#voiceSelect');
  if (!form || !input || !rate || !pitch || !sel) return;

  if (!('speechSynthesis' in window)) {
    const b = form.querySelector('button'); if (b) b.disabled = true;
    return;
  }

  const synth = speechSynthesis;
  let voices = [];

  const fill = () => {
    voices = synth.getVoices();
    if (!voices.length) {
      sel.innerHTML = '<option>Loading voices…</option>';
      return;
    }
    sel.innerHTML = voices.map(v =>
      `<option value="${esc(v.name)}">${esc(v.name)} (${esc(v.lang)})${v.default ? ' — default' : ''}</option>`
    ).join('');
  };

  fill();
  // FIX: addEventListener so we don't clobber any other handler
  synth.addEventListener('voiceschanged', fill);

  rate.addEventListener('input', () => { $('#rate-value').textContent = rate.value; });
  pitch.addEventListener('input', () => { $('#pitch-value').textContent = pitch.value; });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim(); if (!text) return;
    const u = new SpeechSynthesisUtterance(text);
    const v = voices.find(x => x.name === sel.value);
    if (v) u.voice = v;
    u.rate = +rate.value; u.pitch = +pitch.value;
    synth.cancel(); synth.speak(u);
  });
}

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}