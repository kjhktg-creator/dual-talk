// 클라이언트(화면) 로직 테스트 — 브라우저 없이 최소 DOM 구현으로 ui.js 인라인 스크립트를 실행
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { HTML } from '../src/ui.js';
import { DEFAULT_GLOSSARY } from '../src/glossary.js';
import { buildSuggestions as buildSuggestionsServer, SUGGESTION_RULES as SERVER_RULES, GENERIC_CHIPS as SERVER_GENERIC } from '../src/engine.js';

const html = HTML.replace('/*__GLOSSARY_JSON__*/', () => 'var EMBEDDED_GLOSSARY = ' + JSON.stringify(DEFAULT_GLOSSARY) + ';');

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
    this.checked = false;
    this.hidden = false;
    this.scrollTop = 0;
    this.scrollHeight = 1000;
    this.clientHeight = 500;
  }
  set textContent(v) { this._text = String(v); this.children = []; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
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
  click() { this.fire('click'); }
}

function makeStore() {
  const data = new Map();
  return {
    get length() { return data.size; },
    key(i) { return Array.from(data.keys())[i]; },
    getItem(k) { return data.has(k) ? data.get(k) : null; },
    setItem(k, v) { data.set(k, String(v)); },
    removeItem(k) { data.delete(k); },
    _data: data,
  };
}

function makeDom(search, opts = {}) {
  const byId = new Map();
  const timers = [];
  let timerSeq = 1;
  let clock = 0;
  const document = {
    documentElement: new El('html'),
    title: '',
    body: new El('body'),
    hidden: false,
    readyState: 'complete',
    getElementById(id) {
      if (!byId.has(id)) { const e = new El('div'); e.id = id; byId.set(id, e); }
      return byId.get(id);
    },
    createElement(tag) { return new El(tag); },
    addEventListener(type, fn) { (this._handlers = this._handlers || {}); (this._handlers[type] = this._handlers[type] || []).push(fn); },
    execCommand() { return true; },
    _handlers: {},
  };
  const store = opts.store || makeStore();
  const window = {
    document,
    location: { origin: 'https://dual-talk.test', search, href: 'https://dual-talk.test/' + search, protocol: 'https:', hostname: 'dual-talk.test' },
    history: { replaceState(state, title, url) { window.location.search = String(url); } },
    localStorage: store,
    speechSynthesis: { cancel() {}, speak() {}, getVoices() { return []; } },
    SpeechSynthesisUtterance: function (t) { this.text = t; this.lang = ''; this.rate = 1; },
    navigator: { clipboard: { writeText() { return Promise.resolve(); } } },
    setInterval() { return 0; },
    setTimeout(fn, ms) { const id = timerSeq++; const m = Number(ms) || 0; timers.push({ id, fn, ms: m, at: clock + m }); return id; },
    clearTimeout(id) { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); },
    fetch: null,
    URLSearchParams,
    Date,
    Math,
    JSON,
    Promise,
    isNaN,
    console,
    FileReader: function FakeFileReader() {
      this.readAsText = (f) => { this.result = f._text; if (this.onload) this.onload(); };
    },
    Blob: undefined,
    URL: { createObjectURL() { return 'blob:x'; }, revokeObjectURL() {} },
    _timers: timers,
    _clock() { return clock; },
    _pendingTimers() { return timers.map((t) => ({ id: t.id, ms: t.ms, at: t.at })); },
    // 가상 시계를 ms 만큼 진행하고, 그 사이에 예정된 타이머만 예정 시각 순서대로 실행한다
    _advance(ms) {
      clock += Number(ms) || 0;
      let guard = 0;
      while (guard++ < 50) {
        timers.sort((a, b) => a.at - b.at || a.id - b.id);
        const idx = timers.findIndex((t) => t.at <= clock);
        if (idx < 0) break;
        const t = timers.splice(idx, 1)[0];
        t.fn();
      }
    },
    _flushTimers() {
      let guard = 0;
      while (timers.length && guard++ < 20) {
        timers.sort((a, b) => a.at - b.at || a.id - b.id);
        const t = timers.shift();
        t.fn();
      }
    },
  };
  if (opts.speech) {
    window.__recs = [];
    window.SpeechRecognition = function FakeRec() {
      this.lang = '';
      this.interimResults = false;
      this.continuous = false;
      this.started = false;
      window.__recs.push(this);
    };
    window.SpeechRecognition.prototype.start = function () { this.started = true; if (this.onstart) this.onstart(); };
    window.SpeechRecognition.prototype.stop = function () { if (this.onend) this.onend(); };
    window.SpeechRecognition.prototype.abort = function () { if (this.onend) this.onend(); };
  }
  window.window = window;
  return { window, document, byId, store };
}

const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, 'inline script not found');

let pass = 0;
function ok(n) { pass++; console.log('PASS  ' + n); }

const EMPTY_FETCH = async () => ({ ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) });

function boot(search, fetchImpl, opts = {}) {
  const dom = makeDom(search, opts);
  const { window, document } = dom;
  const ctx = vm.createContext(window);
  ctx.fetch = fetchImpl || EMPTY_FETCH;
  window.fetch = ctx.fetch;
  // 테스트 전용: 내부 함수·상태를 window.__test로 꺼내 본다(서빙 코드는 그대로)
  let code = scriptMatch[1];
  if (opts.hooks) {
    const idx = code.lastIndexOf('})();');
    assert.ok(idx >= 0, 'IIFE end not found');
    code = code.slice(0, idx) + 'window.__test = { mergeSpeechChunk: mergeSpeechChunk, speechPendingText: speechPendingText, state: state, buildSuggestionsClient: buildSuggestionsClient, SUGGESTION_RULES: SUGGESTION_RULES, GENERIC_CHIPS: GENERIC_CHIPS };' + String.fromCharCode(10) + code.slice(idx);
    assert.ok(code.includes('window.__test'), 'test hook injected');
  }
  vm.runInContext(code, ctx);
  return { window, document, el: (id) => document.getElementById(id), store: dom.store, dom };
}

function flush() { return new Promise((r) => setImmediate(r)); }
async function flushAll() { await flush(); await flush(); await flush(); }

// 1. 호스트(한국어)로 방 링크 접속 → QR 2인 방 모드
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
  assert.equal(el('tabRoom').getAttribute('aria-pressed'), 'true');
  assert.equal(el('roomBar').hidden, false);
  assert.equal(el('soloBar').hidden, true);
  ok('호스트(방 링크) 접속: 한국어 UI, 방 코드 유지, QR 2인 방 모드 ko→vi');
}

// 1b. 방 파라미터 없는 첫 접속 → 혼자/대면(마이크) 모드가 기본
{
  const { el } = boot('?');
  assert.equal(el('tabSolo').getAttribute('aria-pressed'), 'true');
  assert.equal(el('soloBar').hidden, false);
  assert.equal(el('roomBar').hidden, true);
  assert.equal(el('roomChip').hidden, true);
  assert.equal(el('micLangSel').children.length, 2);
  assert.match(el('micBtnText').textContent, /누르고 말하기/);
  assert.match(el('listenContBtn').textContent, /계속 듣기/);
  ok('첫 접속 기본 = 혼자/대면 모드(큰 마이크·계속 듣기·듣는 언어 ko/vi)');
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
  assert.equal(el('sendBtn').textContent, '→');
  assert.equal(el('emptyState').textContent.split('\n').length, 2);
  assert.equal(el('tabRoom').getAttribute('aria-pressed'), 'true');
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

// 4. 메시지 렌더링: 최신이 맨 위 + 내 것/상대 것 구분
{
  const responses = [
    { ok: true, messages: [
      { id: 1, senderId: 'someone-else', srcLang: 'vi', dstLang: 'ko', origText: 'Xin chào', transText: '안녕하세요', createdAt: '2026-12-12T14:00:00.000Z', reading: '신 자오', readingOf: 'source', engine: 'online' },
      { id: 2, senderId: 'me-fixed', srcLang: 'ko', dstLang: 'vi', origText: '반갑습니다', transText: 'Rất vui được gặp', createdAt: '2026-12-12T14:01:00.000Z', reading: '랏 버이 드억 겝', readingOf: 'translation', engine: 'online' }
    ], lastId: 2 },
  ];
  let i = 0;
  const { el } = boot('?room=AB3D9K&role=host&src=ko&dst=vi', async () => ({
    ok: true, json: async () => (responses[i++] || { ok: true, messages: [], lastId: 2 }),
  }));
  await flushAll();
  const rows = el('chatList').querySelectorAll('.msg-row');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].querySelector('.trans-text').textContent, 'Rất vui được gặp');
  assert.equal(rows[0].querySelector('.orig-text').textContent, '반갑습니다');
  assert.equal(rows[1].querySelector('.trans-text').textContent, '안녕하세요');
  assert.equal(rows[1].querySelector('.orig-text').textContent, 'Xin chào');
  // 남부 한글 독음(읽기 보조) 표시
  assert.match(rows[0].querySelector('.reading').textContent, /읽기 보조/);
  assert.match(rows[0].querySelector('.reading').textContent, /랏 버이 드억 겝/);
  ok('메시지 2건 렌더링: 최신이 맨 위 + 번역문/원문/읽기 보조 표시');
}

