#!/usr/bin/env python3
"""408 刷题 · 局域网同步服务（只用 Python 标准库）。

在同一 WiFi 下运行本脚本，手机/平板在应用设置里填窗口显示的地址即可同步。
数据默认保存在用户目录 ~/.408quiz-sync/state.json。
"""
import argparse
import json
import os
import shutil
import socket
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent
DEFAULT_DATA = Path.home() / ".408quiz-sync" / "state.json"


class SyncHandler(SimpleHTTPRequestHandler):
    token = "408"
    data_path = DEFAULT_DATA

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(APP_DIR), **kwargs)

    def log_message(self, fmt, *args):
        print("[%s] %s" % (time.strftime("%H:%M:%S"), fmt % args))

    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Sync-Token")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Access-Control-Max-Age", "86400")

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self._cors()
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _authorized(self):
        return self.headers.get("X-Sync-Token", "") == self.token

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        if self.path.startswith("/sync/"):
            if not self._authorized():
                return self._json(403, {"error": "同步码不正确"})
            if self.path.startswith("/sync/ping"):
                return self._json(200, {"ok": True, "at": int(time.time() * 1000),
                                        "hasState": self.data_path.exists()})
            if self.path.startswith("/sync/pull"):
                if not self.data_path.exists():
                    return self._json(404, {"error": "还没有同步数据"})
                try:
                    data = json.loads(self.data_path.read_text(encoding="utf-8"))
                except Exception:
                    return self._json(500, {"error": "同步数据文件损坏"})
                return self._json(200, data)
            return self._json(404, {"error": "not found"})
        return super().do_GET()

    def do_POST(self):
        if not self.path.startswith("/sync/push"):
            return self._json(404, {"error": "not found"})
        if not self._authorized():
            return self._json(403, {"error": "同步码不正确"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0:
            return self._json(400, {"error": "空数据"})
        if length > 50 * 1024 * 1024:
            return self._json(413, {"error": "数据超过 50MB"})
        raw = self.rfile.read(length)
        try:
            state = json.loads(raw.decode("utf-8"))
        except Exception:
            return self._json(400, {"error": "JSON 无法解析"})
        if not isinstance(state, dict) or not isinstance(state.get("attempts"), dict):
            return self._json(400, {"error": "不是学习记录"})
        self.data_path.parent.mkdir(parents=True, exist_ok=True)
        if self.data_path.exists():
            try:
                shutil.copyfile(self.data_path, self.data_path.with_name("state.prev.json"))
            except OSError:
                pass
        tmp = self.data_path.with_name("state.tmp")
        tmp.write_text(json.dumps(state, ensure_ascii=False), encoding="utf-8")
        os.replace(tmp, self.data_path)
        return self._json(200, {"ok": True, "at": int(time.time() * 1000), "bytes": len(raw)})


def lan_ip():
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect(("8.8.8.8", 80))
        return sock.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        sock.close()


def main():
    parser = argparse.ArgumentParser(description="408 刷题局域网同步服务")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--token", default="408", help="同步码，两台设备需一致")
    parser.add_argument("--data", default=str(DEFAULT_DATA), help="学习记录保存路径")
    args = parser.parse_args()

    SyncHandler.token = args.token
    SyncHandler.data_path = Path(args.data).expanduser()

    server = ThreadingHTTPServer(("0.0.0.0", args.port), SyncHandler)
    ip = lan_ip()
    print("=" * 52)
    print(" 408 刷题 · 局域网同步服务已启动")
    print(" 本机打开：   http://127.0.0.1:%d/" % args.port)
    print(" 手机/平板：  http://%s:%d/" % (ip, args.port))
    print(" 同步码：     %s" % args.token)
    print(" 数据文件：   %s" % SyncHandler.data_path)
    print(" 手机和电脑需在同一 WiFi；同步时保持本窗口开启。")
    print("=" * 52)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n服务已停止")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
