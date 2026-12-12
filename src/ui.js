// dual-talk 화면(HTML/CSS/클라이언트 JS) — Worker가 그대로 서빙하는 한 장의 HTML
// 주의: 이 파일은 백틱 문자열 하나로 감싸여 있으므로, 안쪽 코드에는 백틱과 달러-중괄호를 쓰지 않는다.
export const HTML = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#5b4bff" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<title>통역 톡 · dual-talk</title>
<style>
  :root {
    color-scheme: light dark;
    --bg: #f6f7fb;
    --surface: #ffffff;
    --surface-2: #eef0f6;
    --text: #141722;
    --text-sub: #5c6375;
    --border: #e2e5ef;
    --accent: #5b4bff;
    --accent-soft: #eceaff;
    --mine-bg: #5b4bff;
    --mine-text: #ffffff;
    --mine-sub: rgba(255,255,255,0.82);
    --other-bg: #ffffff;
    --danger: #e5484d;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #0f1117;
      --surface: #181b24;
      --surface-2: #222633;
      --text: #f3f5fa;
      --text-sub: #9aa2b6;
      --border: #2a2f3d;
      --accent: #8275ff;
      --accent-soft: rgba(130,117,255,0.16);
      --mine-bg: #5b4bff;
      --mine-text: #ffffff;
      --mine-sub: rgba(255,255,255,0.82);
      --other-bg: #1e222e;
      --danger: #ff6b6b;
    }
  }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body {
    margin: 0; padding: 0; height: 100%;
    background: var(--bg); color: var(--text);
    font-family: Pretendard, -apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, sans-serif;
  }
  .app { display: flex; flex-direction: column; height: 100dvh; max-width: 760px; margin: 0 auto; background: var(--bg); }
  header { background: var(--surface); border-bottom: 1px solid var(--border); padding: 10px 12px 8px; display: flex; flex-direction: column; gap: 8px; flex-shrink: 0; }
  .top-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .brand { display: flex; align-items: center; gap: 7px; font-weight: 800; font-size: 16px; min-width: 0; }
  .live-dot { width: 8px; height: 8px; border-radius: 50%; background: #9aa2b6; box-shadow: 0 0 0 3px rgba(154,162,182,0.18); flex-shrink: 0; transition: background .2s; }
  .live-dot.on { background: #22c55e; box-shadow: 0 0 0 3px rgba(34,197,94,0.2); }
  .live-dot.off { background: var(--danger); box-shadow: 0 0 0 3px rgba(229,72,77,0.2); }
  .room-chip { font-size: 11px; font-weight: 700; color: var(--text-sub); background: var(--surface-2); border-radius: 6px; padding: 2px 6px; letter-spacing: .5px; }
  .hdr-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .icon-btn { border: 1px solid var(--border); background: var(--surface-2); color: var(--text); border-radius: 10px; padding: 6px 9px; font-size: 12px; font-weight: 700; cursor: pointer; font-family: inherit; white-space: nowrap; }
  .icon-btn.active { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }
  .icon-btn.danger { color: var(--danger); }
  .share-btn { width: 100%; border: none; background: var(--accent); color: #fff; border-radius: 12px; padding: 11px 12px; font-size: 14px; font-weight: 800; cursor: pointer; font-family: inherit; }
  .share-btn:active { opacity: .85; }
  .lang-bar { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 6px; }
  .lang-select { width: 100%; min-width: 0; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); border-radius: 10px; padding: 9px 8px; font-size: 13px; font-weight: 700; font-family: inherit; }
  .swap-btn { border: 1px solid var(--border); background: var(--accent-soft); color: var(--accent); border-radius: 10px; width: 36px; height: 36px; font-size: 15px; font-weight: 800; cursor: pointer; display: grid; place-items: center; font-family: inherit; }
  .hint-banner { background: var(--accent-soft); color: var(--text); font-size: 12px; line-height: 1.45; padding: 7px 10px; border-radius: 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .hint-banner.hidden { display: none; }
  .hint-close { border: none; background: transparent; color: var(--text-sub); font-size: 14px; cursor: pointer; padding: 2px 4px; font-family: inherit; }
  .chat-list { flex: 1; overflow-y: auto; padding: 14px 12px 6px; display: flex; flex-direction: column; gap: 10px; -webkit-overflow-scrolling: touch; }
  .empty { margin: auto; text-align: center; color: var(--text-sub); font-size: 14px; line-height: 1.65; max-width: 300px; white-space: pre-line; }
  .msg-row { display: flex; flex-direction: column; max-width: 86%; gap: 3px; }
  .msg-row.mine { align-self: flex-end; align-items: flex-end; }
  .msg-row.other { align-self: flex-start; align-items: flex-start; }
  .msg-meta { font-size: 11px; color: var(--text-sub); display: flex; gap: 6px; padding: 0 4px; }
  .bubble { border-radius: 16px; padding: 10px 13px; cursor: pointer; word-break: break-word; box-shadow: 0 1px 2px rgba(0,0,0,0.06); }
  .msg-row.mine .bubble { background: var(--mine-bg); color: var(--mine-text); border-bottom-right-radius: 4px; }
  .msg-row.other .bubble { background: var(--other-bg); color: var(--text); border: 1px solid var(--border); border-bottom-left-radius: 4px; }
  .trans-text { font-size: 17px; font-weight: 700; line-height: 1.42; margin: 0; white-space: pre-wrap; }
  .orig-text { font-size: 13px; line-height: 1.4; margin: 6px 0 0; padding-top: 6px; border-top: 1px solid rgba(128,128,128,0.22); white-space: pre-wrap; }
  .msg-row.mine .orig-text { color: var(--mine-sub); }
  .msg-row.other .orig-text { color: var(--text-sub); }
  .warn-text { font-size: 11px; margin: 5px 0 0; opacity: .8; }
  .bubble-foot { display: flex; justify-content: flex-end; gap: 6px; margin-top: 6px; }
  .speak-btn { border: none; border-radius: 8px; padding: 3px 8px; font-size: 11px; font-weight: 700; cursor: pointer; font-family: inherit; background: rgba(128,128,128,0.16); color: inherit; }
  .msg-row.mine .speak-btn { background: rgba(255,255,255,0.24); }
  .composer { background: var(--surface); border-top: 1px solid var(--border); padding: 9px 12px calc(9px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 6px; flex-shrink: 0; }
  .input-row { display: flex; align-items: flex-end; gap: 7px; }
  textarea { flex: 1; min-width: 0; resize: none; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); border-radius: 14px; padding: 10px 12px; font-size: 16px; line-height: 1.4; max-height: 120px; font-family: inherit; }
  textarea:focus { outline: 2px solid var(--accent-soft); }
  .mic-btn, .send-btn { border: none; border-radius: 14px; height: 44px; padding: 0 13px; font-size: 15px; font-weight: 800; cursor: pointer; font-family: inherit; flex-shrink: 0; }
  .mic-btn { background: var(--surface-2); color: var(--text); border: 1px solid var(--border); }
  .mic-btn.listening { background: var(--danger); color: #fff; border-color: var(--danger); animation: pulse 1.2s infinite; }
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .62; } }
  .send-btn { background: var(--accent); color: #fff; }
  .send-btn:disabled { opacity: .5; cursor: default; }
  .status-line { font-size: 11px; color: var(--text-sub); display: flex; justify-content: space-between; gap: 8px; }
  .modal { position: fixed; inset: 0; background: rgba(8,10,16,0.985); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); color: #fff; display: none; flex-direction: column; justify-content: center; align-items: center; padding: 24px 20px calc(24px + env(safe-area-inset-bottom)); z-index: 50; text-align: center; }
  .modal.open { display: flex; }
  .big-trans { font-size: clamp(26px, 7vw, 44px); font-weight: 800; line-height: 1.35; word-break: break-word; margin: 0; white-space: pre-wrap; }
  .big-orig { font-size: 16px; color: rgba(255,255,255,0.68); margin: 16px 0 0; white-space: pre-wrap; }
  .modal-btn { margin-top: 22px; border: 1px solid rgba(255,255,255,0.28); background: rgba(255,255,255,0.12); color: #fff; border-radius: 12px; padding: 10px 20px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: inherit; }
  .qr-box { background: #fff; border-radius: 16px; padding: 14px; display: flex; flex-direction: column; align-items: center; gap: 10px; color: #141722; max-width: 320px; width: 100%; }
  .qr-box h2 { margin: 0; font-size: 17px; }
  .qr-box p { margin: 0; font-size: 13px; line-height: 1.5; color: #5c6375; }
  .qr-img { width: 220px; height: 220px; display: block; border-radius: 8px; background: #f2f3f7; }
  .qr-url { font-size: 11px; color: #5c6375; word-break: break-all; background: #f2f3f7; border-radius: 8px; padding: 7px 8px; width: 100%; }
  .qr-actions { display: flex; gap: 8px; width: 100%; }
  .qr-actions button { flex: 1; border: none; border-radius: 10px; padding: 10px; font-size: 13px; font-weight: 800; cursor: pointer; font-family: inherit; }
  .qr-actions .primary { background: #5b4bff; color: #fff; }
  .qr-actions .ghost { background: #eef0f6; color: #141722; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  @media (max-width: 380px) {
    .lang-select { font-size: 12px; padding: 9px 5px; }
    .brand { font-size: 15px; }
    .icon-btn { padding: 6px 7px; font-size: 11px; }
  }
</style>
</head>
<body>
<div class="app">
  <header>
    <div class="top-row">
      <div class="brand">
        <span class="live-dot" id="liveDot"></span>
        <span id="appTitle">통역 톡</span>
        <span class="room-chip" id="roomChip">#------</span>
      </div>
      <div class="hdr-actions">
        <button class="icon-btn" id="autoBtn" type="button" title="자동 읽기">🔊</button>
        <button class="icon-btn danger" id="clearBtn" type="button">비우기</button>
      </div>
    </div>

    <button class="share-btn" id="shareBtn" type="button">📷 QR로 상대 초대</button>

    <div class="lang-bar">
      <select class="lang-select" id="srcLang" aria-label="my language"></select>
      <button class="swap-btn" id="swapBtn" type="button" title="swap">⇄</button>
      <select class="lang-select" id="dstLang" aria-label="partner language"></select>
    </div>

    <div class="hint-banner" id="hintBanner">
      <span id="hintText"></span>
      <button class="hint-close" id="hintClose" type="button" aria-label="close">✕</button>
    </div>
  </header>

  <main class="chat-list" id="chatList">
    <div class="empty" id="emptyState"></div>
  </main>

  <footer class="composer">
    <div class="input-row">
      <textarea id="msgInput" rows="1" placeholder=""></textarea>
      <button class="mic-btn" id="micBtn" type="button" title="mic">🎙️</button>
      <button class="send-btn" id="sendBtn" type="button">→</button>
    </div>
    <div class="status-line">
      <span id="statusText">…</span>
      <span id="tapHint"></span>
    </div>
  </footer>
</div>

<div class="modal" id="bigModal">
  <p class="big-trans" id="bigTrans"></p>
  <p class="big-orig" id="bigOrig"></p>
  <button class="modal-btn" id="bigClose" type="button">✕</button>
</div>

<div class="modal" id="qrModal">
  <div class="qr-box">
    <h2 id="qrTitle"></h2>
    <p id="qrDesc"></p>
    <img class="qr-img" id="qrImg" alt="QR" width="220" height="220" />
    <div class="qr-url" id="qrUrl"></div>
    <div class="qr-actions">
      <button class="primary" id="qrCopy" type="button"></button>
      <button class="ghost" id="qrClose" type="button"></button>
    </div>
  </div>
</div>

<noscript><p style="padding:20px;text-align:center">JavaScript가 필요합니다.</p></noscript>

<script>
(function () {
  "use strict";

  var I18N = {
    ko: {
      title: "통역 톡",
      share: "📷 QR로 상대 초대",
      clear: "비우기",
      clearConfirm: "정말 지울까요?",
      auto: "자동 읽기",
      autoOn: "🔊 자동 읽기 켬",
      autoOff: "자동 읽기",
      mine: "나",
      partner: "상대",
      placeholder: "말하거나 입력하세요…",
      send: "보내기",
      listening: "듣는 중… 말씀하세요",
      translating: "번역 중…",
      sent: "번역해서 보냈어요",
      sendFail: "전송 실패 — 연결을 확인해 주세요",
      empty: "아직 대화가 없어요.\\n마이크를 누르고 말하거나 아래에 입력해 보세요.",
      hint: "상대 폰은 위 QR 버튼으로 초대해요. 말풍선을 누르면 큰 글씨로 보여요.",
      tapHint: "말풍선 탭 → 큰 글씨",
      qrTitle: "상대방 초대",
      qrDesc: "상대 폰 카메라로 이 QR을 찍으면 바로 이 대화방으로 들어와요. 앱 설치 없이 됩니다.",
      copy: "링크 복사",
      copied: "복사됐어요!",
      close: "닫기",
      online: "연결됨 · 1초마다 새 메시지 확인",
      offline: "연결 끊김 · 다시 연결하는 중",
      micUnsupported: "이 브라우저는 마이크 인식이 안 돼요. 키보드의 마이크 버튼을 써 주세요.",
      micDenied: "마이크 권한을 허용해 주세요.",
      transFail: "번역 실패 · 원문만 표시",
      cleared: "대화를 비웠어요",
      clearFail: "비우기 실패",
      connected: "연결됨"
    },
    vi: {
      title: "Trò chuyện dịch",
      share: "📷 Mời bằng mã QR",
      clear: "Xoá hết",
      clearConfirm: "Xoá toàn bộ?",
      auto: "Tự đọc",
      autoOn: "🔊 Đang tự đọc",
      autoOff: "Tự đọc",
      mine: "Tôi",
      partner: "Bạn",
      placeholder: "Nói hoặc nhập ở đây…",
      send: "Gửi",
      listening: "Đang nghe… mời bạn nói",
      translating: "Đang dịch…",
      sent: "Đã dịch và gửi",
      sendFail: "Gửi thất bại — kiểm tra kết nối",
      empty: "Chưa có tin nhắn.\\nNhấn micro để nói hoặc nhập bên dưới.",
      hint: "Mời người kia bằng nút QR ở trên. Chạm vào bong bóng để xem chữ lớn.",
      tapHint: "Chạm bong bóng → chữ lớn",
      qrTitle: "Mời người đối diện",
      qrDesc: "Dùng camera điện thoại quét mã QR này để vào phòng ngay, không cần cài ứng dụng.",
      copy: "Sao chép liên kết",
      copied: "Đã sao chép!",
      close: "Đóng",
      online: "Đã kết nối · tự cập nhật mỗi giây",
      offline: "Mất kết nối · đang thử lại",
      micUnsupported: "Trình duyệt này không nhận giọng nói. Hãy dùng nút micro trên bàn phím.",
      micDenied: "Hãy cho phép quyền micro.",
      transFail: "Dịch lỗi · chỉ hiện bản gốc",
      cleared: "Đã xoá hội thoại",
      clearFail: "Xoá thất bại",
      connected: "Đã kết nối"
    }
  };

  var LANGS = [
    { code: "ko", flag: "🇰🇷", ko: "한국어", vi: "Tiếng Hàn" },
    { code: "vi", flag: "🇻🇳", ko: "베트남어", vi: "Tiếng Việt" },
    { code: "en", flag: "🇺🇸", ko: "영어", vi: "Tiếng Anh" },
    { code: "ja", flag: "🇯🇵", ko: "일본어", vi: "Tiếng Nhật" },
    { code: "zh-CN", flag: "🇨🇳", ko: "중국어", vi: "Tiếng Trung" }
  ];

  var TTS_LANG = {
    ko: "ko-KR", vi: "vi-VN", en: "en-US", ja: "ja-JP", "zh-CN": "zh-CN", th: "th-TH", id: "id-ID"
  };

  var ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  var params = new URLSearchParams(window.location.search);
  var role = params.get("role") === "guest" ? "guest" : "host";

  function cleanRoom(v) {
    return String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
  }

  function makeRoom() {
    var out = "";
    for (var i = 0; i < 6; i++) out += ALPHABET.charAt(Math.floor(Math.random() * ALPHABET.length));
    return out;
  }

  function langExists(code) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === code) return true;
    return false;
  }

  var room = cleanRoom(params.get("room"));
  if (room.length < 4) room = makeRoom();

  var savedSrc = null, savedDst = null;
  try {
    savedSrc = window.localStorage.getItem("dual-talk:src");
    savedDst = window.localStorage.getItem("dual-talk:dst");
  } catch (e) {}

  var src = langExists(params.get("src")) ? params.get("src") : (langExists(savedSrc) ? savedSrc : (role === "guest" ? "vi" : "ko"));
  var dst = langExists(params.get("dst")) ? params.get("dst") : (langExists(savedDst) ? savedDst : (role === "guest" ? "ko" : "vi"));
  if (src === dst) dst = src === "ko" ? "vi" : "ko";

  var uiLang = (role === "guest" || src === "vi") ? "vi" : "ko";
  if (params.get("ui") === "ko" || params.get("ui") === "vi") uiLang = params.get("ui");
  var T = I18N[uiLang];

  var el = function (id) { return document.getElementById(id); };
  var chatList = el("chatList");
  var emptyState = el("emptyState");
  var msgInput = el("msgInput");
  var micBtn = el("micBtn");
  var sendBtn = el("sendBtn");
  var statusText = el("statusText");
  var srcSelect = el("srcLang");
  var dstSelect = el("dstLang");
  var liveDot = el("liveDot");

  var myId = null;
  try {
    myId = window.localStorage.getItem("dual-talk:sid");
    if (!myId) {
      myId = "u" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
      window.localStorage.setItem("dual-talk:sid", myId);
    }
  } catch (e) {
    myId = "u" + Math.random().toString(36).slice(2, 10);
  }

  var autoSpeak = false;
  try { autoSpeak = window.localStorage.getItem("dual-talk:auto") === "1"; } catch (e) {}

  var lastId = 0;
  var seen = {};
  var sending = false;

  document.documentElement.lang = uiLang;
  document.title = T.title + " · dual-talk";

  function syncUrl() {
    var q = "?room=" + encodeURIComponent(room) + "&role=" + role + "&src=" + encodeURIComponent(src) + "&dst=" + encodeURIComponent(dst);
    try { window.history.replaceState(null, "", q); } catch (e) {}
  }
  syncUrl();

  // ── 언어 선택 UI ──
  function langLabel(item) {
    return item.flag + " " + (uiLang === "vi" ? item.vi : item.ko);
  }

  function fillSelect(select, current, prefix) {
    select.textContent = "";
    for (var i = 0; i < LANGS.length; i++) {
      var item = LANGS[i];
      var opt = document.createElement("option");
      opt.value = item.code;
      opt.textContent = prefix + ": " + langLabel(item);
      if (item.code === current) opt.selected = true;
      select.appendChild(opt);
    }
  }

  fillSelect(srcSelect, src, T.mine);
  fillSelect(dstSelect, dst, T.partner);

  function applyStaticText() {
    el("appTitle").textContent = T.title;
    el("roomChip").textContent = "#" + room;
    el("shareBtn").textContent = T.share;
    el("clearBtn").textContent = T.clear;
    el("autoBtn").textContent = autoSpeak ? T.autoOn : T.autoOff;
    el("autoBtn").className = "icon-btn" + (autoSpeak ? " active" : "");
    el("autoBtn").title = T.auto;
    el("hintText").textContent = T.hint;
    el("hintClose").setAttribute("aria-label", T.close);
    el("sendBtn").textContent = T.send;
    el("tapHint").textContent = T.tapHint;
    el("qrTitle").textContent = T.qrTitle;
    el("qrDesc").textContent = T.qrDesc;
    el("qrCopy").textContent = T.copy;
    el("qrClose").textContent = T.close;
    el("bigClose").textContent = T.close;
    msgInput.placeholder = T.placeholder;
    if (!chatList.querySelector(".msg-row")) emptyState.textContent = T.empty;
  }
  applyStaticText();

  if (window.localStorage && window.localStorage.getItem("dual-talk:hint") === "closed") {
    el("hintBanner").className = "hint-banner hidden";
  }
  el("hintClose").addEventListener("click", function () {
    el("hintBanner").className = "hint-banner hidden";
    try { window.localStorage.setItem("dual-talk:hint", "closed"); } catch (e) {}
  });

  srcSelect.addEventListener("change", function () {
    src = srcSelect.value;
    if (src === dst) {
      dst = src === "ko" ? "vi" : "ko";
      fillSelect(dstSelect, dst, T.partner);
    }
    try { window.localStorage.setItem("dual-talk:src", src); } catch (e) {}
    syncUrl();
  });

  dstSelect.addEventListener("change", function () {
    dst = dstSelect.value;
    if (dst === src) {
      src = dst === "ko" ? "vi" : "ko";
      fillSelect(srcSelect, src, T.mine);
    }
    try { window.localStorage.setItem("dual-talk:dst", dst); } catch (e) {}
    syncUrl();
  });

  el("swapBtn").addEventListener("click", function () {
    var a = src;
    src = dst;
    dst = a;
    fillSelect(srcSelect, src, T.mine);
    fillSelect(dstSelect, dst, T.partner);
    try {
      window.localStorage.setItem("dual-talk:src", src);
      window.localStorage.setItem("dual-talk:dst", dst);
    } catch (e) {}
    syncUrl();
  });

  // ── 상태 표시 ──
  function setOnline(state) {
    liveDot.className = "live-dot" + (state ? " on" : " off");
    statusText.textContent = state ? T.online : T.offline;
  }

  // ── 음성 읽기 ──
  function speak(text, langCode) {
    if (!text || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = TTS_LANG[langCode] || langCode || "ko-KR";
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  // ── 말풍선 그리기 (전부 textContent: XSS 방지) ──
  function nearBottom() {
    return (chatList.scrollHeight - chatList.scrollTop - chatList.clientHeight) < 140;
  }

  function renderMessage(m, maySpeak) {
    if (!m || seen[m.id]) return false;
    seen[m.id] = true;
    if (m.id > lastId) lastId = m.id;
    emptyState.style.display = "none";
    var stick = nearBottom();

    var mine = m.senderId === myId;
    var row = document.createElement("div");
    row.className = "msg-row " + (mine ? "mine" : "other");

    var meta = document.createElement("div");
    meta.className = "msg-meta";
    var who = document.createElement("span");
    who.textContent = langName(m.srcLang) + " → " + langName(m.dstLang);
    var tm = document.createElement("span");
    tm.textContent = clockText(m.createdAt);
    meta.appendChild(who);
    meta.appendChild(tm);

    var bubble = document.createElement("div");
    bubble.className = "bubble";

    var pTrans = document.createElement("p");
    pTrans.className = "trans-text";
    pTrans.textContent = m.transText || m.origText || "";

    var pOrig = document.createElement("p");
    pOrig.className = "orig-text";
    pOrig.textContent = m.origText || "";

    bubble.appendChild(pTrans);
    bubble.appendChild(pOrig);

    if (m.translated === false && m.srcLang !== m.dstLang) {
      var warn = document.createElement("p");
      warn.className = "warn-text";
      warn.textContent = T.transFail;
      bubble.appendChild(warn);
    }

    var foot = document.createElement("div");
    foot.className = "bubble-foot";
    var spk = document.createElement("button");
    spk.className = "speak-btn";
    spk.type = "button";
    spk.textContent = "🔊";
    spk.addEventListener("click", function (ev) {
      ev.stopPropagation();
      speak(m.transText || m.origText, m.dstLang);
    });
    foot.appendChild(spk);
    bubble.appendChild(foot);

    bubble.addEventListener("click", function () {
      el("bigTrans").textContent = m.transText || m.origText || "";
      el("bigOrig").textContent = m.origText || "";
      el("bigModal").className = "modal open";
    });

    row.appendChild(meta);
    row.appendChild(bubble);
    chatList.appendChild(row);

    if (stick) chatList.scrollTop = chatList.scrollHeight;
    if (maySpeak && autoSpeak && !mine) speak(m.transText || m.origText, m.dstLang);
    return true;
  }

  function langName(code) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === code) return uiLang === "vi" ? LANGS[i].vi : LANGS[i].ko;
    return code || "";
  }

  function clockText(iso) {
    var d = iso ? new Date(iso) : new Date();
    if (isNaN(d.getTime())) return "";
    var h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
  }

  function resetList() {
    var rows = chatList.querySelectorAll(".msg-row");
    for (var i = 0; i < rows.length; i++) rows[i].parentNode.removeChild(rows[i]);
    seen = {};
    lastId = 0;
    emptyState.style.display = "";
    emptyState.textContent = T.empty;
  }

  // ── 1초 동기화 ──
  var polling = false;

  function poll() {
    if (document.hidden || polling) return;
    polling = true;
    fetch("api/messages?room=" + encodeURIComponent(room) + "&since=" + lastId, { cache: "no-store" })
      .then(function (res) { if (!res.ok) throw new Error("http"); return res.json(); })
      .then(function (data) {
        setOnline(true);
        if (data && Array.isArray(data.messages)) {
          data.messages.forEach(function (m) { renderMessage(m, true); });
        }
        if (data && typeof data.lastId === "number" && data.lastId > lastId) lastId = data.lastId;
      })
      .catch(function () { setOnline(false); })
      .then(function () { polling = false; });
  }

  poll();
  setInterval(poll, 1000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) poll();
  });

  // ── 보내기 ──
  function send() {
    var text = msgInput.value.trim();
    if (!text || sending) return;
    sending = true;
    sendBtn.disabled = true;
    statusText.textContent = T.translating;
    fetch("api/send?room=" + encodeURIComponent(room), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: text, srcLang: src, dstLang: dst, senderId: myId })
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (data && data.ok && data.message) {
          msgInput.value = "";
          msgInput.style.height = "auto";
          renderMessage(data.message, false);
          chatList.scrollTop = chatList.scrollHeight;
          statusText.textContent = T.sent;
          setOnline(true);
        } else {
          statusText.textContent = T.sendFail;
        }
      })
      .catch(function () { statusText.textContent = T.sendFail; })
      .then(function () {
        sending = false;
        sendBtn.disabled = false;
      });
  }

  sendBtn.addEventListener("click", send);
  msgInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  });
  msgInput.addEventListener("input", function () {
    msgInput.style.height = "auto";
    msgInput.style.height = Math.min(msgInput.scrollHeight, 120) + "px";
  });

  // ── 마이크(Web Speech API) ──
  var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  var rec = null;
  var listening = false;

  function stopListening() {
    listening = false;
    micBtn.className = "mic-btn";
    if (rec) { try { rec.stop(); } catch (e) {} }
  }

  micBtn.addEventListener("click", function () {
    if (!SpeechRec) {
      statusText.textContent = T.micUnsupported;
      msgInput.focus();
      return;
    }
    if (listening) { stopListening(); return; }
    try {
      rec = new SpeechRec();
      rec.lang = TTS_LANG[src] || src;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.continuous = false;
      listening = true;
      micBtn.className = "mic-btn listening";
      statusText.textContent = T.listening;
      rec.onresult = function (ev) {
        var transcript = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : "";
        if (transcript) {
          msgInput.value = transcript;
          send();
        }
      };
      rec.onerror = function () { statusText.textContent = T.micDenied; };
      rec.onend = function () { listening = false; micBtn.className = "mic-btn"; };
      rec.start();
    } catch (e) {
      stopListening();
      statusText.textContent = T.micUnsupported;
    }
  });

  // ── 자동 읽기 토글 ──
  el("autoBtn").addEventListener("click", function () {
    autoSpeak = !autoSpeak;
    try { window.localStorage.setItem("dual-talk:auto", autoSpeak ? "1" : "0"); } catch (e) {}
    el("autoBtn").textContent = autoSpeak ? T.autoOn : T.autoOff;
    el("autoBtn").className = "icon-btn" + (autoSpeak ? " active" : "");
  });

  // ── 대화 비우기 ──
  var clearArmed = false;
  var clearTimer = null;
  el("clearBtn").addEventListener("click", function () {
    if (!clearArmed) {
      clearArmed = true;
      el("clearBtn").textContent = T.clearConfirm;
      clearTimer = setTimeout(function () {
        clearArmed = false;
        el("clearBtn").textContent = T.clear;
      }, 3000);
      return;
    }
    clearTimeout(clearTimer);
    clearArmed = false;
    el("clearBtn").textContent = T.clear;
    fetch("api/clear?room=" + encodeURIComponent(room), { method: "POST" })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (data && data.ok) {
          resetList();
          statusText.textContent = T.cleared;
        } else {
          statusText.textContent = T.clearFail;
        }
      })
      .catch(function () { statusText.textContent = T.clearFail; });
  });

  // ── QR 모달 ──
  function guestUrl() {
    return window.location.origin + "/?room=" + encodeURIComponent(room) + "&role=guest&src=" + encodeURIComponent(dst) + "&dst=" + encodeURIComponent(src);
  }

  function openQr() {
    var url = guestUrl();
    el("qrImg").src = "https://api.qrserver.com/v1/create-qr-code/?size=440x440&margin=8&data=" + encodeURIComponent(url);
    el("qrUrl").textContent = url;
    el("qrModal").className = "modal open";
  }

  el("shareBtn").addEventListener("click", openQr);
  el("qrClose").addEventListener("click", function () { el("qrModal").className = "modal"; });
  el("qrModal").addEventListener("click", function (e) {
    if (e.target === el("qrModal")) el("qrModal").className = "modal";
  });

  el("qrCopy").addEventListener("click", function () {
    var url = guestUrl();
    var done = function () {
      el("qrCopy").textContent = T.copied;
      setTimeout(function () { el("qrCopy").textContent = T.copy; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () { fallbackCopy(url, done); });
    } else {
      fallbackCopy(url, done);
    }
  });

  function fallbackCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) {}
    document.body.removeChild(ta);
  }

  // ── 큰 글씨 모달 닫기 ──
  el("bigClose").addEventListener("click", function () { el("bigModal").className = "modal"; });
  el("bigModal").addEventListener("click", function (e) {
    if (e.target === el("bigModal")) el("bigModal").className = "modal";
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      el("bigModal").className = "modal";
      el("qrModal").className = "modal";
    }
  });
})();
</script>
</body>
</html>
`;