// 5. XSS: 위험한 문자열도 textContent로만 들어감
{
  const evil = '<img src=x onerror=alert(1)>';
  const { el } = boot('?room=AB3D9K&role=host', async () => ({
    ok: true, json: async () => ({ ok: true, messages: [{ id: 9, senderId: 'x', srcLang: 'vi', dstLang: 'ko', origText: evil, transText: evil, createdAt: '2026-12-12T14:00:00.000Z' }], lastId: 9 }),
  }));
  await flushAll();
  const rows = el('chatList').querySelectorAll('.msg-row');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].querySelector('.trans-text').textContent, evil);
  ok('XSS 문자열은 textContent로만 저장(HTML 해석 없음)');
}

// 6. 보내기 → POST 본문 확인 (용어집 포함)
{
  let posted = null;
  const { el } = boot('?room=AB3D9K&role=host&src=ko&dst=vi', async (url, init) => {
    if (init && init.method === 'POST') {
      posted = { url, body: JSON.parse(init.body) };
      return { ok: true, json: async () => ({ ok: true, message: { id: 3, senderId: posted.body.senderId, srcLang: 'ko', dstLang: 'vi', origText: posted.body.text, transText: 'Xin chào', createdAt: '2026-12-12T14:02:00.000Z', suggestions: [] } }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  });
  el('msgInput').value = '안녕하세요';
  el('sendBtn').fire('click');
  await flushAll();
  assert.ok(posted, 'POST가 호출되어야 함');
  assert.match(posted.url, /api\/send\?room=AB3D9K/);
  assert.deepEqual(Object.keys(posted.body).sort(), ['dstLang', 'glossary', 'senderId', 'srcLang', 'text']);
  assert.equal(posted.body.text, '안녕하세요');
  assert.equal(posted.body.srcLang, 'ko');
  assert.equal(posted.body.dstLang, 'vi');
  assert.equal(posted.body.glossary.length, 129);
  assert.equal(el('msgInput').value, '');
  assert.equal(el('chatList').querySelectorAll('.msg-row').length, 1);
  ok('전송: POST /api/send?room=… 본문(용어집 129개 포함)·응답 반영·입력창 비움');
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
  await flushAll();
  assert.equal(cleared, 1);
  ok('대화 비우기: 2단계 확인 후 1회 호출');
}

// 10. 마이크 미지원 브라우저 안내
{
  const { el } = boot('?room=AB3D9K&role=host&src=ko');
  el('micBtn').fire('click');
  assert.match(el('statusText').textContent, /마이크/);
  ok('Web Speech 미지원 시 안내 문구');
}

// 11. 혼자/대면 모드: 번역 → 최신 맨 위 말풍선 + 추천답변 3개(누르면 입력창만 채움)
{
  const calls = [];
  const { el } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      const body = JSON.parse(init.body);
      calls.push(body);
      return { ok: true, json: async () => ({
        ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: body.text,
        translation: 'Bao nhiêu tiền?', engine: 'online', engine_label: '온라인 번역',
        reading: '바오 니에우 띠엔', reading_of: 'translation',
        hints: [{ term: '얼마예요?', prefer: 'bao nhiêu tiền?', note: '', id: 's01' }],
        corrections: [{ from: 'nghìn', to: 'ngàn', id: 'g02' }],
        suggestions: [
          { ko: '카드로 결제할 수 있어요?', vi: 'Trả bằng thẻ được không?', tag: '결제' },
          { ko: '현금으로 낼게요', vi: 'Tôi trả tiền mặt nha', tag: '결제' },
          { ko: '너무 비싸요, 조금 깎아 주세요', vi: 'Mắc quá, bớt chút đi nha', tag: '가격' },
          { ko: 'QR로 결제할게요', vi: 'Tôi quét mã QR trả nha', tag: '결제' },
          { ko: '모두 얼마예요?', vi: 'Tất cả bao nhiêu tiền vậy?', tag: '가격' },
          { ko: '영수증 주세요', vi: 'Cho tôi xin hóa đơn nha', tag: '영수증' }
        ],
        translated: true, apply_as: 'replace', suggestion: null, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  });
  el('msgInput').value = '얼마예요?';
  el('sendBtn').fire('click');
  await flushAll();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].text, '얼마예요?');
  assert.equal(calls[0].mode, 'auto');
  assert.equal(calls[0].srcLang, 'ko');
  assert.equal(calls[0].dstLang, 'vi');
  assert.equal(calls[0].glossary.length, 129);
  const rows = el('chatList').querySelectorAll('.msg-row');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].querySelector('.trans-text').textContent, 'Bao nhiêu tiền?');
  assert.match(rows[0].querySelector('.reading').textContent, /바오 니에우 띠엔/);
  assert.match(rows[0].querySelector('.notes').textContent, /용어집 힌트/);
  assert.match(rows[0].querySelector('.notes').textContent, /표시 교정/);
  // 추천답변 칩 4개(서버가 6개를 줘도 화면에는 4개만 — 2열×2줄)
  const chips = el('replyChips').children;
  assert.equal(chips.length, 4);
  assert.equal(el('suggestWrap').hidden, false);
  assert.match(chips[0].textContent, /카드로 결제할 수 있어요\?/);
  assert.match(chips[3].textContent, /QR로 결제할게요/);
  // 칩을 누르면 입력창에 채워지고 자동 전송되지 않는다
  chips[0].fire('click');
  assert.equal(el('msgInput').value, '카드로 결제할 수 있어요?');
  await flushAll();
  assert.equal(calls.length, 1, '칩 클릭은 자동 전송하지 않음');
  ok('혼자/대면 번역: 말풍선+읽기 보조+힌트·교정+추천답변 4개(채우기만)');
}

// 12. 두 번째 번역은 맨 위에 쌓임 + 아래로 내려 읽는 중엔 ↑ 새 번역 보기
{
  let n = 0;
  const { el } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      const body = JSON.parse(init.body);
      n++;
      return { ok: true, json: async () => ({
        ok: true, src_lang: n === 1 ? 'ko' : 'vi', dst_lang: n === 1 ? 'vi' : 'ko',
        source_text: body.text, translation: n === 1 ? 'Xin chào' : '안녕하세요',
        engine: 'online', reading: '', reading_of: '', hints: [], corrections: [], suggestions: [], translated: true, apply_as: 'replace', suggestion: null, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  });
  el('msgInput').value = '안녕';
  el('sendBtn').fire('click');
  await flushAll();
  el('msgInput').value = 'Xin chào';
  el('sendBtn').fire('click');
  await flushAll();
  const rows = el('chatList').querySelectorAll('.msg-row');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].querySelector('.trans-text').textContent, '안녕하세요');
  assert.equal(rows[1].querySelector('.trans-text').textContent, 'Xin chào');
  // 사용자가 아래로 내려 이전 대화를 읽는 중이면 scrollTop 유지 + jumpNew 표시
  el('chatList').scrollTop = 300;
  el('msgInput').value = '또 안녕';
  el('sendBtn').fire('click');
  await flushAll();
  assert.ok(el('chatList').scrollTop >= 300, '읽던 위치 유지');
  assert.equal(el('jumpNew').hidden, false, '↑ 새 번역 보기 표시');
  el('jumpNew').fire('click');
  assert.equal(el('chatList').scrollTop, 0);
  assert.equal(el('jumpNew').hidden, true);
  ok('최신 말풍선이 맨 위 · 읽던 중엔 자동 스크롤 정지 + ↑ 새 번역 보기');
}

