// dual-talk 화면(HTML/CSS/클라이언트 JS) — Worker가 그대로 서빙하는 한 장의 HTML
// 주의: 이 파일은 백틱 문자열 하나로 감싸여 있으므로, 안쪽 코드에는 백틱과 달러-중괄호를 쓰지 않는다.
//       안쪽의 모든 역슬래시는 템플릿 평가에서 원래대로 돌아오도록 두 번씩 적혀 있다(scripts/check.py가 되돌린다).
// /*__GLOSSARY_JSON__*/ 자리에는 src/index.js가 기본 용어집 129개(남부 용어 70 + 베트남 지역명 59)를 넣어 서빙한다.
export const HTML = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#5b4bff" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#0f1117" media="(prefers-color-scheme: dark)" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="통역 톡" />
<link rel="manifest" href="/manifest.webmanifest" />
<link rel="icon" href="/icon.svg" type="image/svg+xml" />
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
    --ok: #16a34a;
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
      --ok: #22c55e;
    }
  }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  [hidden] { display: none !important; }
  html, body {
    margin: 0; padding: 0; height: 100%;
    background: var(--bg); color: var(--text);
    font-family: Pretendard, -apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, "Noto Sans KR", sans-serif;
    overscroll-behavior: none;
  }
  .app { display: flex; flex-direction: column; height: 100dvh; max-width: 760px; margin: 0 auto; background: var(--bg); position: relative; }
  header { background: var(--surface); border-bottom: 1px solid var(--border); padding: calc(5px + env(safe-area-inset-top)) 10px 5px; display: flex; flex-direction: column; gap: 5px; flex-shrink: 0; }
  .top-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .brand { display: flex; align-items: center; gap: 7px; font-weight: 800; font-size: 16px; min-width: 0; }
  .live-dot { width: 8px; height: 8px; border-radius: 50%; background: #9aa2b6; box-shadow: 0 0 0 3px rgba(154,162,182,0.18); flex-shrink: 0; transition: background .2s; }
  .live-dot.on { background: var(--ok); box-shadow: 0 0 0 3px rgba(34,197,94,0.2); }
  .live-dot.off { background: var(--danger); box-shadow: 0 0 0 3px rgba(229,72,77,0.2); }
  .room-chip { font-size: 11px; font-weight: 700; color: var(--text-sub); background: var(--surface-2); border-radius: 6px; padding: 2px 6px; letter-spacing: .5px; }
  .hdr-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .icon-btn { border: 1px solid var(--border); background: var(--surface-2); color: var(--text); border-radius: 10px; padding: 4px 8px; min-height: 36px; font-size: 12px; font-weight: 700; cursor: pointer; font-family: inherit; white-space: nowrap; }
  .icon-btn.active { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }
  .icon-btn.danger { color: var(--danger); }
  .tabbar { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; }
  .tab-btn { min-height: 40px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); border-radius: 10px; font-size: 12.5px; font-weight: 800; font-family: inherit; cursor: pointer; padding: 4px 4px; white-space: nowrap; }
  .tab-btn[aria-pressed="true"] { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }
  .seg { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; }
  .seg-btn { min-height: 40px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); font-weight: 800; font-size: 13px; font-family: inherit; cursor: pointer; }
  .seg-btn.active { background: var(--accent); border-color: var(--accent); color: #fff; }
  .share-btn { width: 100%; border: none; background: var(--accent); color: #fff; border-radius: 12px; padding: 11px 12px; min-height: 44px; font-size: 14px; font-weight: 800; cursor: pointer; font-family: inherit; }
  .share-btn:active { opacity: .85; }
  .lang-bar { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 6px; }
  .lang-select { width: 100%; min-width: 0; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); border-radius: 10px; padding: 9px 8px; min-height: 44px; font-size: 13px; font-weight: 700; font-family: inherit; }
  .lang-select.small { padding: 4px 6px; min-height: 36px; font-size: 13px; width: auto; }
  .swap-btn { border: 1px solid var(--border); background: var(--accent-soft); color: var(--accent); border-radius: 10px; width: 40px; height: 44px; font-size: 15px; font-weight: 800; cursor: pointer; display: grid; place-items: center; font-family: inherit; }
  .hint-banner { background: var(--accent-soft); color: var(--text); font-size: 12px; line-height: 1.45; padding: 7px 10px; border-radius: 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .hint-banner.hidden { display: none; }
  .hint-close { border: none; background: transparent; color: var(--text-sub); font-size: 14px; cursor: pointer; padding: 2px 4px; font-family: inherit; }
  .mic-bar { display: flex; align-items: center; gap: 6px; }
  .mic-lang { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .mic-lang-label { font-size: 12px; font-weight: 700; color: var(--text-sub); white-space: nowrap; }
  .toggle-btn { min-height: 36px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); border-radius: 10px; padding: 0 10px; font-size: 13px; font-weight: 800; font-family: inherit; cursor: pointer; white-space: nowrap; }
  .toggle-btn.on { background: var(--ok); border-color: var(--ok); color: #fff; }
  .spacer { flex: 1; }
  .chat-list { flex: 1; overflow-y: auto; padding: 8px 10px 4px; display: flex; flex-direction: column; gap: 8px; -webkit-overflow-scrolling: touch; }
  .empty { margin: auto; text-align: center; color: var(--text-sub); font-size: 14px; line-height: 1.65; max-width: 300px; white-space: pre-line; }
  .jump-new { position: sticky; top: 0; align-self: center; z-index: 6; border: none; border-radius: 999px; background: var(--accent); color: #fff; font-size: 13px; font-weight: 800; padding: 9px 14px; min-height: 40px; box-shadow: 0 4px 14px rgba(0,0,0,0.22); cursor: pointer; font-family: inherit; }
  .msg-row { display: flex; flex-direction: column; max-width: 92%; gap: 3px; }
  .msg-row.mine { align-self: flex-end; align-items: flex-end; }
  .msg-row.other { align-self: flex-start; align-items: flex-start; }
  .msg-meta { font-size: 11px; color: var(--text-sub); display: flex; gap: 6px; padding: 0 4px; align-items: center; flex-wrap: wrap; }
  .bubble { border-radius: 16px; padding: 10px 12px; word-break: break-word; box-shadow: 0 1px 2px rgba(0,0,0,0.06); width: 100%; }
  .msg-row.mine .bubble { background: var(--mine-bg); color: var(--mine-text); border-bottom-right-radius: 4px; }
  .msg-row.other .bubble { background: var(--other-bg); color: var(--text); border: 1px solid var(--border); border-bottom-left-radius: 4px; }
  .b-label { font-size: 10.5px; font-weight: 700; opacity: .72; margin: 0 0 2px; letter-spacing: .2px; }
  .orig-text { font-size: 13.5px; line-height: 1.42; margin: 0; white-space: pre-wrap; }
  .trans-text { font-size: 18px; font-weight: 800; line-height: 1.4; margin: 0; white-space: pre-wrap; }
  .msg-row.mine .orig-text { color: var(--mine-sub); }
  .msg-row.other .orig-text { color: var(--text-sub); }
  .msg-row.mine .b-label { color: var(--mine-sub); }
  .reading { margin-top: 6px; padding: 5px 8px; border-radius: 9px; background: rgba(128,128,128,0.16); font-size: 12.5px; line-height: 1.4; }
  .notes { font-size: 11px; line-height: 1.45; margin-top: 6px; opacity: .85; }
  .warn-text { font-size: 11px; margin: 5px 0 0; opacity: .8; }
  .engine-tag { display: inline-block; font-size: 10px; font-weight: 700; padding: 1px 5px; border-radius: 5px; background: rgba(128,128,128,0.2); color: inherit; }
  .engine-tag.is-offline { background: rgba(229,72,77,0.22); }
  .badge { display: inline-block; font-size: 10px; font-weight: 700; padding: 1px 5px; border-radius: 5px; background: var(--accent-soft); color: var(--accent); }
  .msg-row.mine .badge { background: rgba(255,255,255,0.25); color: #fff; }
  .badge.hi { background: rgba(229,72,77,0.16); color: var(--danger); }
  .badge.user { background: rgba(22,163,74,0.16); color: var(--ok); }
  .bubble-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .act-btn { min-height: 40px; border-radius: 10px; padding: 4px 10px; font-size: 12px; font-weight: 800; cursor: pointer; font-family: inherit; border: 1px solid rgba(128,128,128,0.35); background: rgba(128,128,128,0.14); color: inherit; }
  .msg-row.mine .act-btn { border-color: rgba(255,255,255,0.45); background: rgba(255,255,255,0.2); }
  .act-btn.fav-on { color: #f59e0b; }
  .sugg { margin-top: 8px; border-radius: 10px; padding: 8px; background: rgba(128,128,128,0.14); }
  .sugg-head { display: flex; gap: 6px; align-items: center; font-size: 10.5px; margin-bottom: 4px; }
  .sugg-text { font-size: 14px; font-weight: 700; line-height: 1.4; white-space: pre-wrap; }
  .quiet { opacity: .7; }
  .editform { display: flex; flex-direction: column; gap: 6px; }
  .editform label { font-size: 11px; font-weight: 700; opacity: .8; }
  .edit-box { width: 100%; border-radius: 9px; border: 1px solid rgba(128,128,128,0.4); background: var(--surface); color: var(--text); padding: 8px; font-size: 14px; font-family: inherit; }
  .check { display: flex; align-items: center; gap: 6px; font-size: 12px; }
  .composer { background: var(--surface); border-top: 1px solid var(--border); padding: 6px 10px calc(6px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 4px; flex-shrink: 0; }
  .interim { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--text-sub); background: var(--surface-2); border-radius: 10px; padding: 6px 10px; font-style: italic; }
  .interim-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--danger); flex-shrink: 0; animation: pulse 1s infinite; }
  .interim-text { flex: 1; min-width: 0; }
  .suggest { display: flex; flex-direction: column; gap: 4px; }
  .sec-label { font-size: 11px; font-weight: 800; line-height: 1.25; color: var(--text-sub); }
  .sec-sub { font-weight: 500; font-size: 10px; }
  .chips { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
  .chip { min-width: 0; min-height: 44px; text-align: left; border: 1px solid var(--accent); background: var(--accent-soft); color: var(--text); border-radius: 10px; padding: 3px 7px; font-family: inherit; cursor: pointer; display: flex; flex-direction: column; justify-content: center; gap: 0; }
  .chip-main { font-size: 11.5px; font-weight: 800; line-height: 1.2; word-break: break-word; }
  .chip-tag { font-size: 9px; font-weight: 700; color: var(--accent); margin-left: 4px; }
  .chip-sub { font-size: 10px; color: var(--text-sub); line-height: 1.25; word-break: break-word; }
  .composer:has(#msgInput:focus) .chips { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; }
  .composer:has(#msgInput:focus) .chip { flex: 0 0 auto; max-width: 80%; }
  .big-mic { width: 100%; min-height: 46px; border: none; border-radius: 14px; background: var(--accent); color: #fff; font-size: 15px; font-weight: 800; font-family: inherit; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; }
  .big-mic:active { opacity: .88; }
  .big-mic.listening { background: var(--danger); animation: pulse 1.2s infinite; }
  .input-row { display: flex; align-items: flex-end; gap: 6px; }
  textarea { flex: 1; min-width: 0; resize: none; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); border-radius: 12px; padding: 8px 10px; font-size: 16px; line-height: 1.4; max-height: 120px; font-family: inherit; }
  textarea:focus { outline: 2px solid var(--accent-soft); }
  .send-btn { border: none; border-radius: 12px; height: 44px; min-width: 48px; padding: 0 14px; font-size: 15px; font-weight: 800; cursor: pointer; font-family: inherit; flex-shrink: 0; background: var(--accent); color: #fff; }
  .send-btn:disabled { opacity: .5; cursor: default; }
  .status-line { font-size: 10.5px; line-height: 1.25; color: var(--text-sub); display: flex; justify-content: space-between; gap: 8px; }
  .modal { position: fixed; inset: 0; background: rgba(8,10,16,0.985); color: #fff; display: none; flex-direction: column; justify-content: center; align-items: center; padding: calc(24px + env(safe-area-inset-top)) 20px calc(24px + env(safe-area-inset-bottom)); z-index: 50; text-align: center; }
  .modal.open { display: flex; }
  .big-stage { display: flex; flex-direction: column; align-items: center; justify-content: center; width: 100%; flex: 1; transition: transform .25s; }
  .big-dir { font-size: 12px; font-weight: 700; opacity: .65; margin-bottom: 8px; }
  .big-trans { font-size: clamp(30px, 8vw, 52px); font-weight: 900; line-height: 1.3; word-break: break-word; margin: 0; white-space: pre-wrap; color: #fff; }
  .big-reading { font-size: clamp(16px, 4.6vw, 24px); font-weight: 700; color: #a5b4fc; margin: 12px 0 0; white-space: pre-wrap; }
  .big-orig { font-size: 15px; color: rgba(255,255,255,0.64); margin: 14px 0 0; white-space: pre-wrap; }
  .big-controls { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin-top: 18px; }
  .modal-btn { border: 1px solid rgba(255,255,255,0.32); background: rgba(255,255,255,0.14); color: #fff; border-radius: 12px; padding: 10px 18px; min-height: 46px; font-size: 14px; font-weight: 800; cursor: pointer; font-family: inherit; }
  .qr-box { background: #fff; border-radius: 16px; padding: 14px; display: flex; flex-direction: column; align-items: center; gap: 10px; color: #141722; max-width: 320px; width: 100%; }
  .qr-box h2 { margin: 0; font-size: 17px; }
  .qr-box p { margin: 0; font-size: 13px; line-height: 1.5; color: #5c6375; }
  .qr-img { width: 220px; height: 220px; display: block; border-radius: 8px; background: #f2f3f7; }
  .qr-url { font-size: 11px; color: #5c6375; word-break: break-all; background: #f2f3f7; border-radius: 8px; padding: 7px 8px; width: 100%; }
  .qr-actions { display: flex; gap: 8px; width: 100%; }
  .qr-actions button { flex: 1; border: none; border-radius: 10px; padding: 10px; min-height: 44px; font-size: 13px; font-weight: 800; cursor: pointer; font-family: inherit; }
  .qr-actions .primary { background: #5b4bff; color: #fff; }
  .qr-actions .ghost { background: #eef0f6; color: #141722; }
  .panel { flex: 1; overflow-y: auto; padding: 10px 12px calc(20px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 10px; }
  .gl-top { display: flex; flex-direction: column; gap: 7px; }
  .gl-search { width: 100%; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); border-radius: 10px; padding: 10px 12px; min-height: 44px; font-size: 15px; font-family: inherit; }
  .gl-actions { display: flex; flex-wrap: wrap; gap: 6px; }
  .btn { border: 1px solid var(--border); background: var(--surface-2); color: var(--text); border-radius: 10px; padding: 8px 12px; min-height: 44px; font-size: 13px; font-weight: 800; cursor: pointer; font-family: inherit; }
  .btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
  .btn.danger { color: var(--danger); }
  .btn.solid { background: var(--danger); border-color: var(--danger); color: #fff; }
  .gl-cats { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; }
  .cat-chip { flex: 0 0 auto; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); border-radius: 999px; padding: 6px 11px; min-height: 40px; font-size: 12px; font-weight: 700; font-family: inherit; cursor: pointer; }
  .cat-chip[aria-pressed="true"] { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }
  .gl-count { font-size: 12px; color: var(--text-sub); font-weight: 700; }
  .gl-list { display: flex; flex-direction: column; gap: 8px; }
  .gl-item { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px; }
  .gl-line1 { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
  .gl-ko { font-size: 14px; font-weight: 800; }
  .gl-arrow { color: var(--text-sub); }
  .gl-vi { font-size: 15px; font-weight: 800; color: var(--accent); }
  .gl-badges { display: flex; gap: 5px; flex-wrap: wrap; }
  .gl-pron { font-size: 12px; color: var(--text-sub); }
  .gl-note { font-size: 12px; color: var(--text-sub); line-height: 1.4; }
  .gl-actions-row { display: flex; gap: 6px; margin-top: 4px; }
  .gl-confirm { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12px; margin-top: 4px; }
  .set-card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
  .set-title { font-size: 13px; font-weight: 800; }
  .limit-b { font-size: 12px; line-height: 1.55; color: var(--text-sub); white-space: pre-line; }
  .empty-card { background: var(--surface); border: 1px dashed var(--border); border-radius: 12px; padding: 16px; text-align: center; font-size: 13px; color: var(--text-sub); line-height: 1.5; white-space: pre-line; }
  .gl-subtabs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .gl-subtab { min-height: 40px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); border-radius: 10px; font-size: 12.5px; font-weight: 800; font-family: inherit; cursor: pointer; padding: 4px 6px; white-space: nowrap; }
  .gl-subtab[aria-pressed="true"] { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }
  .fav-item { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px; }
  .fav-meta { font-size: 11px; color: var(--text-sub); display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
  .fav-orig { font-size: 13.5px; line-height: 1.42; margin: 0; white-space: pre-wrap; word-break: break-word; color: var(--text-sub); }
  .fav-trans { font-size: 17px; font-weight: 800; line-height: 1.4; margin: 0; white-space: pre-wrap; word-break: break-word; }
  .backdrop { position: fixed; inset: 0; background: rgba(8,10,16,0.6); z-index: 40; }
  .sheet { position: fixed; left: 0; right: 0; bottom: 0; z-index: 45; display: flex; justify-content: center; padding: 0 10px calc(10px + env(safe-area-inset-bottom)); }
  .sheet-card { background: var(--surface); color: var(--text); border-radius: 18px 18px 14px 14px; padding: 14px; width: 100%; max-width: 520px; max-height: 86dvh; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; border: 1px solid var(--border); }
  .sheet-card h3 { margin: 0; font-size: 16px; }
  .field { display: flex; flex-direction: column; gap: 3px; }
  .field label { font-size: 11.5px; font-weight: 700; color: var(--text-sub); }
  .field input, .field select { width: 100%; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); border-radius: 10px; padding: 9px 10px; min-height: 44px; font-size: 15px; font-family: inherit; }
  .row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .sheet-err { color: var(--danger); font-size: 12px; font-weight: 700; }
  .sheet-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 4px; }
  .sheet-actions.col { flex-direction: column; }
  .sheet-actions .btn { flex: 1; }
  .toast { position: fixed; left: 50%; bottom: calc(96px + env(safe-area-inset-bottom)); transform: translateX(-50%); max-width: 88vw; background: #141722; color: #fff; font-size: 13px; font-weight: 700; padding: 10px 14px; border-radius: 12px; z-index: 60; opacity: 0; pointer-events: none; transition: opacity .2s; text-align: center; box-shadow: 0 6px 20px rgba(0,0,0,0.3); }
  .toast.show { opacity: 0.96; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .62; } }
  @media (max-width: 380px) {
    .lang-select { font-size: 12px; padding: 9px 5px; }
    .brand { font-size: 15px; }
    .icon-btn { padding: 6px 7px; font-size: 11px; }
    .tab-btn { font-size: 11.5px; }
  }
  /* 브라우저 주소창·툴바까지 떠서 세로가 짧은 휴대폰(≈610px)에서도 번역 말풍선이 보이도록 */
  @media (max-height: 680px) {
    header { gap: 4px; padding-top: calc(4px + env(safe-area-inset-top)); padding-bottom: 4px; }
    .tab-btn, .seg-btn { min-height: 36px; }
    .icon-btn, .toggle-btn, .lang-select.small { min-height: 32px; }
    .big-mic { min-height: 42px; }
    .composer { gap: 3px; padding-top: 5px; padding-bottom: calc(5px + env(safe-area-inset-bottom)); }
    .status-line { font-size: 10px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .big-mic.listening, .interim-dot { animation: none; }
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
        <span class="room-chip" id="roomChip" hidden>#------</span>
      </div>
      <div class="hdr-actions">
        <button class="icon-btn" id="autoBtn" type="button" title="자동 읽기">🔊</button>
        <button class="icon-btn danger" id="clearBtn" type="button">비우기</button>
      </div>
    </div>

    <nav class="tabbar" aria-label="화면 전환">
      <button class="tab-btn" id="tabSolo" type="button" aria-pressed="true">🎙️ 혼자/대면</button>
      <button class="tab-btn" id="tabRoom" type="button" aria-pressed="false">👥 QR 2인 방</button>
      <button class="tab-btn" id="tabGlossary" type="button" aria-pressed="false">📚 용어집</button>
    </nav>

    <div class="solo-bar" id="soloBar">
      <div class="seg" role="group" aria-label="번역 방향">
        <button type="button" id="modeAuto" class="seg-btn active" aria-pressed="true">자동</button>
        <button type="button" id="modeKoVi" class="seg-btn" aria-pressed="false">한→베</button>
        <button type="button" id="modeViKo" class="seg-btn" aria-pressed="false">베→한</button>
      </div>
    </div>

    <div class="room-bar" id="roomBar" hidden>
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
    </div>

    <div class="mic-bar" id="micBar">
      <label class="mic-lang">
        <span class="mic-lang-label" id="micLangLabel">듣는 언어</span>
        <select class="lang-select small" id="micLangSel" aria-label="듣는 언어"></select>
      </label>
      <button class="toggle-btn" id="listenContBtn" type="button" aria-pressed="false">계속 듣기</button>
      <span class="spacer"></span>
      <button class="icon-btn" id="listenHelpBtn" type="button" title="마이크 안내">❓ 안내</button>
    </div>
  </header>

  <main class="chat-list" id="chatList">
    <button class="jump-new" id="jumpNew" type="button" hidden>↑ 새 번역 보기</button>
    <div class="empty" id="emptyState"></div>
  </main>

  <section class="panel" id="glossaryPanel" hidden>
    <div class="gl-subtabs" role="group" aria-label="용어집 보기">
      <button type="button" class="gl-subtab" id="glSubGlossary" aria-pressed="true">📚 용어집</button>
      <button type="button" class="gl-subtab" id="glSubFavs" aria-pressed="false">★ 즐겨찾기 (0)</button>
    </div>
    <div class="gl-top">
      <input id="glSearch" class="gl-search" type="search" placeholder="검색 (한국어·베트남어)" autocomplete="off" />
      <div class="gl-actions" id="glActions">
        <button type="button" class="btn primary" id="btnGlAdd">＋ 새 용어</button>
        <button type="button" class="btn" id="btnGlExport">내보내기 (JSON)</button>
        <button type="button" class="btn" id="btnGlImport">가져오기 (JSON)</button>
        <button type="button" class="btn" id="btnGlReset" hidden>기본값 복원</button>
      </div>
      <div class="gl-cats" id="glCats"></div>
      <div class="gl-count" id="glCount"></div>
    </div>
    <div class="gl-list" id="glList"></div>
    <div class="gl-list" id="favList" hidden></div>
    <div class="set-card" id="glSettingsCard">
      <div class="set-title" id="settingsTitle">설정</div>
      <label class="check"><input type="checkbox" id="setShowPron" checked /><span id="setShowPronText">남부 한글 독음(읽기 보조) 보여주기</span></label>
      <label class="check"><input type="checkbox" id="setCancelPrev" checked /><span id="setCancelPrevText">새로 읽을 때 이전 재생 멈추기</span></label>
      <div class="limit-b" id="limitNote"></div>
    </div>
    <input type="file" id="importFile" accept="application/json,.json" hidden />
  </section>

  <footer class="composer" id="composer">
    <div class="interim" id="interimBar" hidden>
      <span class="interim-dot"></span><span class="interim-text" id="interimText"></span>
    </div>
    <div class="suggest" id="suggestWrap" hidden>
      <div class="sec-label"><span id="suggestLabel">추천답변</span> <span class="sec-sub" id="suggestSub"></span></div>
      <div class="chips" id="replyChips"></div>
    </div>
    <button class="big-mic" id="micBtn" type="button" aria-pressed="false">🎙️ <span id="micBtnText">누르고 말하기</span></button>
    <div class="input-row">
      <textarea id="msgInput" rows="1" placeholder=""></textarea>
      <button class="send-btn" id="sendBtn" type="button">→</button>
    </div>
    <div class="status-line">
      <span id="statusText">…</span>
      <span id="tapHint"></span>
    </div>
  </footer>
</div>

<div class="modal" id="bigModal" role="dialog" aria-modal="true" aria-label="크게 보여주기">
  <div class="big-stage" id="bigStage">
    <div class="big-dir" id="bigDir"></div>
    <p class="big-trans" id="bigTrans"></p>
    <p class="big-reading" id="bigReading"></p>
    <p class="big-orig" id="bigOrig"></p>
  </div>
  <div class="big-controls">
    <button class="modal-btn" id="bigSpeak" type="button">🔊 듣기</button>
    <button class="modal-btn" id="bigRotate" type="button" aria-pressed="false">180° 회전</button>
    <button class="modal-btn" id="bigClose" type="button">닫기</button>
  </div>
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

<div class="backdrop" id="sheetBackdrop" hidden></div>

<div class="sheet" id="glSheet" hidden role="dialog" aria-modal="true">
  <div class="sheet-card">
    <h3 id="glSheetTitle">새 용어</h3>
    <div class="field"><label for="fKo" id="fKoLabel">한국어</label><input id="fKo" type="text" autocomplete="off" /></div>
    <div class="field"><label for="fVi" id="fViLabel">베트남어</label><input id="fVi" type="text" autocomplete="off" /></div>
    <div class="field"><label for="fPron" id="fPronLabel">읽기 보조 (비우면 자동)</label><input id="fPron" type="text" autocomplete="off" /></div>
    <div class="row2">
      <div class="field"><label for="fDir" id="fDirLabel">방향</label>
        <select id="fDir"><option value="both">양방향</option><option value="ko2vi">한→베</option><option value="vi2ko">베→한</option></select>
      </div>
      <div class="field"><label for="fPrio" id="fPrioLabel">중요도</label>
        <select id="fPrio"><option value="1">높음</option><option value="2" selected>보통</option><option value="3">낮음</option></select>
      </div>
    </div>
    <div class="field"><label for="fCat" id="fCatLabel">분류</label><select id="fCat"></select></div>
    <div class="field"><label for="fAvoid" id="fAvoidLabel">자동 교정 (이 표현이 나오면 위 베트남어로 바꿈)</label><input id="fAvoid" type="text" autocomplete="off" /></div>
    <div class="field"><label for="fNote" id="fNoteLabel">메모</label><input id="fNote" type="text" autocomplete="off" /></div>
    <div class="sheet-err" id="glSheetErr" hidden></div>
    <div class="sheet-actions">
      <button type="button" class="btn" id="glSheetCancel">취소</button>
      <button type="button" class="btn primary" id="glSheetSave">저장</button>
    </div>
  </div>
</div>

<div class="sheet" id="importSheet" hidden role="dialog" aria-modal="true">
  <div class="sheet-card">
    <h3 id="importTitle">용어집 가져오기 (JSON)</h3>
    <div class="limit-b" id="importSummary"></div>
    <div class="sheet-actions col">
      <button type="button" class="btn primary" id="importAddOnly">새 항목만 추가</button>
      <button type="button" class="btn" id="importOverwrite">겹치는 항목 덮어쓰기</button>
      <button type="button" class="btn" id="importCancel">취소</button>
    </div>
  </div>
</div>

<div class="sheet" id="helpSheet" hidden role="dialog" aria-modal="true">
  <div class="sheet-card">
    <h3 id="helpTitle">마이크 사용 안내</h3>
    <div class="limit-b" id="helpBody"></div>
    <div class="sheet-actions">
      <button type="button" class="btn primary" id="helpClose">닫기</button>
    </div>
  </div>
</div>

<div class="toast" id="toast"></div>

<script>
(function () {
"use strict";

/*__GLOSSARY_JSON__*/

var APP_VERSION = "2.2.2";

/* ── 문구 (한국어 기본 · 손님이 QR로 들어오면 베트남어) ── */
var I18N = {
  ko: {
    title: "통역 톡",
    share: "📷 QR로 상대 초대",
    clear: "비우기",
    clearConfirm: "정말 지울까요?",
    auto: "자동 읽기",
    autoOn: "🔊 자동 읽기 켬",
    autoOff: "🔊",
    mine: "나",
    partner: "상대",
    placeholder: "말하거나 입력하세요…",
    send: "→",
    sendLabel: "보내기",
    listening: "듣는 중… 다 말하고 2초 멈추거나 버튼을 다시 누르세요",
    ttsPlaying: "🔊 읽어 주는 중… 끝나면 다시 들어요",
    translating: "번역 중…",
    sent: "번역해서 보냈어요",
    sendFail: "전송 실패 — 연결을 확인해 주세요",
    empty: "아직 대화가 없어요.\\n마이크를 누르고 말하거나 아래에 입력해 보세요.",
    emptySolo: "아직 번역한 대화가 없어요.\\n아래 🎙️ 큰 마이크를 누르고 말하거나,\\n입력창에 적어 보내 보세요.",
    hint: "상대 폰은 위 QR 버튼으로 초대해요. 말풍선을 누르면 큰 글씨로 보여요.",
    tapHint: "말풍선 탭 → 큰 글씨",
    qrTitle: "상대방 초대",
    qrDesc: "상대 폰 카메라로 이 QR을 찍으면 바로 이 대화방으로 들어와요. 앱 설치 없이 됩니다.",
    copy: "링크 복사",
    copied: "복사됐어요!",
    close: "닫기",
    online: "연결됨 · 1초마다 새 메시지 확인",
    offline: "연결 끊김 · 다시 연결하는 중",
    connected: "연결됨",
    micUnsupported: "이 브라우저는 마이크 인식이 안 돼요. 안드로이드 Chrome으로 열어 주세요. (키보드 마이크 버튼은 쓸 수 있어요)",
    micDenied: "마이크 권한이 꺼져 있어요. 주소창 왼쪽 자물쇠 → 사이트 설정 → 마이크 → 허용으로 바꾼 뒤 다시 눌러 주세요.",
    micNetwork: "음성 인식은 인터넷 연결이 필요해요. Wi-Fi/데이터를 확인해 주세요.",
    micNoMic: "마이크를 찾지 못했어요. 다른 앱이 마이크를 쓰고 있지 않은지 확인해 주세요.",
    micLangUnsupported: "이 기기에 선택한 언어의 음성 인식이 없어요. 다른 언어를 고르거나 입력창에 직접 적어 주세요.",
    micError: "음성 인식에 문제가 생겼어요. 마이크를 다시 눌러 보세요.",
    micSilence: "들은 말이 없어요. 마이크를 다시 눌러 주세요.",
    micStopped: "마이크를 껐어요.",
    micNeedsHttps: "마이크는 HTTPS 주소에서만 돼요.",
    transFail: "번역 실패 · 원문만 표시",
    cleared: "대화를 비웠어요",
    clearFail: "비우기 실패",
    tabSolo: "🎙️ 혼자/대면",
    tabRoom: "👥 QR 2인 방",
    tabGlossary: "📚 용어집",
    modeAuto: "자동",
    modeKoVi: "한→베",
    modeViKo: "베→한",
    modeAutoOn: "문장을 보고 한국어/베트남어를 자동으로 정해요.",
    modeKoViOn: "한국어로 듣고 베트남어로 번역해요.",
    modeViKoOn: "베트남어로 듣고 한국어로 번역해요.",
    micLangLabel: "듣는 언어",
    listenCont: "계속 듣기",
    listenContOn: "계속 듣기 켬",
    listenContOff: "계속 듣기",
    micIdle: "누르고 말하기",
    micListening: "듣는 중… (탭해서 멈춤)",
    interimPrefix: "듣는 중: ",
    soloReady: "마이크를 누르거나 아래에 입력하세요",
    translatingSolo: "번역 중…",
    soloDone: "번역해서 맨 위에 올렸어요",
    suggestLabel: "추천답변",
    suggestSub: "누르면 입력창에 채워져요 · 자동 전송 안 됨",
    filled: "입력창에 채웠어요. 고친 뒤 보내기를 누르세요.",
    speak: "🔊 듣기",
    stop: "■ 중지",
    copyBubble: "복사",
    edit: "수정",
    retranslate: "재번역",
    big: "크게 보여주기",
    save: "저장",
    cancel: "취소",
    apply: "적용",
    dismiss: "닫기",
    fav: "즐겨찾기",
    favTab: "★ 즐겨찾기",
    favSearch: "검색 (원문·번역·독음)",
    favEmpty: "아직 즐겨찾기가 없어요.\\n말풍선의 ☆를 누르면 여기에 모여요.",
    favEmptySearch: "찾는 즐겨찾기가 없어요.",
    favUnstar: "★ 해제",
    favCountPrefix: "즐겨찾기 ",
    favCountSuffix: "개",
    favAdded: "즐겨찾기에 담았어요.",
    favRemoved: "즐겨찾기에서 뺐어요.",
    edited: "수정됨",
    retranslating: "번역 중…",
    orig: "원문",
    trans: "번역",
    readingLabel: "읽기 보조 · 남부 기준 독음",
    hintPrefix: "용어집 힌트: ",
    corrPrefix: "표시 교정: ",
    suggBadge: "보정 제안",
    suggKeep: "기존 번역은 그대로 둡니다",
    copiedBubble: "번역을 복사했어요.",
    retransDone: "다시 번역했어요.",
    retransSugg: "기존 번역은 그대로 두고 「보정 제안」으로 표시했어요.",
    appliedSugg: "보정 제안을 적용했어요.",
    retransFail: "지금은 번역 서버에 연결할 수 없어요. 용어집은 계속 쓸 수 있어요.",
    speakUnsupported: "이 기기/브라우저는 음성 재생(speechSynthesis)이 안 돼요.",
    ttsFail: "음성 재생에 실패했어요. 기기 TTS에 베트남어 음성이 설치돼 있는지 확인해 주세요.",
    stopped: "재생을 멈췄어요.",
    editEmpty: "원문과 번역을 모두 채워 주세요.",
    editSaved: "수정 내용을 저장했어요.",
    editSavedGl: "저장했고 용어집에 추가했어요.",
    addGlossary: "이 원문·번역 쌍을 용어집에 추가",
    jumpNew: "↑ 새 번역 보기",
    bigTitle: "크게 보여주기",
    rotate: "180° 회전",
    glossaryTitle: "용어집",
    glSearch: "검색 (한국어·베트남어)",
    glNew: "＋ 새 용어",
    glExport: "내보내기 (JSON)",
    glImport: "가져오기 (JSON)",
    glReset: "기본값 복원",
    glCountPrefix: "총 ",
    glCountSuffix: "개",
    glShown: " · 표시 ",
    glEdit: "수정",
    glDel: "삭제",
    glEditTitle: "용어 수정",
    glNewTitle: "새 용어",
    glKo: "한국어",
    glVi: "베트남어",
    glPron: "읽기 보조 (비우면 자동)",
    glDir: "방향",
    glPrio: "중요도",
    glCat: "분류",
    glAvoid: "자동 교정 (이 표현이 나오면 위 베트남어로 바꿈)",
    glNote: "메모",
    glDirBoth: "양방향",
    glDirKoVi: "한→베",
    glDirViKo: "베→한",
    glPrioHi: "중요도 높음",
    glPrioMid: "중요도 보통",
    glPrioLo: "중요도 낮음",
    glRequireBoth: "한국어와 베트남어를 모두 입력해 주세요.",
    glSaved: "용어를 저장했어요.",
    glSavedBuiltin: "기본 용어를 수정했어요.",
    glDeleted: "용어를 삭제했어요.",
    glHiddenBuiltin: "기본 용어를 숨겼어요. [기본값 복원]으로 되돌릴 수 있어요.",
    glResetDone: "기본 용어집으로 되돌렸어요.",
    glConfirmReset: "기본 용어집으로 되돌릴까요? 사용자가 추가한 용어는 그대로 유지되고, 기본 용어의 수정·삭제만 되돌아가요.",
    glConfirmHide: "기본 용어를 숨길까요? (기본값 복원으로 되돌릴 수 있어요)",
    glConfirmDel: "이 용어를 삭제할까요?",
    glUserAdd: "사용자 추가",
    glUserEdit: "사용자 수정",
    glAutoFix: "자동 교정: ",
    glEmpty: "찾는 용어가 없어요. [+ 새 용어]로 추가하거나 검색어·분류를 바꿔 보세요.",
    glExportDone: "내보내기 파일을 만들었어요: ",
    glExportFail: "파일을 만들지 못했어요.",
    glImportBad: "JSON 파일을 읽지 못했어요. 형식을 확인해 주세요.",
    glImportNoGl: "이 파일에는 glossary 항목이 없어요.",
    glImportTitle: "용어집 가져오기 (JSON)",
    glImportValid: "파일에서 읽은 항목 ",
    glImportFresh: "새로 추가할 항목 ",
    glImportConf: "겹치는 항목 ",
    glImportInvalid: "건너뛸 항목 ",
    glImportHint: "겹치는 항목이 없으면 [새 항목만 추가]를 누르세요.",
    glImportAddOnly: "새 항목만 추가",
    glImportOverwrite: "겹치는 항목 덮어쓰기",
    glImportDone: "가져오기 완료 — 추가 ",
    glImportKept: ", 유지 ",
    glImportReplaced: ", 덮어씀 ",
    settingsTitle: "설정",
    setShowPron: "남부 한글 독음(읽기 보조) 보여주기",
    setCancelPrev: "새로 읽을 때 이전 재생 멈추기",
    limitNote: "솔직한 한계: 웹 정책상 블루투스 이어폰 → 스피커폰 강제 출력 우회는 불가해요. 안드로이드 크롬에서는 스피커폰으로 출력하고, 상대에게 들려줄 때는 🔊 자동 읽기를 켜세요.\\n음성 인식은 Chrome 계열에서만 동작해요. 말풍선·용어집은 이 브라우저(localStorage)에만 저장되고, QR 2인 방은 Cloudflare Durable Object에 최대 200개·24시간 보관 후 자동 삭제돼요.",
    helpTitle: "마이크 사용 안내",
    helpBody: "① [듣는 언어]를 고르고 큰 🎙️ 버튼을 누르면, 말하는 동안 글자가 흐리게 쌓이고 잠깐 숨 고르기로는 끊기지 않아요. 다 말하고 약 2초 멈추면 한 문장으로 합쳐 번역·말풍선이 올라와요. 말하다가 버튼을 다시 누르면 남은 말을 바로 보내고 멈춰요.\\n② [계속 듣기]를 켜면 문장마다 약 1.8초 멈출 때마다 번역하고 마이크는 켜 둔 채 다음 말을 계속 들어요.\\n③ 🔊 듣기(읽어 주기)가 재생되는 동안에는 마이크를 잠시 멈춰 에코·중복 인식을 막고, 끝나면 다시 들어요.\\n④ 마이크 권한을 거부했다면 주소창 왼쪽 자물쇠 → 사이트 설정 → 마이크 → 허용.\\n⑤ 크롬에서 스피커폰으로 크게 틀고 상대에게 들려주세요. (블루투스→스피커폰 강제 전환은 웹에서 불가)",
    helpClose: "닫기",
    foundMsg: "찾는 메시지가 없어요."
  },
  vi: {
    title: "Trò chuyện dịch",
    share: "📷 Mời bằng mã QR",
    clear: "Xoá hết",
    clearConfirm: "Xoá toàn bộ?",
    auto: "Tự đọc",
    autoOn: "🔊 Đang tự đọc",
    autoOff: "🔊",
    mine: "Tôi",
    partner: "Bạn",
    placeholder: "Nói hoặc nhập ở đây…",
    send: "→",
    sendLabel: "Gửi",
    listening: "Đang nghe… nói xong ngừng 2 giây hoặc nhấn lại nút để dừng",
    ttsPlaying: "🔊 Đang đọc… xong sẽ nghe lại",
    translating: "Đang dịch…",
    sent: "Đã dịch và gửi",
    sendFail: "Gửi thất bại — kiểm tra kết nối",
    empty: "Chưa có tin nhắn.\\nNhấn micro để nói hoặc nhập bên dưới.",
    emptySolo: "Chưa có bản dịch.\\nNhấn nút 🎙️ lớn để nói hoặc nhập bên dưới.",
    hint: "Mời người kia bằng nút QR ở trên. Chạm vào bong bóng để xem chữ lớn.",
    tapHint: "Chạm bong bóng → chữ lớn",
    qrTitle: "Mời người đối diện",
    qrDesc: "Dùng camera điện thoại quét mã QR này để vào phòng ngay, không cần cài ứng dụng.",
    copy: "Sao chép liên kết",
    copied: "Đã sao chép!",
    close: "Đóng",
    online: "Đã kết nối · tự cập nhật mỗi giây",
    offline: "Mất kết nối · đang thử lại",
    connected: "Đã kết nối",
    micUnsupported: "Trình duyệt này không nhận giọng nói. Hãy mở bằng Chrome trên Android. (Vẫn dùng được mic bàn phím)",
    micDenied: "Quyền micro đang tắt. Mở ổ khoá bên trái thanh địa chỉ → Cài đặt trang → Micro → Cho phép, rồi nhấn lại.",
    micNetwork: "Nhận giọng nói cần internet. Kiểm tra Wi-Fi/dữ liệu.",
    micNoMic: "Không tìm thấy micro. Kiểm tra xem ứng dụng khác có đang dùng micro không.",
    micLangUnsupported: "Máy chưa có nhận giọng nói cho ngôn ngữ này. Chọn ngôn ngữ khác hoặc nhập tay.",
    micError: "Có lỗi nhận giọng nói. Hãy nhấn mic lại.",
    micSilence: "Không nghe thấy gì. Hãy nhấn mic lại.",
    micStopped: "Đã tắt mic.",
    micNeedsHttps: "Mic chỉ chạy trên HTTPS.",
    transFail: "Dịch lỗi · chỉ hiện bản gốc",
    cleared: "Đã xoá hội thoại",
    clearFail: "Xoá thất bại",
    tabSolo: "🎙️ Một máy",
    tabRoom: "👥 Phòng QR",
    tabGlossary: "📚 Từ điển",
    modeAuto: "Tự động",
    modeKoVi: "Hàn→Việt",
    modeViKo: "Việt→Hàn",
    modeAutoOn: "Tự nhận biết tiếng Hàn / tiếng Việt.",
    modeKoViOn: "Nghe tiếng Hàn, dịch sang tiếng Việt.",
    modeViKoOn: "Nghe tiếng Việt, dịch sang tiếng Hàn.",
    micLangLabel: "Ngôn ngữ nghe",
    listenCont: "Nghe liên tục",
    listenContOn: "Nghe liên tục: BẬT",
    listenContOff: "Nghe liên tục",
    micIdle: "Nhấn để nói",
    micListening: "Đang nghe… (chạm để dừng)",
    interimPrefix: "Đang nghe: ",
    soloReady: "Nhấn mic hoặc nhập ở dưới",
    translatingSolo: "Đang dịch…",
    soloDone: "Đã dịch và đưa lên đầu",
    suggestLabel: "Gợi ý trả lời",
    suggestSub: "chạm để điền vào ô nhập (không tự gửi)",
    filled: "Đã điền vào ô nhập. Sửa rồi bấm Gửi.",
    speak: "🔊 Nghe",
    stop: "■ Dừng",
    copyBubble: "Chép",
    edit: "Sửa",
    retranslate: "Dịch lại",
    big: "Xem chữ lớn",
    save: "Lưu",
    cancel: "Huỷ",
    apply: "Áp dụng",
    dismiss: "Đóng",
    fav: "Yêu thích",
    favTab: "★ Yêu thích",
    favSearch: "Tìm (nguyên văn·bản dịch·đọc kèm)",
    favEmpty: "Chưa có mục yêu thích.\\nNhấn ☆ trên bong bóng để lưu vào đây.",
    favEmptySearch: "Không tìm thấy mục yêu thích.",
    favUnstar: "★ Bỏ",
    favCountPrefix: "Yêu thích ",
    favCountSuffix: " mục",
    favAdded: "Đã thêm vào yêu thích.",
    favRemoved: "Đã bỏ khỏi yêu thích.",
    edited: "Đã sửa",
    retranslating: "Đang dịch…",
    orig: "Nguyên văn",
    trans: "Bản dịch",
    readingLabel: "Đọc kèm · giọng miền Nam",
    hintPrefix: "Gợi ý từ điển: ",
    corrPrefix: "Sửa cách viết: ",
    suggBadge: "Đề xuất chỉnh sửa",
    suggKeep: "Giữ nguyên bản dịch cũ",
    copiedBubble: "Đã chép bản dịch.",
    retransDone: "Đã dịch lại.",
    retransSugg: "Đã hiển thị kết quả mới dưới dạng 「Đề xuất chỉnh sửa」.",
    appliedSugg: "Đã áp dụng đề xuất.",
    retransFail: "Không kết nối được máy chủ dịch. Từ điển vẫn dùng được.",
    speakUnsupported: "Trình duyệt này không phát được giọng nói.",
    ttsFail: "Không phát được giọng nói. Kiểm tra TTS tiếng Việt trên máy.",
    stopped: "Đã dừng phát.",
    editEmpty: "Hãy điền cả nguyên văn và bản dịch.",
    editSaved: "Đã lưu chỉnh sửa.",
    editSavedGl: "Đã lưu và thêm vào từ điển.",
    addGlossary: "Thêm cặp nguyên văn·bản dịch này vào từ điển",
    jumpNew: "↑ Xem bản dịch mới",
    bigTitle: "Xem chữ lớn",
    rotate: "Xoay 180°",
    glEdit: "Sửa",
    glDel: "Xoá",
    glCancel: "Huỷ"
  }
};

var LANGS = [
  { code: "ko", flag: "🇰🇷", ko: "한국어", vi: "Tiếng Hàn" },
  { code: "vi", flag: "🇻🇳", ko: "베트남어", vi: "Tiếng Việt" },
  { code: "en", flag: "🇺🇸", ko: "영어", vi: "Tiếng Anh" },
  { code: "ja", flag: "🇯🇵", ko: "일본어", vi: "Tiếng Nhật" },
  { code: "zh-CN", flag: "🇨🇳", ko: "중국어", vi: "Tiếng Trung" }
];
var TTS_LANG = { ko: "ko-KR", vi: "vi-VN", en: "en-US", ja: "ja-JP", "zh-CN": "zh-CN", th: "th-TH", id: "id-ID" };
var ENGINE_LABEL = { online: "온라인", glossary: "용어집 일치", offline: "오프라인 폴백", same: "원문 그대로" };
var COMBO_SKIP_IDS = ["i08", "i09"];
var GL_CATS = ["전체", "락자 생활", "산부인과·임신", "식당·주의", "쇼핑·가격", "이동·길", "지역명", "인사·일상", "사용자", "기타"];
var GL_CAT_OPTIONS = ["락자 생활", "산부인과·임신", "식당·주의", "쇼핑·가격", "이동·길", "지역명", "인사·일상", "사용자", "기타"];

/* ── 저장소 ── */
function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }
function lsKeys(prefix) {
  var out = [];
  try {
    var n = window.localStorage.length;
    for (var i = 0; i < n; i++) {
      var k = window.localStorage.key(i);
      if (k && k.indexOf(prefix) === 0) out.push(k);
    }
  } catch (e) {}
  return out;
}

/* ── 베트남어 → 한글 독음 (남부 기준 '읽기 보조', app.py와 같은 규칙) ── */
var HANGUL_CHO = {'ㄱ':0,'ㄲ':1,'ㄴ':2,'ㄷ':3,'ㄸ':4,'ㄹ':5,'ㅁ':6,'ㅂ':7,'ㅃ':8,'ㅅ':9,'ㅆ':10,'ㅇ':11,'ㅈ':12,'ㅉ':13,'ㅊ':14,'ㅋ':15,'ㅌ':16,'ㅍ':17,'ㅎ':18};
var HANGUL_JV = {'ㅏ':0,'ㅐ':1,'ㅑ':2,'ㅒ':3,'ㅓ':4,'ㅔ':5,'ㅕ':6,'ㅖ':7,'ㅗ':8,'ㅘ':9,'ㅙ':10,'ㅚ':11,'ㅛ':12,'ㅜ':13,'ㅝ':14,'ㅞ':15,'ㅟ':16,'ㅠ':17,'ㅡ':18,'ㅢ':19,'ㅣ':20};
var HANGUL_JT = {'':0,'ㄱ':1,'ㄲ':2,'ㄳ':3,'ㄴ':4,'ㄵ':5,'ㄶ':6,'ㄷ':7,'ㄹ':8,'ㄺ':9,'ㄻ':10,'ㄼ':11,'ㄽ':12,'ㄾ':13,'ㄿ':14,'ㅀ':15,'ㅁ':16,'ㅂ':17,'ㅄ':18,'ㅅ':19,'ㅆ':20,'ㅇ':21,'ㅈ':22,'ㅊ':23,'ㅋ':24,'ㅌ':25,'ㅍ':26,'ㅎ':27};
function composeHangul(cho, jung, jong) {
  var t = jong || '';
  return String.fromCharCode(0xAC00 + (HANGUL_CHO[cho] * 21 + HANGUL_JV[jung]) * 28 + HANGUL_JT[t]);
}
var VI_NORM = (function () {
  var groups = {
    'a': 'aàáảãạ', 'ă': 'ăằắẳẵặ', 'â': 'âầấẩẫậ',
    'e': 'eèéẻẽẹ', 'ê': 'êềếểễệ',
    'i': 'iìíỉĩị', 'o': 'oòóỏõọ', 'ô': 'ôồốổỗộ',
    'ơ': 'ơờớởỡợ', 'u': 'uùúủũụ', 'ư': 'ưừứửữự',
    'y': 'yỳýỷỹỵ', 'đ': 'đ'
  };
  var m = {};
  Object.keys(groups).forEach(function (base) {
    var chars = groups[base];
    for (var i = 0; i < chars.length; i++) {
      m[chars[i]] = base;
      m[chars[i].toUpperCase()] = base;
    }
  });
  return m;
})();
var V_UNITS = {
  'a': ['ㅏ'], 'ă': ['ㅏ'], 'â': ['ㅓ'], 'e': ['ㅔ'], 'ê': ['ㅔ'], 'i': ['ㅣ'], 'y': ['ㅣ'],
  'o': ['ㅓ'], 'ô': ['ㅗ'], 'ơ': ['ㅓ'], 'u': ['ㅜ'], 'ư': ['ㅡ'],
  'ai': ['ㅏ','ㅣ'], 'ao': ['ㅏ','ㅗ'], 'au': ['ㅏ','ㅜ'], 'ay': ['ㅏ','ㅣ'], 'âu': ['ㅓ','ㅜ'], 'ây': ['ㅓ','ㅣ'],
  'eo': ['ㅔ','ㅗ'], 'êu': ['ㅔ','ㅜ'], 'ia': ['ㅣ','ㅏ'], 'iê': ['ㅣ','ㅔ'], 'yê': ['ㅣ','ㅔ'],
  'iêu': ['ㅣ','ㅔ','ㅜ'], 'yêu': ['ㅣ','ㅔ','ㅜ'], 'iu': ['ㅣ','ㅜ'],
  'oa': ['ㅘ'], 'oă': ['ㅘ'], 'oe': ['ㅗ','ㅔ'], 'oai': ['ㅘ','ㅣ'], 'oay': ['ㅘ','ㅣ'], 'oao': ['ㅘ','ㅗ'],
  'oi': ['ㅓ','ㅣ'], 'ôi': ['ㅗ','ㅣ'], 'ơi': ['ㅓ','ㅣ'], 'oo': ['ㅗ'],
  'ua': ['ㅜ','ㅏ'], 'uă': ['ㅜ','ㅏ'], 'uâ': ['ㅜ','ㅓ'], 'uê': ['ㅞ'], 'ui': ['ㅜ','ㅣ'],
  'uô': ['ㅜ','ㅗ'], 'uôi': ['ㅜ','ㅗ','ㅣ'], 'uơ': ['ㅜ','ㅓ'], 'uy': ['ㅟ'], 'uya': ['ㅟ','ㅏ'],
  'uyê': ['ㅟ','ㅔ'], 'uây': ['ㅜ','ㅓ','ㅣ'],
  'ưa': ['ㅡ','ㅓ'], 'ưi': ['ㅡ','ㅣ'], 'ưu': ['ㅡ','ㅜ'],
  'ươ': ['ㅡ','ㅓ'], 'ươi': ['ㅡ','ㅓ','ㅣ'], 'ươu': ['ㅡ','ㅓ','ㅜ']
};
var CODAS = {'n':'ㄴ','nh':'ㄴ','m':'ㅁ','ng':'ㅇ','c':'ㄱ','ch':'ㅅ','p':'ㅂ','t':'ㅅ'};
var CODA_ORDER = ['ch','ng','nh','c','m','n','p','t',''];
var SINGLE_ONSET = {'b':'ㅂ','c':'ㄲ','h':'ㅎ','k':'ㄲ','l':'ㄹ','m':'ㅁ','n':'ㄴ','p':'ㅍ','q':'ㄲ','r':'ㄹ','s':'ㅅ','t':'ㄸ','v':'ㅂ','x':'ㅅ','f':'ㅍ','j':'ㅈ','w':'ㅇ','z':'ㅈ'};
var GLIDE_MERGE = {'ㅏ':'ㅑ','ㅐ':'ㅒ','ㅓ':'ㅕ','ㅔ':'ㅖ','ㅗ':'ㅛ','ㅜ':'ㅠ','ㅣ':'ㅣ'};
var QU_FIRST = {'a':'ㅘ','ă':'ㅘ','â':'ㅘ','e':'ㅙ','ê':'ㅙ','i':'ㅟ','y':'ㅟ','o':'ㅘ','ô':'ㅘ','ơ':'ㅝ','u':'ㅜ'};
var READING_WORDS = {'biết':'빗','nhé':'녜','nha':'냐','nhá':'냐','ngon':'응온','gì':'지','chi':'지','chị':'지','không':'콩','một':'못','nước':'느억','được':'드억','quá':'꽈','vậy':'버이','rồi':'로이','nhớ':'너','bạn':'반','tôi':'또이','em':'엠','anh':'안','ơi':'어이','ạ':'아','axit':'아싯','folic':'포릭','nilon':'니론','menu':'메뉴','wifi':'와이파이','cafe':'까페','internet':'인터넷','remote':'리모트'};

function hangulBlocks(cho, units, jong) {
  var out = '';
  var last = units.length - 1;
  for (var i = 0; i < units.length; i++) {
    var c = (i === 0) ? cho : 'ㅇ';
    var j = (i === last) ? jong : '';
    out += composeHangul(c, units[i], j);
  }
  return out;
}
function translitBase(base) {
  if (!base) return '';
  var n = base.length;
  var i = 0;
  var kind = 'normal';
  var cho = 'ㅇ';
  if (base.indexOf('ngh') === 0 && n > 3) { kind = 'ng'; cho = 'ㅇ'; i = 3; }
  else if (base.indexOf('ng') === 0 && n > 2) { kind = 'ng'; cho = 'ㅇ'; i = 2; }
  else if (base.indexOf('gi') === 0) {
    if (n === 2) { cho = 'ㅈ'; i = 1; }
    else if ('aăâeêoôơ'.indexOf(base.charAt(2)) >= 0) { kind = 'glide'; cho = 'ㅇ'; i = 2; }
    else { cho = 'ㅈ'; i = 2; }
  }
  else if (base.indexOf('qu') === 0 && n > 2) { kind = 'qu'; cho = 'ㄲ'; i = 2; }
  else if (base.indexOf('nh') === 0) { cho = 'ㄴ'; i = 2; }
  else if (base.indexOf('ch') === 0) { cho = 'ㅈ'; i = 2; }
  else if (base.indexOf('gh') === 0) { cho = 'ㄱ'; i = 2; }
  else if (base.indexOf('kh') === 0) { cho = 'ㅋ'; i = 2; }
  else if (base.indexOf('ph') === 0) { cho = 'ㅍ'; i = 2; }
  else if (base.indexOf('th') === 0) { cho = 'ㅌ'; i = 2; }
  else if (base.indexOf('tr') === 0) { cho = 'ㅉ'; i = 2; }
  else if (base.charAt(0) === 'đ') { cho = 'ㄷ'; i = 1; }
  else if (base.charAt(0) === 'd') { kind = 'glide'; cho = 'ㅇ'; i = 1; }
  else if (base.charAt(0) === 'g') {
    if (n > 1 && 'ieêy'.indexOf(base.charAt(1)) >= 0) { cho = 'ㅈ'; i = 1; }
    else { cho = 'ㄱ'; i = 1; }
  }
  else if (SINGLE_ONSET[base.charAt(0)]) { cho = SINGLE_ONSET[base.charAt(0)]; i = 1; }
  else { cho = 'ㅇ'; i = 0; }

  var rest = base.slice(i);
  if (!rest) return base;

  var best = null;
  for (var c = 0; c < CODA_ORDER.length; c++) {
    var coda = CODA_ORDER[c];
    var v;
    if (coda) {
      if (rest.slice(rest.length - coda.length) !== coda) continue;
      v = rest.slice(0, rest.length - coda.length);
    } else {
      v = rest;
    }
    if (V_UNITS[v] && (best === null || v.length > best[0].length)) best = [v, coda];
  }
  if (best === null) return base;
  var vowel = best[0];
  var coda2 = best[1];
  var units = V_UNITS[vowel].slice();
  var jong = CODAS[coda2] || '';

  if (kind === 'glide') {
    var u0 = units[0];
    if (u0 === 'ㅡ' && units.length >= 2 && units[1] === 'ㅓ') units = ['ㅣ'].concat(units.slice(1));
    else if (u0 === 'ㅡ') units = ['ㅠ'].concat(units.slice(1));
    else if (GLIDE_MERGE[u0]) units = [GLIDE_MERGE[u0]].concat(units.slice(1));
    else units = ['ㅣ'].concat(units);
    cho = 'ㅇ';
  }
  if (kind === 'ng') {
    if (units.length && units[0] === 'ㅡ') {
      units = units.slice(1);
      if (!units.length) return jong ? composeHangul('ㅇ', 'ㅡ', jong) : '응';
    }
    return '응' + hangulBlocks('ㅇ', units, jong);
  }
  if (kind === 'qu') {
    var w = QU_FIRST[vowel.charAt(0)];
    if (w) units[0] = w;
  }
  return hangulBlocks(cho, units, jong);
}
function vietToHangul(text) {
  if (!text) return '';
  var re = /[A-Za-zÀ-ỹĐđ]+|[0-9]+|[^A-Za-zÀ-ỹĐđ0-9]+/g;
  var toks = text.match(re) || [];
  var out = '';
  for (var i = 0; i < toks.length; i++) {
    var tok = toks[i];
    var low = tok.toLowerCase();
    if (READING_WORDS[low]) { out += READING_WORDS[low]; continue; }
    if (/^[A-Za-zÀ-ỹĐđ]+$/.test(tok)) {
      var base = '';
      for (var k = 0; k < tok.length; k++) {
        var ch = tok.charAt(k);
        base += (VI_NORM[ch] || ch.toLowerCase());
      }
      out += translitBase(base);
    } else {
      out += tok;
    }
  }
  return out.replace(/\\s+/g, ' ').trim();
}

/* ── 언어 감지 · 정규화 ── */
var HANGUL_RE = /[\\uac00-\\ud7a3\\u1100-\\u11ff\\u3130-\\u318f]/;
var VI_CHAR_RE = /[ăâđêôơưĂÂĐÊÔƠƯàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/;
var VI_HINT_WORDS = ['khong','cam on','xin chao','chao','bao nhieu','toi','ban','cho','nha','nhe','duoc','gi','nay','khi','hom nay','ngay mai','bao lau','o dau','muon','can','co','di','an','uong','mua','gia','tien','thuoc','benh vien'];
function stripTones(s) {
  if (!s) return '';
  var out = '';
  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i);
    var c = VI_NORM[ch];
    if (c) out += (c === 'đ' ? 'd' : c);
    else out += ch.toLowerCase();
  }
  return out;
}
function detectLang(text) {
  var t = (text || '').replace(/^\\s+|\\s+$/g, '');
  if (!t) return 'ko';
  if (HANGUL_RE.test(t)) return 'ko';
  if (VI_CHAR_RE.test(t)) return 'vi';
  var norm = stripTones(t);
  var padded = ' ' + norm.replace(/[^a-z0-9?]+/g, ' ') + ' ';
  for (var i = 0; i < VI_HINT_WORDS.length; i++) {
    var w = VI_HINT_WORDS[i];
    if (padded.indexOf(' ' + w) >= 0 || (w.length > 2 && padded.indexOf(w) >= 0)) return 'vi';
  }
  if (/[a-z]/.test(norm)) return 'vi';
  return 'ko';
}
function normMatch(s) {
  var x = stripTones(s || '');
  x = x.replace(/[^0-9a-z가-힣]+/g, ' ');
  return x.replace(/\\s+/g, ' ').replace(/^\\s+|\\s+$/g, '');
}
function allowsDir(g, src) {
  var d = g.dir || 'both';
  if (d === 'both') return true;
  return d === (src + '2' + (src === 'ko' ? 'vi' : 'ko'));
}

/* ── 추천답변 규칙 (app.py와 같은 내용) ── */
var SUGGESTION_RULES = [
  {
    "id": "price",
    "keys": [
      "bao nhieu",
      "mac qua",
      "dat qua",
      "gia bao nhieu",
      "het bao nhieu",
      "tra bang the",
      "tien mat",
      "thanh toan",
      "hoa don",
      "thoi lai",
      "giam gia",
      "bot chut",
      "quet ma",
      "=qr",
      "얼마",
      "비싸",
      "가격",
      "결제",
      "카드",
      "현금",
      "깎아",
      "거스름돈",
      "영수증",
      "할인",
      "계산서"
    ],
    "chips": [
      {
        "ko": "너무 비싸요, 조금 깎아 주세요",
        "vi": "Mắc quá, bớt chút đi nha",
        "tag": "가격"
      },
      {
        "ko": "모두 얼마예요?",
        "vi": "Tất cả bao nhiêu tiền vậy?",
        "tag": "가격"
      },
      {
        "ko": "카드로 결제할 수 있어요?",
        "vi": "Trả bằng thẻ được không?",
        "tag": "결제"
      },
      {
        "ko": "QR로 결제할게요",
        "vi": "Tôi quét mã QR trả nha",
        "tag": "결제"
      },
      {
        "ko": "현금으로 낼게요",
        "vi": "Tôi trả tiền mặt nha",
        "tag": "결제"
      },
      {
        "ko": "영수증 주세요",
        "vi": "Cho tôi xin hóa đơn nha",
        "tag": "영수증"
      }
    ]
  },
  {
    "id": "food",
    "keys": [
      "nha hang",
      "quan an",
      "mon an",
      "an gi",
      "an com",
      "goi mon",
      "goi them",
      "them mon",
      "them phan",
      "khong cay",
      "it cay",
      "cay qua",
      "do cay",
      "rau ngo",
      "=ngo",
      "dung cho ngo",
      "cho nhieu ngo",
      "do song",
      "thit song",
      "thit bo",
      "mang thai",
      "mang ve",
      "tinh tien",
      "=menu",
      "pho bo",
      "pho ga",
      "bun bo",
      "bun cha",
      "com tam",
      "nuong",
      "식당",
      "음식",
      "메뉴",
      "맵게",
      "덜 맵",
      "안 맵",
      "고수",
      "주문",
      "포장",
      "날것",
      "소고기",
      "익혀",
      "국수",
      "쌀국수",
      "식사",
      "점심",
      "저녁",
      "추가 주문",
      "반찬",
      "구이"
    ],
    "chips": [
      {
        "ko": "안 맵게 해 주세요",
        "vi": "Làm ơn không cay",
        "tag": "주문"
      },
      {
        "ko": "고수는 빼 주세요",
        "vi": "Đừng cho ngò nha",
        "tag": "주문"
      },
      {
        "ko": "임신 중이라 날것과 소고기는 빼 주세요",
        "vi": "Tôi đang mang thai, không ăn đồ sống và thịt bò",
        "tag": "임신·식단"
      },
      {
        "ko": "이거 포장해 주세요",
        "vi": "Cho tôi mang về nha",
        "tag": "포장"
      },
      {
        "ko": "하나 더 주문할게요",
        "vi": "Cho tôi gọi thêm một phần nha",
        "tag": "추가"
      },
      {
        "ko": "계산할게요",
        "vi": "Tính tiền giúp tôi nha",
        "tag": "계산"
      }
    ]
  },
  {
    "id": "cafe",
    "keys": [
      "ca phe",
      "cafe",
      "quan nuoc",
      "quan cafe",
      "tra sua",
      "tra dao",
      "tra xanh",
      "nuoc ep",
      "sinh to",
      "it da",
      "nhieu da",
      "khong da",
      "nuoc da",
      "it duong",
      "it ngot",
      "dung ngot",
      "wifi",
      "mat khau",
      "o cam",
      "cap dien",
      "mang di",
      "uong o day",
      "=latte",
      "카페",
      "커피",
      "라떼",
      "차가운",
      "아이스",
      "얼음",
      "당도",
      "덜 달",
      "달지 않",
      "와이파이",
      "콘센트",
      "주스",
      "스무디",
      "테이크아웃",
      "매장에서"
    ],
    "chips": [
      {
        "ko": "얼음 적게 주세요",
        "vi": "Cho ít đá nha",
        "tag": "음료"
      },
      {
        "ko": "덜 달게 해 주세요",
        "vi": "Làm ít đường thôi nha",
        "tag": "음료"
      },
      {
        "ko": "테이크아웃으로 주세요",
        "vi": "Cho tôi mang về nha",
        "tag": "포장"
      },
      {
        "ko": "매장에서 마실게요",
        "vi": "Tôi uống ở đây nha",
        "tag": "매장"
      },
      {
        "ko": "와이파이 비밀번호가 뭐예요?",
        "vi": "Mật khẩu wifi là gì vậy?",
        "tag": "시설"
      },
      {
        "ko": "콘센트 있는 자리로 주세요",
        "vi": "Cho tôi chỗ có ổ cắm nha",
        "tag": "시설"
      }
    ]
  },
  {
    "id": "medical",
    "keys": [
      "mang thai",
      "ba bau",
      "co bau",
      "kham benh",
      "kham thai",
      "bac si",
      "benh vien",
      "phong kham",
      "sieu am",
      "xet nghiem",
      "toa thuoc",
      "don thuoc",
      "=thuoc",
      "trieu chung",
      "dau bung",
      "dau dau",
      "bi dau",
      "ra huyet",
      "dat lich kham",
      "san phu khoa",
      "phu san",
      "thai ky",
      "=sot",
      "tiem phong",
      "임신",
      "임산부",
      "산부인과",
      "병원",
      "약국",
      "처방",
      "진료",
      "검진",
      "초음파",
      "증상",
      "두통",
      "복통",
      "출혈",
      "복약",
      "태아",
      "출산",
      "약을",
      "아파요",
      "열이 나",
      "임신부"
    ],
    "chips": [
      {
        "ko": "임신 중입니다",
        "vi": "Tôi đang mang thai",
        "tag": "임신"
      },
      {
        "ko": "이 약을 먹어도 되나요?",
        "vi": "Thuốc này bà bầu uống được không?",
        "tag": "복약"
      },
      {
        "ko": "진료 예약하고 싶어요",
        "vi": "Tôi muốn đặt lịch khám",
        "tag": "예약"
      },
      {
        "ko": "오늘 예약한 사람입니다",
        "vi": "Tôi có hẹn khám hôm nay",
        "tag": "예약"
      },
      {
        "ko": "여기 아파요",
        "vi": "Tôi bị đau ở đây",
        "tag": "증상"
      },
      {
        "ko": "처방전 주세요",
        "vi": "Cho tôi xin toa thuốc nha",
        "tag": "처방"
      }
    ]
  },
  {
    "id": "move",
    "keys": [
      "o dau",
      "di the nao",
      "den do bang cach nao",
      "cho toi di",
      "dia chi",
      "dung o day",
      "cho toi xuong",
      "quay phai",
      "re phai",
      "quay trai",
      "re trai",
      "di thang",
      "di them",
      "gui xe",
      "dau xe",
      "bai do",
      "tai xe",
      "=taxi",
      "grab",
      "san bay",
      "bao lau",
      "duong pho",
      "tren duong",
      "ben xe",
      "xe bus",
      "xe khach",
      "택시",
      "그랩",
      "세워",
      "주소",
      "직진",
      "오른쪽",
      "왼쪽",
      "주차",
      "목적지",
      "지도",
      "어디",
      "데려다",
      "공항",
      "걸려요",
      "출발",
      "도착"
    ],
    "chips": [
      {
        "ko": "여기서 세워 주세요",
        "vi": "Dừng ở đây nha",
        "tag": "이동"
      },
      {
        "ko": "얼마나 걸려요?",
        "vi": "Mất bao lâu?",
        "tag": "이동"
      },
      {
        "ko": "지도로 보여 드릴게요",
        "vi": "Tôi chỉ trên bản đồ cho anh xem nha",
        "tag": "이동"
      },
      {
        "ko": "이 주소로 가 주세요",
        "vi": "Cho tôi đi địa chỉ này nha",
        "tag": "택시"
      },
      {
        "ko": "여기 주차할 수 있어요?",
        "vi": "Chỗ này gửi xe được không?",
        "tag": "주차"
      },
      {
        "ko": "오른쪽으로 가 주세요",
        "vi": "Rẽ phải nha",
        "tag": "이동"
      }
    ]
  },
  {
    "id": "housing",
    "keys": [
      "thue nha",
      "thue can ho",
      "thue phong",
      "can ho",
      "tien thue",
      "tien coc",
      "dat coc",
      "phi quan ly",
      "quan ly",
      "dien nuoc",
      "tien dien",
      "tien nuoc",
      "hop dong",
      "xem nha",
      "xem can ho",
      "chu nha",
      "phong ngu",
      "phong khach",
      "may tang",
      "thang may",
      "ban giao",
      "dien tich",
      "gia thue",
      "moi gioi",
      "can ban",
      "=chung cu",
      "월세",
      "보증금",
      "관리비",
      "전기세",
      "전기요금",
      "수도세",
      "전기·수도",
      "계약",
      "임대",
      "아파트",
      "원룸",
      "임장",
      "층수",
      "집 보여",
      "입주",
      "중개",
      "전세"
    ],
    "chips": [
      {
        "ko": "월세 얼마예요?",
        "vi": "Tiền thuê một tháng bao nhiêu?",
        "tag": "월세"
      },
      {
        "ko": "관리비 포함인가요?",
        "vi": "Đã bao gồm phí quản lý chưa?",
        "tag": "관리비"
      },
      {
        "ko": "보증금은 얼마예요?",
        "vi": "Tiền cọc là bao nhiêu vậy?",
        "tag": "보증금"
      },
      {
        "ko": "전기·수도세 별도예요?",
        "vi": "Tiền điện nước tính riêng hả?",
        "tag": "공과금"
      },
      {
        "ko": "집 좀 보여 주세요",
        "vi": "Cho tôi xem nhà nha",
        "tag": "임장"
      },
      {
        "ko": "계약서 주세요",
        "vi": "Cho tôi xin hợp đồng nha",
        "tag": "계약"
      }
    ]
  },
  {
    "id": "bike",
    "keys": [
      "xe may",
      "sh160",
      "do xang",
      "=xang",
      "binh xang",
      "dau may",
      "thay dau",
      "nhot dau",
      "kiem tra xe",
      "rua xe",
      "sua xe",
      "thang xe",
      "phanh",
      "vo xe",
      "banh xe",
      "bom banh",
      "gui xe may",
      "sua chua",
      "xe tay ga",
      "오토바이",
      "주유",
      "기름 넣",
      "엔진오일",
      "오일 갈",
      "정비",
      "타이어",
      "브레이크",
      "세차",
      "바이크",
      "SH160",
      "배터리"
    ],
    "chips": [
      {
        "ko": "주유 가득 넣어 주세요",
        "vi": "Đổ đầy bình xăng giúp tôi nha",
        "tag": "주유"
      },
      {
        "ko": "엔진오일 갈아 주세요",
        "vi": "Thay dầu máy giúp tôi nha",
        "tag": "정비"
      },
      {
        "ko": "타이어 확인해 주세요",
        "vi": "Kiểm tra vỏ xe giúp tôi nha",
        "tag": "정비"
      },
      {
        "ko": "브레이크 확인해 주세요",
        "vi": "Kiểm tra thắng xe giúp tôi nha",
        "tag": "정비"
      },
      {
        "ko": "세차해 주세요",
        "vi": "Rửa xe giúp tôi nha",
        "tag": "세차"
      },
      {
        "ko": "오토바이 여기 세워도 돼요?",
        "vi": "Tôi gửi xe máy ở đây được không?",
        "tag": "주차"
      }
    ]
  },
  {
    "id": "hotel",
    "keys": [
      "khach san",
      "nhan phong",
      "tra phong",
      "check in",
      "check out",
      "checkin",
      "checkout",
      "buoi sang",
      "an sang",
      "=khan",
      "don phong",
      "gui hanh ly",
      "hanh ly",
      "phong tam",
      "dat phong",
      "dieu hoa",
      "may lanh",
      "khach san",
      "호텔",
      "체크인",
      "체크아웃",
      "조식",
      "수건",
      "객실",
      "짐 보관",
      "짐 맡",
      "방 청소",
      "숙소",
      "예약했는",
      "트윈",
      "더블"
    ],
    "chips": [
      {
        "ko": "체크인하고 싶어요",
        "vi": "Tôi muốn nhận phòng",
        "tag": "체크인"
      },
      {
        "ko": "체크아웃은 몇 시예요?",
        "vi": "Mấy giờ trả phòng vậy?",
        "tag": "체크아웃"
      },
      {
        "ko": "조식은 몇 시예요?",
        "vi": "Bữa sáng mấy giờ vậy?",
        "tag": "조식"
      },
      {
        "ko": "수건 하나 더 주세요",
        "vi": "Cho tôi thêm một cái khăn nha",
        "tag": "비품"
      },
      {
        "ko": "방 청소해 주세요",
        "vi": "Dọn phòng giúp tôi nha",
        "tag": "청소"
      },
      {
        "ko": "짐 좀 맡길 수 있어요?",
        "vi": "Tôi gửi hành lý ở đây được không?",
        "tag": "짐 보관"
      }
    ]
  },
  {
    "id": "bank",
    "keys": [
      "ngan hang",
      "vietcombank",
      "lam the atm",
      "mo the",
      "nhan the",
      "chuyen tien",
      "chuyen khoan",
      "doi tien",
      "so du",
      "ma pin",
      "rut tien",
      "nap tien",
      "mo tai khoan",
      "tai khoan",
      "lai suat",
      "ty gia",
      "the atm",
      "=atm",
      "은행",
      "비엣콤",
      "카드 받",
      "송금",
      "환전",
      "잔액",
      "계좌",
      "출금",
      "입금",
      "ATM",
      "카드 비밀번호",
      "환율"
    ],
    "chips": [
      {
        "ko": "카드 받으러 왔어요",
        "vi": "Tôi đến lấy thẻ",
        "tag": "카드"
      },
      {
        "ko": "송금하고 싶어요",
        "vi": "Tôi muốn chuyển tiền",
        "tag": "송금"
      },
      {
        "ko": "환전할 수 있어요?",
        "vi": "Tôi đổi tiền được không?",
        "tag": "환전"
      },
      {
        "ko": "잔액 확인하고 싶어요",
        "vi": "Tôi muốn kiểm tra số dư",
        "tag": "잔액"
      },
      {
        "ko": "PIN을 잊어버렸어요",
        "vi": "Tôi quên mã PIN rồi",
        "tag": "PIN"
      },
      {
        "ko": "계좌를 만들고 싶어요",
        "vi": "Tôi muốn mở tài khoản",
        "tag": "계좌"
      }
    ]
  },
  {
    "id": "shopping",
    "keys": [
      "sieu thi",
      "mua sam",
      "=shopee",
      "=lazada",
      "kich thuoc",
      "=size",
      "mau khac",
      "=mau",
      "cai boc",
      "=boc",
      "doi hang",
      "tra hang",
      "mua them",
      "san pham",
      "khuyen mai",
      "=sale",
      "tap hoa",
      "cua hang",
      "mua o cho",
      "마트",
      "시장",
      "쇼피",
      "사이즈",
      "색상",
      "다른 색",
      "봉투",
      "교환",
      "구매",
      "장보기",
      "상품",
      "세일",
      "편의점"
    ],
    "chips": [
      {
        "ko": "다른 사이즈 있어요?",
        "vi": "Có size khác không?",
        "tag": "사이즈"
      },
      {
        "ko": "다른 색 있어요?",
        "vi": "Có màu khác không?",
        "tag": "색상"
      },
      {
        "ko": "봉투 하나 주세요",
        "vi": "Cho tôi một cái bọc nha",
        "tag": "봉투"
      },
      {
        "ko": "이거 교환하고 싶어요",
        "vi": "Tôi muốn đổi món này",
        "tag": "교환"
      },
      {
        "ko": "환불할 수 있어요?",
        "vi": "Tôi trả lại hàng được không?",
        "tag": "환불"
      },
      {
        "ko": "같은 거 하나 더 주세요",
        "vi": "Cho tôi thêm một cái nữa nha",
        "tag": "구매"
      }
    ]
  },
  {
    "id": "delivery",
    "keys": [
      "giao hang",
      "ship hang",
      "=ship",
      "nhan hang",
      "goi hang",
      "don hang",
      "kien hang",
      "truoc cua",
      "o sanh",
      "=lobby",
      "goi dien",
      "chua nhan duoc",
      "bao gio toi",
      "khi nao toi",
      "=shipper",
      "giao chua",
      "ship chua",
      "배달",
      "택배",
      "문 앞",
      "로비",
      "도착하면",
      "전화해 주",
      "안 왔어요",
      "기사님",
      "수령",
      "배송",
      "주문한 거",
      "픽업"
    ],
    "chips": [
      {
        "ko": "문 앞에 놓아 주세요",
        "vi": "Để trước cửa giúp tôi nha",
        "tag": "배달"
      },
      {
        "ko": "로비에 놓아 주세요",
        "vi": "Để ở sảnh giúp tôi nha",
        "tag": "배달"
      },
      {
        "ko": "도착하면 전화해 주세요",
        "vi": "Tới rồi gọi cho tôi nha",
        "tag": "연락"
      },
      {
        "ko": "언제 도착해요?",
        "vi": "Bao lâu nữa thì tới vậy?",
        "tag": "시간"
      },
      {
        "ko": "아직 안 왔어요",
        "vi": "Tôi chưa nhận được hàng",
        "tag": "늦음"
      },
      {
        "ko": "제 물건이에요",
        "vi": "Đây là hàng của tôi",
        "tag": "수령"
      }
    ]
  },
  {
    "id": "telecom",
    "keys": [
      "=sim",
      "esim",
      "e-sim",
      "dang ky sim",
      "nap data",
      "nap tien",
      "goi data",
      "mat khau wifi",
      "wifi",
      "song yeu",
      "khong co song",
      "nghe khong ro",
      "cuoc goi",
      "nha mang",
      "viettel",
      "kich hoat",
      "4g",
      "5g",
      "dang ky",
      "유심",
      "이심",
      "데이터",
      "충전",
      "와이파이",
      "통화 품질",
      "통화가",
      "신호",
      "통신사",
      "비엣텔",
      "개통",
      "eSIM"
    ],
    "chips": [
      {
        "ko": "유심 등록하고 싶어요",
        "vi": "Tôi muốn đăng ký SIM",
        "tag": "유심"
      },
      {
        "ko": "이 eSIM 쓸 수 있어요?",
        "vi": "eSIM này dùng được không?",
        "tag": "eSIM"
      },
      {
        "ko": "데이터 충전할게요",
        "vi": "Tôi muốn nạp thêm data",
        "tag": "데이터"
      },
      {
        "ko": "잔액 충전해 주세요",
        "vi": "Nạp tiền điện thoại giúp tôi nha",
        "tag": "충전"
      },
      {
        "ko": "와이파이 비밀번호 알려 주세요",
        "vi": "Cho tôi xin mật khẩu wifi nha",
        "tag": "와이파이"
      },
      {
        "ko": "통화가 잘 안 돼요",
        "vi": "Gọi điện nghe không rõ",
        "tag": "통화 품질"
      }
    ]
  },
  {
    "id": "time",
    "keys": [
      "may gio",
      "khi nao",
      "bao gio",
      "hom nay",
      "ngay mai",
      "mo cua",
      "dong cua",
      "thoi gian",
      "=gio",
      "=hen",
      "doi lai",
      "cho bao lau",
      "lat nua",
      "sang mai",
      "chieu nay",
      "toi nay",
      "bao lau",
      "몇 시",
      "언제",
      "오늘",
      "내일",
      "영업시간",
      "몇 시까지",
      "시간 바꿀",
      "기다려",
      "기다리",
      "예약 시간",
      "일주일",
      "모레",
      "오전",
      "오후",
      "언제까지"
    ],
    "chips": [
      {
        "ko": "지금 바로 가능해요?",
        "vi": "Bây giờ làm được không?",
        "tag": "시간"
      },
      {
        "ko": "내일 다시 올게요",
        "vi": "Mai tôi quay lại nha",
        "tag": "시간"
      },
      {
        "ko": "몇 시까지 해요?",
        "vi": "Mở đến mấy giờ vậy?",
        "tag": "영업시간"
      },
      {
        "ko": "예약 시간 바꿀 수 있어요?",
        "vi": "Tôi đổi giờ hẹn được không?",
        "tag": "예약변경"
      },
      {
        "ko": "얼마나 기다려야 해요?",
        "vi": "Phải chờ bao lâu vậy?",
        "tag": "기다림"
      },
      {
        "ko": "10분만 기다려 주세요",
        "vi": "Chờ tôi 10 phút nha",
        "tag": "기다림"
      }
    ]
  },
  {
    "id": "problem",
    "keys": [
      "khong duoc",
      "bi hu",
      "=hu",
      "hang hong",
      "hong roi",
      "bi loi",
      "bao loi",
      "goi nham",
      "lam sai",
      "=huy",
      "hoan tien",
      "khieu nai",
      "tiep nhan",
      "khong nhan duoc",
      "kiem tra lai",
      "that lac",
      "su co",
      "nguoi phu trach",
      "doi tra",
      "khong hai long",
      "고장",
      "취소",
      "환불",
      "오주문",
      "잘못",
      "문제",
      "다시 확인",
      "확인해 주",
      "사진 보여",
      "담당자",
      "불편",
      "안 돼요",
      "안돼요",
      "환불해",
      "교환해"
    ],
    "chips": [
      {
        "ko": "이거 고장 났어요",
        "vi": "Cái này bị hư rồi",
        "tag": "문제"
      },
      {
        "ko": "주문이 잘못됐어요",
        "vi": "Tôi bị gọi nhầm món rồi",
        "tag": "오주문"
      },
      {
        "ko": "취소하고 싶어요",
        "vi": "Tôi muốn hủy",
        "tag": "취소"
      },
      {
        "ko": "환불해 주세요",
        "vi": "Cho tôi hoàn tiền nha",
        "tag": "환불"
      },
      {
        "ko": "다시 확인해 주세요",
        "vi": "Kiểm tra lại giúp tôi nha",
        "tag": "확인"
      },
      {
        "ko": "담당자 바꿔 주세요",
        "vi": "Cho tôi gặp người phụ trách nha",
        "tag": "요청"
      }
    ]
  },
  {
    "id": "greet",
    "keys": [
      "cam on",
      "xin chao",
      "=chao",
      "xin loi",
      "khong co gi",
      "hen gap lai",
      "tam biet",
      "chuc mung",
      "chuc ngon",
      "tot bung",
      "nhiet tinh",
      "giup do",
      "cam phien",
      "xin phep",
      "chao ban",
      "chao anh",
      "chao chi",
      "=dep",
      "감사",
      "고맙",
      "안녕",
      "죄송",
      "미안",
      "천만에요",
      "환영",
      "잘 부탁",
      "또 뵙",
      "친절",
      "사과",
      "고생하"
    ],
    "chips": [
      {
        "ko": "천만에요",
        "vi": "Không có gì đâu",
        "tag": "인사"
      },
      {
        "ko": "정말 감사합니다",
        "vi": "Cảm ơn anh nhiều nha",
        "tag": "감사"
      },
      {
        "ko": "죄송합니다",
        "vi": "Xin lỗi anh nha",
        "tag": "사과"
      },
      {
        "ko": "친절하게 도와주셔서 감사합니다",
        "vi": "Cảm ơn anh đã giúp đỡ nhiệt tình",
        "tag": "감사"
      },
      {
        "ko": "다음에 또 뵙겠습니다",
        "vi": "Hẹn gặp lại lần sau nha",
        "tag": "작별"
      },
      {
        "ko": "잘 부탁드립니다",
        "vi": "Mong anh giúp đỡ nha",
        "tag": "인사"
      }
    ]
  },
  {
    "id": "smalltalk",
    "keys": [
      "thoi tiet",
      "troi dep",
      "troi nong",
      "troi mua",
      "chup hinh",
      "chup anh",
      "=hinh",
      "=que",
      "den tu",
      "han quoc",
      "nguoi han",
      "tot bung",
      "de thuong",
      "vui qua",
      "=dep",
      "xinh qua",
      "사진",
      "날씨",
      "고향",
      "한국에서",
      "한국 사람",
      "칭찬",
      "예뻐",
      "멋있",
      "친절하시",
      "반가워",
      "취미",
      "나이",
      "어디 출신"
    ],
    "chips": [
      {
        "ko": "사진 찍어도 돼요?",
        "vi": "Tôi chụp hình được không?",
        "tag": "사진"
      },
      {
        "ko": "같이 사진 찍어요",
        "vi": "Mình chụp chung một tấm nha",
        "tag": "사진"
      },
      {
        "ko": "날씨 좋네요",
        "vi": "Trời đẹp quá ha",
        "tag": "날씨"
      },
      {
        "ko": "정말 친절하시네요",
        "vi": "Anh tốt bụng quá",
        "tag": "칭찬"
      },
      {
        "ko": "저는 한국에서 왔어요",
        "vi": "Tôi đến từ Hàn Quốc",
        "tag": "소개"
      },
      {
        "ko": "고향이 어디예요?",
        "vi": "Quê anh ở đâu vậy?",
        "tag": "고향"
      }
    ]
  }
];
var GENERIC_CHIPS = [
  {
    "ko": "네, 알겠어요",
    "vi": "Vâng, tôi hiểu rồi",
    "tag": "대답"
  },
  {
    "ko": "잠시만요",
    "vi": "Chờ tôi một chút nha",
    "tag": "대답"
  },
  {
    "ko": "천천히 다시 말해 주세요",
    "vi": "Nói chậm lại giúp tôi nha",
    "tag": "대답"
  },
  {
    "ko": "화면에 적어 주세요",
    "vi": "Ghi ra màn hình giúp tôi nha",
    "tag": "대답"
  },
  {
    "ko": "이거 사진으로 보여 드릴게요",
    "vi": "Tôi cho anh xem hình nha",
    "tag": "대답"
  },
  {
    "ko": "괜찮아요, 고맙습니다",
    "vi": "Không sao đâu, cảm ơn nha",
    "tag": "대답"
  },
  {
    "ko": "다시 한 번 확인해 주세요",
    "vi": "Kiểm tra lại giúp tôi nha",
    "tag": "대답"
  },
  {
    "ko": "죄송해요, 잘 못 들었어요",
    "vi": "Xin lỗi, tôi nghe không rõ",
    "tag": "대답"
  }
];
function normSuggest(s) {
  var x = stripTones(s || "");
  x = x.replace(/[âă]/g, "a").replace(/ê/g, "e").replace(/ô/g, "o").replace(/ơ/g, "o").replace(/ư/g, "u").replace(/đ/g, "d");
  x = x.replace(/[^0-9a-z가-힣]+/g, " ");
  return x.replace(/\\s+/g, " ").replace(/^\\s+|\\s+$/g, "");
}
function suggestionKeyHit(hay, key) {
  var k = String(key || "");
  var exact = false;
  if (k.charAt(0) === "=") { exact = true; k = k.slice(1); }
  if (!k) return false;
  if (/[가-힣]/.test(k)) return hay.indexOf(k) >= 0;
  var kn = normSuggest(k);
  if (!kn) return false;
  return exact ? (hay.indexOf(" " + kn + " ") >= 0) : (hay.indexOf(" " + kn) >= 0);
}
function buildSuggestionsClient(sourceText, translation) {
  var hay = " " + normSuggest((sourceText || "") + " " + (translation || "")) + " ";
  var scored = [];
  for (var i = 0; i < SUGGESTION_RULES.length; i++) {
    var rule = SUGGESTION_RULES[i];
    var score = 0;
    for (var j = 0; j < rule.keys.length; j++) {
      if (suggestionKeyHit(hay, rule.keys[j])) score++;
    }
    if (score > 0) scored.push({ rule: rule, score: score, order: i });
  }
  scored.sort(function (a, b) { return (b.score - a.score) || (a.order - b.order); });
  var MAX_SUGGESTIONS = 4;
  var picked = [];
  var seen = {};
  function takeFrom(rule, limit) {
    var added = 0;
    for (var c = 0; c < rule.chips.length && added < limit && picked.length < MAX_SUGGESTIONS; c++) {
      var chip = rule.chips[c];
      if (!seen[chip.ko]) { picked.push(chip); seen[chip.ko] = true; added++; }
    }
  }
  if (scored.length === 1) {
    takeFrom(scored[0].rule, 3);
  } else {
    for (var s = 0; s < scored.length && picked.length < MAX_SUGGESTIONS; s++) takeFrom(scored[s].rule, 2);
  }
  for (var g = 0; g < GENERIC_CHIPS.length && picked.length < MAX_SUGGESTIONS; g++) {
    var gc = GENERIC_CHIPS[g];
    if (!seen[gc.ko]) { picked.push(gc); seen[gc.ko] = true; }
  }
  return picked.slice(0, MAX_SUGGESTIONS);
}



/* ── 클라이언트: 베트남 지역명 보호/치환 (서버 engine.js와 같은 규칙) ── */
var PLACE_KO_PRE_SKIP = { "후에": true, "훼": true, "빈 통": true };
function altTokensClient(v) {
  return String(v == null ? "" : v).split(",").map(function (x) { return x.replace(/^\\s+|\\s+$/g, ""); }).filter(function (x) { return !!x; });
}
function isPlaceEntryClient(g) { return !!g && g.cat === "지역명"; }
function koMainOfClient(g) { return String(g.ko || "").split("(")[0].replace(/^\\s+|\\s+$/g, ""); }
function asciiFoldClient(s) {
  var x = stripTones(s || "");
  var out = "";
  for (var i = 0; i < x.length; i++) {
    var ch = x.charAt(i);
    if (ch === "ư") out += "u";
    else if (ch === "ơ") out += "o";
    else if (ch === "ă" || ch === "â") out += "a";
    else if (ch === "ê") out += "e";
    else if (ch === "ô") out += "o";
    else if (ch === "đ") out += "d";
    else out += ch;
  }
  return out.toLowerCase();
}
/* 한국어 지명 변형(락쟈·푸꾸엉 등) → 표준 베트남어 지명, 베트남어 지명 → 자리표시자(__PLACE0__)로 지켜 두기 */
function placeNamePrepClient(text, src, dst, glossary) {
  var res = { text: String(text == null ? "" : text), tokens: [], used: [], corrections: [] };
  if (!res.text || !glossary || !glossary.length) return res;
  var i, g, vs, v, variant, j, k;
  if (src === "ko" && dst === "vi") {
    var cands = [];
    for (i = 0; i < glossary.length; i++) {
      g = glossary[i];
      if (!isPlaceEntryClient(g) || !allowsDir(g, "ko") || !g.vi) continue;
      vs = [koMainOfClient(g)].concat(altTokensClient(g.koAlt));
      for (v = 0; v < vs.length; v++) {
        variant = vs[v];
        if (!variant || variant.length < 2 || PLACE_KO_PRE_SKIP[variant]) continue;
        cands.push({ variant: variant, to: g.vi, entry: g });
      }
    }
    cands.sort(function (a, b) { return b.variant.length - a.variant.length; });
    var out = res.text;
    for (i = 0; i < cands.length; i++) {
      var cd = cands[i];
      if (out.indexOf(cd.variant) >= 0) {
        out = out.split(cd.variant).join(cd.to);
        res.corrections.push({ from: cd.variant, to: cd.to, id: cd.entry.id });
        res.used.push({ term: cd.variant, prefer: cd.to });
      }
    }
    res.text = out;
  } else if (src === "vi" && dst === "ko") {
    var nt = asciiFoldClient(res.text);
    var taken = {};
    var ms = [];
    var vc = [];
    for (i = 0; i < glossary.length; i++) {
      g = glossary[i];
      if (!isPlaceEntryClient(g) || !allowsDir(g, "vi") || !g.ko) continue;
      var to = koMainOfClient(g) || g.ko;
      vs = [String(g.vi || "").replace(/^\\s+|\\s+$/g, "")].concat(altTokensClient(g.viAlt));
      for (v = 0; v < vs.length; v++) {
        var raw = vs[v];
        var nv = asciiFoldClient(raw).replace(/^\\s+|\\s+$/g, "");
        if (nv.length >= 2) vc.push({ nv: nv, to: to, raw: raw, entry: g });
      }
    }
    vc.sort(function (a, b) { return b.nv.length - a.nv.length; });
    for (i = 0; i < vc.length; i++) {
      var cand = vc[i];
      var from = 0;
      while (from <= nt.length - cand.nv.length) {
        var idx = nt.indexOf(cand.nv, from);
        if (idx < 0) break;
        var end = idx + cand.nv.length;
        var before = idx > 0 ? nt.charAt(idx - 1) : "";
        var after = end < nt.length ? nt.charAt(end) : "";
        var okB = !before || !/[a-z0-9]/.test(before) && before !== "_";
        var okA = !after || !/[a-z0-9]/.test(after) && after !== "_";
        var ov = false;
        for (k = idx; k < end; k++) { if (taken[k]) { ov = true; break; } }
        if (okB && okA && !ov) {
          for (k = idx; k < end; k++) taken[k] = true;
          ms.push({ start: idx, end: end, to: cand.to, raw: res.text.slice(idx, end), entry: cand.entry });
        }
        from = idx + 1;
      }
    }
    ms.sort(function (a, b) { return a.start - b.start; });
    if (ms.length) {
      var out2 = "";
      var pos = 0;
      for (i = 0; i < ms.length; i++) {
        var mt = ms[i];
        out2 += res.text.slice(pos, mt.start);
        var tok = "__PLACE" + i + "__";
        out2 += tok;
        res.tokens.push({ token: tok, to: mt.to });
        res.corrections.push({ from: mt.raw, to: mt.to, id: mt.entry.id });
        res.used.push({ term: mt.raw, prefer: mt.to });
        pos = mt.end;
      }
      out2 += res.text.slice(pos);
      res.text = out2;
    }
  }
  return res;
}
function placeNameRestoreClient(text, tokens) {
  var out = String(text == null ? "" : text);
  if (!tokens || !tokens.length) return out;
  for (var i = 0; i < tokens.length; i++) {
    var t = tokens[i];
    if (!t || !t.token) continue;
    out = out.split(t.token).join(t.to);
    out = out.split(t.token.toLowerCase()).join(t.to);
    out = out.split(t.token.toUpperCase()).join(t.to);
  }
  return out;
}

/* ── 클라이언트: 오프라인(용어집) 번역 — 서버에 닿지 않을 때 ── */
function offlineTranslateClient(text, dir, glossary) {
  var src = dir.src;
  var dst = dir.dst;
  var list = (glossary || []).filter(function (g) { return g && !g.deleted && (g.ko || g.vi); });
  var n = normMatch(text);
  var nl = n.replace(/ /g, "");
  var sortedPrio = list.slice().sort(function (a, b) { return (a.prio || 2) - (b.prio || 2); });
  var hit = null;
  var hitTerm = "";
  if (n) {
    for (var i = 0; i < sortedPrio.length; i++) {
      var g = sortedPrio[i];
      if (!allowsDir(g, src)) continue;
      var a = src === "ko" ? g.ko : g.vi;
      var b = src === "ko" ? g.vi : g.ko;
      if (!a || !b) continue;
      if (normMatch(a) === n) { hit = g; hitTerm = a; break; }
      var alts = src === "ko" ? altTokensClient(g.koAlt) : altTokensClient(g.viAlt);
      for (var al = 0; al < alts.length; al++) {
        var an = normMatch(alts[al]);
        if (an && (an === n || an.replace(/ /g, "") === nl)) { hit = g; hitTerm = alts[al]; break; }
      }
      if (hit) break;
    }
  }
  var trans = text;
  var engine = "offline";
  var note = "";
  var used = [];
  var corrections = [];
  if (hit) {
    trans = src === "ko" ? hit.vi : hit.ko;
    engine = "glossary";
  } else {
    var prep = placeNamePrepClient(text, src, dst, list);
    var out = prep.text;
    used = prep.used.slice();
    corrections = prep.corrections.slice();
    if (src === "ko") {
      var koList = sortedPrio.filter(function (x) { return allowsDir(x, "ko") && COMBO_SKIP_IDS.indexOf(x.id) < 0; })
        .sort(function (p, q) { return (q.ko || "").length - (p.ko || "").length; });
      for (var k = 0; k < koList.length; k++) {
        var e = koList[k];
        var koTerm = String(e.ko || "").split("(")[0].replace(/^\\s+|\\s+$/g, "");
        if (koTerm.length >= 2 && e.vi && out.indexOf(koTerm) >= 0) {
          out = out.split(koTerm).join(e.vi);
          used.push({ term: koTerm, prefer: e.vi });
        }
      }
    } else {
      var viList = sortedPrio.filter(function (x) { return allowsDir(x, "vi") && COMBO_SKIP_IDS.indexOf(x.id) < 0; })
        .sort(function (p, q) { return (q.vi || "").length - (p.vi || "").length; });
      for (var v = 0; v < viList.length; v++) {
        var ev = viList[v];
        var phrase = String(ev.vi || "").replace(/^\\s+|\\s+$/g, "");
        if (phrase.length >= 2 && ev.ko && out.toLowerCase().indexOf(phrase.toLowerCase()) >= 0) {
          out = out.split(phrase).join(ev.ko);
          used.push({ term: phrase, prefer: ev.ko });
        }
      }
    }
    out = placeNameRestoreClient(out, prep.tokens);
    if (used.length && out.replace(/^\\s+|\\s+$/g, "") !== String(text).replace(/^\\s+|\\s+$/g, "")) {
      trans = out;
      note = "오프라인 용어집 조합 결과예요. 문장 다듬기는 온라인 연결 후 재번역해 주세요.";
    } else {
      trans = text;
      used = [];
      corrections = [];
      note = "번역 서버에 연결하지 못했고 용어집에서 일치하는 표현을 찾지 못해 원문을 그대로 표시합니다.";
    }
  }
  var reading = "";
  var readingOf = "";
  if (dst === "vi") { reading = vietToHangul(trans); readingOf = "translation"; }
  else if (src === "vi") { reading = vietToHangul(text); readingOf = "source"; }
  var hints = hit
    ? [{ term: hitTerm || (src === "ko" ? hit.ko : hit.vi), prefer: src === "ko" ? hit.vi : hit.ko, note: hit.note || "", id: hit.id }]
    : used.slice(0, 4).map(function (u) { return { term: u.term, prefer: u.prefer, note: "", id: "" }; });
  return {
    ok: true,
    src_lang: src,
    dst_lang: dst,
    source_text: text,
    translation: trans,
    engine: engine,
    engine_label: ENGINE_LABEL[engine],
    note: note,
    reading: reading,
    reading_of: readingOf,
    hints: hints,
    corrections: corrections,
    suggestions: buildSuggestionsClient(text, trans),
    translated: engine === "glossary",
    apply_as: "replace",
    suggestion: null
  };
}

/* ── URL · 방 · 언어 ── */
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

var savedSrc = lsGet("dual-talk:src");
var savedDst = lsGet("dual-talk:dst");
var src = langExists(params.get("src")) ? params.get("src") : (langExists(savedSrc) ? savedSrc : (role === "guest" ? "vi" : "ko"));
var dst = langExists(params.get("dst")) ? params.get("dst") : (langExists(savedDst) ? savedDst : (role === "guest" ? "ko" : "vi"));
if (src === dst) dst = src === "ko" ? "vi" : "ko";

var uiLang = (role === "guest" || src === "vi") ? "vi" : "ko";
if (params.get("ui") === "ko" || params.get("ui") === "vi") uiLang = params.get("ui");
var T = Object.assign({}, I18N.ko, I18N[uiLang] || {});

var viewParam = params.get("view");
var startView = (viewParam === "solo" || viewParam === "room" || viewParam === "glossary") ? viewParam
  : ((params.get("room") || role === "guest") ? "room" : "solo");

var myId = null;
try {
  myId = lsGet("dual-talk:sid");
  if (!myId) {
    myId = "u" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    lsSet("dual-talk:sid", myId);
  }
} catch (e) {
  myId = "u" + Math.random().toString(36).slice(2, 10);
}

function savedMode() {
  var m = lsGet("dual-talk:mode");
  return (m === "ko2vi" || m === "vi2ko") ? m : "auto";
}
function savedMicLang() {
  var m = lsGet("dual-talk:micLang");
  if (m === "ko" || m === "vi") return m;
  return src === "vi" ? "vi" : "ko";
}

var state = {
  view: startView,
  mode: savedMode(),
  micLang: savedMicLang(),
  continueListen: lsGet("dual-talk:cont") === "1",
  autoSpeak: lsGet("dual-talk:auto") === "1",
  showPron: lsGet("dual-talk:showPron") !== "0",
  cancelPrev: lsGet("dual-talk:cancelPrev") !== "0",
  soloMsgs: [],
  roomMsgs: [],
  seen: {},
  lastId: 0,
  sending: false,
  translating: false,
  editingKey: null,
  retransKey: null,
  speakingKey: null,
  bigKey: null,
  bigRotated: false,
  ttsBusy: false,
  ttsPausedMic: false,
  wantListen: false,
  listening: false,
  restartTimer: null,
  glOverrides: {},
  glIndex: [],
  glSearch: "",
  glCat: "전체",
  glSub: "glossary",
  favs: [],
  favSearch: "",
  favSpeakBtns: {},
  confirmDelGl: null,
  confirmResetGl: false,
  glEditor: null,
  importState: null,
  speechFinalChunks: [],
  speechInterim: "",
  speechInterimIdx: [],
  speechConsumedIdx: {},
  speechTimer: null,
  speechSessionSeq: 0,
  speechNoSpeechCount: 0,
  speechSilenceStart: 0,
  speechLastChunkText: "",
  speechLastChunkAt: 0,
  speechStartedAt: 0,
  speechFastEnds: 0
};
if (state.mode === "ko2vi") state.micLang = "ko";
if (state.mode === "vi2ko") state.micLang = "vi";

/* ── DOM 도우미 ── */
function el(id) { return document.getElementById(id); }
function mk(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = String(text);
  return e;
}
function mkBtn(label, cls, onClick) {
  var b = mk("button", cls, label);
  b.type = "button";
  if (onClick) b.addEventListener("click", onClick);
  return b;
}
var toastTimer = null;
function toast(msg) {
  var t = el("toast");
  if (!t) return;
  t.textContent = msg;
  t.className = "toast show";
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.className = "toast"; }, 2800);
}
function setStatus(text) {
  el("statusText").textContent = text || "";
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
function pad2(n) { return (n < 10 ? "0" : "") + n; }
function fmtDate(ts) {
  var d = new Date(ts || Date.now());
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}
function newId(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
function trimText(s) { return String(s == null ? "" : s).replace(/^\\s+|\\s+$/g, ""); }

var srcSelect = el("srcLang");
var dstSelect = el("dstLang");
var msgInput = el("msgInput");
var chatList = el("chatList");
var emptyState = el("emptyState");

/* ── 목록(최신이 맨 위) ── */
function currentList() { return state.view === "room" ? state.roomMsgs : state.soloMsgs; }
function listKey(m) { return (state.view === "room" ? "r" : "s") + m.id; }
function findMsgByKey(key) {
  var ks = String(key || "");
  if (ks.indexOf("fav:") === 0) {
    var fid = ks.slice(4);
    var favs = state.favs || [];
    for (var f = 0; f < favs.length; f++) if (favs[f].id === fid) return favs[f];
    return null;
  }
  var list = currentList();
  for (var i = 0; i < list.length; i++) if (listKey(list[i]) === ks) return list[i];
  return null;
}
function isMine(m) {
  if (state.view === "solo") return true;
  return m.senderId === myId;
}
function emptyText() { return state.view === "room" ? T.empty : T.emptySolo; }

/* ── 말풍선 렌더 ── */
function engineLabelOf(e) { return ENGINE_LABEL[e || "online"] || ENGINE_LABEL.offline; }

function buildEditForm(m, key) {
  var form = mk("div", "editform");
  form.appendChild(mk("label", null, T.orig + " · " + langName(m.srcLang)));
  var taSrc = document.createElement("textarea");
  taSrc.className = "edit-box";
  taSrc.rows = 2;
  taSrc.value = m.origText || "";
  form.appendChild(taSrc);
  form.appendChild(mk("label", null, T.trans + " · " + langName(m.dstLang)));
  var taTrans = document.createElement("textarea");
  taTrans.className = "edit-box";
  taTrans.rows = 2;
  taTrans.value = m.transText || "";
  form.appendChild(taTrans);
  var chkLabel = mk("label", "check");
  var chk = document.createElement("input");
  chk.type = "checkbox";
  chkLabel.appendChild(chk);
  chkLabel.appendChild(mk("span", null, T.addGlossary));
  form.appendChild(chkLabel);
  var act = mk("div", "bubble-actions");
  act.appendChild(mkBtn(T.save, "act-btn", function () { saveEdit(key, taSrc.value, taTrans.value, !!chk.checked); }));
  act.appendChild(mkBtn(T.cancel, "act-btn", function () { state.editingKey = null; renderAll({ keepScroll: true }); }));
  form.appendChild(act);
  return form;
}

function buildRow(m) {
  var key = listKey(m);
  var mine = isMine(m);
  var row = mk("div", "msg-row " + (mine ? "mine" : "other"));
  row.setAttribute("data-key", key);

  var meta = mk("div", "msg-meta");
  meta.appendChild(mk("span", null, langName(m.srcLang) + " → " + langName(m.dstLang)));
  meta.appendChild(mk("span", "engine-tag" + (m.engine === "offline" ? " is-offline" : ""), engineLabelOf(m.engine)));
  if (m.editedSrc || m.editedTrans) meta.appendChild(mk("span", "badge", T.edited));
  if (m.fav) meta.appendChild(mk("span", "badge", "★"));
  meta.appendChild(mk("span", null, clockText(m.createdAt)));
  row.appendChild(meta);

  var bubble = mk("div", "bubble");
  if (state.editingKey === key) {
    bubble.appendChild(buildEditForm(m, key));
    row.appendChild(bubble);
    return row;
  }

  bubble.appendChild(mk("div", "b-label", T.orig + " · " + langName(m.srcLang)));
  bubble.appendChild(mk("p", "orig-text", m.origText || ""));
  bubble.appendChild(mk("div", "b-label", T.trans + " · " + langName(m.dstLang)));
  bubble.appendChild(mk("p", "trans-text", m.transText || m.origText || ""));

  if (state.showPron && m.reading) {
    var rd = mk("div", "reading");
    var roLabel = m.readingOf === "source" ? langName(m.srcLang) : langName(m.dstLang);
    rd.appendChild(mk("div", "b-label", T.readingLabel + " · " + roLabel));
    rd.appendChild(mk("div", null, m.reading));
    bubble.appendChild(rd);
  }
  if (m.srcLang !== m.dstLang && m.translated === false && m.engine !== "offline") {
    bubble.appendChild(mk("p", "warn-text", T.transFail));
  }
  var noteBits = [];
  if (m.hints && m.hints.length) {
    var hb = [];
    for (var hi = 0; hi < m.hints.length; hi++) hb.push(m.hints[hi].term + " → " + m.hints[hi].prefer);
    noteBits.push(T.hintPrefix + hb.join(", "));
  }
  if (m.corrections && m.corrections.length) {
    var cbits = [];
    for (var ci = 0; ci < m.corrections.length; ci++) cbits.push(m.corrections[ci].from + " → " + m.corrections[ci].to);
    noteBits.push(T.corrPrefix + cbits.join(", "));
  }
  if (m.note) noteBits.push(m.note);
  if (noteBits.length) bubble.appendChild(mk("div", "notes", noteBits.join(" · ")));

  if (m.suggestion && m.suggestion.text) {
    var sg = mk("div", "sugg");
    var sh = mk("div", "sugg-head");
    sh.appendChild(mk("span", "badge", T.suggBadge));
    sh.appendChild(mk("span", "quiet", T.suggKeep));
    sg.appendChild(sh);
    sg.appendChild(mk("div", "sugg-text", m.suggestion.text));
    if (state.showPron && m.suggestion.reading) {
      var srd = mk("div", "reading");
      srd.appendChild(mk("div", "b-label", T.readingLabel));
      srd.appendChild(mk("div", null, m.suggestion.reading));
      sg.appendChild(srd);
    }
    var sact = mk("div", "bubble-actions");
    sact.appendChild(mkBtn(T.apply, "act-btn", function () { applySuggestion(key); }));
    sact.appendChild(mkBtn(T.dismiss, "act-btn", function () { dismissSuggestion(key); }));
    sg.appendChild(sact);
    bubble.appendChild(sg);
  }

  var acts = mk("div", "bubble-actions");
  var speakBtn = mkBtn(state.speakingKey === key ? T.stop : T.speak, "act-btn", function () {
    speakText(key, m.transText || m.origText || "", m.dstLang);
  });
  acts.appendChild(speakBtn);
  state.speakBtns[key] = speakBtn;
  acts.appendChild(mkBtn(T.copyBubble, "act-btn", function () { copyBubble(key); }));
  acts.appendChild(mkBtn(T.edit, "act-btn", function () { state.editingKey = key; renderAll({ keepScroll: true }); }));
  acts.appendChild(mkBtn(state.retransKey === key ? T.retranslating : T.retranslate, "act-btn", function () { retranslate(key); }));
  acts.appendChild(mkBtn(T.big, "act-btn", function () { openBig(key); }));
  acts.appendChild(mkBtn(m.fav ? "★" : "☆", "act-btn" + (m.fav ? " fav-on" : ""), function () { toggleFav(key); }));
  bubble.appendChild(acts);

  bubble.addEventListener("click", function (ev) {
    var t = ev && ev.target;
    if (t && t.tagName && (t.tagName === "BUTTON" || (t.parentNode && t.parentNode.tagName === "BUTTON"))) return;
    openBig(key);
  });

  row.appendChild(bubble);
  return row;
}

function renderAll(opts) {
  opts = opts || {};
  var sc = el("chatList");
  var prevScroll = sc.scrollTop || 0;
  var prevHeight = sc.scrollHeight || 0;
  var old = sc.querySelectorAll(".msg-row");
  for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
  state.speakBtns = {};
  var list = currentList();
  var visible = state.view === "room" ? list : list;
  for (var j = 0; j < visible.length; j++) sc.appendChild(buildRow(visible[j]));
  var has = visible.length > 0;
  el("emptyState").style.display = has ? "none" : "";
  if (!has) el("emptyState").textContent = emptyText();
  renderSuggestions();
  updateSpeakLabels();
  if (opts.toTop) {
    sc.scrollTop = 0;
    el("jumpNew").hidden = true;
  } else if (opts.keepScroll) {
    if (prevScroll <= 40) {
      sc.scrollTop = 0;
      el("jumpNew").hidden = true;
    } else {
      var delta = (sc.scrollHeight || 0) - prevHeight;
      sc.scrollTop = prevScroll + (delta > 0 ? delta : 0);
      if (opts.hasNew) el("jumpNew").hidden = false;
    }
  }
}

function currentSuggestions() {
  var list = currentList();
  if (!list.length) return [];
  var latest = list[0];
  if (latest.suggestions && latest.suggestions.length) return latest.suggestions;
  return buildSuggestionsClient(latest.origText || "", latest.transText || "");
}

function renderSuggestions() {
  var wrap = el("suggestWrap");
  var box = el("replyChips");
  clearChildren(box);
  // 예전에 저장된 말풍선에 6개가 들어 있어도 화면에는 4개(2열×2줄)까지만 보여준다.
  var chips = state.view === "glossary" ? [] : currentSuggestions().slice(0, 4);
  if (!chips.length) {
    wrap.hidden = true;
    return;
  }
  for (var i = 0; i < chips.length; i++) {
    (function (c) {
      var b = mk("button", "chip", null);
      b.type = "button";
      var main = mk("span", "chip-main", uiLang === "vi" ? (c.vi || "") : (c.ko || ""));
      main.appendChild(mk("span", "chip-tag", c.tag || "답변"));
      b.appendChild(main);
      b.appendChild(mk("span", "chip-sub", uiLang === "vi" ? (c.ko || "") : (c.vi || "")));
      b.addEventListener("click", function () { useChip(c); });
      box.appendChild(b);
    })(chips[i]);
  }
  wrap.hidden = false;
}

function useChip(c) {
  var text = uiLang === "vi" ? (c.vi || "") : (c.ko || "");
  if (!text) return;
  el("msgInput").value = text;
  autoGrowInput();
  if (state.view === "solo") {
    if (state.mode === "vi2ko" && uiLang === "ko") setMode("auto", true);
    if (state.mode === "ko2vi" && uiLang === "vi") setMode("auto", true);
  }
  try { el("msgInput").focus(); } catch (e) {}
  toast(T.filled);
}

function autoGrowInput() {
  var ta = el("msgInput");
  ta.style.height = "auto";
  ta.style.height = Math.min(132, Math.max(56, ta.scrollHeight || 56)) + "px";
}

/* ── 크게 보여주기 ── */
function openBig(key) {
  var m = findMsgByKey(key);
  if (!m) return;
  state.bigKey = key;
  state.bigRotated = false;
  el("bigDir").textContent = langName(m.srcLang) + " → " + langName(m.dstLang);
  el("bigTrans").textContent = m.transText || m.origText || "";
  el("bigReading").textContent = (state.showPron && m.reading) ? (T.readingLabel + " · " + m.reading) : "";
  el("bigOrig").textContent = langName(m.srcLang) + ": " + (m.origText || "");
  el("bigStage").style.transform = "";
  el("bigRotate").setAttribute("aria-pressed", "false");
  el("bigModal").className = "modal open";
  updateSpeakLabels();
}
function closeBig() {
  if (state.bigKey && state.speakingKey === state.bigKey) stopSpeakInner();
  state.bigKey = null;
  state.bigRotated = false;
  el("bigStage").style.transform = "";
  el("bigModal").className = "modal";
  updateSpeakLabels();
}
function toggleBigRotate() {
  state.bigRotated = !state.bigRotated;
  el("bigStage").style.transform = state.bigRotated ? "rotate(180deg)" : "";
  el("bigRotate").setAttribute("aria-pressed", state.bigRotated ? "true" : "false");
}
function bigSpeak() {
  var m = state.bigKey ? findMsgByKey(state.bigKey) : null;
  if (!m) return;
  speakText(state.bigKey, m.transText || m.origText || "", m.dstLang);
}

/* ── 음성 읽기(TTS) — 단일 큐 · 에코 차단 ── */
var speechSupported = (typeof window !== "undefined") && ("speechSynthesis" in window) && (typeof SpeechSynthesisUtterance !== "undefined");
var activeUtter = null;

function updateSpeakLabels() {
  var map = state.speakBtns || {};
  for (var k in map) {
    if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
    var b = map[k];
    if (!b) continue;
    b.textContent = (state.speakingKey === k) ? T.stop : T.speak;
  }
  var fmap = state.favSpeakBtns || {};
  for (var fk in fmap) {
    if (!Object.prototype.hasOwnProperty.call(fmap, fk)) continue;
    var fb = fmap[fk];
    if (!fb) continue;
    fb.textContent = (state.speakingKey === fk) ? T.stop : T.speak;
  }
  var bs = el("bigSpeak");
  if (bs) bs.textContent = (state.bigKey && state.speakingKey === state.bigKey) ? T.stop : T.speak;
}

function finishUtter(u) {
  if (activeUtter && u && activeUtter !== u) return;
  activeUtter = null;
  state.ttsBusy = false;
  state.speakingKey = null;
  updateSpeakLabels();
  resumeMicAfterTts();
}

function stopSpeakInner() {
  state.speakingKey = null;
  activeUtter = null;
  state.ttsBusy = false;
  if (speechSupported) { try { window.speechSynthesis.cancel(); } catch (e) {} }
  updateSpeakLabels();
  resumeMicAfterTts();
}

function speakText(key, text, langCode) {
  if (!text) return;
  if (!speechSupported) { toast(T.speakUnsupported); return; }
  if (state.speakingKey === key) { stopSpeakInner(); toast(T.stopped); return; }
  if (state.cancelPrev) stopSpeakInner();
  try {
    var u = new SpeechSynthesisUtterance(text);
    var tag = TTS_LANG[langCode] || langCode || "ko-KR";
    u.lang = tag;
    var voices = (window.speechSynthesis.getVoices && window.speechSynthesis.getVoices()) || [];
    for (var i = 0; i < voices.length; i++) {
      var v = voices[i];
      if (v && v.lang && v.lang.toLowerCase().indexOf(tag.slice(0, 2).toLowerCase()) === 0) { u.voice = v; break; }
    }
    u.rate = tag.indexOf("vi") === 0 ? 0.92 : 1.0;
    u.onstart = function () {
      state.ttsBusy = true;
      state.speakingKey = key;
      activeUtter = u;
      pauseMicForTts();
      updateSpeakLabels();
    };
    u.onend = function () { finishUtter(u); };
    u.onerror = function (ev) {
      var code = ev && ev.error ? String(ev.error) : "";
      finishUtter(u);
      if (code !== "canceled" && code !== "interrupted") toast(T.ttsFail);
    };
    state.speakingKey = key;
    activeUtter = u;
    window.speechSynthesis.speak(u);
    updateSpeakLabels();
  } catch (e) {
    toast(T.ttsFail);
  }
}

function pauseMicForTts() {
  if (state.wantListen || state.listening) {
    state.ttsPausedMic = true;
    if (state.restartTimer) { clearTimeout(state.restartTimer); state.restartTimer = null; }
    clearSpeechTimer(); // 읽어 주는 동안엔 침묵 타이머를 멈춘다(에코 방지)
    clearInterim();
    if (rec) { try { rec.abort(); } catch (e) {} }
    state.listening = false;
    updateMicUiQuiet();
    setStatus(T.ttsPlaying);
  }
}

function resumeMicAfterTts() {
  if (state.ttsPausedMic && state.wantListen) {
    state.ttsPausedMic = false;
    if (state.restartTimer) clearTimeout(state.restartTimer);
    state.restartTimer = setTimeout(function () {
      state.restartTimer = null;
      if (state.wantListen && !state.ttsBusy && !state.listening) {
        setStatus(T.listening);
        openRec();
        if (speechPendingText()) { refreshSpeechInterim(); scheduleSpeechFlush(); }
      }
    }, 400);
  } else {
    state.ttsPausedMic = false;
  }
}

/* ── 실시간 마이크 듣기 (Web Speech API) ── */
var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
var rec = null;

// Android Chrome Web Speech API 대응: 확정 조각을 모았다가 침묵이 지속되면 한 문장으로 보낸다
var SPEECH_SILENCE_SINGLE_MS = 2200;   // 단일 턴: 마지막 말 뒤 이만큼 조용하면 전송
var SPEECH_SILENCE_CONTINUE_MS = 1800; // 계속 듣기: 문장 하나마다 이만큼 조용하면 전송
var SPEECH_DUP_WINDOW_MS = 1200;       // 재시작 직후·연속 중복 방출된 같은 조각을 버리는 간격
var SPEECH_EMPTY_SILENCE_MS = 11000;   // 아무 말도 없이 이만큼 지나면 단일 턴을 조용히 끈다
var SPEECH_NO_SPEECH_LIMIT = 2;        // 버퍼가 빈 채 no-speech가 이만큼 이어지면 단일 턴 종료
var SPEECH_RESTART_DELAY_MS = 400;     // 조기 onend 뒤 재시작 간격
var SPEECH_FAST_END_MS = 800;          // 시작 직후 곧바로 끝나는 비정상 종료 기준
var SPEECH_MAX_FAST_ENDS = 5;          // 비정상 종료가 연달아 이만큼 나면 무한 재시작을 멈춘다

function currentMicLang() {
  if (state.view === "room") return src === "vi" ? "vi" : (src === "ko" ? "ko" : src);
  return state.micLang === "vi" ? "vi" : "ko";
}
function micTag() {
  var l = currentMicLang();
  return TTS_LANG[l] || "ko-KR";
}

function showInterim(text) {
  el("interimBar").hidden = false;
  el("interimText").textContent = T.interimPrefix + text;
}
function clearInterim() {
  el("interimBar").hidden = true;
  el("interimText").textContent = "";
}

function updateMicUiQuiet() {
  var on = !!state.wantListen;
  el("micBtn").className = "big-mic" + (on ? " listening" : "");
  el("micBtn").setAttribute("aria-pressed", on ? "true" : "false");
  el("micBtnText").textContent = on ? T.micListening : T.micIdle;
}
function updateMicUi() {
  updateMicUiQuiet();
  var cb = el("listenContBtn");
  cb.className = "toggle-btn" + (state.continueListen ? " on" : "");
  cb.setAttribute("aria-pressed", state.continueListen ? "true" : "false");
  cb.textContent = state.continueListen ? T.listenContOn : T.listenContOff;
  if (state.wantListen) setStatus(T.listening);
}

/* ── 문장 누적 버퍼 + 침묵 디바운스 ── */
function speechSilenceMs() {
  return state.continueListen ? SPEECH_SILENCE_CONTINUE_MS : SPEECH_SILENCE_SINGLE_MS;
}
// 비교용 정규화: 공백 연속 축소 + 앞뒤 공백 제거 + 문장 끝 마침표/쉼표 무시
function normSpeechChunk(s) {
  var t = trimText(s).replace(/\\s+/g, " ");
  t = t.replace(/[\\s.,!?;:。、，！？…]+$/g, "");
  return trimText(t);
}
function stripSpeechSpaces(s) {
  return String(s == null ? "" : s).replace(/\\s+/g, "");
}
/* 누적 음성 인식 조각 병합
   Android Chrome은 continuous:true에서 지금까지 말한 전체를 점점 길게 results[i] isFinal로 연달아 보낸다.
   ("땀을" → "땀을 많이" → "땀을 많이 흘려서" → …) 그래서 new가 직전 조각·현재 합본의 누적 확장이면
   뒤에 이어 붙이지 않고 최신 조각으로 교체하고, 완전 일치·축약(후퇴) 중복이면 버린다.
   바뀜이 없으면 받은 chunks 배열을 그대로, 바뀌면 새 배열을 돌려준다. */
function mergeSpeechChunk(chunks, next) {
  var list = Array.isArray(chunks) ? chunks : [];
  var nextRaw = trimText(next).replace(/\\s+/g, " ");
  var normNext = normSpeechChunk(nextRaw);
  if (!normNext) return list;
  if (!list.length) return [nextRaw];

  var prev = list[list.length - 1];
  var joined = list.join(" ");
  var normPrev = normSpeechChunk(prev);
  var normJoined = normSpeechChunk(joined);

  // 1) 완전 일치 → 건너뛰기
  if (normNext === normJoined || normNext === normPrev) return list;

  // 2) 누적 확장(Android Chrome 핵심 버그): new가 현재 합본으로 시작하면 전체를 [new]로, 직전 조각으로 시작하면 마지막만 [new]로 교체
  if (normNext.length > normJoined.length && normNext.indexOf(normJoined) === 0) return [nextRaw];
  if (normNext.length > normPrev.length && normNext.indexOf(normPrev) === 0) {
    var replaced = list.slice();
    replaced[replaced.length - 1] = nextRaw;
    return replaced;
  }

  // 3) 축약·후퇴 중복: 현재 합본/직전 조각이 new로 시작 → 이미 받은 내용
  if (normJoined.length >= normNext.length && normJoined.indexOf(normNext) === 0) return list;
  if (normPrev.length >= normNext.length && normPrev.indexOf(normNext) === 0) return list;

  // 4) 공백 무시 접두사 누적("양치하고" vs "양치 하고" 같은 띄어쓰기 차이 방어)
  var stripNext = stripSpeechSpaces(normNext);
  var stripPrev = stripSpeechSpaces(normPrev);
  var stripJoined = stripSpeechSpaces(normJoined);
  if (stripNext.length > stripJoined.length && stripNext.indexOf(stripJoined) === 0) return [nextRaw];
  if (stripNext.length > stripPrev.length && stripNext.indexOf(stripPrev) === 0) {
    var replacedSp = list.slice();
    replacedSp[replacedSp.length - 1] = nextRaw;
    return replacedSp;
  }
  if (stripJoined.indexOf(stripNext) === 0 || stripPrev.indexOf(stripNext) === 0) return list;

  // 5) 단어 겹침(overlap) 병합: 직전 말 꼬리와 새 조각 머리가 겹치면 겹친 부분을 빼고 이어 붙인다
  var prevTokens = normJoined.split(" ");
  var nextTokens = normNext.split(" ");
  var rawNextTokens = nextRaw.split(" ");
  if (nextTokens.length <= prevTokens.length) {
    var isSuffix = true;
    for (var q = 0; q < nextTokens.length; q++) {
      if (prevTokens[prevTokens.length - nextTokens.length + q] !== nextTokens[q]) { isSuffix = false; break; }
    }
    if (isSuffix) return list; // 이미 말한 꼬리 부분을 되풀이한 축약 중복
  }
  var maxOverlap = Math.min(prevTokens.length, nextTokens.length - 1);
  var overlap = 0;
  for (var k = maxOverlap; k >= 1; k--) {
    var match = true;
    for (var w = 0; w < k; w++) {
      if (prevTokens[prevTokens.length - k + w] !== nextTokens[w]) { match = false; break; }
    }
    if (match) { overlap = k; break; }
  }
  if (overlap >= 2 || (overlap === 1 && nextTokens[0].length >= 4)) {
    var rest = rawNextTokens.slice(overlap).join(" ");
    if (!trimText(rest)) return list;
    var appended = list.slice();
    appended.push(rest);
    return appended;
  }

  // 6) 전혀 다른 새 조각 → 뒤에 이어 붙이기
  var out = list.slice();
  out.push(nextRaw);
  return out;
}
function speechPendingChunks() {
  var chunks = state.speechFinalChunks;
  var inter = trimText(state.speechInterim);
  if (inter) chunks = mergeSpeechChunk(chunks, inter); // interim이 final을 품은 누적 문자열이어도 중복 없이
  return chunks;
}
function speechPendingText() {
  return trimText(speechPendingChunks().join(" "));
}
function clearSpeechTimer() {
  if (state.speechTimer !== null && state.speechTimer !== undefined) {
    try { clearTimeout(state.speechTimer); } catch (e) {}
    state.speechTimer = null;
  }
}
function refreshSpeechInterim() {
  var pending = speechPendingText();
  if (pending) showInterim(pending);
  else clearInterim();
}
function markSpeechInterimConsumed() {
  for (var i = 0; i < state.speechInterimIdx.length; i++) state.speechConsumedIdx[state.speechInterimIdx[i]] = 1;
  state.speechInterimIdx = [];
}
function takePendingSpeech() {
  var text = speechPendingText();
  if (trimText(state.speechInterim)) markSpeechInterimConsumed();
  state.speechFinalChunks = [];
  state.speechInterim = "";
  state.speechInterimIdx = [];
  return text;
}
function sendMicText(text) {
  text = trimText(text);
  if (!text) return false;
  if (state.view === "room") roomSend(text);
  else soloTranslate(text, { fromMic: true });
  return true;
}
function scheduleSpeechFlush() {
  clearSpeechTimer();
  state.speechTimer = setTimeout(function () {
    state.speechTimer = null;
    flushSpeechBuffer();
  }, speechSilenceMs());
}
function flushSpeechBuffer() {
  clearSpeechTimer();
  var text = takePendingSpeech();
  clearInterim();
  state.speechNoSpeechCount = 0;
  state.speechSilenceStart = Date.now();
  if (!text) return false;
  if (!state.continueListen) {
    // 단일 턴: 한 문장을 보낸 뒤 마이크를 끈다
    state.wantListen = false;
    state.listening = false;
    state.ttsPausedMic = false;
    if (state.restartTimer) { clearTimeout(state.restartTimer); state.restartTimer = null; }
    state.speechSessionSeq++;
    if (rec) { try { rec.stop(); } catch (e) {} }
    updateMicUi();
  }
  return sendMicText(text);
}

function toggleContinue() {
  state.continueListen = !state.continueListen;
  lsSet("dual-talk:cont", state.continueListen ? "1" : "0");
  updateMicUi();
  toast(state.continueListen ? T.listenContOn : T.listenContOff);
  // 듣는 중에 바꾸면 남아 있는 버퍼의 침묵 대기 시간을 새 모드에 맞춘다
  if (state.wantListen && state.speechTimer !== null && speechPendingText()) scheduleSpeechFlush();
  if (state.continueListen && state.wantListen && !state.listening && !state.ttsBusy) openRec();
}

function openRec() {
  if (!SpeechRec || !state.wantListen || state.ttsBusy) return;
  try {
    rec = new SpeechRec();
    rec.lang = micTag();
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = true;
    // 세션이 끊겨도 남은 중간 인식은 버퍼로 옮겨 두고 계속한다(누적 조각이면 중복 없이 병합)
    if (trimText(state.speechInterim)) state.speechFinalChunks = mergeSpeechChunk(state.speechFinalChunks, trimText(state.speechInterim));
    state.speechInterim = "";
    state.speechInterimIdx = [];
    state.speechConsumedIdx = {};
    var sessionId = ++state.speechSessionSeq;
    rec.onstart = function () {
      if (sessionId !== state.speechSessionSeq) return;
      state.listening = true;
      state.speechStartedAt = Date.now();
      updateMicUi();
    };
    rec.onresult = function (ev) { if (sessionId !== state.speechSessionSeq) return; onSpeechResult(ev); };
    rec.onerror = function (ev) { if (sessionId !== state.speechSessionSeq) return; onSpeechError(ev); };
    rec.onend = function () { if (sessionId !== state.speechSessionSeq) return; onSpeechEnd(); };
    rec.start();
  } catch (e) {
    clearSpeechTimer();
    state.wantListen = false;
    state.listening = false;
    updateMicUi();
    setStatus(T.micError);
  }
}

function startMic() {
  if (!SpeechRec) {
    setStatus(T.micUnsupported);
    toast(T.micUnsupported);
    return;
  }
  var proto = window.location && window.location.protocol;
  var host = window.location && window.location.hostname;
  if (proto === "http:" && host !== "localhost" && host !== "127.0.0.1") {
    setStatus(T.micNeedsHttps);
    toast(T.micNeedsHttps);
    return;
  }
  if (state.wantListen) return;
  if (state.ttsBusy) stopSpeakInner();
  state.wantListen = true;
  state.ttsPausedMic = false;
  clearSpeechTimer();
  state.speechFinalChunks = [];
  state.speechInterim = "";
  state.speechInterimIdx = [];
  state.speechConsumedIdx = {};
  state.speechNoSpeechCount = 0;
  state.speechFastEnds = 0;
  state.speechLastChunkText = "";
  state.speechLastChunkAt = 0;
  state.speechSilenceStart = Date.now();
  state.speechStartedAt = 0;
  clearInterim();
  openRec();
  updateMicUi();
}

function stopMic() {
  // 말하다가 직접 끌 때: 버퍼(또는 마지막 중간 인식)가 남아 있으면 버리지 않고 바로 보낸다
  clearSpeechTimer();
  var pending = takePendingSpeech();
  state.wantListen = false;
  state.listening = false;
  state.ttsPausedMic = false;
  if (state.restartTimer) { clearTimeout(state.restartTimer); state.restartTimer = null; }
  state.speechSessionSeq++;
  if (rec) { try { rec.abort(); } catch (e) { try { rec.stop(); } catch (e2) {} } }
  clearInterim();
  updateMicUi();
  if (!sendMicText(pending)) setStatus(T.micStopped);
}

function toggleMic() {
  if (state.wantListen) stopMic();
  else startMic();
}

function restartRec() {
  if (!state.wantListen) return;
  if (speechPendingText()) {
    flushSpeechBuffer();
    if (!state.wantListen) return; // 단일 턴이면 이미 전송하고 마이크를 껐다
  }
  if (rec) { try { rec.abort(); } catch (e) {} }
  else if (!state.listening) openRec();
}

function onSpeechResult(ev) {
  if (state.ttsBusy) return; // 에코·중복 재생 방지: 읽어 주는 동안은 인식 결과를 버린다
  var results = (ev && ev.results) ? ev.results : [];
  var interimNow = "";
  var interimIdx = [];
  var rawFinals = [];
  for (var i = 0; i < results.length; i++) {
    var r = results[i];
    if (!r || !r[0]) continue;
    var txt = trimText(r[0].transcript || "");
    if (!txt) continue;
    if (r.isFinal) {
      if (state.speechConsumedIdx[i]) continue; // 이미 받은 결과(Chrome이 resultIndex=0으로 전체를 다시 보내는 경우 대비)
      state.speechConsumedIdx[i] = 1;
      rawFinals.push(txt);
    } else {
      interimNow = interimNow ? (interimNow + " " + txt) : txt;
      interimIdx.push(i);
    }
  }
  var now = Date.now();
  var hadFinal = false;
  for (var j = 0; j < rawFinals.length; j++) {
    var chunk = rawFinals[j];
    var normChunk = normSpeechChunk(chunk);
    if (state.speechLastChunkText && normSpeechChunk(state.speechLastChunkText) === normChunk && (now - state.speechLastChunkAt) < SPEECH_DUP_WINDOW_MS) continue; // 재시작 직후 재방출
    var mergedChunks = mergeSpeechChunk(state.speechFinalChunks, chunk);
    if (mergedChunks === state.speechFinalChunks) continue; // 완전 일치·축약 중복
    state.speechFinalChunks = mergedChunks;
    state.speechLastChunkText = mergedChunks[mergedChunks.length - 1]; // 합쳐진 최신 조각 기준으로 갱신
    state.speechLastChunkAt = now;
    hadFinal = true;
  }
  var hadActivity = false;
  if (hadFinal) {
    state.speechInterim = "";
    state.speechInterimIdx = [];
    hadActivity = true;
  }
  if (interimNow) {
    state.speechInterim = interimNow;
    state.speechInterimIdx = interimIdx;
    hadActivity = true;
  }
  if (!hadActivity) return;
  state.speechNoSpeechCount = 0;
  state.speechFastEnds = 0;
  state.speechSilenceStart = now;
  refreshSpeechInterim(); // 확정 누적 + 현재 중간 인식을 합쳐 보여 준다
  scheduleSpeechFlush();  // 마지막 음성 활동 뒤 침묵이 지속될 때만 전송
}

function failStopListening(msg, withToast) {
  var pending = takePendingSpeech();
  clearSpeechTimer();
  state.wantListen = false;
  state.listening = false;
  state.ttsPausedMic = false;
  if (state.restartTimer) { clearTimeout(state.restartTimer); state.restartTimer = null; }
  state.speechSessionSeq++;
  if (rec) { try { rec.abort(); } catch (e) { try { rec.stop(); } catch (e2) {} } }
  clearInterim();
  state.speechNoSpeechCount = 0;
  updateMicUi();
  if (!sendMicText(pending)) setStatus(msg);
  if (withToast) toast(msg);
}

function quietStopListening() {
  clearSpeechTimer();
  state.wantListen = false;
  state.listening = false;
  state.ttsPausedMic = false;
  if (state.restartTimer) { clearTimeout(state.restartTimer); state.restartTimer = null; }
  state.speechSessionSeq++;
  if (rec) { try { rec.abort(); } catch (e) { try { rec.stop(); } catch (e2) {} } }
  state.speechFinalChunks = [];
  state.speechInterim = "";
  state.speechInterimIdx = [];
  clearInterim();
  state.speechNoSpeechCount = 0;
  updateMicUi();
  setStatus(T.micSilence);
}

function onSpeechError(ev) {
  var code = ev && ev.error ? String(ev.error) : "";
  if (code === "aborted") return;
  if (code === "no-speech") {
    if (!state.wantListen) return;
    // 말이 이미 모여 있으면 침묵 타이머가 전송하도록 두고 끊지 않는다
    if (speechPendingText()) return;
    state.speechNoSpeechCount++;
    var silentFor = state.speechSilenceStart ? (Date.now() - state.speechSilenceStart) : 0;
    if (!state.continueListen && (state.speechNoSpeechCount >= SPEECH_NO_SPEECH_LIMIT || silentFor >= SPEECH_EMPTY_SILENCE_MS)) {
      quietStopListening(); // 말이 없을 때만 단일 턴을 조용히 종료
    }
    return;
  }
  if (code === "not-allowed" || code === "service-not-allowed") { failStopListening(T.micDenied, true); return; }
  if (code === "network") { failStopListening(T.micNetwork, true); return; }
  if (code === "audio-capture") { failStopListening(T.micNoMic, true); return; }
  if (code === "language-not-supported") { failStopListening(T.micLangUnsupported, true); return; }
  failStopListening(T.micError, false);
}

function onSpeechEnd() {
  state.listening = false;
  updateMicUiQuiet();
  if (!state.wantListen || state.ttsBusy || state.ttsPausedMic) return;
  var now = Date.now();
  var lived = state.speechStartedAt ? (now - state.speechStartedAt) : SPEECH_FAST_END_MS;
  if (lived < SPEECH_FAST_END_MS) state.speechFastEnds++;
  else state.speechFastEnds = 0;
  if (state.speechFastEnds > SPEECH_MAX_FAST_ENDS) {
    failStopListening(T.micError, true); // 시작하자마자 끝나는 일이 반복되면 무한 재시작을 멈춘다
    return;
  }
  // 버퍼와 침묵 타이머는 그대로 둔 채 인식 세션만 안전하게 다시 연다(Android Chrome 조기 onend 대비)
  if (state.restartTimer) clearTimeout(state.restartTimer);
  state.restartTimer = setTimeout(function () {
    state.restartTimer = null;
    if (state.wantListen && !state.ttsBusy && !state.ttsPausedMic && !state.listening) openRec();
  }, SPEECH_RESTART_DELAY_MS);
}

/* ── 서버 번역 호출 ── */
function apiTranslate(payload) {
  return fetch("api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  }).then(function (res) {
    if (!res.ok) throw new Error("HTTP " + res.status);
    return res.json();
  }).then(function (data) {
    if (!data || !data.ok) throw new Error("bad_response");
    return data;
  });
}

function soloDirectionFor(text, fromMic) {
  if (state.mode === "ko2vi") return { mode: "ko2vi", src: "ko", dst: "vi" };
  if (state.mode === "vi2ko") return { mode: "vi2ko", src: "vi", dst: "ko" };
  if (fromMic) {
    var s = state.micLang === "vi" ? "vi" : "ko";
    return { mode: "auto", src: s, dst: s === "ko" ? "vi" : "ko" };
  }
  var d = detectLang(text);
  return { mode: "auto", src: d === "vi" ? "vi" : "ko", dst: d === "vi" ? "ko" : "vi" };
}

function resultToMessage(text, res) {
  var now = Date.now();
  return {
    id: newId("m"),
    ts: now,
    createdAt: new Date(now).toISOString(),
    senderId: myId,
    srcLang: res.src_lang,
    dstLang: res.dst_lang,
    origText: res.source_text || text,
    transText: res.translation || text,
    translated: !!res.translated,
    engine: res.engine || "offline",
    note: res.note || "",
    reading: res.reading || "",
    readingOf: res.reading_of || "",
    hints: res.hints || [],
    corrections: res.corrections || [],
    suggestions: res.suggestions || [],
    suggestion: null,
    fav: false,
    editedSrc: false,
    editedTrans: false
  };
}

function soloTranslate(text, opts) {
  if (state.translating) return;
  text = trimText(text);
  if (!text) return;
  var dir = soloDirectionFor(text, !!(opts && opts.fromMic));
  state.translating = true;
  setStatus(T.translatingSolo);
  apiTranslate({ text: text, mode: dir.mode, srcLang: dir.src, dstLang: dir.dst, glossary: glossaryPayload(), prev_engine: "new" })
    .then(function (res) {
      state.translating = false;
      addSoloMessage(text, res, false);
    }, function () {
      state.translating = false;
      var off = offlineTranslateClient(text, dir, effectiveGlossary());
      addSoloMessage(text, off, true);
    });
}

function addSoloMessage(text, res, usedClientFallback) {
  var msg = resultToMessage(text, res);
  state.soloMsgs.unshift(msg);
  if (state.soloMsgs.length > 200) state.soloMsgs.length = 200;
  saveSolo();
  if (el("msgInput").value && trimText(el("msgInput").value) === text) el("msgInput").value = "";
  autoGrowInput();
  renderAll({ keepScroll: true, hasNew: true });
  setStatus(T.soloDone);
  if (usedClientFallback) toast("번역 서버에 연결하지 못해 용어집 기준으로 대신 번역했어요.");
  else if (msg.engine === "offline") toast("온라인 번역이 지연돼 용어집 기준 결과를 표시했어요. 연결되면 [재번역]을 눌러 주세요.");
  else if (msg.engine === "glossary") toast("용어집에서 바로 찾았어요.");
  if (msg.engine !== "offline" && msg.note) toast(msg.note);
  maybeAutoSpeak(msg);
}

function maybeAutoSpeak(m) {
  if (!state.autoSpeak || !m) return;
  if (m.srcLang === m.dstLang) return;
  speakText(listKey(m), m.transText || m.origText || "", m.dstLang);
}

function send() {
  if (state.view === "glossary") return;
  var text = trimText(el("msgInput").value);
  if (!text) return;
  if (state.view === "room") roomSend(text);
  else soloTranslate(text);
}

function roomSend(text) {
  if (state.sending) return;
  state.sending = true;
  el("sendBtn").disabled = true;
  setStatus(T.translating);
  fetch("api/send?room=" + encodeURIComponent(room), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: text, srcLang: src, dstLang: dst, senderId: myId, glossary: glossaryPayload() })
  })
    .then(function (res) { return res.json(); })
    .then(function (data) {
      if (data && data.ok && data.message) {
        el("msgInput").value = "";
        autoGrowInput();
        addRoomMessage(data.message, true);
        setStatus(T.sent);
        setOnline(true);
      } else {
        setStatus(T.sendFail);
      }
    })
    .catch(function () { setStatus(T.sendFail); })
    .then(function () {
      state.sending = false;
      el("sendBtn").disabled = false;
    });
}

function addRoomMessage(m, mine) {
  if (!m || state.seen[m.id]) return;
  state.seen[m.id] = true;
  state.roomMsgs.unshift(m);
  if (state.roomMsgs.length > 200) state.roomMsgs.length = 200;
  if (m.id > state.lastId) state.lastId = m.id;
  if (m.fav) addFavFromMsg(m, "r" + m.id, room);
  renderAll({ keepScroll: true, hasNew: true });
  if (!mine) maybeAutoSpeak(m);
}

/* ── 1초 동기화 (QR 2인 방) ── */
var polling = false;
function setOnline(on) {
  el("liveDot").className = "live-dot" + (on ? " on" : " off");
  if (state.view === "room" && !state.wantListen) setStatus(on ? T.online : T.offline);
}
function poll() {
  if (state.view !== "room") return;
  if (document.hidden || polling) return;
  polling = true;
  fetch("api/messages?room=" + encodeURIComponent(room) + "&since=" + state.lastId, { cache: "no-store" })
    .then(function (res) { if (!res.ok) throw new Error("http"); return res.json(); })
    .then(function (data) {
      setOnline(true);
      var added = [];
      if (data && Array.isArray(data.messages)) {
        for (var i = 0; i < data.messages.length; i++) {
          var m = data.messages[i];
          if (!m || state.seen[m.id]) continue;
          state.seen[m.id] = true;
          state.roomMsgs.unshift(m);
          added.push(m);
          if (m.fav) addFavFromMsg(m, "r" + m.id, room);
          if (m.id > state.lastId) state.lastId = m.id;
        }
        if (state.roomMsgs.length > 200) state.roomMsgs.length = 200;
      }
      if (data && typeof data.lastId === "number" && data.lastId > state.lastId) state.lastId = data.lastId;
      if (added.length) {
        renderAll({ keepScroll: true, hasNew: true });
        var latest = added[added.length - 1];
        if (latest && latest.senderId !== myId) maybeAutoSpeak(latest);
      }
    })
    .catch(function () { setOnline(false); })
    .then(function () { polling = false; });
}

function resetRoomList() {
  state.roomMsgs = [];
  state.seen = {};
  state.lastId = 0;
  renderAll({ toTop: true });
}

/* ── 말풍선 동작: 저장(수정·재번역·보정 제안·즐겨찾기) ── */
function persistMsg(m, patch) {
  if (patch) {
    for (var k in patch) {
      if (Object.prototype.hasOwnProperty.call(patch, k)) m[k] = patch[k];
    }
  }
  if (state.view === "room") {
    fetch("api/update?room=" + encodeURIComponent(room), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: m.id, patch: patch || {} })
    }).catch(function () {});
  } else {
    saveSolo();
  }
}

function retranslate(key) {
  var m = findMsgByKey(key);
  if (!m || state.retransKey) return;
  state.retransKey = key;
  renderAll({ keepScroll: true });
  apiTranslate({
    text: m.origText,
    mode: "auto",
    srcLang: m.srcLang,
    dstLang: m.dstLang,
    glossary: glossaryPayload(),
    prev_engine: m.engine || "offline",
    force_suggestion: !!m.editedTrans
  }).then(function (res) {
    state.retransKey = null;
    var cur = findMsgByKey(key);
    if (!cur) { renderAll({ keepScroll: true }); return; }
    var asSugg = res.apply_as === "suggestion" || !!cur.editedTrans;
    if (asSugg) {
      persistMsg(cur, {
        suggestion: { text: res.translation, reading: res.reading || "", engine: res.engine, engineLabel: res.engine_label || "" },
        hints: res.hints || cur.hints || [],
        corrections: res.corrections || []
      });
      syncFavFromMsg(cur, key);
      toast(T.retransSugg);
    } else {
      persistMsg(cur, {
        transText: res.translation,
        engine: res.engine,
        note: res.note || "",
        reading: res.reading || "",
        readingOf: res.reading_of || "",
        hints: res.hints || [],
        corrections: res.corrections || [],
        suggestion: null,
        editedTrans: false,
        translated: res.translated !== false
      });
      syncFavFromMsg(cur, key);
      toast(T.retransDone);
    }
    renderAll({ keepScroll: true });
  }, function () {
    state.retransKey = null;
    renderAll({ keepScroll: true });
    toast(T.retransFail);
  });
}

function applySuggestion(key) {
  var m = findMsgByKey(key);
  if (!m || !m.suggestion) return;
  var s = m.suggestion;
  persistMsg(m, {
    transText: s.text,
    engine: s.engine || "online",
    reading: s.reading || "",
    suggestion: null,
    editedTrans: false,
    note: "",
    translated: true
  });
  syncFavFromMsg(m, key);
  renderAll({ keepScroll: true });
  toast(T.appliedSugg);
}

function dismissSuggestion(key) {
  var m = findMsgByKey(key);
  if (!m) return;
  persistMsg(m, { suggestion: null });
  renderAll({ keepScroll: true });
}

function toggleFav(key) {
  var m = findMsgByKey(key);
  if (!m) return;
  var rk = state.view === "room" ? room : "";
  var nowFav = !m.fav;
  persistMsg(m, { fav: nowFav });
  if (nowFav) addFavFromMsg(m, key, rk);
  else removeFavBySrcKey(key, rk);
  renderAll({ keepScroll: true });
  if (state.glSub === "favs") renderFavs();
  var sub = el("glSubFavs");
  if (sub) sub.textContent = T.favTab + " (" + (state.favs || []).length + ")";
  toast(nowFav ? T.favAdded : T.favRemoved);
}

function legacyCopy(text) {
  try {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch (e) { return false; }
}

function copyBubble(key) {
  var m = findMsgByKey(key);
  if (!m) return;
  var text = m.transText || m.origText || "";
  var done = function () { toast(T.copiedBubble); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, function () { if (legacyCopy(text)) done(); });
  } else if (legacyCopy(text)) done();
}

function saveEdit(key, newSrc, newTrans, addGl) {
  var m = findMsgByKey(key);
  if (!m) return;
  newSrc = trimText(newSrc);
  newTrans = trimText(newTrans);
  if (!newSrc || !newTrans) { toast(T.editEmpty); return; }
  var patch = {};
  if (newSrc !== m.origText) { patch.origText = newSrc; patch.editedSrc = true; }
  if (newTrans !== m.transText) { patch.transText = newTrans; patch.editedTrans = true; }
  var reading = "";
  var readingOf = "";
  if (m.dstLang === "vi") { reading = vietToHangul(newTrans); readingOf = "translation"; }
  else if (m.srcLang === "vi") { reading = vietToHangul(newSrc); readingOf = "source"; }
  patch.reading = reading;
  patch.readingOf = readingOf;
  if (patch.editedTrans && m.suggestion) patch.suggestion = null;
  state.editingKey = null;
  persistMsg(m, patch);
  syncFavFromMsg(m, key);
  if (addGl) {
    var entry = {
      id: newId("u_"), cat: "사용자",
      ko: m.srcLang === "ko" ? newSrc : newTrans,
      vi: m.srcLang === "ko" ? newTrans : newSrc,
      pron: "", dir: "both", prio: 1, avoid: "", note: "번역 수정에서 추가", custom: true, updatedAt: Date.now()
    };
    if (entry.ko && entry.vi) {
      saveGlossaryOverride(entry);
      toast(T.editSavedGl);
    } else toast(T.editSaved);
  } else toast(T.editSaved);
  renderAll({ keepScroll: true });
}

/* ── 남부 용어집 ── */
function builtinGlossary() { return Array.isArray(EMBEDDED_GLOSSARY) ? EMBEDDED_GLOSSARY : []; }
function isBuiltinId(id) {
  var b = builtinGlossary();
  for (var i = 0; i < b.length; i++) if (b[i].id === id) return true;
  return false;
}
function loadGlossaryState() {
  var ids = {};
  var idxRaw = lsGet("dual-talk:gl_idx");
  if (idxRaw) {
    try {
      var arr = JSON.parse(idxRaw);
      if (Array.isArray(arr)) for (var i = 0; i < arr.length; i++) ids[arr[i]] = true;
    } catch (e) {}
  }
  var keys = lsKeys("dual-talk:gl:");
  for (var k = 0; k < keys.length; k++) ids[keys[k].slice(13)] = true;
  state.glOverrides = {};
  state.glIndex = [];
  for (var id in ids) {
    if (!Object.prototype.hasOwnProperty.call(ids, id)) continue;
    var raw = lsGet("dual-talk:gl:" + id);
    if (!raw) continue;
    try {
      var o = JSON.parse(raw);
      if (o && typeof o === "object") { o.id = id; state.glOverrides[id] = o; state.glIndex.push(id); }
    } catch (e) {}
  }
}
function effectiveGlossary() {
  var map = {};
  var order = [];
  var b = builtinGlossary();
  for (var i = 0; i < b.length; i++) {
    var c = Object.assign({}, b[i]);
    c.custom = false;
    map[c.id] = c;
    order.push(c.id);
  }
  for (var id in state.glOverrides) {
    if (!Object.prototype.hasOwnProperty.call(state.glOverrides, id)) continue;
    var o = state.glOverrides[id];
    if (!o) continue;
    if (o.deleted) { if (map[id]) delete map[id]; continue; }
    var base = map[id] || {};
    var merged = Object.assign({}, base, o, { id: id, custom: true });
    merged.ko = trimText(merged.ko);
    merged.vi = trimText(merged.vi);
    merged.avoid = trimText(merged.avoid);
    merged.note = trimText(merged.note);
    merged.cat = merged.cat || "사용자";
    merged.dir = merged.dir || "both";
    merged.prio = parseInt(merged.prio, 10) || 2;
    if (!merged.ko && !merged.vi) continue;
    if (!map[id]) order.push(id);
    map[id] = merged;
  }
  var out = [];
  for (var j = 0; j < order.length; j++) if (map[order[j]]) out.push(map[order[j]]);
  return out;
}
function glossaryPayload() {
  return effectiveGlossary().map(function (g) {
    return { id: g.id, cat: g.cat, ko: g.ko, vi: g.vi, dir: g.dir, prio: g.prio, avoid: g.avoid || "", note: g.note || "", koAlt: g.koAlt || "", viAlt: g.viAlt || "" };
  });
}
function saveGlossaryOverride(entry) {
  state.glOverrides[entry.id] = entry;
  lsSet("dual-talk:gl:" + entry.id, JSON.stringify(entry));
  if (state.glIndex.indexOf(entry.id) < 0) state.glIndex.push(entry.id);
  lsSet("dual-talk:gl_idx", JSON.stringify(state.glIndex));
}
function removeGlossaryOverride(id) {
  delete state.glOverrides[id];
  lsDel("dual-talk:gl:" + id);
  state.glIndex = state.glIndex.filter(function (x) { return x !== id; });
  lsSet("dual-talk:gl_idx", JSON.stringify(state.glIndex));
}
function hasBuiltinOverrides() {
  for (var id in state.glOverrides) {
    if (Object.prototype.hasOwnProperty.call(state.glOverrides, id) && isBuiltinId(id)) return true;
  }
  return false;
}
function clearChildren(node) {
  if (!node || !node.children) return;
  while (node.children.length) node.removeChild(node.children[0]);
}
function dirLabelOf(dir) {
  if (dir === "ko2vi") return T.glDirKoVi;
  if (dir === "vi2ko") return T.glDirViKo;
  return T.glDirBoth;
}

function renderGlossaryCats() {
  var box = el("glCats");
  clearChildren(box);
  for (var i = 0; i < GL_CATS.length; i++) {
    (function (cat) {
      var b = mk("button", "cat-chip", cat);
      b.type = "button";
      b.setAttribute("aria-pressed", state.glCat === cat ? "true" : "false");
      b.addEventListener("click", function () { state.glCat = cat; renderGlossary(); });
      box.appendChild(b);
    })(GL_CATS[i]);
  }
}

function buildGlItem(g) {
  var item = mk("div", "gl-item");
  var l1 = mk("div", "gl-line1");
  l1.appendChild(mk("span", "gl-ko", g.ko || "(없음)"));
  l1.appendChild(mk("span", "gl-arrow", "→"));
  l1.appendChild(mk("span", "gl-vi", g.vi || "(없음)"));
  item.appendChild(l1);
  var badges = mk("div", "gl-badges");
  badges.appendChild(mk("span", "badge", dirLabelOf(g.dir)));
  if (g.prio === 1) badges.appendChild(mk("span", "badge hi", T.glPrioHi));
  if (g.avoid) badges.appendChild(mk("span", "badge hi", T.glAutoFix + g.avoid + " → " + (g.vi || "")));
  if (g.custom && !isBuiltinId(g.id)) badges.appendChild(mk("span", "badge user", T.glUserAdd));
  else if (g.custom) badges.appendChild(mk("span", "badge user", T.glUserEdit));
  item.appendChild(badges);
  var pron = g.pron || (g.vi ? vietToHangul(g.vi) : "");
  if (pron) item.appendChild(mk("div", "gl-pron", T.readingLabel + " · " + pron));
  if (g.koAlt) item.appendChild(mk("div", "gl-note", "한글 변형: " + g.koAlt));
  if (g.note) item.appendChild(mk("div", "gl-note", g.note));
  if (state.confirmDelGl === g.id) {
    var cf = mk("div", "gl-confirm");
    cf.appendChild(mk("span", null, isBuiltinId(g.id) ? T.glConfirmHide : T.glConfirmDel));
    cf.appendChild(mkBtn(T.cancel, "btn", function () { state.confirmDelGl = null; renderGlossary(); }));
    cf.appendChild(mkBtn(T.glDel, "btn danger solid", function () { deleteGlossary(g.id); }));
    item.appendChild(cf);
  } else {
    var act = mk("div", "gl-actions-row");
    act.appendChild(mkBtn(T.glEdit, "btn", function () { openGlSheet(g.id); }));
    act.appendChild(mkBtn(T.glDel, "btn", function () { state.confirmDelGl = g.id; renderGlossary(); }));
    item.appendChild(act);
  }
  return item;
}

function renderGlossary() {
  renderGlossaryCats();
  var all = effectiveGlossary();
  var q = trimText(state.glSearch).toLowerCase();
  var qn = normMatch(q);
  var list = [];
  for (var i = 0; i < all.length; i++) {
    var g = all[i];
    if (state.glCat !== "전체") {
      if (state.glCat === "사용자") { if (!(g.custom && !isBuiltinId(g.id))) continue; }
      else if (g.cat !== state.glCat) continue;
    }
    if (q) {
      var hay = (g.ko + " " + g.vi + " " + (g.note || "") + " " + (g.avoid || "") + " " + (g.koAlt || "") + " " + (g.viAlt || "")).toLowerCase();
      var hit = hay.indexOf(q) >= 0;
      if (!hit && qn && normMatch(g.ko + " " + g.vi + " " + (g.koAlt || "") + " " + (g.viAlt || "")).indexOf(qn) >= 0) hit = true;
      if (!hit) continue;
    }
    list.push(g);
  }
  var box = el("glList");
  clearChildren(box);
  if (state.confirmResetGl) {
    var card = mk("div", "set-card");
    card.appendChild(mk("div", "limit-b", T.glConfirmReset));
    var ca = mk("div", "bubble-actions");
    ca.appendChild(mkBtn(T.cancel, "btn", function () { state.confirmResetGl = false; renderGlossary(); }));
    ca.appendChild(mkBtn(T.glReset, "btn primary", function () { resetBuiltinGlossary(); }));
    card.appendChild(ca);
    box.appendChild(card);
  }
  if (!list.length) box.appendChild(mk("div", "empty-card", T.glEmpty));
  for (var j = 0; j < list.length; j++) box.appendChild(buildGlItem(list[j]));
  var countText = T.glCountPrefix + all.length + T.glCountSuffix;
  if (q || state.glCat !== "전체") countText += T.glShown + list.length + T.glCountSuffix;
  el("glCount").textContent = countText;
  el("btnGlReset").hidden = !hasBuiltinOverrides();
}

function openGlSheet(id) {
  var g = null;
  if (id) {
    var all = effectiveGlossary();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) { g = all[i]; break; }
  }
  var g = null;
  var allGl = effectiveGlossary();
  for (var k = 0; k < allGl.length; k++) if (allGl[k].id === id) { g = allGl[k]; break; }
  state.glEditor = id ? { id: id, koAlt: g ? (g.koAlt || "") : "", viAlt: g ? (g.viAlt || "") : "" } : { id: null, koAlt: "", viAlt: "" };
  el("glSheetTitle").textContent = id ? T.glEditTitle : T.glNewTitle;
  el("fKo").value = g ? (g.ko || "") : "";
  el("fVi").value = g ? (g.vi || "") : "";
  el("fPron").value = g && g.pron ? g.pron : "";
  el("fDir").value = g ? (g.dir || "both") : "both";
  el("fPrio").value = g && g.prio ? String(g.prio) : "2";
  var catSel = el("fCat");
  clearChildren(catSel);
  for (var c = 0; c < GL_CAT_OPTIONS.length; c++) {
    var opt = document.createElement("option");
    opt.value = GL_CAT_OPTIONS[c];
    opt.textContent = GL_CAT_OPTIONS[c];
    catSel.appendChild(opt);
  }
  catSel.value = (g && GL_CAT_OPTIONS.indexOf(g.cat) >= 0) ? g.cat : "사용자";
  el("fAvoid").value = g ? (g.avoid || "") : "";
  el("fNote").value = g ? (g.note || "") : "";
  el("glSheetErr").hidden = true;
  el("glSheet").hidden = false;
  el("sheetBackdrop").hidden = false;
  try { el("fKo").focus(); } catch (e) {}
}

function closeSheets() {
  el("glSheet").hidden = true;
  el("importSheet").hidden = true;
  el("helpSheet").hidden = true;
  el("sheetBackdrop").hidden = true;
  state.glEditor = null;
}

function saveGlSheet() {
  var ko = trimText(el("fKo").value);
  var vi = trimText(el("fVi").value);
  if (!ko || !vi) {
    el("glSheetErr").textContent = T.glRequireBoth;
    el("glSheetErr").hidden = false;
    return;
  }
  var id = state.glEditor && state.glEditor.id ? state.glEditor.id : newId("u_");
  var entry = {
    id: id,
    cat: el("fCat").value || "사용자",
    ko: ko,
    vi: vi,
    pron: trimText(el("fPron").value),
    dir: el("fDir").value || "both",
    prio: parseInt(el("fPrio").value, 10) || 2,
    avoid: trimText(el("fAvoid").value),
    note: trimText(el("fNote").value),
    koAlt: (state.glEditor && state.glEditor.koAlt) ? state.glEditor.koAlt : "",
    viAlt: (state.glEditor && state.glEditor.viAlt) ? state.glEditor.viAlt : "",
    custom: true,
    updatedAt: Date.now()
  };
  var wasBuiltin = isBuiltinId(id);
  saveGlossaryOverride(entry);
  closeSheets();
  renderGlossary();
  toast(wasBuiltin ? T.glSavedBuiltin : T.glSaved);
}

function deleteGlossary(id) {
  var wasBuiltin = isBuiltinId(id);
  if (wasBuiltin) saveGlossaryOverride({ id: id, deleted: true, custom: true });
  else removeGlossaryOverride(id);
  state.confirmDelGl = null;
  renderGlossary();
  toast(wasBuiltin ? T.glHiddenBuiltin : T.glDeleted);
}

function resetBuiltinGlossary() {
  for (var id in state.glOverrides) {
    if (Object.prototype.hasOwnProperty.call(state.glOverrides, id) && isBuiltinId(id)) removeGlossaryOverride(id);
  }
  state.confirmResetGl = false;
  renderGlossary();
  toast(T.glResetDone);
}

function openHelp() {
  el("helpSheet").hidden = false;
  el("sheetBackdrop").hidden = false;
}

/* ── 용어집 JSON 내보내기 / 가져오기 ── */
function exportPayload() {
  var gl = effectiveGlossary().map(function (g) {
    return { id: g.id, cat: g.cat, ko: g.ko, vi: g.vi, pron: g.pron || "", dir: g.dir, prio: g.prio, avoid: g.avoid || "", note: g.note || "", custom: !!g.custom, koAlt: g.koAlt || "", viAlt: g.viAlt || "" };
  });
  return { app: "dual-talk", version: APP_VERSION, exportedAt: new Date().toISOString(), glossary: gl };
}
function downloadJson(obj, filename) {
  try {
    var blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { document.body.removeChild(a); } catch (e) {}
      try { URL.revokeObjectURL(url); } catch (e) {}
    }, 4000);
    return true;
  } catch (e) { return false; }
}
function doExport() {
  var name = "dual-talk-용어집-" + fmtDate(Date.now()) + ".json";
  var ok = downloadJson(exportPayload(), name);
  toast(ok ? (T.glExportDone + name) : T.glExportFail);
}

function handleImportFile(file) {
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function () {
    var data = null;
    try { data = JSON.parse(String(reader.result)); } catch (e) { toast(T.glImportBad); return; }
    var items = null;
    if (Array.isArray(data)) items = data;
    else if (data && Array.isArray(data.glossary)) items = data.glossary;
    if (!items) { toast(T.glImportNoGl); return; }
    var valid = [];
    var invalid = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it || typeof it !== "object") { invalid++; continue; }
      var ko = trimText(it.ko);
      var vi = trimText(it.vi);
      if (!ko && !vi) { invalid++; continue; }
      valid.push({
        id: it.id ? String(it.id) : "",
        cat: String(it.cat || "사용자"),
        ko: ko,
        vi: vi,
        pron: String(it.pron || ""),
        dir: (it.dir === "ko2vi" || it.dir === "vi2ko") ? it.dir : "both",
        prio: parseInt(it.prio, 10) || 2,
        avoid: String(it.avoid || ""),
        note: String(it.note || ""),
        koAlt: String(it.koAlt || ""),
        viAlt: String(it.viAlt || "")
      });
    }
    var existing = effectiveGlossary();
    var conflicts = [];
    var fresh = [];
    for (var v = 0; v < valid.length; v++) {
      var item = valid[v];
      var hit = null;
      for (var j = 0; j < existing.length; j++) {
        var e = existing[j];
        if ((item.id && e.id === item.id) || (e.ko && item.ko && normMatch(e.ko) === normMatch(item.ko) && (e.dir || "both") === item.dir)) { hit = e; break; }
      }
      if (hit) conflicts.push({ item: item, existing: hit });
      else fresh.push(item);
    }
    state.importState = { valid: valid, fresh: fresh, conflicts: conflicts, invalid: invalid };
    renderImportSheet();
    el("importSheet").hidden = false;
    el("sheetBackdrop").hidden = false;
  };
  reader.onerror = function () { toast(T.glImportBad); };
  reader.readAsText(file);
}

function renderImportSheet() {
  var st = state.importState;
  if (!st) return;
  var lines = [];
  lines.push(T.glImportValid + st.valid.length + T.glCountSuffix);
  lines.push(T.glImportFresh + st.fresh.length + T.glCountSuffix);
  lines.push(T.glImportConf + st.conflicts.length + T.glCountSuffix);
  if (st.invalid) lines.push(T.glImportInvalid + st.invalid + T.glCountSuffix);
  if (st.conflicts.length) {
    var names = [];
    for (var i = 0; i < st.conflicts.length && i < 5; i++) names.push(st.conflicts[i].item.ko || st.conflicts[i].item.vi);
    lines.push("겹치는 항목: " + names.join(", ") + (st.conflicts.length > 5 ? (" 외 " + (st.conflicts.length - 5) + "개") : ""));
  } else {
    lines.push(T.glImportHint);
  }
  el("importSummary").textContent = lines.join("\\n");
  el("importOverwrite").hidden = st.conflicts.length === 0;
  el("importAddOnly").disabled = (st.fresh.length === 0);
  el("importOverwrite").disabled = (st.conflicts.length === 0);
}

function applyImport(overwrite) {
  var st = state.importState;
  if (!st) return;
  var added = 0, replaced = 0, kept = 0;
  var taken = {};
  var eff = effectiveGlossary();
  for (var e = 0; e < eff.length; e++) taken[eff[e].id] = true;
  for (var i = 0; i < st.fresh.length; i++) {
    var v = st.fresh[i];
    var id = (v.id && !isBuiltinId(v.id) && !taken[v.id]) ? v.id : newId("u_");
    taken[id] = true;
    saveGlossaryOverride({ id: id, cat: v.cat, ko: v.ko, vi: v.vi, pron: v.pron, dir: v.dir, prio: v.prio, avoid: v.avoid, note: v.note, koAlt: v.koAlt || "", viAlt: v.viAlt || "", custom: true, updatedAt: Date.now() });
    added++;
  }
  for (var c = 0; c < st.conflicts.length; c++) {
    if (!overwrite) { kept++; continue; }
    var hit = st.conflicts[c];
    saveGlossaryOverride({ id: hit.existing.id, cat: hit.item.cat, ko: hit.item.ko, vi: hit.item.vi, pron: hit.item.pron, dir: hit.item.dir, prio: hit.item.prio, avoid: hit.item.avoid, note: hit.item.note, koAlt: hit.item.koAlt || "", viAlt: hit.item.viAlt || "", custom: true, updatedAt: Date.now() });
    replaced++;
  }
  state.importState = null;
  closeSheets();
  renderGlossary();
  toast(T.glImportDone + added + T.glCountSuffix + (replaced ? (T.glImportReplaced + replaced + T.glCountSuffix) : "") + (kept ? (T.glImportKept + kept + T.glCountSuffix) : ""));
}

/* ── 혼자 모드 저장소 ── */
function loadSolo() {
  var raw = lsGet("dual-talk:solo");
  var list = [];
  if (raw) {
    try {
      var arr = JSON.parse(raw);
      if (Array.isArray(arr)) list = arr;
    } catch (e) {}
  }
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var m = list[i];
    if (m && m.id) {
      if (!m.suggestions) m.suggestions = [];
      out.push(m);
    }
  }
  out.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  state.soloMsgs = out.slice(0, 200);
}
function saveSolo() {
  lsSet("dual-talk:solo", JSON.stringify(state.soloMsgs.slice(0, 200)));
}

/* ── ★ 즐겨찾기 모아보기 — 대화 목록(msgs)·비우기와 별도로 보관 ── */
var FAVS_KEY = "dual_talk_favs_v1";
function loadFavs() {
  var raw = lsGet(FAVS_KEY);
  var list = [];
  if (raw) {
    try {
      var arr = JSON.parse(raw);
      if (Array.isArray(arr)) list = arr;
    } catch (e) {}
  }
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var f = list[i];
    if (!f || typeof f !== "object" || !f.id) continue;
    if (!f.origText && !f.transText) continue;
    if (!f.reading) f.reading = "";
    out.push(f);
  }
  state.favs = out;
  return raw !== null;
}
function saveFavs() {
  lsSet(FAVS_KEY, JSON.stringify(state.favs.slice(0, 500)));
}
function favFromMsg(m, srcKey, roomCode) {
  return {
    id: newId("f_"),
    srcKey: srcKey,
    room: roomCode || "",
    srcLang: m.srcLang,
    dstLang: m.dstLang,
    origText: m.origText || "",
    transText: m.transText || "",
    reading: m.reading || "",
    readingOf: m.readingOf || "",
    createdAt: m.createdAt || new Date().toISOString(),
    favedAt: Date.now()
  };
}
function addFavFromMsg(m, srcKey, roomCode) {
  if (!m) return false;
  var rk = roomCode || "";
  for (var i = 0; i < state.favs.length; i++) {
    var f = state.favs[i];
    if (f.srcKey === srcKey && (f.room || "") === rk) {
      f.origText = m.origText || "";
      f.transText = m.transText || "";
      f.reading = m.reading || "";
      f.readingOf = m.readingOf || "";
      f.srcLang = m.srcLang;
      f.dstLang = m.dstLang;
      saveFavs();
      return false;
    }
  }
  state.favs.unshift(favFromMsg(m, srcKey, rk));
  if (state.favs.length > 500) state.favs.length = 500;
  saveFavs();
  return true;
}
function removeFavBySrcKey(srcKey, roomCode) {
  var rk = roomCode || "";
  var before = state.favs.length;
  state.favs = state.favs.filter(function (f) { return !(f.srcKey === srcKey && (f.room || "") === rk); });
  if (state.favs.length !== before) saveFavs();
}
function syncFavFromMsg(m, srcKey) {
  if (!m || !m.fav) return;
  var rk = state.view === "room" ? room : "";
  for (var i = 0; i < state.favs.length; i++) {
    var f = state.favs[i];
    if (f.srcKey === srcKey && (f.room || "") === rk) {
      f.origText = m.origText || "";
      f.transText = m.transText || "";
      f.reading = m.reading || "";
      f.readingOf = m.readingOf || "";
      f.srcLang = m.srcLang;
      f.dstLang = m.dstLang;
      saveFavs();
      if (state.view === "glossary") renderFavs();
      return;
    }
  }
}
function migrateFavsFromSolo() {
  for (var i = 0; i < state.soloMsgs.length; i++) {
    var m = state.soloMsgs[i];
    if (m && m.fav) addFavFromMsg(m, listKey(m), "");
  }
  saveFavs();
}
function unfavById(id) {
  var f = null;
  for (var i = 0; i < state.favs.length; i++) if (state.favs[i].id === id) { f = state.favs[i]; break; }
  if (!f) return;
  state.favs = state.favs.filter(function (x) { return x.id !== id; });
  saveFavs();
  var srcKey = String(f.srcKey || "");
  if (srcKey.charAt(0) === "r") {
    var mid = Number(srcKey.slice(1));
    for (var j = 0; j < state.roomMsgs.length; j++) {
      if (state.roomMsgs[j].id === mid && (f.room || "") === room) { state.roomMsgs[j].fav = false; break; }
    }
    if (f.room) {
      fetch("api/update?room=" + encodeURIComponent(f.room), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: mid, patch: { fav: false } })
      }).catch(function () {});
    }
  } else if (srcKey.charAt(0) === "s") {
    for (var k = 0; k < state.soloMsgs.length; k++) {
      if ("s" + state.soloMsgs[k].id === srcKey) { state.soloMsgs[k].fav = false; break; }
    }
    saveSolo();
  }
  renderFavs();
  toast(T.favRemoved);
}
function copyFav(f) {
  var text = f.transText || f.origText || "";
  var done = function () { toast(T.copiedBubble); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, function () { if (legacyCopy(text)) done(); });
  } else if (legacyCopy(text)) done();
}
function buildFavItem(f) {
  var item = mk("div", "fav-item");
  item.setAttribute("data-fid", f.id);
  var fk = "fav:" + f.id;
  var meta = mk("div", "fav-meta");
  meta.appendChild(mk("span", null, langName(f.srcLang) + " → " + langName(f.dstLang)));
  var d = new Date(f.createdAt || f.favedAt || Date.now());
  if (!isNaN(d.getTime())) meta.appendChild(mk("span", null, fmtDate(d.getTime()) + " " + clockText(f.createdAt || f.favedAt)));
  meta.appendChild(mk("span", "badge", "★"));
  item.appendChild(meta);
  item.appendChild(mk("div", "b-label", T.orig + " · " + langName(f.srcLang)));
  item.appendChild(mk("p", "fav-orig", f.origText || ""));
  item.appendChild(mk("div", "b-label", T.trans + " · " + langName(f.dstLang)));
  item.appendChild(mk("p", "fav-trans", f.transText || f.origText || ""));
  if (state.showPron && f.reading) {
    var rd = mk("div", "reading");
    var roLabel = f.readingOf === "source" ? langName(f.srcLang) : langName(f.dstLang);
    rd.appendChild(mk("div", "b-label", T.readingLabel + " · " + roLabel));
    rd.appendChild(mk("div", null, f.reading));
    item.appendChild(rd);
  }
  var acts = mk("div", "bubble-actions");
  var speakBtn = mkBtn(state.speakingKey === fk ? T.stop : T.speak, "act-btn", function () {
    speakText(fk, f.transText || f.origText || "", f.dstLang);
  });
  state.favSpeakBtns[fk] = speakBtn;
  acts.appendChild(speakBtn);
  acts.appendChild(mkBtn(T.copyBubble, "act-btn", function () { copyFav(f); }));
  acts.appendChild(mkBtn(T.big, "act-btn", function () { openBig(fk); }));
  acts.appendChild(mkBtn(T.favUnstar, "act-btn fav-on", function () { unfavById(f.id); }));
  item.appendChild(acts);
  return item;
}
function renderFavs() {
  var box = el("favList");
  if (!box) return;
  clearChildren(box);
  state.favSpeakBtns = {};
  var all = state.favs || [];
  var q = trimText(state.favSearch).toLowerCase();
  var qn = normMatch(q);
  var list = [];
  for (var i = 0; i < all.length; i++) {
    var f = all[i];
    if (q) {
      var hay = (f.origText + " " + f.transText + " " + (f.reading || "")).toLowerCase();
      var hit = hay.indexOf(q) >= 0;
      if (!hit && qn && normMatch(f.origText + " " + f.transText).indexOf(qn) >= 0) hit = true;
      if (!hit) continue;
    }
    list.push(f);
  }
  if (!list.length) box.appendChild(mk("div", "empty-card", all.length ? T.favEmptySearch : T.favEmpty));
  for (var j = 0; j < list.length; j++) box.appendChild(buildFavItem(list[j]));
  var sub = el("glSubFavs");
  if (sub) sub.textContent = T.favTab + " (" + all.length + ")";
  if (state.glSub === "favs") {
    var ct = T.favCountPrefix + all.length + T.favCountSuffix;
    if (q) ct += T.glShown + list.length + T.glCountSuffix;
    el("glCount").textContent = ct;
  }
}
function setGlSub(sub) {
  state.glSub = (sub === "favs") ? "favs" : "glossary";
  var isFav = state.glSub === "favs";
  setPressed("glSubGlossary", !isFav);
  setPressed("glSubFavs", isFav);
  el("glActions").hidden = isFav;
  el("glCats").hidden = isFav;
  el("glList").hidden = isFav;
  el("favList").hidden = !isFav;
  el("glSettingsCard").hidden = isFav;
  el("glSearch").placeholder = isFav ? T.favSearch : T.glSearch;
  el("glSearch").value = isFav ? state.favSearch : state.glSearch;
  if (isFav) renderFavs();
  else renderGlossary();
}

/* ── 화면 전환 · 모드 ── */
function setPressed(id, on) { el(id).setAttribute("aria-pressed", on ? "true" : "false"); }

function updateModeUi() {
  el("modeAuto").className = "seg-btn" + (state.mode === "auto" ? " active" : "");
  el("modeKoVi").className = "seg-btn" + (state.mode === "ko2vi" ? " active" : "");
  el("modeViKo").className = "seg-btn" + (state.mode === "vi2ko" ? " active" : "");
  setPressed("modeAuto", state.mode === "auto");
  setPressed("modeKoVi", state.mode === "ko2vi");
  setPressed("modeViKo", state.mode === "vi2ko");
}

function setMode(mode, silent) {
  if (mode !== "ko2vi" && mode !== "vi2ko") mode = "auto";
  state.mode = mode;
  lsSet("dual-talk:mode", mode);
  if (mode === "ko2vi") { state.micLang = "ko"; lsSet("dual-talk:micLang", "ko"); }
  else if (mode === "vi2ko") { state.micLang = "vi"; lsSet("dual-talk:micLang", "vi"); }
  updateModeUi();
  fillMicLangSelect();
  if (state.wantListen && state.listening) restartRec();
  if (!silent) {
    if (mode === "ko2vi") toast(T.modeKoViOn);
    else if (mode === "vi2ko") toast(T.modeViKoOn);
    else toast(T.modeAutoOn);
  }
}

function fillSelect(select, current, prefix) {
  clearChildren(select);
  for (var i = 0; i < LANGS.length; i++) {
    var item = LANGS[i];
    var opt = document.createElement("option");
    opt.value = item.code;
    opt.textContent = prefix + ": " + langLabel(item);
    if (item.code === current) opt.selected = true;
    select.appendChild(opt);
  }
}
function langLabel(item) { return item.flag + " " + (uiLang === "vi" ? item.vi : item.ko); }

function fillMicLangSelect() {
  var sel = el("micLangSel");
  clearChildren(sel);
  var list = state.view === "room" ? LANGS : [LANGS[0], LANGS[1]];
  var cur = state.view === "room" ? src : state.micLang;
  for (var i = 0; i < list.length; i++) {
    var item = list[i];
    var opt = document.createElement("option");
    opt.value = item.code;
    opt.textContent = item.flag + " " + (uiLang === "vi" ? item.vi : item.ko);
    if (item.code === cur) opt.selected = true;
    sel.appendChild(opt);
  }
  if (state.view === "room") sel.value = langExists(cur) ? cur : "ko";
  else sel.value = state.micLang;
}

function syncUrl() {
  var q = "?room=" + encodeURIComponent(room) + "&role=" + role + "&src=" + encodeURIComponent(src) + "&dst=" + encodeURIComponent(dst) + "&view=" + encodeURIComponent(state.view);
  try { window.history.replaceState(null, "", q); } catch (e) {}
}

function changeSrcLang(code) {
  if (!langExists(code)) return;
  src = code;
  if (src === dst) {
    dst = src === "ko" ? "vi" : "ko";
    fillSelect(dstSelect, dst, T.partner);
  }
  fillSelect(srcSelect, src, T.mine);
  lsSet("dual-talk:src", src);
  lsSet("dual-talk:dst", dst);
  fillMicLangSelect();
  if (state.wantListen && state.listening) restartRec();
  syncUrl();
}

function onMicLangChange() {
  var v = el("micLangSel").value;
  if (state.view === "room") {
    if (v !== src) changeSrcLang(v);
    return;
  }
  state.micLang = v === "vi" ? "vi" : "ko";
  lsSet("dual-talk:micLang", state.micLang);
  if (state.mode === "ko2vi" && state.micLang === "vi") setMode("auto", true);
  if (state.mode === "vi2ko" && state.micLang === "ko") setMode("auto", true);
  updateModeUi();
  if (state.wantListen && state.listening) restartRec();
}

function setView(v, silent) {
  if (v !== "solo" && v !== "room" && v !== "glossary") v = "solo";
  var prev = state.view;
  state.view = v;
  setPressed("tabSolo", v === "solo");
  setPressed("tabRoom", v === "room");
  setPressed("tabGlossary", v === "glossary");
  el("soloBar").hidden = v !== "solo";
  el("roomBar").hidden = v !== "room";
  el("micBar").hidden = v === "glossary";
  el("chatList").hidden = v === "glossary";
  el("composer").hidden = v === "glossary";
  el("glossaryPanel").hidden = v !== "glossary";
  el("roomChip").hidden = v !== "room";
  el("clearBtn").hidden = v === "glossary";
  if (v === "glossary") {
    if (state.wantListen) stopMic();
    clearInterim();
    setGlSub(state.glSub);
  } else {
    if (v === "room" && prev !== "room") {
      state.roomMsgs = [];
      state.seen = {};
      state.lastId = 0;
    }
    if (v === "solo") {
      el("liveDot").className = "live-dot";
      if (!silent) setStatus(T.soloReady);
    }
    el("emptyState").textContent = emptyText();
    renderAll({ toTop: true });
    updateModeUi();
    fillMicLangSelect();
    updateMicUi();
    if (v === "room") poll();
  }
  syncUrl();
}

/* ── QR 초대 ── */
function guestUrl() {
  return window.location.origin + "/?room=" + encodeURIComponent(room) + "&role=guest&src=" + encodeURIComponent(dst) + "&dst=" + encodeURIComponent(src);
}
function openQr() {
  var url = guestUrl();
  el("qrImg").src = "https://api.qrserver.com/v1/create-qr-code/?size=440x440&margin=8&data=" + encodeURIComponent(url);
  el("qrUrl").textContent = url;
  el("qrModal").className = "modal open";
}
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

/* ── 정적 문구 ── */
function applyStaticText() {
  document.documentElement.lang = uiLang;
  document.title = T.title + " · dual-talk";
  el("appTitle").textContent = T.title;
  el("roomChip").textContent = "#" + room;
  el("shareBtn").textContent = T.share;
  el("clearBtn").textContent = T.clear;
  el("autoBtn").textContent = state.autoSpeak ? T.autoOn : T.autoOff;
  el("autoBtn").className = "icon-btn" + (state.autoSpeak ? " active" : "");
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
  el("bigSpeak").textContent = T.speak;
  el("bigRotate").textContent = T.rotate;
  el("tabSolo").textContent = T.tabSolo;
  el("tabRoom").textContent = T.tabRoom;
  el("tabGlossary").textContent = T.tabGlossary;
  el("modeAuto").textContent = T.modeAuto;
  el("modeKoVi").textContent = T.modeKoVi;
  el("modeViKo").textContent = T.modeViKo;
  el("micLangLabel").textContent = T.micLangLabel;
  el("listenContBtn").textContent = state.continueListen ? T.listenContOn : T.listenContOff;
  el("suggestLabel").textContent = T.suggestLabel;
  el("suggestSub").textContent = T.suggestSub;
  el("jumpNew").textContent = T.jumpNew;
  el("glSearch").placeholder = T.glSearch;
  el("btnGlAdd").textContent = T.glNew;
  el("btnGlExport").textContent = T.glExport;
  el("btnGlImport").textContent = T.glImport;
  el("btnGlReset").textContent = T.glReset;
  el("settingsTitle").textContent = T.settingsTitle;
  el("setShowPronText").textContent = T.setShowPron;
  el("setCancelPrevText").textContent = T.setCancelPrev;
  el("limitNote").textContent = T.limitNote;
  el("glSheetTitle").textContent = T.glNewTitle;
  el("fKoLabel").textContent = T.glKo;
  el("fViLabel").textContent = T.glVi;
  el("fPronLabel").textContent = T.glPron;
  el("fDirLabel").textContent = T.glDir;
  el("fPrioLabel").textContent = T.glPrio;
  el("fCatLabel").textContent = T.glCat;
  el("fAvoidLabel").textContent = T.glAvoid;
  el("fNoteLabel").textContent = T.glNote;
  el("glSheetCancel").textContent = T.cancel;
  el("glSheetSave").textContent = T.save;
  el("glSubGlossary").textContent = T.tabGlossary;
  el("glSubFavs").textContent = T.favTab + " (" + (state.favs || []).length + ")";
  el("importTitle").textContent = T.glImportTitle;
  el("importAddOnly").textContent = T.glImportAddOnly;
  el("importOverwrite").textContent = T.glImportOverwrite;
  el("importCancel").textContent = T.cancel;
  el("helpTitle").textContent = T.helpTitle;
  el("helpBody").textContent = T.helpBody;
  el("helpClose").textContent = T.helpClose;
  el("setShowPron").checked = state.showPron;
  el("setCancelPrev").checked = state.cancelPrev;
  el("micBtnText").textContent = T.micIdle;
  el("glSheetErr").hidden = true;
  el("msgInput").placeholder = T.placeholder;
  el("emptyState").textContent = emptyText();
}

/* ── 대화 비우기 (두 번 눌러야 실행) ── */
var clearArmed = false;
var clearTimer = null;
function onClearClick() {
  if (!clearArmed) {
    clearArmed = true;
    el("clearBtn").textContent = T.clearConfirm;
    clearTimer = setTimeout(function () { clearArmed = false; el("clearBtn").textContent = T.clear; }, 3000);
    return;
  }
  clearTimeout(clearTimer);
  clearArmed = false;
  el("clearBtn").textContent = T.clear;
  if (state.view === "room") {
    fetch("api/clear?room=" + encodeURIComponent(room), { method: "POST" })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (data && data.ok) {
          resetRoomList();
          setStatus(T.cleared);
          toast(T.cleared);
        } else {
          setStatus(T.clearFail);
        }
      })
      .catch(function () { setStatus(T.clearFail); });
  } else if (state.view === "solo") {
    state.soloMsgs = [];
    saveSolo();
    state.editingKey = null;
    renderAll({ toTop: true });
    setStatus(T.cleared);
    toast(T.cleared);
  }
}

