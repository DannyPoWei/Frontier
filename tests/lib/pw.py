"""瀏覽器測試共用工具：啟動本機伺服器、用「模擬 Firebase」取代網路、開啟遊戲頁面。
環境變數 CHROME_PATH 可指定瀏覽器執行檔（沒設定就用 Playwright 內建的 Chromium）。"""
import os,re,subprocess,time
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));TESTS=os.path.dirname(HERE);ROOT=os.path.dirname(TESTS);OUT=os.path.join(TESTS,"out")
os.makedirs(OUT,exist_ok=True)
MOCK=open(os.path.join(HERE,"mock-firebase.js"),encoding="utf-8").read()
def serve(port):
    p=subprocess.Popen(["python3","-m","http.server",str(port),"-d",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.8);return p
async def launch(p):
    return await p.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None,args=["--no-sandbox"])
async def newpage(ctx,errs,url):
    """url 含 simple.html → 簡易帳號模式（拿掉 apiKey）；其餘 → 正式登入模式。實際載入的都是 index.html。"""
    simple="simple.html" in url;port=re.search(r":(\d+)/",url).group(1)
    pg=await ctx.new_page();pg.on("pageerror",lambda e:errs.append(str(e)))
    async def gs(r):
        body=MOCK if "firebase-app-compat" in r.request.url else ""
        await r.fulfill(body=body,content_type="application/javascript")
    async def cfg(r):
        t=open(os.path.join(ROOT,"js","config.js"),encoding="utf-8").read()
        if simple:t=re.sub(r'apiKey:"[^"]*"','apiKey:""',t)
        await r.fulfill(body=t,content_type="application/javascript")
    await pg.route("**/*gstatic.com/**",gs);await pg.route("**/js/config.js*",cfg)
    await pg.goto(f"http://localhost:{port}/index.html");await pg.wait_for_timeout(400);return pg
class Checks:
    def __init__(s):s.fails=[]
    def __call__(s,c,m):
        print(("ok   " if c else "FAIL ")+m)
        if not c:s.fails.append(m)