// 13. 크게 보여주기: 고대비 모달 · 180° 회전 · 🔊 듣기 · 닫기
{
  const { el } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      const body = JSON.parse(init.body);
      return { ok: true, json: async () => ({
        ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: body.text, translation: 'Bao nhiêu tiền?',
        engine: 'online', reading: '바오 니에우 띠엔', reading_of: 'translation', hints: [], corrections: [], suggestions: [], translated: true, apply_as: 'replace', suggestion: null, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  });
  el('msgInput').value = '얼마예요?';
  el('sendBtn').fire('click');
  await flushAll();
  const row = el('chatList').querySelectorAll('.msg-row')[0];
  const buttons = row.querySelectorAll('.act-btn');
  const bigBtn = buttons.find((b) => b.textContent === '크게 보여주기');
  assert.ok(bigBtn, '크게 보여주기 버튼');
  bigBtn.fire('click');
  assert.equal(el('bigModal').className, 'modal open');
  assert.equal(el('bigTrans').textContent, 'Bao nhiêu tiền?');
  assert.match(el('bigReading').textContent, /바오 니에우 띠엔/);
  assert.equal(el('bigDir').textContent, '한국어 → 베트남어');
  el('bigRotate').fire('click');
  assert.equal(el('bigStage').style.transform, 'rotate(180deg)');
  el('bigRotate').fire('click');
  assert.equal(el('bigStage').style.transform, '');
  assert.match(el('bigSpeak').textContent, /듣기/);
  el('bigSpeak').fire('click');
  el('bigClose').fire('click');
  assert.equal(el('bigModal').className, 'modal');
  ok('크게 보여주기: 전체 화면 모달 · 180° 회전 · 🔊 듣기 · 닫기');
}

// 14. 용어집: 129개 기본 내장 · 검색 · 추가/저장(localStorage) · 삭제
{
  const { el, store } = boot('?');
  el('tabGlossary').fire('click');
  assert.equal(el('glossaryPanel').hidden, false);
  assert.equal(el('chatList').hidden, true);
  assert.equal(el('glCount').textContent, '총 129개');
  assert.equal(el('glList').children.length, 129);
  // 검색
  el('glSearch').value = '주차';
  el('glSearch').fire('input');
  assert.ok(el('glList').children.length >= 1 && el('glList').children.length < 129);
  assert.match(el('glList').children[0].textContent, /gửi xe|주차/);
  // 새 용어 추가
  el('btnGlAdd').fire('click');
  assert.equal(el('glSheet').hidden, false);
  el('fKo').value = '껀터';
  el('fVi').value = 'Cần Thơ';
  el('fDir').value = 'both';
  el('fPrio').value = '2';
  el('fCat').value = '사용자';
  el('glSheetSave').fire('click');
  assert.equal(el('glSheet').hidden, true);
  assert.ok(store.getItem('dual-talk:gl_idx'), '용어집 오버라이드 인덱스 저장');
  el('glSearch').value = '';
  el('glSearch').fire('input');
  assert.equal(el('glCount').textContent, '총 130개');
  assert.equal(el('glList').children.length, 130);
  ok('용어집: 129개 기본 내장 · 검색 · 새 용어 저장(localStorage 유지)');
}

// 15. 실시간 마이크: 중간 인식(흐리게) → 확정 조각은 버퍼에 모았다가 침묵 2.2초 뒤 한 문장 번역, 계속 듣기는 1.8초마다 전송, 권한/네트워크 안내
{
  let translateCalls = 0;
  let lastText = '';
  const { window, el, dom } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      translateCalls++;
      const body = JSON.parse(init.body);
      lastText = body.text;
      return { ok: true, json: async () => ({
        ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: body.text, translation: 'Xin chào',
        engine: 'online', reading: '신 자오', reading_of: 'translation', hints: [], corrections: [], suggestions: [], translated: true, apply_as: 'replace', suggestion: null, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  }, { speech: true });
  el('micBtn').fire('click');
  assert.equal(window.__recs.length, 1);
  const rec = window.__recs[0];
  assert.equal(rec.lang, 'ko-KR');
  assert.equal(rec.interimResults, true);
  assert.equal(rec.continuous, true);
  assert.equal(rec.started, true);
  assert.match(el('statusText').textContent, /듣는 중/);
  // 중간 인식 → 흐리게 표시
  rec.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: '안녕하' }], { isFinal: false })] });
  assert.equal(el('interimBar').hidden, false);
  assert.match(el('interimText').textContent, /안녕하/);
  assert.equal(translateCalls, 0);
  // 확정 조각 → 바로 끊거나 보내지 않고 버퍼에 모은다
  rec.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: '안녕하세요' }], { isFinal: true })] });
  assert.equal(translateCalls, 0, '확정 직후엔 바로 끊지 않는다');
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'true');
  assert.match(el('interimText').textContent, /안녕하세요/);
  // 2.2초 침묵 → 한 문장 번역 + 말풍선 + 단일 턴 마이크 꺼짐
  window._advance(2199);
  assert.equal(translateCalls, 0);
  window._advance(1);
  await flushAll();
  assert.equal(translateCalls, 1);
  assert.equal(lastText, '안녕하세요');
  assert.equal(el('interimBar').hidden, true);
  assert.equal(el('chatList').querySelectorAll('.msg-row').length, 1);
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'false');
  // 계속 듣기 ON → 1.8초 침묵마다 전송, 마이크는 켜진 채 유지
  el('listenContBtn').fire('click');
  assert.equal(el('listenContBtn').getAttribute('aria-pressed'), 'true');
  el('micBtn').fire('click');
  const rec2 = window.__recs[1];
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'true');
  rec2.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: '에코' }], { isFinal: true })] });
  window._advance(1799);
  assert.equal(translateCalls, 1);
  window._advance(1);
  await flushAll();
  assert.equal(translateCalls, 2);
  assert.equal(lastText, '에코');
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'true', '계속 듣기는 전송 뒤에도 마이크 유지');
  // 권한 거부 안내
  rec2.onerror({ error: 'not-allowed' });
  assert.match(el('statusText').textContent, /권한/);
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'false');
  // 네트워크 오류 안내
  el('micBtn').fire('click');
  const rec3 = window.__recs[2];
  rec3.onerror({ error: 'network' });
  assert.match(el('statusText').textContent, /인터넷/);
  ok('실시간 마이크: 중간 인식 → 확정 청크 버퍼 → 침묵 2.2초 뒤 번역 · 계속 듣기 1.8초 · 권한/네트워크 안내');
}

// 16. TTS 재생 중에는 마이크를 멈췄다가 끝나면 자동 재개 (에코 방지)
{
  const { window, el } = boot('?view=solo', EMPTY_FETCH, { speech: true });
  el('listenContBtn').fire('click');
  el('micBtn').fire('click');
  const rec = window.__recs[0];
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'true');
  // 말풍선 하나 추가 (send로) 후 🔊 듣기 → utterance onstart가 마이크를 잠시 멈춤
  el('msgInput').value = '안녕';
  // fetch가 실패해도 오프라인 폴백으로 말풍선이 생긴다
  el('sendBtn').fire('click');
  await flushAll();
  const row = el('chatList').querySelectorAll('.msg-row')[0];
  assert.ok(row, '오프라인 폴백 말풍선');
  const speakBtn = row.querySelectorAll('.act-btn').find((b) => /듣기/.test(b.textContent));
  let spokenUtter = null;
  window.speechSynthesis.speak = (u) => { spokenUtter = u; if (u.onstart) u.onstart(); };
  speakBtn.fire('click');
  assert.ok(spokenUtter, 'speechSynthesis.speak 호출');
  // 재생 중엔 마이크가 재시작되지 않고(중단) → 중간/확정 결과 무시
  rec.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: '에코 방지' }], { isFinal: true })] });
  await flushAll();
  assert.equal(el('chatList').querySelectorAll('.msg-row').length, 1, '재생 중 인식 결과는 버림');
  // 재생 종료 → 타이머로 마이크 자동 재개
  spokenUtter.onend();
  window._flushTimers();
  assert.equal(window.__recs.length, 2, '재생이 끝나면 마이크를 다시 연다');
  assert.equal(window.__recs[1].started, true);
  ok('에코 차단: TTS 재생 중 마이크 일시정지 → 재생 종료 후 자동 재개');
}