function toggleAutoSpeak() {
  state.autoSpeak = !state.autoSpeak;
  lsSet("dual-talk:auto", state.autoSpeak ? "1" : "0");
  el("autoBtn").textContent = state.autoSpeak ? T.autoOn : T.autoOff;
  el("autoBtn").className = "icon-btn" + (state.autoSpeak ? " active" : "");
}

/* ── 이벤트 연결 ── */
function bindEvents() {
  el("tabSolo").addEventListener("click", function () { setView("solo"); });
  el("tabRoom").addEventListener("click", function () { setView("room"); });
  el("tabGlossary").addEventListener("click", function () { setView("glossary"); });

  el("modeAuto").addEventListener("click", function () { setMode("auto", false); });
  el("modeKoVi").addEventListener("click", function () { setMode("ko2vi", false); });
  el("modeViKo").addEventListener("click", function () { setMode("vi2ko", false); });

  el("micLangSel").addEventListener("change", onMicLangChange);
  el("listenContBtn").addEventListener("click", toggleContinue);
  el("listenHelpBtn").addEventListener("click", openHelp);

  el("micBtn").addEventListener("click", toggleMic);
  el("sendBtn").addEventListener("click", send);
  el("autoBtn").addEventListener("click", toggleAutoSpeak);
  el("clearBtn").addEventListener("click", onClearClick);

  var input = el("msgInput");
  input.addEventListener("input", function () { autoGrowInput(); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      send();
    }
  });

  el("chatList").addEventListener("scroll", function () {
    if ((el("chatList").scrollTop || 0) <= 40) el("jumpNew").hidden = true;
  });
  el("jumpNew").addEventListener("click", function () {
    el("chatList").scrollTop = 0;
    el("jumpNew").hidden = true;
  });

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

  el("srcLang").addEventListener("change", function () {
    changeSrcLang(el("srcLang").value);
  });
  el("dstLang").addEventListener("change", function () {
    dst = el("dstLang").value;
    if (dst === src) {
      src = dst === "ko" ? "vi" : "ko";
      fillSelect(srcSelect, src, T.mine);
      fillMicLangSelect();
    }
    lsSet("dual-talk:dst", dst);
    syncUrl();
  });
  el("swapBtn").addEventListener("click", function () {
    var a = src;
    src = dst;
    dst = a;
    fillSelect(srcSelect, src, T.mine);
    fillSelect(dstSelect, dst, T.partner);
    fillMicLangSelect();
    lsSet("dual-talk:src", src);
    lsSet("dual-talk:dst", dst);
    if (state.wantListen && state.listening) restartRec();
    syncUrl();
  });

  if (lsGet("dual-talk:hint") === "closed") el("hintBanner").className = "hint-banner hidden";
  el("hintClose").addEventListener("click", function () {
    el("hintBanner").className = "hint-banner hidden";
    lsSet("dual-talk:hint", "closed");
  });

  el("bigClose").addEventListener("click", closeBig);
  el("bigRotate").addEventListener("click", toggleBigRotate);
  el("bigSpeak").addEventListener("click", bigSpeak);
  el("bigModal").addEventListener("click", function (e) {
    if (e.target === el("bigModal")) closeBig();
  });

  el("glSearch").addEventListener("input", function () {
    if (state.glSub === "favs") { state.favSearch = el("glSearch").value; renderFavs(); }
    else { state.glSearch = el("glSearch").value; renderGlossary(); }
  });
  el("glSubGlossary").addEventListener("click", function () { setGlSub("glossary"); });
  el("glSubFavs").addEventListener("click", function () { setGlSub("favs"); });
  el("btnGlAdd").addEventListener("click", function () { openGlSheet(null); });
  el("btnGlReset").addEventListener("click", function () { state.confirmResetGl = true; renderGlossary(); });
  el("btnGlExport").addEventListener("click", doExport);
  el("btnGlImport").addEventListener("click", function () {
    var f = el("importFile");
    f.value = "";
    try { f.click(); } catch (e) {}
  });
  el("importFile").addEventListener("change", function () {
    var files = el("importFile").files;
    if (files && files[0]) handleImportFile(files[0]);
  });
  el("glSheetCancel").addEventListener("click", closeSheets);
  el("glSheetSave").addEventListener("click", saveGlSheet);
  el("importCancel").addEventListener("click", closeSheets);
  el("importAddOnly").addEventListener("click", function () { applyImport(false); });
  el("importOverwrite").addEventListener("click", function () { applyImport(true); });
  el("helpClose").addEventListener("click", closeSheets);
  el("sheetBackdrop").addEventListener("click", closeSheets);

  el("setShowPron").addEventListener("change", function () {
    state.showPron = !!el("setShowPron").checked;
    lsSet("dual-talk:showPron", state.showPron ? "1" : "0");
    renderAll({ keepScroll: true });
    if (state.glSub === "favs") renderFavs();
  });
  el("setCancelPrev").addEventListener("change", function () {
    state.cancelPrev = !!el("setCancelPrev").checked;
    lsSet("dual-talk:cancelPrev", state.cancelPrev ? "1" : "0");
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (el("bigModal").className.indexOf("open") >= 0) closeBig();
    else if (el("qrModal").className.indexOf("open") >= 0) el("qrModal").className = "modal";
    else if (!el("glSheet").hidden || !el("importSheet").hidden || !el("helpSheet").hidden) closeSheets();
  });
}

/* ── 시작 ── */
function init() {
  loadGlossaryState();
  loadSolo();
  var favsExisted = loadFavs();
  if (!favsExisted) migrateFavsFromSolo();
  fillSelect(srcSelect, src, T.mine);
  fillSelect(dstSelect, dst, T.partner);
  applyStaticText();
  bindEvents();
  setView(state.view, true);
  updateModeUi();
  updateMicUi();
  if (state.view === "solo") setStatus(T.soloReady);
  autoGrowInput();
  if (!state.roomMsgs.length && state.view !== "room") renderAll({ toTop: true });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();

})();
</script>
</body>
</html>
`;
