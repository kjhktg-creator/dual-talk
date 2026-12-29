// dual-talk — QR로 앱 설치 없이 바로 참여하는 실시간 2인 통역 + 혼자/대면 실시간 마이크 통역 웹앱
// Cloudflare Workers + Durable Object(ChatRoom) + 정적 HTML 1장 구성
import { HTML } from './ui.js';
import { DEFAULT_GLOSSARY } from './glossary.js';
import {
  effectiveGlossary,
  isKoViPair,
  detectLang,
  glossaryExact,
  glossaryHints,
  glossaryPostCorrect,
  offlineTranslate,
  placeNamePrep,
  placeNameRestore,
  buildReading,
  buildSuggestions,
  engineLabel,
  ENGINE_LABEL,
  READING_LABEL,
  READING_NOTE,
} from './engine.js';

const APP_VERSION = '2.2.2';
const MAX_MESSAGES = 200;   // 방마다 보관하는 최근 메시지 수
const MAX_TEXT = 1000;      // 한 메시지 최대 글자 수
const IDLE_TTL_MS = 24 * 60 * 60 * 1000; // 마지막 대화 후 24시간이 지나면 방 기록 자동 삭제
const ROOM_RE = /^[A-Z0-9]{4,12}$/;
const LANG_RE = /^[a-zA-Z]{2,3}(-[a-zA-Z]{2,4})?$/;

// 기본 용어집 129개(남부 용어 70 + 베트남 지역명 59)를 화면(HTML) 안의 자리표시자에 넣어서 서빙한다.
const PAGE = HTML.replace('/*__GLOSSARY_JSON__*/', function () {
  return 'var EMBEDDED_GLOSSARY = ' + JSON.stringify(DEFAULT_GLOSSARY) + ';';
});

const ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'
  + '<rect width="512" height="512" rx="112" fill="#5b4bff"/>'
  + '<path d="M256 96c-53 0-96 43-96 96v72c0 53 43 96 96 96s96-43 96-96v-72c0-53-43-96-96-96z" fill="#fff"/>'
  + '<path d="M120 264c0 75 61 136 136 136s136-61 136-136" fill="none" stroke="#fff" stroke-width="28" stroke-linecap="round"/>'
  + '<path d="M256 400v52M204 452h104" fill="none" stroke="#fff" stroke-width="28" stroke-linecap="round"/></svg>';

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function normLang(value, fallback) {
  const s = String(value || '').trim();
  return LANG_RE.test(s) ? s : fallback;
}

function sanitizeRoom(value) {
  const s = String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return ROOM_RE.test(s) ? s : '';
}

