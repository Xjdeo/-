"""يشغّل اختبار Playwright من tools/tests دون خادم: تُقدَّم طلبات http://127.0.0.1:PORT/ من مجلد الموقع على القرص.
الاستعمال (من جذر masar-tarbawi): python3 tools/run_routed.py . tools/tests/e2e.py
عُدّ الإخفاقات بالأسطر التي تبدأ بـ «FAIL » (بمسافة)."""
import glob as _glob
import sys, os, runpy, mimetypes
from urllib.parse import urlparse, unquote
from playwright.async_api import Browser, BrowserContext, BrowserType
ROOT = os.path.abspath(sys.argv[1]); TEST = sys.argv[2]
# متصفح Chromium المثبت مسبقًا في بيئة Claude Code السحابية؛ إن لم يوجد يستعمل Playwright متصفحه الافتراضي
_c = sorted(_glob.glob('/opt/pw-browsers/chromium-*/chrome-linux64/chrome'))
CHROME = _c[-1] if _c else None
mimetypes.add_type('font/woff2', '.woff2'); mimetypes.add_type('image/webp', '.webp')
async def handler(route):
    u = urlparse(route.request.url); p = unquote(u.path).lstrip('/') or 'index.html'
    f = os.path.join(ROOT, p)
    if os.path.isdir(f): f = os.path.join(f, 'index.html')
    if not os.path.abspath(f).startswith(ROOT) or not os.path.isfile(f):
        await route.fulfill(status=404, body='not found'); return
    await route.fulfill(status=200, body=open(f, 'rb').read(), content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
_nc, _np = Browser.new_context, Browser.new_page
async def new_context(self, *a, **k):
    c = await _nc(self, *a, **k); await c.route('http://127.0.0.1:*/**', handler); await c.route('http://localhost:*/**', handler); return c
async def new_page(self, *a, **k):
    c = await new_context(self, *a, **k); pg = await c.new_page(); return pg
_launch = BrowserType.launch
async def launch(self, *a, **k):
    if CHROME: k.setdefault('executable_path', CHROME)
    return await _launch(self, *a, **k)
BrowserType.launch = launch
Browser.new_context = new_context; Browser.new_page = new_page
import playwright.sync_api as S
def shandler(route):
    u = urlparse(route.request.url); p = unquote(u.path).lstrip('/') or 'index.html'
    f = os.path.join(ROOT, p)
    if os.path.isdir(f): f = os.path.join(f, 'index.html')
    if not os.path.abspath(f).startswith(ROOT) or not os.path.isfile(f): route.fulfill(status=404, body='not found'); return
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
_snc, _sl = S.Browser.new_context, S.BrowserType.launch
def snew_context(self, *a, **k):
    c = _snc(self, *a, **k); c.route('http://127.0.0.1:*/**', shandler); c.route('http://localhost:*/**', shandler); return c
def snew_page(self, *a, **k): return snew_context(self, *a, **k).new_page()
def slaunch(self, *a, **k):
    if CHROME: k.setdefault('executable_path', CHROME)
    return _sl(self, *a, **k)
S.Browser.new_context = snew_context; S.Browser.new_page = snew_page; S.BrowserType.launch = slaunch
sys.argv = [TEST]
runpy.run_path(TEST, run_name='__main__')
