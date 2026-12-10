
import asyncio,json,sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"lib"))
from pw import *
PORT=8767
srv=serve(PORT)
fails=[]
def ok(c,m):
    print(("ok   " if c else "FAIL ")+m)
    if not c: fails.append(m)
async def mk(ctx,errs,url): return await newpage(ctx,errs,url)
started=lambda pg:pg.evaluate("document.getElementById('uStart').style.display=='none'&&!!me")
async def main():
  U=f"http://localhost:{PORT}/auth.html"
  async with async_playwright() as p:
    b=await launch(p)
    ctx=await b.new_context(viewport={"width":1000,"height":680});errs=[]
    S=await mk(ctx,errs,f"http://localhost:{PORT}/simple.html")
    ok(not await S.is_visible("#uGoogle"),"簡易模式不顯示 Google 按鈕");await S.close()
    A=await mk(ctx,errs,U)
    ok(await A.is_visible("#uGoogle"),"正式登入模式顯示 Google 按鈕")
    # 先用電子郵件註冊「勇者甲」，占用名稱
    await A.click("#tNew");await A.fill("#uName","勇者甲");await A.fill("#uPw","secret1");await A.click("#uGo");await A.wait_for_timeout(1500)
    ok(await started(A),"電子郵件註冊成功")
    db=await A.evaluate("window.__mockdb()")
    ok("names" in db["evana"] and len(db["evana"]["names"])==1,"名稱登記表已建立")
    await A.evaluate("logout()");await A.wait_for_timeout(1200)
    # 取消 Google 視窗
    await A.evaluate("window.__gid=''");await A.click("#uGoogle");await A.wait_for_timeout(500)
    ok("取消" in await A.inner_text("#uErr"),"取消 Google 視窗有提示："+await A.inner_text("#uErr"))
    # Google 新玩家
    await A.evaluate("window.__gid='GOOGLE_USER_1'");await A.click("#uGoogle");await A.wait_for_timeout(800)
    ok(not await started(A),"Google 登入後尚無角色 → 先取名")
    ok(not await A.is_visible("#uPw") and await A.is_visible("#uCreate") and not await A.is_visible("#uGoogle"),"畫面切到建立角色（無密碼欄、無 Google 按鈕）")
    await A.screenshot(path=OUT+"/s_google_create.png")
    await A.fill("#uName","勇者甲");await A.click("#uGo");await A.wait_for_timeout(800)
    ok("已被使用" in await A.inner_text("#uErr") and not await started(A),"Google 玩家不能用電子郵件玩家的名稱："+await A.inner_text("#uErr"))
    await A.click("#uRaces button:has-text('人魚')");await A.select_option("#uCls","魔法師")
    await A.fill("#uName","谷歌俠");await A.click("#uGo");await A.wait_for_timeout(1500)
    ok(await started(A) and await A.evaluate("me.n=='谷歌俠'&&me.r=='人魚'&&me.c=='魔法師'"),"Google 玩家取名後進入遊戲")
    await A.evaluate("me.g+=321;save()");await A.wait_for_timeout(3200)
    db=await A.evaluate("window.__mockdb()")
    ch=db["evana"]["chars"]["GOOGLE_USER_1"];cd=json.loads(ch["d"])
    ok(cd["g"]==421 and ch["n"]=="谷歌俠","雲端 chars/{uid} 存檔正確（g=%s）"%cd["g"])
    ok(len([v for v in db["evana"]["names"].values() if v=="GOOGLE_USER_1"])==1,"名稱登記到這個 Google uid")
    # 重新整理 → 繼續
    await A.reload();await A.wait_for_timeout(600)
    ok(await A.is_visible("#uSaved") and "谷歌俠" in await A.inner_text("#uCont"),"重新整理後顯示「繼續：谷歌俠」")
    await A.click("#uCont");await A.wait_for_timeout(900)
    ok(await started(A) and await A.evaluate("me.g")==421,"一鍵繼續並讀回雲端存檔")
    # 登出再用 Google 登入 → 直接進遊戲
    await A.evaluate("logout()");await A.wait_for_timeout(1200)
    await A.evaluate("window.__gid='GOOGLE_USER_1'");await A.click("#uGoogle");await A.wait_for_timeout(1500)
    ok(await started(A) and await A.evaluate("me.n")=="谷歌俠","重新用 Google 登入直接進入既有角色")
    await A.evaluate("logout()");await A.wait_for_timeout(1200)
    # 電子郵件註冊不能用 Google 玩家的名稱，且不留下半成品帳號
    await A.click("#tNew");await A.fill("#uName","谷歌俠");await A.fill("#uPw","another1");await A.click("#uGo");await A.wait_for_timeout(1500)
    ok("已被使用" in await A.inner_text("#uErr") and not await started(A),"電子郵件註冊不能搶 Google 玩家的名稱："+await A.inner_text("#uErr"))
    users=await A.evaluate("JSON.parse(localStorage.__mockauth).users")
    ok(not any("谷歌俠".encode().hex() in k for k in users),"被拒的註冊沒有留下半成品帳號")
    ok(not errs,"沒有頁面 JS 錯誤："+(errs[0][:160] if errs else ""))
    await b.close()
  srv.terminate();print("\n失敗項目：",fails if fails else "無")
asyncio.run(main())