// ── 번역 제공자 체인 ─────────────────────────────────────────────────────
// 1순위: Google 비공식 엔드포인트(무료, 키 불필요) → 실패 시 다른 경로로 재시도
async function fetchWithTimeout(url, headers, ms) {
  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, ms || 6000);
  try {
    return await fetch(url, { headers: headers || {}, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function googleGtx(text, sl, tl) {
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx'
    + '&sl=' + encodeURIComponent(sl)
    + '&tl=' + encodeURIComponent(tl)
    + '&dt=t&q=' + encodeURIComponent(text);
  const res = await fetchWithTimeout(url, {
    'user-agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',
    'accept': '*/*',
  });
  if (!res.ok) throw new Error('gtx_http_' + res.status);
  const data = await res.json();
  const parts = Array.isArray(data) && Array.isArray(data[0]) ? data[0] : [];
  let out = '';
  for (const part of parts) {
    if (Array.isArray(part) && typeof part[0] === 'string') out += part[0];
  }
  if (!out.trim()) throw new Error('gtx_empty');
  return out;
}

async function googleChromeEx(text, sl, tl) {
  const url = 'https://clients5.google.com/translate_a/t?client=dict-chrome-ex'
    + '&sl=' + encodeURIComponent(sl)
    + '&tl=' + encodeURIComponent(tl)
    + '&q=' + encodeURIComponent(text);
  const res = await fetchWithTimeout(url, { 'accept': '*/*' }, 6000);
  if (!res.ok) throw new Error('chrome_ex_http_' + res.status);
  const data = await res.json();
  let out = '';
  if (Array.isArray(data)) {
    if (typeof data[0] === 'string') out = data[0];
    else if (Array.isArray(data[0]) && typeof data[0][0] === 'string') out = data[0][0];
  }
  if (!out.trim()) throw new Error('chrome_ex_empty');
  return out;
}

async function myMemory(text, sl, tl) {
  const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text)
    + '&langpair=' + encodeURIComponent(sl + '|' + tl);
  const res = await fetchWithTimeout(url, { 'accept': 'application/json' }, 6000);
  if (!res.ok) throw new Error('mymemory_http_' + res.status);
  const data = await res.json();
  const out = data && data.responseData && typeof data.responseData.translatedText === 'string'
    ? data.responseData.translatedText : '';
  if (!out.trim() || out.indexOf('MYMEMORY WARNING') !== -1) throw new Error('mymemory_empty');
  return out;
}

// Cloudflare Workers AI (무료 할당 10,000 neurons/day) — 외부 엔드포인트가 모두 막혔을 때의 마지막 보루
const M2M_LANG = { 'zh-CN': 'zh', 'zh-TW': 'zh', 'en-US': 'en', 'ko-KR': 'ko', 'vi-VN': 'vi' };

async function workersAI(env, text, sl, tl) {
  if (!env || !env.AI || typeof env.AI.run !== 'function') throw new Error('ai_unavailable');
  const source = M2M_LANG[sl] || sl;
  const target = M2M_LANG[tl] || tl;
  const out = await env.AI.run('@cf/meta/m2m100-1.2b', { text: text, source_lang: source, target_lang: target });
  const translated = out && (out.translated_text || out.response);
  if (!translated || !String(translated).trim()) throw new Error('ai_empty');
  return String(translated).trim();
}

async function translate(text, sl, tl, env) {
  const providers = [googleGtx, googleChromeEx];
  if (env && env.AI) providers.push(function () { return workersAI(env, text, sl, tl); });
  providers.push(myMemory);

  let lastError = null;
  for (const provider of providers) {
    try {
      const out = await provider(text, sl, tl);
      if (out && out.trim()) return { text: out.trim(), provider: provider.name || 'workers_ai' };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('translate_failed');
}

// ── 한 번의 번역 = 용어집 완전일치 → 온라인(남부 표시 교정) → 오프라인 폴백 + 독음·힌트·추천답변 ──
async function translateCore(text, src, dst, env, glossaryIn, opts) {
  opts = opts || {};
  const eff = effectiveGlossary(glossaryIn);
  const s = src;
  const d = dst;
  const koVi = isKoViPair(s, d);
  let hints = koVi ? glossaryHints(text, s, eff) : [];
  let corrections = [];
  let engine = 'offline';
  let note = '';
  let transText = text;
  let translated = false;
  let translateError = null;

  if (s === d) {
    engine = 'same';
    translated = false;
  } else if (!koVi) {
    try {
      const r = await translate(text, s, d, env);
      transText = r.text;
      engine = 'online';
      translated = true;
    } catch (err) {
      translateError = String((err && err.message) || err);
      engine = 'offline';
      translated = false;
      note = '번역 서버에 연결하지 못해 원문을 그대로 표시합니다.';
    }
  } else {
    const hit = glossaryExact(text, s, d, eff);
    if (hit) {
      transText = hit.translation;
      engine = 'glossary';
      translated = true;
    } else {
      try {
        // 지역명 변형(락쟈·푸꾸엉 등)은 번역 전에 표준 베트남어 지명으로 바꿔 넣는다.
        const prep = placeNamePrep(text, s, d, eff);
        const r = await translate(prep.text, s, d, env);
        transText = placeNameRestore(r.text, prep.tokens);
        engine = 'online';
        translated = true;
        const pc = glossaryPostCorrect(transText, s, d, eff);
        transText = pc.text;
        corrections = prep.corrections.concat(pc.corrections);
      } catch (err) {
        translateError = String((err && err.message) || err);
        const off = offlineTranslate(text, s, d, eff);
        transText = off.text;
        engine = off.engine;
        note = off.note || '';
        translated = (engine === 'glossary');
        if (off.used && off.used.length && !hints.length) {
          hints = off.used.slice(0, 4).map(function (u) {
            return { term: u.term, prefer: u.prefer, note: '', id: '' };
          });
        }
      }
    }
  }

  const rd = buildReading(text, transText, s, d);
  const suggestions = (s === 'ko' || d === 'ko' || s === 'vi' || d === 'vi')
    ? buildSuggestions(text, transText) : [];
  let applyAs = 'replace';
  let suggestion = null;
  if ((opts.prevEngine === 'offline' && (engine === 'online' || engine === 'glossary')) || opts.forceSuggestion) {
    applyAs = 'suggestion';
    suggestion = {
      text: transText,
      reading: rd.reading,
      engine: engine,
      engine_label: engineLabel(engine),
    };
  }

  return {
    srcLang: s,
    dstLang: d,
    transText: transText,
    engine: engine,
    note: note,
    translated: translated,
    translateError: translateError,
    hints: hints,
    corrections: corrections,
    reading: rd.reading,
    readingOf: rd.readingOf,
    suggestions: suggestions,
    applyAs: applyAs,
    suggestion: suggestion,
  };
}

// ── POST /api/translate — 방에 저장하지 않는 혼자/대면 모드용 번역 ────────
async function handleTranslate(request, env) {
  let body;
  try {
    body = await request.json();
  } catch (err) {
    return json({ ok: false, error: 'bad_json' }, 400);
  }
  const text = String((body && body.text) || '').trim().slice(0, MAX_TEXT);
  if (!text) return json({ ok: false, error: 'empty_text' }, 400);

  const mode = String((body && body.mode) || 'auto');
  let src;
  let dst;
  if (mode === 'ko2vi') {
    src = 'ko';
    dst = 'vi';
  } else if (mode === 'vi2ko') {
    src = 'vi';
    dst = 'ko';
  } else {
    const sl = normLang(body.srcLang, '');
    const dl = normLang(body.dstLang, '');
    if (sl && dl && sl !== dl) {
      src = sl;
      dst = dl;
    } else {
      src = detectLang(text);
      dst = src === 'ko' ? 'vi' : 'ko';
    }
  }

  const started = Date.now();
  const r = await translateCore(text, src, dst, env, body.glossary, {
    prevEngine: body.prev_engine,
    forceSuggestion: !!body.force_suggestion,
  });

  return json({
    ok: true,
    mode: mode,
    detected: src,
    src_lang: src,
    dst_lang: dst,
    source_text: text,
    translation: r.transText,
    engine: r.engine,
    engine_label: engineLabel(r.engine),
    apply_as: r.applyAs,
    suggestion: r.suggestion,
    note: r.note,
    reading: r.reading,
    reading_of: r.readingOf,
    reading_label: READING_LABEL,
    reading_note: READING_NOTE,
    hints: r.hints,
    corrections: r.corrections,
    suggestions: r.suggestions,
    translated: r.translated,
    latency_ms: Date.now() - started,
  });
}

// ── Durable Object: 방 하나 = 대화방 하나 ──────────────────────────────
export class ChatRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async loadList() {
    const list = await this.ctx.storage.get('messages');
    return Array.isArray(list) ? list : [];
  }

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api/, '');
    try {
      if (request.method === 'GET' && path === '/messages') return await this.listMessages(url);
      if (request.method === 'POST' && path === '/send') return await this.sendMessage(request);
      if (request.method === 'POST' && path === '/update') return await this.updateMessage(request);
      if (request.method === 'POST' && path === '/clear') return await this.clearRoom();
      if (request.method === 'GET' && (path === '/ping' || path === '/')) {
        const list = await this.loadList();
        return json({ ok: true, count: list.length });
      }
    } catch (err) {
      return json({ ok: false, error: String((err && err.message) || err) }, 500);
    }
    return json({ ok: false, error: 'not_found' }, 404);
  }

  async listMessages(url) {
    const since = Number(url.searchParams.get('since') || 0) || 0;
    const list = await this.loadList();
    const messages = list.filter(function (m) { return m.id > since; });
    const lastId = list.length ? list[list.length - 1].id : 0;
    return json({ ok: true, messages: messages, lastId: lastId, total: list.length });
  }

  async sendMessage(request) {
    let body;
    try {
      body = await request.json();
    } catch (err) {
      return json({ ok: false, error: 'bad_json' }, 400);
    }

    const text = String((body && (body.text || body.origText)) || '').trim().slice(0, MAX_TEXT);
    if (!text) return json({ ok: false, error: 'empty_text' }, 400);

    const srcLang = normLang(body.srcLang || body.src_lang, 'ko');
    const dstLang = normLang(body.dstLang || body.dst_lang, 'vi');
    const senderId = String(body.senderId || body.sender_id || '').slice(0, 64) || 'anon';

    const r = await translateCore(text, srcLang, dstLang, this.env, body.glossary, {});

    const list = await this.loadList();
    const seq = (Number(await this.ctx.storage.get('seq')) || 0) + 1;
    const message = {
      id: seq,
      senderId: senderId,
      srcLang: srcLang,
      dstLang: dstLang,
      origText: text,
      transText: r.transText,
      translated: r.translated,
      createdAt: new Date().toISOString(),
      engine: r.engine,
      note: r.note,
      reading: r.reading,
      readingOf: r.readingOf,
      hints: r.hints,
      corrections: r.corrections,
      suggestions: r.suggestions,
    };

    list.push(message);
    const trimmed = list.slice(-MAX_MESSAGES);
    await this.ctx.storage.put('messages', trimmed);
    await this.ctx.storage.put('seq', seq);

    // 개인정보 보호: 대화가 24시간 멈추면 방 기록을 스스로 지운다
    try {
      await this.ctx.storage.setAlarm(Date.now() + IDLE_TTL_MS);
    } catch (err) {}

    return json({ ok: true, message: message, translateError: r.translateError });
  }

  // 말풍선 수정·재번역 결과·보정 제안·즐겨찾기 반영 (번역은 다시 하지 않음)
  async updateMessage(request) {
    let body;
    try {
      body = await request.json();
    } catch (err) {
      return json({ ok: false, error: 'bad_json' }, 400);
    }
    const id = Number(body && body.id);
    const patch = (body && body.patch && typeof body.patch === 'object') ? body.patch : {};
    const list = await this.loadList();
    let target = null;
    for (const m of list) {
      if (m.id === id) { target = m; break; }
    }
    if (!target) return json({ ok: false, error: 'not_found' }, 404);

    if (typeof patch.origText === 'string') target.origText = patch.origText.trim().slice(0, MAX_TEXT);
    if (typeof patch.transText === 'string') target.transText = patch.transText.trim().slice(0, MAX_TEXT);
    for (const k of ['editedSrc', 'editedTrans', 'fav', 'translated']) {
      if (typeof patch[k] === 'boolean') target[k] = patch[k];
    }
    for (const k of ['engine', 'note', 'reading', 'readingOf']) {
      if (typeof patch[k] === 'string') target[k] = patch[k].slice(0, 2000);
    }
    if (Array.isArray(patch.hints)) target.hints = patch.hints.slice(0, 10);
    if (Array.isArray(patch.corrections)) target.corrections = patch.corrections.slice(0, 10);
    if (Array.isArray(patch.suggestions)) target.suggestions = patch.suggestions.slice(0, 4);
    if (patch.suggestion === null) {
      target.suggestion = null;
    } else if (patch.suggestion && typeof patch.suggestion === 'object') {
      target.suggestion = {
        text: String(patch.suggestion.text || '').slice(0, MAX_TEXT),
        reading: String(patch.suggestion.reading || '').slice(0, 2000),
        engine: String(patch.suggestion.engine || 'online'),
        engineLabel: String(patch.suggestion.engineLabel || ''),
      };
    }

    await this.ctx.storage.put('messages', list);
    return json({ ok: true, message: target });
  }

  async clearRoom() {
    await this.ctx.storage.put('messages', []);
    const list = await this.loadList();
    return json({ ok: true, cleared: true, lastId: list.length ? list[list.length - 1].id : 0 });
  }

  // 24시간 이상 조용했던 방은 기록을 지운다
  async alarm() {
    await this.ctx.storage.put('messages', []);
  }
}

// ── Worker: HTML 서빙 + 방별 DO 라우팅 ─────────────────────────────────
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/' || path === '/index.html') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Method Not Allowed', { status: 405 });
      }
      return new Response(PAGE, {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
          'referrer-policy': 'no-referrer',
          'x-content-type-options': 'nosniff',
          'x-dual-talk-version': APP_VERSION,
        },
      });
    }

    if (path === '/manifest.webmanifest') {
      return new Response(JSON.stringify({
        name: '통역 톡 · dual-talk',
        short_name: '통역 톡',
        start_url: '/',
        display: 'standalone',
        background_color: '#0f1117',
        theme_color: '#5b4bff',
        lang: 'ko',
        icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      }), {
        headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'no-store' },
      });
    }

    if (path === '/icon.svg') {
      return new Response(ICON_SVG, {
        headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'public, max-age=86400' },
      });
    }

    if (path === '/api/health') {
      return json({
        ok: true,
        app: 'dual-talk',
        version: APP_VERSION,
        glossary_count: DEFAULT_GLOSSARY.length,
        engines: Object.keys(ENGINE_LABEL),
      });
    }

    if (path === '/api/translate') {
      if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
      return await handleTranslate(request, env);
    }

    if (path === '/api/messages' || path === '/api/send' || path === '/api/update' || path === '/api/clear') {
      const room = sanitizeRoom(url.searchParams.get('room'));
      if (!room) return json({ ok: false, error: 'room_required' }, 400);

      const method = path === '/api/messages' ? 'GET' : 'POST';
      if (request.method !== method) {
        return json({ ok: false, error: 'method_not_allowed' }, 405);
      }

      const stub = env.ROOMS.get(env.ROOMS.idFromName('room:' + room));
      const inner = new URL('https://room.internal' + path);
      inner.searchParams.set('since', url.searchParams.get('since') || '0');

      const init = { method: method, headers: { 'content-type': 'application/json' } };
      if (method === 'POST') init.body = await request.text();

      const res = await stub.fetch(inner.toString(), init);
      return new Response(res.body, {
        status: res.status,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'no-store',
        },
      });
    }

    return new Response('Not found', { status: 404 });
  },
};
