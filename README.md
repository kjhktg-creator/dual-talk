# dual-talk — QR 2인 통역 + 혼자/대면 실시간 마이크 통역 (보글형)

앱 설치 없이 **QR만 찍으면** 두 사람이 각자 자기 언어로 말하고, 상대에게는 그 언어로 번역되어 전달되는 1:1 통역 웹앱입니다.
여기에 **대표님이 혼자·대면으로 바로 쓰는 보글형 실시간 듣기·통역 모드**와 `ATE-pocket · 피클`의 핵심 기능(남부 독음·추천답변·크게 보여주기·남부 용어집 70개)을 합쳤습니다.
Cloudflare Workers + Durable Object 하나로 돌아가며, 무료 플랜에서도 동작합니다.

```
(한국어로 말함)  나 ──────────▶  상대 (베트남어로 읽고/듣기)
                 ◀──────────  (베트남어로 말함 → 나는 한국어로)
```

## 화면 구성 (상단 탭 3개)

| 탭 | 용도 |
| --- | --- |
| 🎙️ **혼자/대면** (기본) | 한 폰을 마주 보고 쓰는 실시간 듣기·통역. 큰 마이크 버튼으로 말하면 말하는 동안 글자가 실시간으로 쌓이고, 다 말하고 약 2초(계속 듣기는 1.8초) 멈추면 한 문장으로 합쳐 번역·말풍선. 로그인·방 없이 이 브라우저(localStorage)에만 저장 |
| 👥 **QR 2인 방** | 기존 QR 초대 2인 대화방. 상대가 QR을 찍어 들어오면 1초마다 새 메시지 동기화(Cloudflare Durable Object, 최대 200개 · 24시간 후 자동 삭제) |
| 📚 **용어집** | 남부 베트남어 기본 용어집 70개 + 추가·수정·삭제 + JSON 내보내기/가져오기 + 설정(읽기 보조·이전 재생 취소) |

## 혼자/대면 모드 사용법

1. `https://dual-talk.<계정>.workers.dev`를 안드로이드 **Chrome**으로 엽니다. (첫 접속은 혼자/대면 탭)
2. **듣는 언어**(🇰🇷 한국어 / 🇻🇳 베트남어)를 고르고, 방향은 `자동 / 한→베 / 베→한` 중에서 고릅니다. (`자동`은 입력 문장·듣는 언어로 판단)
3. 큰 **🎙️ 누르고 말하기** 버튼을 누르고 말합니다. 말하는 동안은 `듣는 중: …`에 확정된 조각과 중간 인식이 합쳐져 실시간으로 쌓이고, 짧게 숨을 고르거나 0.5초 멈춰도 끊기지 않습니다. 다 말하고 약 2초 멈추면(또는 말하다 버튼을 다시 누르면) 누적된 말이 **한 문장으로 합쳐져 번역**되어 **맨 위 말풍선**으로 올라옵니다.
4. **계속 듣기**를 켜면 문장마다 약 1.8초 멈출 때마다 번역·추가되고 마이크는 켜진 채 다음 문장을 계속 듣습니다. (입력창을 거치지 않음)
5. 추천답변 칩 4개(2열×2줄 그리드, 16개 카테고리·96개 문장)를 누르면 입력창에 채워집니다. 고친 뒤 `→`로 전송합니다. (자동 전송 안 함 · 입력창에 포커스하면 칩이 한 줄로 접혀요)
6. 말풍선의 `🔊 듣기`(읽어 주기), `크게 보여주기`(고대비 전체 화면 · 180° 회전 · 🔊 듣기), `수정`, `재번역`, `복사`, `☆` 즐겨찾기를 쓸 수 있습니다.
7. **에코·중복 재생 방지**: 🔊 읽어 주거나 자동 읽기가 재생되는 동안에는 마이크를 잠시 멈추고(인식 결과 버림), 재생이 끝나면 계속 듣기 상태일 때 자동으로 다시 듣습니다.
8. 헤더의 **🔊** 버튼은 자동 읽기(번역문을 자동으로 읽어 줌) 켜기/끄기입니다.

## QR 2인 방 사용법

1. **👥 QR 2인 방** 탭 → 상단 **📷 QR로 상대 초대** → 상대 폰 카메라로 QR 촬영 → 앱 설치 없이 바로 입장
2. 상대는 **베트남어 화면**으로 자동 전환됩니다. (나: Tiếng Việt → 상대: 한국어)
3. 🎙️ 큰 마이크를 누르고 말하거나 입력 후 전송 → 상대 언어로 번역되어 올라갑니다. 상대 폰에는 1초마다 새 메시지가 동기화됩니다.
4. 말풍선을 누르면 **큰 글씨 전체 화면**, 🔊 버튼은 읽어 줍니다. **비우기** 버튼(두 번 누름)으로 대화 기록을 지웁니다.

## 기능