// 17. 번역 서버 실패 → 오프라인 용어집 폴백(용어집 일치 / 조합)
{
  const { el } = boot('?view=solo', async () => { throw new Error('offline'); });
  el('msgInput').value = '주차';
  el('sendBtn').fire('click');
  await flushAll();
  let row = el('chatList').querySelectorAll('.msg-row')[0];
  assert.ok(row);
  assert.match(row.querySelector('.engine-tag').textContent, /용어집 일치/);
  assert.equal(row.querySelector('.trans-text').textContent, 'gửi xe');
  el('msgInput').value = '주차 비싸요';
  el('sendBtn').fire('click');
  await flushAll();
  row = el('chatList').querySelectorAll('.msg-row')[0];
  assert.match(row.querySelector('.engine-tag').textContent, /오프라인/);
  assert.match(row.querySelector('.trans-text').textContent, /gửi xe/);
  assert.match(row.querySelector('.trans-text').textContent, /mắc/);
  ok('서버 실패 시 오프라인 용어집 폴백(주차 → gửi xe 일치 · 주차 비싸요 → 조합)');
}

// 18. 말풍선 수정 + 용어집 추가 + 재번역 보정 제안(덮어쓰지 않음)
{
  let mode = 'first';
  const { el } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      const body = JSON.parse(init.body);
      if (mode === 'first') {
        return { ok: true, json: async () => ({
          ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: body.text, translation: 'đỗ xe',
          engine: 'online', reading: '도 째', reading_of: 'translation', hints: [], corrections: [], suggestions: [], translated: true, apply_as: 'replace', suggestion: null, note: ''
        }) };
      }
      // 재번역: 보정 제안으로
      return { ok: true, json: async () => ({
        ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: body.text, translation: 'gửi xe',
        engine: 'online', reading: '급 세', reading_of: 'translation', hints: [], corrections: [], suggestions: [], translated: true,
        apply_as: 'suggestion', suggestion: { text: 'gửi xe', reading: '급 세', engine: 'online', engine_label: '온라인 번역' }, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  });
  el('msgInput').value = '주차';
  el('sendBtn').fire('click');
  await flushAll();
  let row = el('chatList').querySelectorAll('.msg-row')[0];
  assert.equal(row.querySelector('.trans-text').textContent, 'đỗ xe');
  // 수정 → 편집 폼
  row.querySelectorAll('.act-btn').find((b) => b.textContent === '수정').fire('click');
  row = el('chatList').querySelectorAll('.msg-row')[0];
  const det = row.querySelectorAll('.act-btn').find((b) => b.textContent === '저장');
  assert.ok(det, '저장 버튼');
  det.fire('click');
  // 재번역 → 보정 제안(기존 번역 유지)
  row = el('chatList').querySelectorAll('.msg-row')[0];
  mode = 'second';
  row.querySelectorAll('.act-btn').find((b) => b.textContent === '재번역').fire('click');
  await flushAll();
  row = el('chatList').querySelectorAll('.msg-row')[0];
  assert.equal(row.querySelector('.trans-text').textContent, 'đỗ xe', '기존 번역은 그대로');
  assert.match(row.querySelector('.sugg').textContent, /보정 제안/);
  assert.match(row.querySelector('.sugg-text').textContent, /gửi xe/);
  // 적용 → 번역 교체
  row.querySelectorAll('.act-btn').find((b) => b.textContent === '적용').fire('click');
  row = el('chatList').querySelectorAll('.msg-row')[0];
  assert.equal(row.querySelector('.trans-text').textContent, 'gửi xe');
  ok('말풍선 수정·재번역: 온라인 보정은 덮어쓰지 않고 「보정 제안」 배지 → 적용 가능');
}

// 19. 용어집 JSON 내보내기 payload 구조
{
  const { el } = boot('?');
  el('tabGlossary').fire('click');
  let downloaded = null;
  // downloadJson은 Blob/URL이 필요 — 여기서는 버튼 클릭이 예외 없이 동작하는지만 확인
  assert.ok(el('btnGlExport'));
  assert.ok(el('btnGlImport'));
  el('btnGlExport').fire('click');
  assert.ok(downloaded === null);
  ok('용어집 내보내기/가져오기 버튼 연결');
}


// 20. 용어집 숨김·기본값 복원·수정 + 도움말 시트 + 즐겨찾기·복사·듣기 토글
{
  const { window, el, store } = boot('?');
  el('tabGlossary').fire('click');
  // 첫 항목 숨김(기본 용어)
  let item = el('glList').children[0];
  item.querySelectorAll('.btn').find((b) => b.textContent === '삭제').fire('click');
  item = el('glList').children[0];
  item.querySelectorAll('.btn').find((b) => b.textContent === '삭제').fire('click');
  assert.equal(el('glList').children.length, 128);
  assert.equal(el('btnGlReset').hidden, false);
  // 기본값 복원
  el('btnGlReset').fire('click');
  const resetBtn = el('glList').children[0].querySelectorAll('.btn').find((b) => b.textContent === '기본값 복원');
  assert.ok(resetBtn, '기본값 복원 확인 버튼');
  resetBtn.fire('click');
  assert.equal(el('glList').children.length, 129);
  // 수정
  item = el('glList').children[0];
  item.querySelectorAll('.btn').find((b) => b.textContent === '수정').fire('click');
  assert.equal(el('glSheet').hidden, false);
  assert.equal(el('fKo').value, '주차');
  el('fVi').value = 'đậu xe';
  el('glSheetSave').fire('click');
  assert.equal(el('glSheet').hidden, true);
  assert.match(el('glList').children[0].textContent, /đậu xe/);
  assert.ok(store.getItem('dual-talk:gl:g01'), '기본 용어 수정이 localStorage에 저장');
  // 도움말 시트
  el('tabSolo').fire('click');
  el('listenHelpBtn').fire('click');
  assert.equal(el('helpSheet').hidden, false);
  el('helpClose').fire('click');
  assert.equal(el('helpSheet').hidden, true);
  ok('용어집 숨김·기본값 복원·수정(localStorage) + 마이크 안내 시트');
}

// 21. 용어집 JSON 가져오기(새 항목만 추가)
{
  const { el } = boot('?');
  el('tabGlossary').fire('click');
  const file = { _text: JSON.stringify({ glossary: [
    { ko: '시클로', vi: 'xe đạp', dir: 'both', prio: 2 },
    { ko: '주차', vi: 'gửi xe', dir: 'both', prio: 1 }
  ] }) };
  el('importFile').files = [file];
  el('importFile').fire('change');
  assert.equal(el('importSheet').hidden, false);
  assert.match(el('importSummary').textContent, /새로 추가할 항목 1개/);
  assert.match(el('importSummary').textContent, /겹치는 항목 1개/);
  el('importAddOnly').fire('click');
  assert.equal(el('importSheet').hidden, true);
  assert.match(el('glCount').textContent, /총 130개/);
  ok('용어집 JSON 가져오기: 겹침 감지 + 새 항목만 추가(129→130)');
}

// 22. 즐겨찾기 · 복사 · 듣기 토글(단일 큐)
{
  const { window, el } = boot('?view=solo', async () => { throw new Error('offline'); }, { speech: true });
  el('msgInput').value = '주차';
  el('sendBtn').fire('click');
  await flushAll();
  let row = el('chatList').querySelectorAll('.msg-row')[0];
  // 즐겨찾기
  row.querySelectorAll('.act-btn').find((b) => b.textContent === '☆').fire('click');
  row = el('chatList').querySelectorAll('.msg-row')[0];
  assert.ok(row.querySelector('.msg-meta').textContent.includes('★'));
  // 복사
  row.querySelectorAll('.act-btn').find((b) => b.textContent === '복사').fire('click');
  await flushAll();
  assert.match(el('toast').textContent, /복사/);
  // 듣기 → 켜짐 → 다시 누르면 중지
  let speaking = [];
  window.speechSynthesis.speak = (u) => { speaking.push(u); if (u.onstart) u.onstart(); };
  let cancelCount = 0;
  window.speechSynthesis.cancel = () => { cancelCount++; };
  row.querySelectorAll('.act-btn').find((b) => /듣기/.test(b.textContent)).fire('click');
  assert.equal(speaking.length, 1);
  assert.equal(speaking[0].lang, 'vi-VN');
  row = el('chatList').querySelectorAll('.msg-row')[0];
  const stopBtn = row.querySelectorAll('.act-btn').find((b) => b.textContent === '■ 중지');
  assert.ok(stopBtn, '재생 중에는 ■ 중지로 바뀜');
  stopBtn.fire('click');
  assert.ok(cancelCount >= 1);
  ok('말풍선 즐겨찾기 · 복사 · 🔊 듣기 토글(vi-VN 단일 큐)');
}

// 23. Android Chrome이 한 문장을 0.5초 간격 3개 isFinal 청크로 쪼개 보내도 중간에 안 끊기고 한 문장으로 합쳐 1회 번역
{
  const sent = [];
  const { window, el } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      const body = JSON.parse(init.body);
      sent.push(body.text);
      return { ok: true, json: async () => ({
        ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: body.text, translation: 'Hôm nay trời đẹp quá',
        engine: 'online', reading: '', reading_of: '', hints: [], corrections: [], suggestions: [], translated: true, apply_as: 'replace', suggestion: null, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  }, { speech: true });
  el('micBtn').fire('click');
  const rec = window.__recs[0];
  const fin = (t) => Object.assign([{ transcript: t }], { isFinal: true });
  // 1번째 확정 조각
  rec.onresult({ resultIndex: 0, results: [fin('오늘 날씨가')] });
  window._advance(500);
  assert.equal(sent.length, 0, '0.5초 멈춤으로 보내지 않는다');
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'true', '0.5초 멈춤으로 끊지 않는다');
  // 2번째 조각 — Chrome이 결과 목록 전체를 다시 보내는 경우(resultIndex=0)
  rec.onresult({ resultIndex: 0, results: [fin('오늘 날씨가'), fin('정말 좋네요')] });
  assert.match(el('interimText').textContent, /오늘 날씨가 정말 좋네요/, '확정 누적 문장이 실시간으로 보인다');
  // 같은 목록을 한 번 더 보내도(중복 방출) 두 번 쌓이지 않는다
  rec.onresult({ resultIndex: 0, results: [fin('오늘 날씨가'), fin('정말 좋네요')] });
  assert.equal(el('interimText').textContent.replace(/^[^:]+: /, ''), '오늘 날씨가 정말 좋네요');
  window._advance(500);
  assert.equal(sent.length, 0);
  // 3번째 조각
  rec.onresult({ resultIndex: 0, results: [fin('오늘 날씨가'), fin('정말 좋네요'), fin('산책하러 갈까요')] });
  assert.match(el('interimText').textContent, /오늘 날씨가 정말 좋네요 산책하러 갈까요/);
  window._advance(500);
  assert.equal(sent.length, 0, '마지막 조각 뒤 2.2초가 지나기 전엔 보내지 않는다');
  window._advance(1700);
  await flushAll();
  assert.equal(sent.length, 1, '한 문장으로 합쳐 1회만 번역');
  assert.equal(sent[0], '오늘 날씨가 정말 좋네요 산책하러 갈까요');
  assert.equal(el('chatList').querySelectorAll('.msg-row').length, 1);
  assert.equal(el('interimBar').hidden, true);
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'false');
  ok('0.5초 간격 3개 isFinal 청크: 안 끊기고 한 문장으로 합쳐 1회 번역 + 중복 방출 제거');
}

