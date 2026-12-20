"""Optional Playwright adapter; only reads the exact ephemeral loopback demo page."""
from urllib.parse import urlsplit

def read_local(url,expected_port,seconds):
    parts=urlsplit(url)
    if not (parts.scheme=="http" and parts.hostname=="127.0.0.1" and parts.port==expected_port and parts.path=="/demo.html" and not parts.query and not parts.fragment and not parts.username):
        raise ValueError("only exact trusted loopback fixture allowed")
    try: from playwright.sync_api import sync_playwright
    except ImportError as exc: raise RuntimeError("Install requirements-11-browser.txt and playwright install chromium") from exc
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        try:
            context=browser.new_context(service_workers="block",java_script_enabled=False)
            context.route("**/*",lambda route: route.continue_() if route.request.url==url and route.request.method=="GET" else route.abort())
            page=context.new_page(); page.goto(url,timeout=int(seconds*1000),wait_until="domcontentloaded")
            return page.locator("#inventory").inner_text(timeout=int(seconds*1000))
        finally: browser.close()
