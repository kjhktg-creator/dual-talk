#!/usr/bin/env python3
"""dual-talk 로컬 검증: 문법 파싱 + HTML 추출 + DO 동작 테스트 준비"""
import re, sys, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = ROOT / "src"

ui = (src / "ui.js").read_text(encoding="utf-8")
m = re.fullmatch(r"\s*//[^\n]*\n(//[^\n]*\n)*export const HTML = `(.*)`;\s*", ui, re.S)
if not m:
    print("FAIL: ui.js 템플릿 리터럴 구조를 찾지 못함")
    sys.exit(1)
html = m.group(2)
if "\\`" in html:
    print("FAIL: 백틱 이스케이프 발견")
    sys.exit(1)
if "${" in html:
    print("FAIL: 템플릿 보간 ${ 발견")
    sys.exit(1)

# 실제 브라우저가 받는 HTML과 동일하게 이스케이프 해제
html_out = html.replace("\\\\n", "\\n").replace("\\\\t", "\\t")
build = ROOT / ".preview"
build.mkdir(exist_ok=True)
out = build / "index.html"
out.write_text(html_out, encoding="utf-8")
print("OK: HTML 추출 ->", out, len(html_out), "bytes")

# 인라인 스크립트 추출
scripts = re.findall(r"<script>(.*?)</script>", html, re.S)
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
check("src/ui.js (module)", ui, module=True)
for i, s in enumerate(scripts):
    check("inline script #%d" % i, s)

# HTML 구조 기본 점검
for need in ['id="shareBtn"', 'id="qrModal"', 'id="bigModal"', 'id="micBtn"', 'id="srcLang"', 'id="dstLang"', 'id="chatList"']:
    if need not in html_out:
        print("FAIL: missing", need); sys.exit(1)
if "innerHTML" in html_out:
    print("FAIL: innerHTML 사용 발견")
    sys.exit(1)
print("OK: 필수 요소 존재, innerHTML 미사용")