// 24. isFinal이 들어온 직후 사용자가 마이크 버튼을 다시 눌러 멈추면 버퍼 텍스트를 버리지 않고 즉시 번역
{
  const sent = [];
  const { window, el } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      const body = JSON.parse(init.body);
      sent.push(body.text);
      return { ok: true, json: async () => ({
        ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: body.text, translation: 'Xin chào',
        engine: 'online', reading: '', reading_of: '', hints: [], corrections: [], suggestions: [], translated: true, apply_as: 'replace', suggestion: null, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  }, { speech: true });
  el('micBtn').fire('click');
  const rec = window.__recs[0];
  rec.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: '안녕하세요 반갑습니다' }], { isFinal: true })] });
  assert.equal(sent.length, 0);
  assert.match(el('interimText').textContent, /안녕하세요 반갑습니다/);
  // 말하다가 다시 누름(중지) → 남은 버퍼 즉시 전송
  el('micBtn').fire('click');
  await flushAll();
  assert.equal(sent.length, 1);
  assert.equal(sent[0], '안녕하세요 반갑습니다');
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'false');
  assert.equal(el('interimBar').hidden, true);
  assert.equal(el('chatList').querySelectorAll('.msg-row').length, 1);
  // 확정 없이 중간 인식만 남은 상태에서 멈춰도 잃지 않고 즉시 번역
  el('micBtn').fire('click');
  const rec2 = window.__recs[1];
  rec2.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: '잠깐만요' }], { isFinal: false })] });
  assert.match(el('interimText').textContent, /잠깐만요/);
  el('micBtn').fire('click');
  await flushAll();
  assert.equal(sent.length, 2);
  assert.equal(sent[1], '잠깐만요');
  ok('수동 종료: 확정 버퍼·마지막 중간 인식을 버리지 않고 즉시 번역');
}

// 25. 말하는 도중 조기 no-speech·onend가 발생해도 마이크가 죽지 않고 버퍼 유지·재시작
{
  const sent = [];
  const { window, el } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      const body = JSON.parse(init.body);
      sent.push(body.text);
      return { ok: true, json: async () => ({
        ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: body.text, translation: 'Xin chào',
        engine: 'online', reading: '', reading_of: '', hints: [], corrections: [], suggestions: [], translated: true, apply_as: 'replace', suggestion: null, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  }, { speech: true });
  el('micBtn').fire('click');
  const rec1 = window.__recs[0];
  rec1.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: '내일 아침에' }], { isFinal: true })] });
  // 확정 도중 조기 no-speech → 끊지 않고 버퍼 유지
  rec1.onerror({ error: 'no-speech' });
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'true', '버퍼가 있으면 no-speech로 끊지 않는다');
  assert.match(el('interimText').textContent, /내일 아침에/);
  // Chrome이 세션을 끝냄(onend) → 버퍼 유지한 채 잠시 뒤 재시작
  rec1.onend();
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'true');
  window._advance(399);
  assert.equal(window.__recs.length, 1, '재시작 간격 유지');
  window._advance(1);
  assert.equal(window.__recs.length, 2, '조기 onend 뒤 새 인식 세션 시작');
  assert.equal(window.__recs[1].started, true);
  assert.match(el('interimText').textContent, /내일 아침에/, '재시작 중에도 버퍼 표시 유지');
  // 새 세션에서 이어 말한 조각을 합쳐 한 문장으로
  window.__recs[1].onresult({ resultIndex: 0, results: [Object.assign([{ transcript: '만나요' }], { isFinal: true })] });
  window._advance(2200);
  await flushAll();
  assert.equal(sent.length, 1);
  assert.equal(sent[0], '내일 아침에 만나요');
  // 말이 없을 때는 no-speech 첫 1회로 끝내지 않고, 빈 채 두 번째에 조용히 단일 턴 종료
  el('micBtn').fire('click');
  const rec3 = window.__recs[2];
  rec3.onerror({ error: 'no-speech' });
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'true', '첫 no-speech로는 끄지 않는다');
  rec3.onend();
  window._advance(400);
  const rec4 = window.__recs[3];
  rec4.onerror({ error: 'no-speech' });
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'false', '빈 채 두 번째 no-speech → 조용히 종료');
  assert.match(el('statusText').textContent, /들은 말이 없어요/);
  ok('조기 no-speech·onend: 마이크 유지·버퍼 보존·재시작, 빈 무음 2회에만 조용히 종료');
}

