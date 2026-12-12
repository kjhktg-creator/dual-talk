# dual-talk — QR로 바로 시작하는 2인 실시간 통역

앱 설치 없이 **QR만 찍으면** 두 사람이 각자 자기 언어로 말하고, 상대에게는 그 언어로 번역되어 전달되는 1:1 통역 웹앱입니다.
Cloudflare Workers + Durable Object 하나로 돌아가며, 무료 플랜에서도 동작합니다.

```
(한국어로 말함)  나 ──────────▶  상대 (베트남어로 읽고/듣기)
                 ◀──────────  (베트남어로 말함 → 나는 한국어로)
```

## 어떻게 쓰나요

1. 배포된 주소를 엽니다. (예: `https://dual-talk.<내이름>.workers.dev`)
2. 방 코드 6자리가 자동으로 만들어집니다. (예: `#AB3D9K`)
3. 상단 **📷 QR로 상대 초대** → 상대 폰 카메라로 QR 촬영 → 앱 설치 없이 바로 입장
4. 상대는 **베트남어 화면**으로 자동 전환됩니다. (나: Tiếng Việt → 상대: 한국어)
5. 🎙️ 마이크를 누르고 말하거나 입력 후 전송 → 상대 언어로 번역되어 올라갑니다.
6. 말풍선을 누르면 **큰 글씨 전체 화면**, 🔊 버튼은 읽어 줍니다. 헤더의 🔊 버튼은 **자동 읽기** 켜기/끄기.
7. **비우기** 버튼(두 번 누름)으로 대화 기록을 지울 수 있습니다.

## 기능

| 기능 | 설명 |
| --- | --- |
| QR 초대 | 상대용 링크(`?role=guest&src=vi&dst=ko`)를 QR로 만들어 보여 줍니다. 링크 복사도 가능 |
| 자동 언어 세팅 | 게스트는 베트남어 UI/레이블로 시작, 언어는 언제든 변경·교체(⇄) |
| 음성 입력 | Web Speech API 마이크 (Chrome Android / Safari 최신) |
| 실시간 동기화 | 1초마다 새 메시지 확인 (Durable Object가 방별 저장) |
| 읽어 주기 | 🔊 말풍선 듣기 + 자동 읽기 토글 |
| 큰 글씨 | 말풍선 탭 → 전체 화면 큰 글씨 |
| 4단계 번역 | Google gtx → Google dict-chrome-ex → Workers AI(m2m100) → MyMemory 순서로 자동 재시도, 모두 실패하면 원문만 표시 |
| 안전 | 모든 메시지는 `textContent`로만 그려서 XSS 차단, 방 코드는 영문·숫자 4~12자만 허용 |
| 자동 정리 | 마지막 대화 후 24시간이 지나면 그 방의 기록은 자동 삭제 (최근 200개만 보관) |

## Cloudflare에 올리기 (처음 한 번)

1. <https://dash.cloudflare.com> 로그인
2. 왼쪽 **Workers & Pages** → **Create** → **Workers** 탭 → **Import a repository** (버튼 이름이 *Connect to Git* 일 수 있음)
3. GitHub 계정 연결(처음 한 번만) → 이 저장소 **dual-talk** 선택 → **Next**
4. 빌드 설정은 기본값 그대로 (`npm install` → `npm run deploy`, `wrangler.jsonc` 자동 인식) → **Deploy**
5. 1~2분 뒤 `https://dual-talk.<계정이름>.workers.dev` 주소가 생깁니다. 그 주소를 열면 끝.

> 무료 플랜에서도 됩니다. Durable Object는 SQLite 기반 클래스(`new_sqlite_classes`)로 선언되어 있어 무료 플랜에서도 생성됩니다.
> 코드를 고쳐 GitHub에 push하면 Cloudflare가 자동으로 다시 배포합니다.

## 구조

```
wrangler.jsonc        배포 설정 (Worker 이름, DO 바인딩 ROOMS, 마이그레이션)
src/index.js          Worker 라우팅 + ChatRoom(Durable Object) + 번역 폴백 체인
src/ui.js             화면 한 장(HTML/CSS/클라이언트 JS) — Worker가 그대로 서빙
test/worker.test.mjs  서버 로직 테스트 14개
test/client.test.mjs  화면 로직 테스트 10개 (최소 DOM 구현으로 실행)
scripts/check.py      HTML 추출 + JS 문법 검사
scripts/preview_server.py  wrangler 없이 화면만 확인하는 미리보기 서버(python3 scripts/preview_server.py 8766)
```

### API

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| GET | `/` | 화면 |
| GET | `/api/messages?room=ABC123&since=12` | `id > since` 인 메시지 목록 |
| POST | `/api/send?room=ABC123` | `{ text, srcLang, dstLang, senderId }` → 번역 후 저장 |
| POST | `/api/clear?room=ABC123` | 그 방의 기록 삭제 |

메시지 형식: `{ id, senderId, srcLang, dstLang, origText, transText, translated, createdAt }`

## 로컬에서 확인

```bash
npm install
npm run dev        # http://localhost:8787
npm run check      # 문법 검사
node test/worker.test.mjs
node test/client.test.mjs
```

## 참고

- 번역은 키가 필요 없는 경로를 순서대로 시도합니다: Google gtx → Google dict-chrome-ex → **Cloudflare Workers AI**(`@cf/meta/m2m100-1.2b`, 무료 할당 10,000 neurons/day) → MyMemory. 앞 경로가 막혀도 다음 경로가 받아 주고, 전부 실패하면 원문만 표시합니다.
- Workers AI 바인딩이 필요 없으면 `wrangler.jsonc`의 `"ai"` 항목만 지우면 됩니다(나머지는 그대로 동작).
- 마이크는 HTTPS에서만 동작합니다. `workers.dev` 주소는 HTTPS라 바로 됩니다.
- 이 앱은 대화를 서버에 보관합니다(최대 200개, 24시간). 민감한 내용은 대화 후 **비우기**를 눌러 주세요.
