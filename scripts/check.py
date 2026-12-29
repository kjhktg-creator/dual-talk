#!/usr/bin/env python3
"""dual-talk 로컬 검증: 문법 파싱 + HTML 추출(기본 용어집 주입) + 필수 요소 점검"""
import re, sys, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = ROOT / "src"

ui = (src / "ui.js").read_text(encoding="utf-8")
m = re.fullmatch(r"\s*//[^\n]*\n(//[^\n]*\n)*export const HTML = `(.*)`;\s*", ui, re.S)
if not m:
    print("FAIL: ui.js 템플릿 리터럴 구조를 찾지 못함")
    sys.exit(1)
tpl = m.group(2)
if "\\`" in tpl:
    print("FAIL: 백틱 이스케이프 발견")
    sys.exit(1)
if "${" in tpl:
    print("FAIL: 템플릿 보간 ${ 발견")
    sys.exit(1)

# 템플릿 리터럴 평가와 같게: 두 번 적은 역슬래시를 한 번으로 되돌린다
html_out = tpl.replace("\\\\", "\\")

# 기본 용어집(src/glossary.js)을 서빙 때와 똑같이 /*__GLOSSARY_JSON__*/ 자리에 넣는다
gl_src = (src / "glossary.js").read_text(encoding="utf-8")
gm = re.search(r"export const DEFAULT_GLOSSARY = (\[.*?\]);", gl_src, re.S)
if not gm:
    print("FAIL: glossary.js에서 DEFAULT_GLOSSARY를 찾지 못함")
    sys.exit(1)
glossary = json.loads(gm.group(1))
if len(glossary) != 129:
    print("FAIL: 기본 용어집이 129개가 아님 ->", len(glossary))
    sys.exit(1)
needle = "/*__GLOSSARY_JSON__*/"
if needle not in html_out:
    print("FAIL: 용어집 자리표시자 없음")
    sys.exit(1)
html_out = html_out.replace(needle, "var EMBEDDED_GLOSSARY = " + json.dumps(glossary, ensure_ascii=False) + ";")

build = ROOT / ".preview"
build.mkdir(exist_ok=True)
out = build / "index.html"
out.write_text(html_out, encoding="utf-8")
print("OK: HTML 추출 ->", out, len(html_out), "bytes")

# 인라인 스크립트 추출
scripts = re.findall(r"<script>(.*?)</script>", html_out, re.S)
print("inline scripts:", len(scripts))
(build / "inline.js").write_text("\n".join(scripts), encoding="utf-8")

# esprima로 JS 문법 검사
try:
    import esprima
except ImportError:
    print("SKIP: esprima 없음")
    sys.exit(0)

def check(path, code, module=False):
    try:
        esprima.parseScript(code) if not module else esprima.parseModule(code)
        print("OK syntax:", path)
    except Exception as e:
        print("FAIL syntax:", path, "->", e)
        sys.exit(1)

check("src/index.js", (src / "index.js").read_text(encoding="utf-8"), module=True)
check("src/engine.js", (src / "engine.js").read_text(encoding="utf-8"), module=True)
check("src/glossary.js", gl_src, module=True)
check("src/ui.js (module)", ui, module=True)
for i, s in enumerate(scripts):
    check("inline script #%d" % i, s)

# HTML 구조 기본 점검 (기존 QR 2인 방 요소 + 새 기능 요소)
for need in [
    'id="shareBtn"', 'id="qrModal"', 'id="bigModal"', 'id="micBtn"', 'id="srcLang"', 'id="dstLang"', 'id="chatList"',
    'id="tabSolo"', 'id="tabRoom"', 'id="tabGlossary"', 'id="listenContBtn"', 'id="micLangSel"',
    'id="modeAuto"', 'id="modeKoVi"', 'id="modeViKo"', 'id="replyChips"', 'id="suggestWrap"',
    'id="bigRotate"', 'id="bigSpeak"', 'id="interimBar"', 'id="jumpNew"', 'id="glossaryPanel"',
    'id="glList"', 'id="glSearch"', 'id="btnGlExport"', 'id="btnGlImport"', 'id="glSheet"',
    'viewport-fit=cover', 'env(safe-area-inset-bottom)', 'manifest.webmanifest',
    'id="glSubGlossary"', 'id="glSubFavs"', 'id="favList"', 'dual_talk_favs_v1', '지역명',
    'SpeechRecognition', 'webkitSpeechRecognition', 'speechSynthesis', 'localStorage',
]:
    if need not in html_out:
        print("FAIL: missing", need); sys.exit(1)
if "innerHTML" in html_out:
    print("FAIL: innerHTML 사용 발견")
    sys.exit(1)
print("OK: 필수 요소 존재, innerHTML 미사용, 기본 용어집 %d개 주입" % len(glossary))