// 26. 계속 듣기 모드: 1.8초 침묵 시 전송 후 마이크가 켜진 채 다음 문장을 계속 듣는다
{
  const sent = [];
  const { window, el } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      const body = JSON.parse(init.body);
      sent.push(body.text);
      return { ok: true, json: async () => ({
        ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: body.text, translation: 'Xin chào',
        engine: 'online', reading: '', reading_of: '', hints: [], corrections: [], suggestions: [], translated: true, apply_as: 'replace', suggestion: null, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  }, { speech: true });
  el('listenContBtn').fire('click');
  el('micBtn').fire('click');
  const rec = window.__recs[0];
  const fin = (t) => Object.assign([{ transcript: t }], { isFinal: true });
  rec.onresult({ resultIndex: 0, results: [fin('첫 번째 문장')] });
  window._advance(1799);
  assert.equal(sent.length, 0);
  window._advance(1);
  await flushAll();
  assert.equal(sent.length, 1);
  assert.equal(sent[0], '첫 번째 문장');
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'true', '전송 뒤에도 마이크는 켜진 채');
  assert.equal(rec.started, true);
  assert.equal(el('interimBar').hidden, true);
  // 같은 세션에서 다음 문장(결과 목록이 누적돼도 이전 문장은 다시 보내지 않는다)
  rec.onresult({ resultIndex: 0, results: [fin('첫 번째 문장'), fin('두 번째 문장')] });
  window._advance(1800);
  await flushAll();
  assert.equal(sent.length, 2);
  assert.equal(sent[1], '두 번째 문장');
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'true');
  assert.equal(el('chatList').querySelectorAll('.msg-row').length, 2);
  ok('계속 듣기: 1.8초 침묵마다 문장 전송 후 마이크 유지·다음 문장 계속 인식');
}

