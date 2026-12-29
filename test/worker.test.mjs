// 로컬 기능 테스트 — Cloudflare 없이 Worker 라우팅과 ChatRoom(Durable Object) 로직을 검증
import assert from 'node:assert/strict';
import worker, { ChatRoom } from '../src/index.js';
import { buildSuggestions, SUGGESTION_RULES, GENERIC_CHIPS } from '../src/engine.js';

class MockStorage {
  constructor() { this.map = new Map(); this.alarmAt = null; }
  async get(key) { return this.map.get(key); }
  async put(key, value) { this.map.set(key, value); }
  async setAlarm(at) { this.alarmAt = at; }
  async getAlarm() { return this.alarmAt; }
}

function makeEnv(ai) {
  const rooms = new Map();
  const env = {
    AI: ai,
    ROOMS: {
      idFromName(name) { return name; },
      get(id) {
        if (!rooms.has(id)) rooms.set(id, new ChatRoom({ storage: new MockStorage() }, env));
        const room = rooms.get(id);
        return {
          async fetch(url, init) {
            return room.fetch(new Request(url, init));
          },
        };
      },
    },
    _rooms: rooms,
  };
  return env;
}

const env = makeEnv();
const BASE = 'https://dual-talk.example.workers.dev';

async function call(path, init) {
  const res = await worker.fetch(new Request(BASE + path, init), env);
  const text = await res.text();
  let body = null;
  try { body = JSON.parse(text); } catch (e) { body = null; }
  return { res, text, body };
}

function post(path, obj) {
  return call(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(obj) });
}

let passed = 0;
function ok(name) { passed++; console.log('PASS  ' + name); }

// 1. HTML 서빙
{
  const { res, text } = await call('/');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  for (const marker of ['id="shareBtn"', 'id="qrModal"', 'api.qrserver.com', 'history.replaceState', 'SpeechRecognition']) {
    assert.ok(text.includes(marker), 'HTML missing ' + marker);
  }
  ok('GET / → HTML 200 + 핵심 요소');
}

// 2. 잘못된 방 코드 거부
{
  const { res, body } = await call('/api/messages?room=x');
  assert.equal(res.status, 400);
  assert.equal(body.error, 'room_required');
  ok('짧은 방 코드 → 400');
}

// 3. 같은 언어 전송(번역 호출 없음) + 조회
{
  const r1 = await post('/api/send?room=ABC123', { text: '안녕하세요', srcLang: 'ko', dstLang: 'ko', senderId: 'u1' });
  assert.equal(r1.res.status, 200);
  assert.equal(r1.body.ok, true);
  assert.equal(r1.body.message.transText, '안녕하세요');
  assert.equal(r1.body.message.id, 1);
  assert.equal(r1.body.message.senderId, 'u1');
  assert.match(r1.body.message.createdAt, /^\d{4}-\d{2}-\d{2}T/);

  const r2 = await post('/api/send?room=ABC123', { text: '두번째', srcLang: 'ko', dstLang: 'ko', senderId: 'u2' });
  assert.equal(r2.body.message.id, 2);

  const g = await call('/api/messages?room=ABC123&since=0');
  assert.equal(g.body.messages.length, 2);
  assert.equal(g.body.lastId, 2);

  const g2 = await call('/api/messages?room=ABC123&since=2');
  assert.equal(g2.body.messages.length, 0);
  ok('POST /api/send + GET /api/messages?since 동작');
}

// 4. 방 격리
{
  const g = await call('/api/messages?room=ZZZ999&since=0');
  assert.equal(g.body.messages.length, 0);
  ok('다른 방은 별도 저장(격리)');
}

// 5. 빈 텍스트 거부
{
  const r = await post('/api/send?room=ABC123', { text: '   ', srcLang: 'ko', dstLang: 'vi' });
  assert.equal(r.res.status, 400);
  assert.equal(r.body.error, 'empty_text');
  ok('빈 메시지 → 400');
}

