#!/usr/bin/env python3
"""미리보기용 임시 서버 (배포용 아님) — 화면 확인을 위해 /api만 흉내 낸다."""
import json, re, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs
from pathlib import Path

HTML = Path(__file__).resolve().parent.parent / ".preview" / "index.html"
MESSAGES = {}
SEQ = {"n": 0}

SEED = [
    ("u-host", "ko", "vi", "안녕하세요, 오늘 처음 뵙겠습니다.", "Xin chào, rất vui được gặp anh hôm nay."),
    ("u-guest", "vi", "ko", "Chào anh, anh đến Rạch Giá lâu chưa?", "안녕하세요, 락자에 오신 지 오래됐어요?"),
    ("u-host", "ko", "vi", "두 달 됐어요. 아내 고향이라서 이사 왔습니다.", "Được hai tháng rồi. Tôi chuyển đến vì đây là quê vợ tôi."),
]


def seed(room):
    if room in MESSAGES:
        return
    items = []
    for i, (sid, sl, tl, orig, trans) in enumerate(SEED):
        SEQ["n"] += 1
        items.append({
            "id": SEQ["n"], "senderId": sid, "srcLang": sl, "dstLang": tl,
            "origText": orig, "transText": trans, "translated": True,
            "createdAt": "2026-12-12T14:0%d:00.000Z" % i,
        })
    MESSAGES[room] = items


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, body, ctype="application/json; charset=utf-8"):
        data = body if isinstance(body, bytes) else str(body).encode("utf-8")
        self.send_response(code)
        self.send_header("content-type", ctype)
        self.send_header("cache-control", "no-store")
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        u = urlparse(self.path)
        q = parse_qs(u.query)
        if u.path in ("/", "/index.html"):
            return self._send(200, HTML.read_bytes(), "text/html; charset=utf-8")
        if u.path == "/api/messages":
            room = (q.get("room", [""])[0] or "").upper()
            since = int((q.get("since", ["0"])[0] or 0) or 0)
            seed(room)
            items = MESSAGES.get(room, [])
            return self._send(200, json.dumps({"ok": True, "messages": [m for m in items if m["id"] > since], "lastId": items[-1]["id"] if items else 0}))
        return self._send(404, "not found", "text/plain")

    def do_POST(self):
        u = urlparse(self.path)
        q = parse_qs(u.query)
        length = int(self.headers.get("content-length") or 0)
        body = json.loads(self.rfile.read(length) or b"{}")
        room = (q.get("room", [""])[0] or "").upper()
        seed(room)
        if u.path == "/api/send":
            text = body.get("text", "")
            sl, tl = body.get("srcLang", "ko"), body.get("dstLang", "vi")
            trans = text
            if sl != tl:
                trans = "(미리보기용 번역) " + text
            SEQ["n"] += 1
            msg = {"id": SEQ["n"], "senderId": body.get("senderId", "anon"), "srcLang": sl, "dstLang": tl,
                   "origText": text, "transText": trans, "translated": sl != tl, "createdAt": "2026-12-12T14:10:00.000Z"}
            MESSAGES.setdefault(room, []).append(msg)
            return self._send(200, json.dumps({"ok": True, "message": msg}))
        if u.path == "/api/clear":
            MESSAGES[room] = []
            return self._send(200, json.dumps({"ok": True, "cleared": True}))
        return self._send(404, "not found", "text/plain")


if __name__ == "__main__":
    port = int(sys.argv[1] if len(sys.argv) > 1 else 8766)
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