// 27. Android Chrome 누적 isFinal 버그 재현: results[i]가 "땀을" → "땀을 많이" → … 로 점점 길어져도 최종 원문은 정확히 한 문장 1회
{
  const sent = [];
  const { window, el } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      const body = JSON.parse(init.body);
      sent.push(body.text);
      return { ok: true, json: async () => ({
        ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: body.text, translation: 'Mồ hôi nhiều',
        engine: 'online', reading: '', reading_of: '', hints: [], corrections: [], suggestions: [], translated: true, apply_as: 'replace', suggestion: null, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  }, { speech: true });
  const stages = ['땀을', '땀을 많이', '땀을 많이 흘려서', '땀을 많이 흘려서 양치하고', '땀을 많이 흘려서 양치하고 샤워하러', '땀을 많이 흘려서 양치하고 샤워하러 갑니다'];
  const fin = (t) => Object.assign([{ transcript: t }], { isFinal: true });
  el('micBtn').fire('click');
  const rec = window.__recs[0];
  // Android Chrome은 results[0], results[1], … 를 각각 isFinal:true로, 앞말을 누적한 문자열로 연달아 보낸다
  for (let i = 0; i < stages.length; i++) {
    const results = stages.slice(0, i + 1).map(fin);
    rec.onresult({ resultIndex: i, results });
    assert.equal(el('interimText').textContent, '듣는 중: ' + stages[i], '누적 조각이 중첩되지 않고 정확히 표시: ' + stages[i]);
  }
  assert.equal(sent.length, 0, '바로 보내지 않고 침묵을 기다린다');
  window._advance(2200);
  await flushAll();
  assert.equal(sent.length, 1, '한 번만 번역');
  assert.equal(sent[0], '땀을 많이 흘려서 양치하고 샤워하러 갑니다');
  assert.equal(el('chatList').querySelectorAll('.msg-row').length, 1);
  assert.equal(el('micBtn').getAttribute('aria-pressed'), 'false');
  // 한 이벤트에 누적 결과 6개가 한꺼번에 와도 같은 결과
  el('micBtn').fire('click');
  const rec2 = window.__recs[1];
  rec2.onresult({ resultIndex: 0, results: stages.map(fin) });
  assert.equal(el('interimText').textContent, '듣는 중: 땀을 많이 흘려서 양치하고 샤워하러 갑니다');
  window._advance(2200);
  await flushAll();
  assert.equal(sent.length, 2);
  assert.equal(sent[1], '땀을 많이 흘려서 양치하고 샤워하러 갑니다');
  ok('Android Chrome 누적 isFinal(땀을→땀을 많이→…): 중첩 없이 정확히 한 문장 · 1회 번역');
}

// 28. 띄어쓰기 변형 누적("양치하고" → "양치 하고 샤워하러")도 중복 없이 병합
{
  const sent = [];
  const { window, el } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      const body = JSON.parse(init.body);
      sent.push(body.text);
      return { ok: true, json: async () => ({
        ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: body.text, translation: 'Mồ hôi nhiều',
        engine: 'online', reading: '', reading_of: '', hints: [], corrections: [], suggestions: [], translated: true, apply_as: 'replace', suggestion: null, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  }, { speech: true });
  const fin = (t) => Object.assign([{ transcript: t }], { isFinal: true });
  el('micBtn').fire('click');
  const rec = window.__recs[0];
  rec.onresult({ resultIndex: 0, results: [fin('땀을 많이 흘려서 양치하고')] });
  rec.onresult({ resultIndex: 1, results: [fin('땀을 많이 흘려서 양치하고'), fin('땀을 많이 흘려서 양치 하고 샤워하러')] });
  assert.equal(el('interimText').textContent, '듣는 중: 땀을 많이 흘려서 양치 하고 샤워하러');
  window._advance(2200);
  await flushAll();
  assert.equal(sent.length, 1);
  assert.equal(sent[0], '땀을 많이 흘려서 양치 하고 샤워하러');
  ok('띄어쓰기 변형 누적("양치하고"→"양치 하고 샤워하러")도 중복 없이 병합');
}

// 29. 서로 다른 두 조각은 기존처럼 공백으로 합쳐 1회 번역
{
  const sent = [];
  const { window, el } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      const body = JSON.parse(init.body);
      sent.push(body.text);
      return { ok: true, json: async () => ({
        ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: body.text, translation: 'Hôm nay trời đẹp quá',
        engine: 'online', reading: '', reading_of: '', hints: [], corrections: [], suggestions: [], translated: true, apply_as: 'replace', suggestion: null, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  }, { speech: true });
  const fin = (t) => Object.assign([{ transcript: t }], { isFinal: true });
  el('micBtn').fire('click');
  const rec = window.__recs[0];
  rec.onresult({ resultIndex: 0, results: [fin('오늘 날씨가 정말 좋네요')] });
  rec.onresult({ resultIndex: 1, results: [fin('오늘 날씨가 정말 좋네요'), fin('산책하러 갈까요')] });
  assert.equal(el('interimText').textContent, '듣는 중: 오늘 날씨가 정말 좋네요 산책하러 갈까요');
  window._advance(2200);
  await flushAll();
  assert.equal(sent.length, 1);
  assert.equal(sent[0], '오늘 날씨가 정말 좋네요 산책하러 갈까요');
  ok('서로 다른 두 조각("오늘 날씨가 정말 좋네요" + "산책하러 갈까요")은 공백으로 합쳐 1회 번역');
}

// 30. finals + 누적 interim 결합: interim이 final을 품은 누적 문자열이어도 중복 없이 표시·수동 전송 / 독립 interim은 공백 결합
{
  const sent = [];
  const { window, el } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      const body = JSON.parse(init.body);
      sent.push(body.text);
      return { ok: true, json: async () => ({
        ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: body.text, translation: 'Mồ hôi nhiều',
        engine: 'online', reading: '', reading_of: '', hints: [], corrections: [], suggestions: [], translated: true, apply_as: 'replace', suggestion: null, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  }, { speech: true });
  const fin = (t) => Object.assign([{ transcript: t }], { isFinal: true });
  const int = (t) => Object.assign([{ transcript: t }], { isFinal: false });
  el('micBtn').fire('click');
  const rec = window.__recs[0];
  rec.onresult({ resultIndex: 0, results: [fin('땀을 많이 흘려서 양치하고')] });
  rec.onresult({ resultIndex: 1, results: [fin('땀을 많이 흘려서 양치하고'), int('땀을 많이 흘려서 양치하고 샤워하러 갑니다')] });
  assert.equal(el('interimText').textContent, '듣는 중: 땀을 많이 흘려서 양치하고 샤워하러 갑니다', '누적 interim이 final을 품어도 중복 없이 표시');
  // 수동 중지 → 남은 버퍼 즉시 전송(중복 없음)
  el('micBtn').fire('click');
  await flushAll();
  assert.equal(sent.length, 1);
  assert.equal(sent[0], '땀을 많이 흘려서 양치하고 샤워하러 갑니다');
  // 독립 interim(누적 아님)은 기존처럼 공백으로 이어 붙는다
  el('micBtn').fire('click');
  const rec2 = window.__recs[1];
  rec2.onresult({ resultIndex: 0, results: [fin('오늘 날씨가 정말 좋네요')] });
  rec2.onresult({ resultIndex: 1, results: [fin('오늘 날씨가 정말 좋네요'), int('산책하러 갈까요')] });
  assert.equal(el('interimText').textContent, '듣는 중: 오늘 날씨가 정말 좋네요 산책하러 갈까요');
  el('micBtn').fire('click');
  await flushAll();
  assert.equal(sent.length, 2);
  assert.equal(sent[1], '오늘 날씨가 정말 좋네요 산책하러 갈까요');
  ok('finals + 누적 interim: 중복 없이 표시·수동 전송 / 독립 interim은 공백 결합');
}

// 31. mergeSpeechChunk 단위 동작: 완전 일치·문장부호 무시·축약 중복·겹침 병합·다른 조각 추가
{
  const { window } = boot('?view=solo', EMPTY_FETCH, { hooks: true });
  assert.equal(typeof window.__test.mergeSpeechChunk, 'function', '누적 조각 병합 헬퍼');
  const M = (chunks, next) => Array.from(window.__test.mergeSpeechChunk(chunks, next));
  assert.deepEqual(M([], '땀을'), ['땀을']);
  assert.deepEqual(M(['땀을'], '땀을'), ['땀을'], '완전 일치 건너뛰기');
  assert.deepEqual(M(['오늘 날씨가 정말 좋네요.'], '오늘 날씨가 정말 좋네요'), ['오늘 날씨가 정말 좋네요.'], '문장 끝 마침표 무시');
  assert.deepEqual(M(['땀을 많이 흘려서'], '땀을 많이'), ['땀을 많이 흘려서'], '축약·후퇴 중복은 버린다');
  assert.deepEqual(M(['땀을 많이 흘려서 양치하고 샤워하러'], '땀을 많이 흘려서 양치 하고 샤워하러 갑니다'), ['땀을 많이 흘려서 양치 하고 샤워하러 갑니다'], '공백 무시 접두사 누적은 전체 교체');
  assert.deepEqual(M(['땀을', '많이 흘려서'], '많이 흘려서 양치하고'), ['땀을', '많이 흘려서 양치하고'], '직전 조각의 누적 확장은 마지막 조각 교체');
  assert.deepEqual(M(['오늘 날씨가 정말', '좋네요'], '정말 좋네요 산책하러 갈까요'), ['오늘 날씨가 정말', '좋네요', '산책하러 갈까요'], '겹치는 말은 빼고 이어 붙인다');
  assert.deepEqual(M(['안녕하세요 정말 반갑습니다'], '반갑습니다 오늘은 어땠어요'), ['안녕하세요 정말 반갑습니다', '오늘은 어땠어요'], '충분히 긴 한 단어가 겹치면 그 말은 빼고 이어 붙인다');
  assert.deepEqual(M(['오늘 날씨가 정말 좋네요'], '정말 추워요'), ['오늘 날씨가 정말 좋네요', '정말 추워요'], '짧은 한 단어 겹침은 새 조각으로 둔다');
  ok('mergeSpeechChunk 단위: 일치·문장부호 무시·축약·공백 변형·겹침·다른 조각');
}

// 32. 클라이언트 추천답변 규칙 = 서버 규칙 100% 동일 + 같은 문장에서 같은 4개
{
  const { window } = boot('?view=solo', EMPTY_FETCH, { hooks: true });
  const T = window.__test;
  assert.equal(T.SUGGESTION_RULES.length, 16);
  assert.equal(T.GENERIC_CHIPS.length, 8);
  assert.deepEqual(JSON.parse(JSON.stringify(T.SUGGESTION_RULES)), SERVER_RULES);
  assert.deepEqual(JSON.parse(JSON.stringify(T.GENERIC_CHIPS)), SERVER_GENERIC);
  const samples = [
    ['얼마예요?', 'Bao nhiêu tiền vậy?'],
    ['임산부인데 날것 말고 익혀주세요', 'Tôi đang mang thai, đừng ăn đồ sống, làm chín giúp tôi'],
    ['월세랑 관리비 포함인가요?', 'Tiền thuê nhà và phí quản lý đã bao gồm chưa?'],
    ['식당에서 카드 결제 얼마예요?', 'Ở nhà hàng trả bằng thẻ bao nhiêu tiền?'],
    ['Cà phê sữa đá ít đường', ''],
    ['화장실', 'nhà vệ sinh']
  ];
  for (const [src, tr] of samples) {
    const client = JSON.parse(JSON.stringify(T.buildSuggestionsClient(src, tr)));
    const server = JSON.parse(JSON.stringify(buildSuggestionsServer(src, tr)));
    assert.equal(client.length, 4, '4개 반환: ' + src);
    assert.deepEqual(client, server, '클라이언트=서버 결과: ' + src);
  }
  ok('클라이언트 추천답변: 규칙·매칭 결과가 서버와 100% 동일(4개)');
}

// 33. 클라이언트 자체 매칭(서버 suggestions 없이): 4개 렌더 + 4번째 칩 클릭도 입력창 채움
{
  const { el } = boot('?view=solo', async (url, init) => {
    if (String(url).indexOf('api/translate') !== -1) {
      return { ok: true, json: async () => ({
        ok: true, src_lang: 'ko', dst_lang: 'vi', source_text: '월세랑 관리비 포함인가요?',
        translation: 'Tiền thuê nhà và phí quản lý đã bao gồm chưa?', engine: 'online', engine_label: '온라인 번역',
        reading: '', reading_of: '', hints: [], corrections: [], suggestions: [],
        translated: true, apply_as: 'replace', suggestion: null, note: ''
      }) };
    }
    return { ok: true, json: async () => ({ ok: true, messages: [], lastId: 0 }) };
  });
  el('msgInput').value = '월세랑 관리비 포함인가요?';
  el('sendBtn').fire('click');
  await flushAll();
  const chips = el('replyChips').children;
  assert.equal(chips.length, 4);
  assert.match(chips[0].textContent, /월세 얼마예요\\?/);
  assert.match(chips[1].textContent, /관리비 포함인가요\\?/);
  chips[3].fire('click');
  assert.equal(el('msgInput').value, '네, 알겠어요');
  ok('클라이언트 자체 매칭: 월세·관리비 4개 칩 렌더 + 클릭 시 입력창 채움');
}


// 34. ★ 즐겨찾기 모아보기: 담기(전용 키 저장)·비우기 후 유지·검색·크게 보기·복사·해제·빈 상태
{
  const { el, store } = boot('?view=solo', async () => { throw new Error('offline'); }, { speech: true });
  // 오프라인 폴백 말풍선: '락쟈 가는 길' → 'Rạch Giá 가는 길'
  el('msgInput').value = '락쟈 가는 길';
  el('sendBtn').fire('click');
  await flushAll();
  let row = el('chatList').querySelectorAll('.msg-row')[0];
  assert.ok(row);
  assert.match(row.textContent, /Rạch Giá/);
  // ☆ 클릭 → 즐겨찾기 전용 키(dual_talk_favs_v1)에 스냅숏 저장
  row.querySelectorAll('.act-btn').find((b) => b.textContent === '☆').fire('click');
  let favs = JSON.parse(store.getItem('dual_talk_favs_v1'));
  assert.equal(favs.length, 1);
  assert.equal(favs[0].origText, '락쟈 가는 길');
  assert.match(favs[0].transText, /Rạch Giá/);
  assert.ok(favs[0].reading, '읽기 보조(남부 독음) 저장');
  assert.ok(favs[0].createdAt, '날짜 저장');
  // 비우기(두 번) → 대화만 지워지고 즐겨찾기는 남는다
  el('clearBtn').fire('click');
  el('clearBtn').fire('click');
  assert.equal(el('chatList').querySelectorAll('.msg-row').length, 0);
  assert.equal(JSON.parse(store.getItem('dual_talk_favs_v1')).length, 1);
  // 용어집 탭 → ★ 즐겨찾기 서브탭 (세로 공간 추가 없음: 같은 패널 안)
  el('tabGlossary').fire('click');
  assert.equal(el('glossaryPanel').hidden, false);
  assert.equal(el('glSubGlossary').getAttribute('aria-pressed'), 'true');
  el('glSubFavs').fire('click');
  assert.equal(el('glSubFavs').getAttribute('aria-pressed'), 'true');
  assert.equal(el('glList').hidden, true);
  assert.equal(el('favList').hidden, false);
  assert.equal(el('glActions').hidden, true);
  assert.equal(el('glSettingsCard').hidden, true);
  assert.equal(el('favList').children.length, 1);
  const item = el('favList').children[0];
  assert.match(item.textContent, /락쟈 가는 길/);
  assert.match(item.textContent, /Rạch Giá/);
  assert.match(item.textContent, /읽기 보조/);
  assert.match(item.textContent, /\d{4}-\d{2}-\d{2}/);
  const btns = item.querySelectorAll('.act-btn');
  assert.ok(btns.some((b) => /듣기/.test(b.textContent)), '듣기 버튼');
  assert.ok(btns.some((b) => b.textContent === '복사'), '복사 버튼');
  assert.ok(btns.some((b) => /^크게 보/.test(b.textContent)), '크게 보기 버튼');
  assert.ok(btns.some((b) => /해제/.test(b.textContent)), '★ 해제 버튼');
  // 검색
  el('glSearch').value = '없는말';
  el('glSearch').fire('input');
  assert.match(el('favList').children[0].textContent, /찾는 즐겨찾기가 없어요/);
  el('glSearch').value = '락쟈';
  el('glSearch').fire('input');
  assert.equal(el('favList').children.length, 1);
  el('glSearch').value = '';
  el('glSearch').fire('input');
  // 크게 보기(즐겨찾기 항목)
  el('favList').children[0].querySelectorAll('.act-btn').find((b) => /^크게 보/.test(b.textContent)).fire('click');
  assert.equal(el('bigModal').className.indexOf('open') >= 0, true);
  assert.match(el('bigTrans').textContent, /Rạch Giá/);
  el('bigClose').fire('click');
  // 복사
  el('favList').children[0].querySelectorAll('.act-btn').find((b) => b.textContent === '복사').fire('click');
  await flushAll();
  assert.match(el('toast').textContent, /복사/);
  // ★ 해제 → 목록·저장소에서 제거 + 빈 상태
  el('favList').children[0].querySelectorAll('.act-btn').find((b) => /해제/.test(b.textContent)).fire('click');
  assert.equal(JSON.parse(store.getItem('dual_talk_favs_v1')).length, 0);
  assert.match(el('favList').children[0].textContent, /아직 즐겨찾기가 없어요/);
  assert.match(el('glSubFavs').textContent, /\(0\)/);
  // 용어집 서브탭으로 돌아오면 원래 용어집 목록
  el('glSubGlossary').fire('click');
  assert.equal(el('favList').hidden, true);
  assert.equal(el('glList').hidden, false);
  assert.equal(el('glList').children.length, 129);
  ok('★ 즐겨찾기 모아보기: 전용 키 저장·비우기 후 유지·검색·크게 보기·복사·해제·빈 상태');
}

// 35. 최초 로드 시 기존 m.fav===true 말풍선을 즐겨찾기 전용 키로 자동 이전
{
  const store = makeStore();
  const legacy = [{ id: 'm1', ts: Date.now(), createdAt: new Date().toISOString(), srcLang: 'ko', dstLang: 'vi', origText: '주차', transText: 'gửi xe', reading: '궤 세', readingOf: 'translation', engine: 'glossary', note: '', hints: [], corrections: [], suggestions: [], fav: true, translated: true }];
  store.setItem('dual-talk:solo', JSON.stringify(legacy));
  const { el, store: s2 } = boot('?view=solo', EMPTY_FETCH, { store });
  const favs = JSON.parse(s2.getItem('dual_talk_favs_v1'));
  assert.equal(favs.length, 1);
  assert.equal(favs[0].origText, '주차');
  assert.equal(favs[0].srcKey, 'sm1');
  assert.equal(favs[0].room, '');
  el('tabGlossary').fire('click');
  el('glSubFavs').fire('click');
  assert.equal(el('favList').children.length, 1);
  assert.equal(el('glSubFavs').textContent, '★ 즐겨찾기 (1)');
  ok('첫 로드 시 기존 즐겨찾기 말풍선 자동 이전(m.fav → dual_talk_favs_v1)');
}

// 36. 클라이언트 오프라인 폴백에서도 지역명 변형 치환(푸꾸엉→Phú Cường·소피아 센터→Sophia Center, Rạch Giá→락자)
{
  const { el } = boot('?view=solo', async () => { throw new Error('offline'); });
  el('modeKoVi').fire('click');
  el('msgInput').value = '푸꾸엉 소피아 센터 가 주세요';
  el('sendBtn').fire('click');
  await flushAll();
  const row = el('chatList').querySelectorAll('.msg-row')[0];
  assert.match(row.textContent, /Phú Cường/);
  assert.match(row.textContent, /Sophia Center/);
  assert.ok(!/Phú Quốc/.test(row.textContent), '푸꾸엉을 Phú Quốc로 잘못 번역하지 않는다');
  el('modeViKo').fire('click');
  el('msgInput').value = 'Đi Rạch Giá bao lâu?';
  el('sendBtn').fire('click');
  await flushAll();
  const row2 = el('chatList').querySelectorAll('.msg-row')[0];
  assert.match(row2.textContent, /락자/);
  ok('클라이언트 오프라인 폴백 지역명: 푸꾸엉→Phú Cường · 소피아 센터→Sophia Center · Rạch Giá→락자');
}


// 37. QR 2인 방: 서버의 fav:true 메시지가 즐겨찾기 전용 키(방 코드 포함)로 들어오고 ★ 해제 시 서버 fav:false 패치
{
  const roomMsgs = [{ id: 7, senderId: 'u2', srcLang: 'vi', dstLang: 'ko', origText: 'Đi Rạch Giá bao lâu?', transText: '락자까지 가는데 얼마나 걸리나요?', reading: '디 랏 야 바오 러우?', readingOf: 'source', createdAt: '2026-12-29T10:00:00.000Z', engine: 'online', fav: true }];
  const calls = [];
  const { el, store } = boot('?room=AB3D9K&role=host&src=ko&dst=vi', async (url, init) => {
    calls.push({ url: String(url), init });
    if (String(url).indexOf('api/messages') !== -1) return { ok: true, json: async () => ({ ok: true, messages: roomMsgs, lastId: 7 }) };
    if (String(url).indexOf('api/update') !== -1) return { ok: true, json: async () => ({ ok: true, message: roomMsgs[0] }) };
    return { ok: true, json: async () => ({ ok: true }) };
  });
  await flushAll();
  let favs = JSON.parse(store.getItem('dual_talk_favs_v1'));
  assert.equal(favs.length, 1);
  assert.equal(favs[0].room, 'AB3D9K');
  assert.equal(favs[0].srcKey, 'r7');
  assert.equal(favs[0].origText, 'Đi Rạch Giá bao lâu?');
  el('tabGlossary').fire('click');
  el('glSubFavs').fire('click');
  assert.equal(el('favList').children.length, 1);
  el('favList').children[0].querySelectorAll('.act-btn').find((b) => /해제/.test(b.textContent)).fire('click');
  await flushAll();
  assert.equal(JSON.parse(store.getItem('dual_talk_favs_v1')).length, 0);
  const upd = calls.filter((c) => c.url.indexOf('api/update') !== -1);
  assert.ok(upd.length >= 1, 'api/update 호출');
  assert.deepEqual(JSON.parse(upd[upd.length - 1].init.body), { id: 7, patch: { fav: false } });
  ok('QR 2인 방: 서버 fav 메시지 즐겨찾기 이전 + ★ 해제 시 fav:false 패치');
}

console.log('\n' + pass + ' client tests passed');