| 기능 | 설명 |
| --- | --- |
| 실시간 마이크 듣기 | Web Speech API(`SpeechRecognition`/`webkitSpeechRecognition`). `ko-KR`/`vi-VN` 수동 선택, 확정(final) 조각은 문장 버퍼에 누적 + 중간 인식(interim)과 합쳐 실시간 표시, 마지막 말 뒤 침묵 2.2초(단일 턴)·1.8초(계속 듣기)에 한 문장으로 합쳐 번역, 수동 버튼 중지 시 남은 버퍼 즉시 번역, Android Chrome 조기 `onend`·`no-speech` 재시작 방어·누적 조각 병합(중복 조각 제거, `mergeSpeechChunk`), `계속 듣기` 토글, 권한 거부·미지원·네트워크·마이크 없음·언어 미지원 한국어 안내 |
| 에코 차단 | `speechSynthesis` 재생 중 마이크 일시정지·인식 결과 무시 → 재생 종료 후 자동 재개. TTS는 단일 큐(이전 발화 취소 설정 가능) |
| 번역 방향 | 한국어 ↔ 베트남어(남부) 자동 감지 + `자동 / 한→베 / 베→한` 수동 전환 |
| 최신 말풍선 맨 위 | 새 번역이 맨 위에 쌓임. 아래로 내려 이전 대화를 읽는 중이면 자동 스크롤을 멈추고 `↑ 새 번역 보기` 표시 |
| 추천답변 | 최신 말풍선에 이어서 할 한국어 답변 칩 **4개(2열×2줄)** — 16개 카테고리(가격·식당·카페·병원·이동·부동산·오토바이·호텔·은행·쇼핑·배달·통신·시간·문제·인사·스몰토크) × 6문장 = 96개 + 일반 8개. 키워드 히트 수를 점수로 집계해 상위 두 카테고리에서 골고루 섞고(1순위 2개 + 2순위 2개, 한 카테고리만 맞으면 그 카테고리 3개 + 일반 1개), 매칭이 없으면 일반 칩 4개(누르면 입력창에 채워져 수정 후 전송, 자동 발송 없음). 모바일 세로 화면에서 번역 말풍선이 넓게 보이도록 칩·헤더·입력부 여백을 컴팩트하게 유지 |
| 크게 보여주기 | 고대비 검은 바탕/흰 글씨 전체 화면 + `180° 회전` + `🔊 듣기` + 닫기 |
| 남부 한글 독음 | `읽기 보조` 라벨로 표시. 남부 기준 1음절 압축·예사소리 규칙(`vietToHangul`) |
| 말풍선 동작 | 수정(용어집에 추가 체크), 재번역, 복사, 즐겨찾기, 삭제 없음. 온라인 보정 시 기존 번역을 덮어쓰지 않고 `보정 제안` 배지 + 적용/닫기 |
| 남부 용어집 70개 | 락자 생활·산부인과·식당 주의·쇼핑·이동·인사. 추가·수정·삭제, 번역 전 힌트 + 번역 후 표시 교정(`rau mùi→ngò`, `đắt→mắc`, `nghìn→ngàn`, `đỗ xe→gửi xe`, `ảnh→hình` 등), localStorage 저장(로드 시 덮어쓰기 금지), JSON 내보내기/가져오기(충돌 시 유지/덮어쓰기 선택) |
| 번역 폴백 | 용어집 완전 일치 → Google gtx → Google dict-chrome-ex → Workers AI(m2m100) → MyMemory → 오프라인 용어집 조합(스스로도 실패 시 클라이언트에서 용어집 조합) |
| QR 초대 | 상대용 링크(`?role=guest&src=vi&dst=ko`)를 QR로 만들어 보여 줍니다. 링크 복사도 가능 |
| 실시간 동기화 | 1초마다 새 메시지 확인 (Durable Object가 방별 저장, 200개 · 24시간) |
| 안전 | 모든 메시지는 `textContent`로만 그려서 XSS 차단(`innerHTML` 미사용), 방 코드는 영문·숫자 4~12자만 허용 |
| 모바일·PWA | 세로 우선, `viewport-fit=cover` + `env(safe-area-inset-*)`, 최소 터치 44px, 다크/라이트 대응, `/manifest.webmanifest` + `/icon.svg`(홈 화면 추가) |

## 솔직한 한계

- **웹 정책상 블루투스 이어폰 → 스피커폰 강제 출력 우회는 불가**합니다. 안드로이드 크롬에서 스피커폰(또는 블루투스 스피커)으로 출력하고, 상대에게 들려줄 때는 헤더 **🔊 자동 읽기**를 켜세요.
- 음성 인식은 Chrome 계열 브라우저에서만 동작하고, HTTPS에서만 마이크가 열립니다(`workers.dev`는 HTTPS).
- 무료 웹 음성 인식은 고유명사와 소음에 약합니다. 시끄러운 곳에서는 스피커폰을 입 가까이 대고, 필요한 말은 입력창에 직접 적어 주세요.
- 말풍선·용어집은 이 브라우저(localStorage)에만 저장되고, QR 2인 방 기록은 Cloudflare Durable Object에 최대 200개·24시간 보관 후 자동 삭제됩니다.