// 6. 번역 실패 시 폴백 체인 + 원문 유지
{
  const realFetch = globalThis.fetch;
  let calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    if (String(url).includes('translate.googleapis.com')) {
      return new Response('<html>Sorry...</html>', { status: 200, headers: { 'content-type': 'text/html' } });
    }
    if (String(url).includes('clients5.google.com')) {
      return new Response(JSON.stringify([['Xin chào, rất vui được gặp bạn']]), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected ' + url);
  };
  const r = await post('/api/send?room=FALLBK', { text: '안녕하세요, 반갑습니다', srcLang: 'ko', dstLang: 'vi', senderId: 'u1' });
  globalThis.fetch = realFetch;
  assert.equal(r.body.ok, true);
  assert.equal(r.body.message.transText, 'Xin chào, rất vui được gặp bạn');
  assert.equal(r.body.message.translated, true);
  assert.equal(calls.length, 2, '첫 경로 실패 후 두 번째 경로 사용: ' + calls.join(','));
  ok('번역 1차 실패 → 2차 경로 폴백 성공');
}

// 7. 모든 번역 경로 실패 → 원문 저장 + translated:false
{
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('boom', { status: 500 });
  const r = await post('/api/send?room=FAILED', { text: '테스트', srcLang: 'ko', dstLang: 'vi', senderId: 'u1' });
  globalThis.fetch = realFetch;
  assert.equal(r.body.ok, true);
  assert.equal(r.body.message.transText, '테스트');
  assert.equal(r.body.message.translated, false);
  assert.ok(r.body.translateError);
  ok('전 경로 번역 실패 → 원문 유지 + 실패 표시');
}

// 8. 200개 상한
{
  for (let i = 0; i < 205; i++) {
    await post('/api/send?room=CAP200', { text: 'm' + i, srcLang: 'ko', dstLang: 'ko', senderId: 'u1' });
  }
  const g = await call('/api/messages?room=CAP200&since=0');
  assert.equal(g.body.total, 200);
  assert.equal(g.body.messages.length, 200);
  assert.equal(g.body.messages[199].origText, 'm204');
  ok('메시지 200개 상한 유지 + 최신 우선');
}

// 9. 비우기
{
  const r = await post('/api/clear?room=ABC123');
  assert.equal(r.body.ok, true);
  const g = await call('/api/messages?room=ABC123&since=0');
  assert.equal(g.body.messages.length, 0);
  const after = await post('/api/send?room=ABC123', { text: '다시', srcLang: 'ko', dstLang: 'ko', senderId: 'u1' });
  assert.equal(after.body.message.id, 3, '비운 뒤에도 id는 계속 증가');
  ok('POST /api/clear 후 빈 목록 + id 증가 유지');
}

// 10. 메서드/경로 오류
{
  const m1 = await call('/api/send?room=ABC123');
  assert.equal(m1.res.status, 405);
  const m2 = await call('/nope');
  assert.equal(m2.res.status, 404);
  const m3 = await call('/api/messages?room=ABC123&since=abc');
  assert.equal(m3.res.status, 200);
  ok('메서드 405 / 없는 경로 404 / since 비정상값 허용');
}

// 11. 최대 글자수 제한
{
  const long = 'ㄱ'.repeat(1500);
  const r = await post('/api/send?room=LONG01', { text: long, srcLang: 'ko', dstLang: 'ko', senderId: 'u1' });
  assert.equal(r.body.message.origText.length, 1000);
  ok('1000자 초과분 잘림');
}

// 12. 24시간 자동 삭제 알람
{
  await post('/api/send?room=TTL001', { text: '곧 지워짐', srcLang: 'ko', dstLang: 'ko', senderId: 'u1' });
  const room = env._rooms.get('room:TTL001');
  const alarmAt = await room.ctx.storage.getAlarm();
  assert.ok(alarmAt && alarmAt > Date.now(), '알람이 미래로 예약되어야 함');
  await room.alarm();
  const g = await call('/api/messages?room=TTL001&since=0');
  assert.equal(g.body.messages.length, 0);
  ok('24시간 TTL 알람 예약 + 알람 시 기록 삭제');
}

// 13. Google 계열이 모두 막히면 Workers AI(m2m100)로 번역
{
  const aiCalls = [];
  const envAi = makeEnv({
    async run(model, input) {
      aiCalls.push({ model, input });
      return { translated_text: 'Chào anh, rất vui được gặp anh' };
    },
  });
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('blocked', { status: 503 });
  const res = await worker.fetch(new Request(BASE + '/api/send?room=AITEST', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: '안녕하세요, 반갑습니다', srcLang: 'ko', dstLang: 'vi', senderId: 'u1' }),
  }), envAi);
  globalThis.fetch = realFetch;
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.message.transText, 'Chào anh, rất vui được gặp anh');
  assert.equal(aiCalls.length, 1);
  assert.equal(aiCalls[0].model, '@cf/meta/m2m100-1.2b');
  assert.deepEqual(aiCalls[0].input, { text: '안녕하세요, 반갑습니다', source_lang: 'ko', target_lang: 'vi' });
  ok('외부 번역 전부 실패 → Workers AI(m2m100) 폴백');
}

