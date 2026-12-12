// dual-talk — QR로 앱 설치 없이 바로 참여하는 실시간 2인 통역 웹앱
// Cloudflare Workers + Durable Object(ChatRoom) 1개 파일 구성
import { HTML } from './ui.js';

const MAX_MESSAGES = 200;   // 방마다 보관하는 최근 메시지 수
const MAX_TEXT = 1000;      // 한 메시지 최대 글자 수
const IDLE_TTL_MS = 24 * 60 * 60 * 1000; // 마지막 대화 후 24시간이 지나면 방 기록 자동 삭제
const ROOM_RE = /^[A-Z0-9]{4,12}$/;
const LANG_RE = /^[a-zA-Z]{2,3}(-[a-zA-Z]{2,4})?$/;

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

// ── 번역 ────────────────────────────────────────────────────────────────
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

    let transText = text;
    let translated = false;
    let translateError = null;
    if (srcLang !== dstLang) {
      try {
        const result = await translate(text, srcLang, dstLang, this.env);
        transText = result.text;
        translated = true;
      } catch (err) {
        translateError = String((err && err.message) || err);
      }
    }

    const list = await this.loadList();
    const seq = (Number(await this.ctx.storage.get('seq')) || 0) + 1;
    const message = {
      id: seq,
      senderId: senderId,
      srcLang: srcLang,
      dstLang: dstLang,
      origText: text,
      transText: transText,
      translated: translated,
      createdAt: new Date().toISOString(),
    };

    list.push(message);
    const trimmed = list.slice(-MAX_MESSAGES);
    await this.ctx.storage.put('messages', trimmed);
    await this.ctx.storage.put('seq', seq);

    // 개인정보 보호: 대화가 24시간 멈추면 방 기록을 스스로 지운다
    try {
      await this.ctx.storage.setAlarm(Date.now() + IDLE_TTL_MS);
    } catch (err) {}

    return json({ ok: true, message: message, translateError: translateError });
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
      return new Response(HTML, {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
          'referrer-policy': 'no-referrer',
          'x-content-type-options': 'nosniff',
        },
      });
    }

    if (path === '/api/messages' || path === '/api/send' || path === '/api/clear') {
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