## Cloudflare에 올리기 (처음 한 번)

1. <https://dash.cloudflare.com> 로그인
2. 왼쪽 **Workers & Pages** → **Create** → **Workers** 탭 → **Import a repository**
3. GitHub 계정 연결(처음 한 번만) → 이 저장소 **dual-talk** 선택 → **Next**
4. 빌드 설정은 기본값 그대로 (`npm install` → `npm run deploy`, `wrangler.jsonc` 자동 인식) → **Deploy**
5. 1~2분 뒤 `https://dual-talk.<계정이름>.workers.dev` 주소가 생깁니다.

> 무료 플랜에서도 됩니다. Durable Object는 SQLite 기반 클래스(`new_sqlite_classes`)로 선언되어 있어 무료 플랜에서도 생성됩니다.
> 코드를 고쳐 GitHub에 push하면 Cloudflare가 자동으로 다시 배포합니다.

## 구조

```
wrangler.jsonc        배포 설정 (Worker 이름, DO 바인딩 ROOMS, 마이그레이션, AI 바인딩)
src/index.js          Worker 라우팅 + ChatRoom(Durable Object) + 번역 폴백 체인 + /api/translate
src/engine.js         서버 번역 엔진: 남부 독음(vietToHangul)·언어 감지·용어집 힌트/표시 교정/오프라인 조합·추천답변
src/glossary.js       남부 베트남어 기본 용어집 70개
src/ui.js             화면 한 장(HTML/CSS/클라이언트 JS) — Worker가 그대로 서빙
test/worker.test.mjs  서버 로직 테스트 28개
test/client.test.mjs  화면 로직 테스트 34개 (최소 DOM 구현으로 실행)
scripts/check.py      HTML 추출 + 기본 용어집 주입 + JS 문법 검사 + 필수 요소 점검
scripts/preview_server.py  wrangler 없이 화면만 확인하는 미리보기 서버(python3 scripts/preview_server.py 8766)
```

### API

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| GET | `/` | 화면 (기본 용어집 70개가 `EMBEDDED_GLOSSARY`로 주입됨) |
| GET | `/api/health` | `{ ok, app, version, glossary_count, engines }` |
| GET | `/manifest.webmanifest` · `/icon.svg` | 홈 화면 추가용 매니페스트·아이콘 |
| POST | `/api/translate` | 혼자/대면 모드용 번역(저장 없음). `{ text, mode: 'auto'\|'ko2vi'\|'vi2ko', srcLang?, dstLang?, glossary?, prev_engine?, force_suggestion? }` → `{ translation, engine, reading, reading_of, hints, corrections, suggestions, apply_as, suggestion, ... }` |
| GET | `/api/messages?room=ABC123&since=12` | `id > since` 인 메시지 목록 |
| POST | `/api/send?room=ABC123` | `{ text, srcLang, dstLang, senderId, glossary? }` → 번역 후 저장(독음·힌트·교정·추천답변 포함) |
| POST | `/api/update?room=ABC123` | `{ id, patch }` → 말풍선 수정·즐겨찾기·보정 제안 반영 |
| POST | `/api/clear?room=ABC123` | 그 방의 기록 삭제 |

메시지 형식: `{ id, senderId, srcLang, dstLang, origText, transText, translated, createdAt, engine, note, reading, readingOf, hints, corrections, suggestions }`

## 로컬에서 확인

```bash
npm install
npm run dev        # http://localhost:8787
npm run check      # 문법 검사
node test/worker.test.mjs
node test/client.test.mjs
python3 scripts/check.py   # HTML 추출 + 문법 + 필수 요소
```

## 참고

- 번역은 키가 필요 없는 경로를 순서대로 시도합니다: Google gtx → Google dict-chrome-ex → **Cloudflare Workers AI**(`@cf/meta/m2m100-1.2b`, 무료 할당 10,000 neurons/day) → MyMemory. 모두 막히면 용어집 기준 오프라인 조합으로 대신합니다.
- Workers AI 바인딩이 필요 없으면 `wrangler.jsonc`의 `"ai"` 항목만 지우면 됩니다(나머지는 그대로 동작).
- 마이크는 HTTPS에서만 동작합니다. `workers.dev` 주소는 HTTPS라 바로 됩니다.
- 이 앱은 QR 2인 방 대화를 서버에 보관합니다(최대 200개, 24시간). 민감한 내용은 대화 후 **비우기**를 눌러 주세요. 혼자/대면 모드 대화는 서버에 저장되지 않습니다.