// 14. AI 바인딩이 없어도 동작(마지막은 MyMemory)
{
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes('mymemory')) {
      return new Response(JSON.stringify({ responseData: { translatedText: 'Xin chào' } }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return new Response('blocked', { status: 503 });
  };
  const r = await post('/api/send?room=NOAI01', { text: '안녕', srcLang: 'ko', dstLang: 'vi', senderId: 'u1' });
  globalThis.fetch = realFetch;
  assert.equal(r.body.message.transText, 'Xin chào');
  ok('AI 바인딩 없이도 MyMemory 폴백으로 번역');
}

// ── 업그레이드(2.0.0·2.1.0·2.1.1) 기능 테스트 ────────────────────────────────────────

function gtxJson(text) {
  return JSON.stringify([[[text, 'src', null, null, 10]], null, 'ko']);
}

// 15. GET / → 새 UI 요소(마이크·계속 듣기·추천답변·크게 보여주기·용어집·즐겨찾기) + 기본 용어집 129개 주입 + 버전 헤더
{
  const { res, text } = await call('/');
  assert.equal(res.headers.get('x-dual-talk-version'), '2.2.2');
  for (const marker of ['id="tabSolo"', 'id="tabRoom"', 'id="tabGlossary"', 'id="listenContBtn"', 'id="micLangSel"',
    'id="modeAuto"', 'id="modeKoVi"', 'id="modeViKo"', 'id="replyChips"', 'id="bigRotate"', 'id="bigSpeak"',
    'id="interimBar"', 'id="jumpNew"', 'id="glossaryPanel"', 'id="glList"', 'id="btnGlExport"', 'id="btnGlImport"',
    'var EMBEDDED_GLOSSARY = [', 'manifest.webmanifest', 'viewport-fit=cover', 'env(safe-area-inset-bottom)']) {
    assert.ok(text.includes(marker), 'HTML missing ' + marker);
  }
  assert.ok(!text.includes('/*__GLOSSARY_JSON__*/'), 'placeholder replaced');
  const m = text.match(/var EMBEDDED_GLOSSARY = (\[.*?\]);\n/);
  assert.ok(m, 'glossary injected');
  assert.equal(JSON.parse(m[1]).length, 129);
  ok('GET / → 새 UI 요소 + 기본 용어집 129개 주입 + 버전 헤더');
}

// 16. /api/health · manifest · icon
{
  const h = await call('/api/health');
  assert.equal(h.body.ok, true);
  assert.equal(h.body.version, '2.2.2');
  assert.equal(h.body.glossary_count, 129);
  const mf = await call('/manifest.webmanifest');
  assert.match(mf.res.headers.get('content-type'), /manifest\+json/);
  assert.equal(JSON.parse(mf.text).display, 'standalone');
  const ic = await call('/icon.svg');
  assert.match(ic.res.headers.get('content-type'), /image\/svg\+xml/);
  ok('/api/health · /manifest.webmanifest · /icon.svg');
}

// 17. POST /api/translate (한→베): 온라인 번역 + 남부 표시 교정(nghìn→ngàn) + 독음 + 힌트 + 추천답변
{
  const realFetch = globalThis.fetch;
  let calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    if (String(url).includes('translate.googleapis.com')) {
      return new Response(gtxJson('Gửi xe ở đây bao nhiêu nghìn?'), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected ' + url);
  };
  const r = await post('/api/translate', { text: '주차 여기 얼마예요?', mode: 'ko2vi', glossary: null });
  globalThis.fetch = realFetch;
  assert.equal(r.res.status, 200);
  assert.equal(r.body.ok, true);
  assert.equal(r.body.src_lang, 'ko');
  assert.equal(r.body.dst_lang, 'vi');
  assert.equal(r.body.engine, 'online');
  assert.equal(r.body.translated, true);
  assert.equal(r.body.translation, 'Gửi xe ở đây bao nhiêu ngàn?');
  assert.deepEqual(r.body.corrections.map((c) => c.from + '>' + c.to), ['nghìn>ngàn']);
  assert.ok(r.body.reading && r.body.reading_of === 'translation');
  assert.equal(r.body.reading_label, '읽기 보조');
  assert.ok(r.body.hints.some((h) => h.term === '주차' && h.prefer === 'gửi xe'));
  assert.equal(r.body.suggestions.length, 4);
  assert.equal(r.body.apply_as, 'replace');
  assert.equal(calls.length, 1);
  ok('POST /api/translate 한→베: 온라인 + 표시 교정 + 독음 + 힌트 + 추천답변 4개');
}

// 18. POST /api/translate: 용어집 완전 일치 → 번역 호출 없이 즉시(engine glossary)
{
  const realFetch = globalThis.fetch;
  let called = 0;
  globalThis.fetch = async () => { called++; throw new Error('should not be called'); };
  const r = await post('/api/translate', { text: '주차', mode: 'ko2vi' });
  globalThis.fetch = realFetch;
  assert.equal(r.body.engine, 'glossary');
  assert.equal(r.body.translation, 'gửi xe');
  assert.equal(r.body.translated, true);
  assert.equal(called, 0);
  assert.ok(r.body.reading);
  assert.equal(r.body.hints[0].term, '주차');
  ok('POST /api/translate: 용어집 완전 일치(주차→gửi xe) · 번역 호출 0회');
}

// 19. POST /api/translate (자동 감지, 베→한): 독음은 베트남어 원문 기준
{
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes('translate.googleapis.com')) {
      return new Response(gtxJson('안녕하세요'), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected');
  };
  const r = await post('/api/translate', { text: 'Xin chào', mode: 'auto' });
  globalThis.fetch = realFetch;
  assert.equal(r.body.src_lang, 'vi');
  assert.equal(r.body.dst_lang, 'ko');
  assert.equal(r.body.translation, '안녕하세요');
  assert.equal(r.body.reading_of, 'source');
  assert.equal(r.body.reading, '신 자오');
  ok('POST /api/translate 자동 감지 베→한 + 원문 기준 읽기 보조(신 자오)');
}

// 20. POST /api/translate: 번역 경로 전부 실패 → 오프라인 용어집 조합 · prev_engine offline → 보정 제안
{
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('blocked', { status: 503 });
  const r = await post('/api/translate', { text: '주차 비싸요', mode: 'ko2vi' });
  assert.equal(r.body.engine, 'offline');
  assert.equal(r.body.translated, false);
  assert.match(r.body.translation, /gửi xe/);
  assert.match(r.body.translation, /mắc/);
  assert.match(r.body.note, /오프라인 용어집 조합/);
  // 오프라인으로 저장된 말풍선을 나중에 온라인으로 다시 번역하면 덮어쓰지 않고 '보정 제안'
  globalThis.fetch = async (url) => {
    if (String(url).includes('translate.googleapis.com')) {
      return new Response(gtxJson('Chỗ đỗ xe đắt quá'), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected');
  };
  const r2 = await post('/api/translate', { text: '주차 비싸요', mode: 'ko2vi', prev_engine: 'offline' });
  globalThis.fetch = realFetch;
  assert.equal(r2.body.engine, 'online');
  assert.equal(r2.body.apply_as, 'suggestion');
  assert.equal(r2.body.suggestion.text, 'Chỗ gửi xe mắc quá');
  assert.equal(r2.body.translation, 'Chỗ gửi xe mắc quá');
  assert.deepEqual(r2.body.corrections.map((c) => c.from + '>' + c.to).sort(), ['đắt>mắc', 'đỗ xe>gửi xe'].sort());
  ok('오프라인 폴백(용어집 조합) + 온라인 보정은 apply_as=suggestion(보정 제안)');
}

// 21. POST /api/translate: 빈 문장 400 · GET 405 · 잘못된 JSON 400
{
  const r1 = await post('/api/translate', { text: '   ' });
  assert.equal(r1.res.status, 400);
  assert.equal(r1.body.error, 'empty_text');
  const r2 = await call('/api/translate');
  assert.equal(r2.res.status, 405);
  ok('/api/translate 입력 검증(빈 문장 400 · GET 405)');
}

// 22. POST /api/send: 사용자 용어집을 그대로 존중(기본 용어집으로 되살리지 않음) + 독음·힌트·추천답변 저장
{
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes('translate.googleapis.com')) {
      return new Response(gtxJson('Tôi muốn đi xe ôm và đỗ xe'), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected');
  };
  const custom = [{ id: 'c1', cat: '사용자', ko: '택시', vi: 'taxi', dir: 'both', prio: 1, avoid: 'xe ôm', note: '' }];
  const r = await post('/api/send?room=GLST01', { text: '택시 타고 싶어요', srcLang: 'ko', dstLang: 'vi', senderId: 'u1', glossary: custom });
  globalThis.fetch = realFetch;
  assert.equal(r.body.ok, true);
  assert.equal(r.body.message.transText, 'Tôi muốn đi taxi và đỗ xe');
  assert.deepEqual(r.body.message.corrections.map((c) => c.from + '>' + c.to), ['xe ôm>taxi']);
  assert.ok(r.body.message.reading);
  assert.ok(Array.isArray(r.body.message.suggestions));
  assert.ok(r.body.message.suggestions.length === 4);
  const g = await call('/api/messages?room=GLST01&since=0');
  assert.equal(g.body.messages[0].reading, r.body.message.reading);
  ok('POST /api/send: 보낸 사람의 용어집만 적용(기본 용어집 되살리지 않음) + 독음·추천답변 저장');
}

// 23. POST /api/update: 말풍선 수정·즐겨찾기·보정 제안 반영 + 없는 id 404
{
  const s = await post('/api/send?room=UPD001', { text: '안녕', srcLang: 'ko', dstLang: 'ko', senderId: 'u1' });
  const id = s.body.message.id;
  const u = await post('/api/update?room=UPD001', { id, patch: { transText: '수정된 번역', fav: true, suggestion: { text: '제안 번역', reading: '제 안', engine: 'online', engineLabel: '온라인 번역' } } });
  assert.equal(u.res.status, 200);
  assert.equal(u.body.ok, true);
  assert.equal(u.body.message.transText, '수정된 번역');
  assert.equal(u.body.message.fav, true);
  assert.equal(u.body.message.suggestion.text, '제안 번역');
  const g = await call('/api/messages?room=UPD001&since=0');
  assert.equal(g.body.messages[0].transText, '수정된 번역');
  assert.equal(g.body.messages[0].fav, true);
  const miss = await post('/api/update?room=UPD001', { id: 999, patch: { fav: true } });
  assert.equal(miss.res.status, 404);
  assert.equal(miss.body.error, 'not_found');
  ok('POST /api/update: 수정·즐겨찾기·보정 제안 저장 + 없는 id 404');
}


// 24. 표시 교정: 쉼표로 둔 여러 북부 표기 변형(예: bãi đậu xe→gửi xe, điều hòa→máy lạnh)
{
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes('translate.googleapis.com')) {
      return new Response(gtxJson('Bãi đậu xe ở đây đắt quá, phòng có máy điều hòa không?'), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected');
  };
  const r = await post('/api/translate', { text: '주차 여기 비싸요, 방에 에어컨 있어요?', mode: 'ko2vi' });
  globalThis.fetch = realFetch;
  assert.equal(r.body.translation, 'Gửi xe ở đây mắc quá, phòng có máy lạnh không?');
  assert.deepEqual(r.body.corrections.map((c) => c.from + '>' + c.to),
    ['bãi đậu xe>gửi xe', 'đắt>mắc', 'máy điều hòa>máy lạnh']);
  ok('표시 교정: bãi đậu xe→gửi xe · đắt→mắc · máy điều hòa→máy lạnh');
}

// 25. 추천답변 데이터(v2.2.1): 16개 카테고리 × 6개 = 96개 + 일반 8개는 그대로 유지(표시만 4개)
{
  assert.equal(SUGGESTION_RULES.length, 16);
  assert.equal(SUGGESTION_RULES.reduce((n, r) => n + r.chips.length, 0), 96);
  assert.ok(SUGGESTION_RULES.every((r) => r.chips.length === 6), '카테고리마다 6개');
  assert.equal(GENERIC_CHIPS.length, 8);
  for (const r of SUGGESTION_RULES) {
    for (const c of r.chips) {
      assert.ok(c.ko && c.vi && c.tag, '칩 필드 누락 ' + r.id);
    }
  }
  ok('추천답변 규칙: 16개 카테고리 · 96개 칩 · 일반 8개');
}

// 26. 점수 기반 다중 카테고리 매칭 — 항상 4개(2열×2줄), 1순위 2 + 2순위 2
{
  const priceFood = buildSuggestions('식당에서 카드 결제 얼마예요?', 'Ở nhà hàng trả bằng thẻ bao nhiêu tiền?');
  assert.equal(priceFood.length, 4);
  assert.equal(priceFood.filter((c) => c.tag === '가격').length, 2, '1순위 가격 2개');
  assert.equal(priceFood.filter((c) => c.tag === '주문').length, 2, '2순위 식당 2개');
  const unique = new Set(priceFood.map((c) => c.ko));
  assert.equal(unique.size, 4, '중복 없는 4개');

  const howMuch = buildSuggestions('얼마예요?', 'Bao nhiêu tiền vậy?');
  assert.equal(howMuch.length, 4);
  assert.equal(howMuch[0].tag, '가격');
  assert.ok(howMuch.some((c) => c.tag === '결제'));

  const pregnant = buildSuggestions('임산부인데 날것 말고 익혀주세요', 'Tôi đang mang thai, đừng ăn đồ sống, làm chín giúp tôi');
  assert.equal(pregnant.length, 4);
  assert.ok(pregnant.some((c) => c.tag === '주문'), '식당 칩');
  assert.ok(pregnant.some((c) => c.tag === '임신'), '산부인과 칩');

  // 단일 카테고리(부동산)만 맞으면 1순위 3개 + 일반 1개
  const rent = buildSuggestions('월세랑 관리비 포함인가요?', 'Tiền thuê nhà và phí quản lý đã bao gồm chưa?');
  assert.equal(rent.length, 4);
  assert.ok(rent.some((c) => c.ko === '관리비 포함인가요?'));
  assert.ok(rent.some((c) => c.ko === '월세 얼마예요?'));
  assert.equal(rent[0].tag, '월세');
  assert.equal(rent[3].tag, '대답', '일반 칩 1개로 채움');

  const cafe = buildSuggestions('Cà phê sữa đá ít đường', '');
  assert.equal(cafe.length, 4);
  assert.ok(cafe.some((c) => c.ko === '덜 달게 해 주세요'), '베트남어 성조 입력도 매칭');
  assert.ok(cafe.every((c) => ['음료', '포장', '매장', '시설', '대답'].includes(c.tag)));
  ok('추천답변 매칭: 가격·식당·임신·월세·카페(성조 포함) 모두 4개 다중 카테고리');
}

// 27. 매칭 없음 → 일반 칩 4개 / 오탐 방지(짧은 단어 exact 키)
{
  const none = buildSuggestions('화장실', 'nhà vệ sinh');
  assert.equal(none.length, 4);
  assert.ok(none.every((c) => c.tag === '대답'));
  const battery = buildSuggestions('pin yếu quá', 'pin yếu quá');
  assert.ok(battery.every((c) => c.tag === '대답'), 'pin(배터리)은 은행 PIN으로 오탐하지 않음');
  const sugar = buildSuggestions('Cà phê sữa đá ít đường', '');
  assert.ok(!sugar.some((c) => c.tag === '이동'), 'đường(설탕)은 이동(길)으로 오탐하지 않음');
  ok('추천답변: 매칭 없으면 일반 칩 4개 · 짧은 단어 오탐 방지');
}

// 28. /api/update: 추천답변 4개까지 보관(v2.2.1에서 6→4로 축소)
{
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes('translate.googleapis.com')) {
      return new Response(gtxJson('Bao nhiêu tiền?'), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected');
  };
  const r = await post('/api/send?room=SUG4', { text: '얼마예요?', srcLang: 'ko', dstLang: 'vi', senderId: 'u1' });
  globalThis.fetch = realFetch;
  const id = r.body.message.id;
  const four = r.body.message.suggestions.slice(0, 4);
  assert.equal(four.length, 4);
  const u = await post('/api/update?room=SUG4', { id, patch: { suggestions: four.concat([{ ko: 'x', vi: 'y', tag: 'z' }]) } });
  assert.equal(u.body.message.suggestions.length, 4);
  ok('/api/update: 추천답변 4개까지 저장');
}


// ── v2.2.2: ★ 즐겨찾기 UI + 베트남 지역명 인식·번역 강화 ───────────────────────────

// 29. GET / → 즐겨찾기 서브탭·전용 저장 키·지역명 분류
{
  const { text } = await call('/');
  for (const marker of ['id="glSubGlossary"', 'id="glSubFavs"', 'id="favList"', 'dual_talk_favs_v1', '지역명']) {
    assert.ok(text.includes(marker), 'HTML missing ' + marker);
  }
  ok('GET / → 용어집 내부 ★ 즐겨찾기 서브탭·dual_talk_favs_v1·지역명 분류');
}

// 30. 한→베 지역명: 번역 전에 한글 변형(락쟈·푸꾸엉 등)을 표준 베트남어 지명으로 치환
{
  const realFetch = globalThis.fetch;
  let sentQ = '';
  globalThis.fetch = async (url) => {
    sentQ = decodeURIComponent(String(url));
    if (sentQ.includes('translate.googleapis.com')) {
      if (sentQ.includes('Rạch Giá 가는 길')) return new Response(gtxJson('Chỉ đường đến Rạch Giá'), { status: 200, headers: { 'content-type': 'application/json' } });
      if (sentQ.includes('Phú Cường Sophia Center')) return new Response(gtxJson('Hãy đến Phú Cường Sophia Center'), { status: 200, headers: { 'content-type': 'application/json' } });
      if (sentQ.includes('Cần Thơ Bến Ninh Kiều')) return new Response(gtxJson('Cần Thơ Bến Ninh Kiều'), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected ' + sentQ);
  };
  const r1 = await post('/api/translate', { text: '락쟈 가는 길', mode: 'ko2vi' });
  assert.ok(sentQ.includes('q=Rạch Giá 가는 길'), '락쟈 → Rạch Giá 치환 후 번역: ' + sentQ);
  assert.equal(r1.body.translation, 'Chỉ đường đến Rạch Giá');
  assert.ok(r1.body.corrections.some((c) => c.from === '락쟈' && c.to === 'Rạch Giá'));
  assert.ok(r1.body.hints.some((h) => h.term === '락쟈' && h.prefer === 'Rạch Giá'));

  const r2 = await post('/api/translate', { text: '푸꾸엉 소피아 센터 가 주세요', mode: 'ko2vi' });
  assert.ok(sentQ.includes('Phú Cường Sophia Center 가 주세요'), sentQ);
  assert.equal(r2.body.translation, 'Hãy đến Phú Cường Sophia Center');
  assert.ok(!/Phú Quốc/.test(r2.body.translation));
  assert.ok(r2.body.corrections.some((c) => c.from === '푸꾸엉' && c.to === 'Phú Cường'));
  assert.ok(r2.body.corrections.some((c) => c.from === '소피아 센터' && c.to === 'Sophia Center'));

  const r3 = await post('/api/translate', { text: '껀터 닌끼에우 선착장', mode: 'ko2vi' });
  assert.ok(sentQ.includes('Cần Thơ Bến Ninh Kiều'), sentQ);
  assert.match(r3.body.translation, /Cần Thơ/);
  assert.match(r3.body.translation, /Bến Ninh Kiều/);
  globalThis.fetch = realFetch;
  ok('한→베 지역명: 락쟈→Rạch Giá · 푸꾸엉→Phú Cường · 소피아 센터→Sophia Center · 껀터 닌끼에우 선착장→Cần Thơ Bến Ninh Kiều');
}

// 31. 베→한 지역명: 자리표시자로 지켜 두었다가 자연스러운 한글 지명으로 복원
{
  const realFetch = globalThis.fetch;
  let sentQ = '';
  globalThis.fetch = async (url) => {
    sentQ = decodeURIComponent(String(url));
    if (sentQ.includes('translate.googleapis.com')) {
      if (sentQ.includes('Đi __PLACE0__ bao lâu?')) return new Response(gtxJson('__PLACE0__까지 가는데 얼마나 걸리나요?'), { status: 200, headers: { 'content-type': 'application/json' } });
      if (sentQ.includes('Từ __PLACE0__ đến __PLACE1__ bao xa?')) return new Response(gtxJson('__PLACE0__에서 __PLACE1__까지의 거리는 얼마나 되나요?'), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected ' + sentQ);
  };
  const r1 = await post('/api/translate', { text: 'Đi Rạch Giá bao lâu?', mode: 'vi2ko' });
  assert.ok(sentQ.includes('Đi __PLACE0__ bao lâu?'), sentQ);
  assert.equal(r1.body.translation, '락자까지 가는데 얼마나 걸리나요?');
  assert.ok(r1.body.corrections.some((c) => c.from === 'Rạch Giá' && c.to === '락자'));
  assert.ok(r1.body.hints.some((h) => h.term === 'Rạch Giá' && h.prefer === '락자'));

  const r2 = await post('/api/translate', { text: 'Từ Rạch Giá đến Cần Thơ bao xa?', mode: 'vi2ko' });
  assert.equal(r2.body.translation, '락자에서 껀터까지의 거리는 얼마나 되나요?');
  globalThis.fetch = realFetch;
  ok('베→한 지역명: Rạch Giá→락자 · Cần Thơ→껀터 (자리표시자 보호 후 복원)');
}

// 32. 지역명 변형 완전 일치(번역 호출 없음) + 성조 없는 표기
{
  const realFetch = globalThis.fetch;
  let called = 0;
  globalThis.fetch = async () => { called++; throw new Error('should not be called'); };
  const r1 = await post('/api/translate', { text: '락쟈', mode: 'ko2vi' });
  assert.equal(r1.body.engine, 'glossary');
  assert.equal(r1.body.translation, 'Rạch Giá');
  const r2 = await post('/api/translate', { text: 'Rach Gia', mode: 'vi2ko' });
  assert.equal(r2.body.engine, 'glossary');
  assert.equal(r2.body.translation, '락자');
  const r3 = await post('/api/translate', { text: '푸꾸엉', mode: 'ko2vi' });
  assert.equal(r3.body.translation, 'Phú Cường');
  globalThis.fetch = realFetch;
  assert.equal(called, 0);
  ok('지역명 변형 완전 일치: 락쟈→Rạch Giá · Rach Gia→락자 · 푸꾸엉→Phú Cường (번역 호출 0회)');
}

// 33. 오프라인 폴백에서도 지역명 변형 치환 + 기본 용어집 지역명 59개
{
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('blocked', { status: 503 });
  const r1 = await post('/api/translate', { text: '락쟈 가는 길', mode: 'ko2vi' });
  assert.match(r1.body.translation, /Rạch Giá/);
  const r2 = await post('/api/translate', { text: 'Đi Rạch Giá', mode: 'vi2ko' });
  assert.match(r2.body.translation, /락자/);
  globalThis.fetch = realFetch;
  const h = await call('/api/health');
  assert.equal(h.body.glossary_count, 129);
  const { DEFAULT_GLOSSARY } = await import('../src/glossary.js');
  assert.equal(DEFAULT_GLOSSARY.filter((g) => g.cat === '지역명').length, 59);
  ok('오프라인 폴백 지역명 치환 + 기본 용어집 129개(지역명 59개)');
}

console.log('\n' + passed + ' tests passed');
