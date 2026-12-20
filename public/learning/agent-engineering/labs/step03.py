"""Deterministic Playwright script on an ephemeral loopback demo site; no LLM."""
import argparse
from contextlib import contextmanager
import csv
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import secrets
import threading
from urllib.parse import parse_qs

PRODUCTS = [("P001", "机械键盘", "199.00"), ("P002", "无线鼠标", "99.00")]


@contextmanager
def demo_site():
    token = secrets.token_hex(24)

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def reply(self, status, body, headers=()):
            self.send_response(status)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            for key, value in headers:
                self.send_header(key, value)
            self.end_headers()
            self.wfile.write(body.encode())

        def do_GET(self):
            if self.path == "/":
                self.reply(200, '<form method="post" action="/login"><label>用户名<input name="username"></label>'
                    '<label>密码<input name="password" type="password"></label><button>登录</button></form>')
            elif self.path == "/products" and f"session={token}" in self.headers.get("Cookie", "").split("; "):
                rows = "".join("<tr>" + "".join(f"<td>{v}</td>" for v in row) + "</tr>" for row in PRODUCTS)
                self.reply(200, '<h1>演示商品后台</h1><table aria-label="商品"><tbody>' + rows + '</tbody></table>')
            else:
                self.reply(401, "login required")

        def do_POST(self):
            length = int(self.headers.get("Content-Length", "0"))
            if self.path != "/login" or length > 1024:
                self.reply(400, "invalid request")
                return
            fields = parse_qs(self.rfile.read(length).decode())
            if fields == {"username": ["demo"], "password": ["local-only"]}:
                self.reply(303, "", [("Location", "/products"), ("Set-Cookie", f"session={token}; HttpOnly; SameSite=Strict; Path=/")])
            else:
                self.reply(401, "invalid credentials")

    httpd = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{httpd.server_port}"
    finally:
        httpd.shutdown()
        httpd.server_close()
        thread.join()


def run(workdir):
    from playwright.sync_api import sync_playwright
    workdir.mkdir(parents=True, exist_ok=True)
    with demo_site() as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        try:
            context = browser.new_context(accept_downloads=False)
            context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(url + "/") else route.abort())
            page = context.new_page()
            page.set_default_timeout(5000)
            page.goto(url)
            page.get_by_label("用户名").fill("demo")
            page.get_by_label("密码").fill("local-only")
            page.get_by_role("button", name="登录").click()
            page.wait_for_url(url + "/products")
            rows = page.get_by_role("table", name="商品").locator("tbody tr").all()
            data = [row.locator("td").all_text_contents() for row in rows]
            if data != [list(row) for row in PRODUCTS]:
                raise RuntimeError("unexpected fixture data")
            with (workdir / "products.csv").open("w", encoding="utf-8-sig", newline="") as handle:
                writer = csv.writer(handle)
                writer.writerow(["sku", "name", "price"])
                writer.writerows(data)
            page.screenshot(path=str(workdir / "products.png"))
            print("LOCAL DETERMINISTIC SCRIPT; products=2; wrote products.csv and products.png")
        finally:
            browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--demo", action="store_true", required=True)
    parser.add_argument("--workdir", type=Path, required=True)
    run(parser.parse_args().workdir)
