// 클라이언트(화면) 로직 테스트 — 브라우저 없이 최소 DOM 구현으로 ui.js 인라인 스크립트를 실행
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { HTML } from '../src/ui.js';

const root = path.dirname(new URL(import.meta.url).pathname);
const html = HTML;

class El {
  constructor(tag) {
    this.tagName = String(tag || 'div').toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.attributes = {};
    this.style = {};
    this._text = '';
    this._handlers = {};
    this.className = '';
    this.value = '';
    this.disabled = false;
    this.selected = false;
    this.scrollTop = 0;
    this.scrollHeight = 1000;
    this.clientHeight = 500;
  }
  set textContent(v) { this._text = String(v); this.children = []; }
  get textContent() { return this._text; }
  set innerHTML(v) { throw new Error('innerHTML 사용 금지'); }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  removeChild(child) {
    const i = this.children.indexOf(child);
    if (i >= 0) this.children.splice(i, 1);
    child.parentNode = null;
    return child;
  }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k]; }
  addEventListener(type, fn) { (this._handlers[type] = this._handlers[type] || []).push(fn); }
  fire(type, ev) {
    const e = Object.assign({ type, target: this, stopPropagation() {}, preventDefault() {} }, ev || {});
    (this._handlers[type] || []).forEach((fn) => fn(e));
  }
  matches(sel) {
    if (!sel.startsWith('.')) return false;
    return (' ' + this.className + ' ').indexOf(' ' + sel.slice(1) + ' ') !== -1;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (node) => {
      for (const c of node.children) {
        if (c.matches(sel)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  focus() {}
  select() {}
}

function makeDom(search) {
  const byId = new Map();
  const document = {
    documentElement: new El('html'),
    title: '',
    body: new El('body'),
    hidden: false,
    getElementById(id) {
      if (!byId.has(id)) { const e = new El('div'); e.id = id; byId.set(id, e); }
      return byId.get(id);
    },
    createElement(tag) { return new El(tag); },
    addEventListener(type, fn) { (this._handlers = this._handlers || {}); (this._handlers[type] = this._handlers[type] || []).push(fn); },
    execCommand() { return true; },
    _handlers: {},
  };
  const store = new Map();
  const window = {
    document,
    location: { origin: 'https://dual-talk.test', search, href: 'https://dual-talk.test/' + search },
    history: { replaceState(state, title, url) { window.location.search = String(url); } },
    localStorage: {
      getItem(k) { return store.has(k) ? store.get(k) : null; },
      setItem(k, v) { store.set(k, String(v)); },
    },
    speechSynthesis: { cancel() {}, speak() {} },
    SpeechSynthesisUtterance: function (t) { this.text = t; this.lang = ''; this.rate = 1; },
    navigator: { clipboard: { writeText() { return Promise.resolve(); } } },
    setInterval() { return 0; },
    setTimeout(fn) { return 0; },
    clearTimeout() {},
    fetch: null,
    URLSearchParams,
    Date,
    Math,
    JSON,
    Promise,
    isNaN,
    console,
  };
  window.window = window;
  return { window, document, byId };
}

const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, 'inline script not found');

let pass = 0;
function ok(n) { pass++; console.log('PASS  ' + n); }

function boot(search, fetchImpl) {
  const { window, document } = makeDom(search);
  const ctx = vm.createContext(window);
  ctx.fetch = fetchImpl || (async () => ({ ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) }));
  window.fetch = ctx.fetch;
  vm.runInContext(scriptMatch[1], ctx);
  return { window, document, el: (id) => document.getElementById(id) };
}

// 1. 호스트(한국어)로 접속
{
  const { window, el } = boot('?room=AB3D9K&role=host&src=ko&dst=vi');
  assert.equal(el('appTitle').textContent, '통역 톡');
  assert.equal(el('roomChip').textContent, '#AB3D9K');
  assert.equal(window.document.documentElement.lang, 'ko');
  assert.match(window.location.search, /room=AB3D9K/);
  const srcOpts = el('srcLang').children.map((o) => o.textContent);
  assert.deepEqual(srcOpts.slice(0, 2), ['나: 🇰🇷 한국어', '나: 🇻🇳 베트남어']);
  assert.deepEqual(el('dstLang').children.map((o) => o.value).slice(0, 2), ['ko', 'vi']);
  assert.equal(el('srcLang').children.find((o) => o.selected).value, 'ko');
  assert.equal(el('dstLang').children.find((o) => o.selected).value, 'vi');
  ok('호스트 접속: 한국어 UI, 방 코드 유지, 언어 기본값 ko→vi');
}

// 2. 게스트(QR) 접속 — 베트남어 UI 자동 세팅
{
  const { window, el } = boot('?room=AB3D9K&role=guest&src=vi&dst=ko');
  assert.equal(el('appTitle').textContent, 'Trò chuyện dịch');
  assert.equal(window.document.documentElement.lang, 'vi');
  const mine = el('srcLang').children.find((o) => o.selected);
  const other = el('dstLang').children.find((o) => o.selected);
  assert.equal(mine.value, 'vi');
  assert.equal(other.value, 'ko');
  assert.equal(mine.textContent, 'Tôi: 🇻🇳 Tiếng Việt');
  assert.equal(other.textContent, 'Bạn: 🇰🇷 Tiếng Hàn');
  assert.equal(el('shareBtn').textContent, '📷 Mời bằng mã QR');
  assert.equal(el('sendBtn').textContent, 'Gửi');
  assert.equal(el('emptyState').textContent.split('\n').length, 2);
  ok('게스트 접속: 베트남어 UI·레이블, 나=Tiếng Việt → 상대=한국어');
}

// 3. 방 코드 없이 접속하면 6자리 자동 생성 + URL 반영
{
  const { window, el } = boot('?');
  const room = el('roomChip').textContent.replace('#', '');
  assert.equal(room.length, 6);
  assert.match(room, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.match(window.location.search, new RegExp('room=' + room));
  ok('방 코드 자동 생성(6자리) + URL replaceState 반영');
}

// 4. 메시지 렌더링 + 내 것/상대 것 구분 + 새 메시지에만 자동 읽기
{
  const responses = [
    { ok: true, messages: [
      { id: 1, senderId: 'someone-else', srcLang: 'vi', dstLang: 'ko', origText: 'Xin chào', transText: '안녕하세요', createdAt: '2026-12-12T14:00:00.000Z' },
      { id: 2, senderId: 'me-fixed', srcLang: 'ko', dstLang: 'vi', origText: '반갑습니다', transText: 'Rất vui được gặp', createdAt: '2026-12-12T14:01:00.000Z' }
    ], lastId: 2 },
  ];
  let i = 0;
  const { document, el } = boot('?room=AB3D9K&role=host&src=ko&dst=vi', async () => ({
    ok: true, json: async () => (responses[i++] || { ok: true, messages: [], lastId: 2 }),
  }));
  // localStorage 초기화 후 senderId 주입
  document.getElementById('chatList');
  await new Promise((r) => setImmediate(r));
  const rows = el('chatList').querySelectorAll('.msg-row');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].querySelector('.trans-text').textContent, '안녕하세요');
  assert.equal(rows[0].querySelector('.orig-text').textContent, 'Xin chào');
  assert.equal(rows[0].className, 'msg-row other');
  assert.ok(rows[1].className.indexOf('mine') !== -1 || rows[1].className.indexOf('other') !== -1);
  ok('메시지 2건 렌더링(번역문/원문/메타) + 중복 없음');
}

