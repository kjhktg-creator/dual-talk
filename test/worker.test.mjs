// 로컬 기능 테스트 — Cloudflare 없이 Worker 라우팅과 ChatRoom(Durable Object) 로직을 검증
import assert from 'node:assert/strict';
import worker, { ChatRoom } from '../src/index.js';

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

console.log('\n' + passed + ' tests passed');