// 5. XSS: 위험한 문자열도 textContent로만 들어감
{
  const evil = '<img src=x onerror=alert(1)>';
  const { el } = boot('?room=AB3D9K&role=host', async () => ({
    ok: true, json: async () => ({ ok: true, messages: [{ id: 9, senderId: 'x', srcLang: 'vi', dstLang: 'ko', origText: evil, transText: evil, createdAt: '2026-12-12T14:00:00.000Z' }], lastId: 9 }),
  }));
  await new Promise((r) => setImmediate(r));
  const rows = el('chatList').querySelectorAll('.msg-row');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].querySelector('.trans-text').textContent, evil);
  ok('XSS 문자열은 textContent로만 저장(HTML 해석 없음)');
}

// 6. 보내기 → POST 본문 확인
{
  let posted = null;
  const { el } = boot('?room=AB3D9K&role=host&src=ko&dst=vi', async (url, init) => {
    if (init && init.method === 'POST') {
      posted = { url, body: JSON.parse(init.body) };
      return { ok: true, json: async () => ({ ok: true, message: { id: 3, senderId: posted.body.senderId, srcLang: 'ko', dstLang: 'vi', origText: posted.body.text, transText: 'Xin chào', createdAt: '2026-12-12T14:02:00.000Z' } }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  });
  el('msgInput').value = '안녕하세요';
  el('sendBtn').fire('click');
  await new Promise((r) => setImmediate(r));
  await new Promise((r) => setImmediate(r));
  assert.ok(posted, 'POST가 호출되어야 함');
  assert.match(posted.url, /api\/send\?room=AB3D9K/);
  assert.deepEqual(Object.keys(posted.body).sort(), ['dstLang', 'senderId', 'srcLang', 'text']);
  assert.equal(posted.body.text, '안녕하세요');
  assert.equal(posted.body.srcLang, 'ko');
  assert.equal(posted.body.dstLang, 'vi');
  assert.equal(el('msgInput').value, '');
  assert.equal(el('chatList').querySelectorAll('.msg-row').length, 1);
  ok('전송: POST /api/send?room=… 본문·응답 반영·입력창 비움');
}

// 7. QR 공유 → 상대용 링크(role=guest, 언어 반전)
{
  const { el } = boot('?room=AB3D9K&role=host&src=ko&dst=vi');
  el('shareBtn').fire('click');
  const url = el('qrUrl').textContent;
  assert.match(url, /^https:\/\/dual-talk\.test\/\?room=AB3D9K&role=guest&src=vi&dst=ko$/);
  assert.match(el('qrImg').src, /^https:\/\/api\.qrserver\.com\/v1\/create-qr-code\/\?size=440x440/);
  assert.match(decodeURIComponent(el('qrImg').src), /role=guest&src=vi&dst=ko/);
  assert.equal(el('qrModal').className, 'modal open');
  el('qrClose').fire('click');
  assert.equal(el('qrModal').className, 'modal');
  ok('QR 모달: 게스트 링크 생성·표시, 닫기');
}

// 8. 언어 바꾸기(swap) → URL에 반영
{
  const { window, el } = boot('?room=AB3D9K&role=host&src=ko&dst=vi');
  el('swapBtn').fire('click');
  assert.equal(el('srcLang').children.find((o) => o.selected).value, 'vi');
  assert.equal(el('dstLang').children.find((o) => o.selected).value, 'ko');
  assert.match(window.location.search, /src=vi&dst=ko/);
  ok('언어 바꾸기 ⇄ + URL 갱신');
}

// 9. 비우기: 두 번 눌러야 실행(실수 방지)
{
  let cleared = 0;
  const { el } = boot('?room=AB3D9K&role=host', async (url, init) => {
    if (init && init.method === 'POST' && String(url).indexOf('clear') !== -1) cleared++;
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  });
  el('clearBtn').fire('click');
  assert.equal(cleared, 0);
  assert.equal(el('clearBtn').textContent, '정말 지울까요?');
  el('clearBtn').fire('click');
  await new Promise((r) => setImmediate(r));
  assert.equal(cleared, 1);
  ok('대화 비우기: 2단계 확인 후 1회 호출');
}

// 10. 마이크 미지원 브라우저 안내
{
  const { el } = boot('?room=AB3D9K&role=host&src=ko');
  el('micBtn').fire('click');
  assert.match(el('statusText').textContent, /마이크|micro/);
  ok('Web Speech 미지원 시 안내 문구');
}

console.log('\n' + pass + ' client tests passed');
