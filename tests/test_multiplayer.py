import asyncio,json,sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"lib"))
from pw import *
PORT=8765
srv=serve(PORT)
fails=[]
def ok(c,m):
    print(("ok   " if c else "FAIL ")+m)
    if not c: fails.append(m)

async def mkpage(ctx,url,errs): return await newpage(ctx,errs,url)
async def register(pg,name,pw,race=None,cls=None):
    await pg.click("#tNew");await pg.fill("#uName",name);await pg.fill("#uPw",pw)
    if race: await pg.click(f"#uRaces button:has-text('{race}')")
    if cls: await pg.select_option("#uCls",cls)
    await pg.click("#uGo");await pg.wait_for_timeout(1500)
async def login(pg,name,pw):
    await pg.click("#tLogin");await pg.fill("#uName",name);await pg.fill("#uPw",pw)
    await pg.click("#uGo");await pg.wait_for_timeout(1500)
started=lambda pg:pg.evaluate("document.getElementById('uStart').style.display=='none'&&!!me")
async def db(pg): return await pg.evaluate("window.__mockdb()")

async def main():
  async with async_playwright() as p:
    b=await launch(p)
    for mode,url in [("simple",f"http://localhost:{PORT}/simple.html"),("auth",f"http://localhost:{PORT}/auth.html")]:
      print(f"\n===== 模式：{mode} =====")
      ctx=await b.new_context(viewport={"width":1000,"height":640});errs=[]
      A=await mkpage(ctx,url,errs)
      warn=await A.inner_text("#uWarn")
      ok((mode=="simple")==("簡易帳號" in warn),f"簡易模式警語顯示正確（{warn[:12]!r}）")
      ok(await A.evaluate("MODE")==mode,"MODE="+mode)
      # 註冊
      await register(A,"勇者甲","secret1","風行者","弓箭手")
      ok(await started(A),"註冊後進入遊戲")
      ok(await A.evaluate("me.n=='勇者甲'&&me.r=='風行者'&&me.c=='弓箭手'"),"角色資料正確")
      await A.evaluate("me.g+=777;save()");await A.wait_for_timeout(3200)
      d=await db(A);ev=d["evana"]
      node=(ev.get("chars") or {}).values().__iter__().__next__() if mode=="auth" else list(ev["acct"].values())[0]
      cd=json.loads(node["d"])
      ok(cd["g"]==877,f"雲端存檔含最新金幣 (g={cd['g']})")
      ok(node.get("n")=="勇者甲" and node.get("lv")==1,"雲端摘要欄位 n/lv")
      if mode=="simple": ok(len(list(ev["acct"].values())[0]["h"])==64,"密碼只存雜湊(64 hex)，不含明文"); ok("secret1" not in json.dumps(d),"資料庫中找不到明文密碼")
      ok(len(ev["players"])==1,"在線玩家節點已建立")
      await A.wait_for_timeout(2500);ok(await A.evaluate("document.getElementById('uMap').textContent.includes('已同步')"),"HUD 顯示 ☁ 已同步："+(await A.inner_text("#uMap"))[-12:])
      # 同名註冊 → 被拒
      B0=await mkpage(ctx,url,errs);await register(B0,"勇者甲","other99")
      ok("已被使用" in await B0.inner_text("#uErr"),"重複名稱被拒："+await B0.inner_text("#uErr"))
      await B0.close()
      # 重新整理後登入，讀回雲端存檔
      await A.reload();await A.wait_for_timeout(400)
      if mode=="auth":
        ok(await A.is_visible("#uSaved"),"auth：瀏覽器記得登入 → 顯示「繼續」")
        await A.click("#uCont");await A.wait_for_timeout(800)
        ok(await started(A) and await A.evaluate("me.g")==877,"auth：一鍵繼續並讀回雲端存檔")
        await A.evaluate("logout()");await A.wait_for_timeout(1200)
        await A.wait_for_timeout(400)
      await login(A,"勇者甲","wrongpw1")
      ok(not await started(A) and "錯誤" in await A.inner_text("#uErr"),"錯誤密碼被拒："+await A.inner_text("#uErr"))
      await login(A,"勇者甲","secret1")
      ok(await started(A) and await A.evaluate("me.g")==877,"重新登入後金幣 877 還在（雲端存檔有效）")
      # 另一個玩家
      B=await mkpage(ctx,url,errs);await register(B,"勇者乙","bbbbbb","矮人","戰士")
      ok(await started(B),"第二位玩家加入")
      # 互相看到移動
      await A.evaluate("warp(CITIES[0].i,10*32,20*32)");await B.evaluate("warp(CITIES[0].i,12*32,20*32)");await A.wait_for_timeout(800)
      ids=await B.evaluate("Object.keys(OTH)");ok(len(ids)==1,"B 看得到 A（OTH=1）")
      await A.evaluate("tgt=null;dest={x:me.x+200,y:me.y}");await A.wait_for_timeout(1500)
      ax=await A.evaluate("me.x");bx=await B.evaluate("Object.values(OTH)[0].x")
      ok(abs(ax-bx)<40 and ax>10*32+100,f"B 看到 A 在走動：A.x={ax:.0f} B看到 {bx}")
      ok(await B.evaluate("Object.values(OTH)[0].r")=="風行者","B 看到 A 的種族/外觀資料")
      # 聊天泡泡 + 稱號
      await A.evaluate("sendChat('大家好～')");await A.wait_for_timeout(700)
      ok(await B.evaluate("Object.keys(BUB).length>0&&Object.values(BUB)[0].s=='大家好～'"),"B 收到 A 的聊天泡泡")
      ok("大家好" in await B.inner_text("#uLog"),"聊天紀錄同步")
      # 進同一張地圖、打稀有怪與 BOSS
      boss=await A.evaluate("(()=>{const c=cid(5,0),s=scn(c),b=s.mons[s.bi];return[b.hx,b.hy,s.bi,b.mhp,c]})()")
      for pg in (A,B): await pg.evaluate(f"warp({boss[4]},{boss[0]-70},{boss[1]});grace=0;me.lv=18;me.hp=mhp();")
      await A.wait_for_timeout(400);await A.evaluate("update(.016)")
      ok(await A.evaluate("askOn")==boss[2],"靠近 BOSS 跳出詢問")
      await A.screenshot(path=OUT+f"/s_ask_{mode}.png")
      await A.click("#uAsk button:has-text('挑戰')");await B.wait_for_timeout(100)
      await B.wait_for_timeout(400);await B.evaluate("update(.016)");ok(await B.evaluate("askOn")==boss[2],"B 也被詢問");await B.click("#uAsk button:has-text('挑戰')")
      await A.wait_for_timeout(500)
      ok(await A.evaluate("bt&&bt.boss")==1 and await B.evaluate("bt&&bt.boss")==1,"A、B 同時在 BOSS 戰")
      # 在線 flag：另一邊看到 ⚔
      await A.wait_for_timeout(300)
      ok(await A.evaluate("Object.values(OTH).some(o=>o.f==2)"),"A 看到 B 正在討伐 BOSS (f=2)")
      # 兩邊各打幾下
      async def hit(pg,n):
        for _ in range(n):
          await pg.evaluate("bt.pb=1");await pg.wait_for_timeout(120)
          await pg.evaluate("bAct('普攻')");await pg.wait_for_timeout(750)
      await hit(A,2)
      for _ in range(60):
        if await B.evaluate("(bt.dealt||0)")>=150: break
        await hit(B,1)
      hpA=await A.evaluate("bt.mh");hpB=await B.evaluate("bt.mh")
      cloud=(await db(A))["evana"]["mon"][str(boss[4])][str(boss[2])]["hp"]
      dA=await A.evaluate("bt.dealt||0");dB=await B.evaluate("bt.dealt||0")
      ok(cloud<boss[3] and cloud==min(hpA,hpB) and abs(cloud-(boss[3]-dA-dB))<=0,f"BOSS 共用血量 {boss[3]}→{cloud}（A 打 {dA}、B 打 {dB}）")
      ok(hpA==cloud and hpB==cloud,"A、B 畫面上的 BOSS 血量一致（共用）")
      await B.screenshot(path=OUT+f"/s_boss_battle_{mode}.png")
      # 把 BOSS 血量壓低，讓 A 補最後一刀
      await A.evaluate(f"txn('mon/{boss[4]}/{boss[2]}',cur=>({{hp:5,t:SV}}),()=>{{}})");await A.wait_for_timeout(500)
      for _ in range(10): # 命中率不是 100%：打到結束為止（順便補血，避免被 BOSS 反殺造成測試不穩）
        if await A.evaluate("bt.ph")!="run": break
        await A.evaluate("me.hp=mhp()");await hit(A,1)
      await A.wait_for_timeout(400)
      ok(await A.evaluate("bt.ph")=="end" and await A.evaluate("bt.res")=="win","A 擊倒 BOSS（致命一擊）")
      ok(await B.evaluate("bt.ph")=="end" and await B.evaluate("bt.res")=="win","B 的戰鬥同步結束（勝利）")
      ok(await A.evaluate("me.bk.水")==1 and "海妖王冠" in await A.evaluate("Object.keys(me.bag)"),"A 獲得王核與討伐記錄")
      ok(await B.evaluate("me.bk.水")==1 and await B.evaluate("(bt.dealt||0)")>=114,f"B 貢獻 {await B.evaluate('bt.dealt')}（≥3%=114）也獲得報酬")
      ok("致命一擊" in await B.inner_text("#uLog"),"公告：致命一擊 傳到所有人聊天室")
      ok(await A.evaluate("me.qd['b水']===1&&me.ti=='海妖終結者'"),"手札：BOSS 討伐達成並取得稱號")
      await A.evaluate("bEnd()");await B.evaluate("bEnd()");await A.wait_for_timeout(600)
      await A.evaluate("showPanel('qs')");await A.screenshot(path=OUT+f"/s_quest_{mode}.png")
      ok(await B.evaluate("Object.values(OTH)[0].ti")=="海妖終結者","B 看到 A 頭上的稱號")
      # 傳說鍛造的解鎖條件
      await A.evaluate("warp(CITIES[0].i,W/2*TS+16,H/2*TS+16)")
      ok(await A.evaluate("(()=>{fg={s:'w',e:'火',t:4};return !!forgeH().includes('需要先討伐')})()"),"未討伐火 BOSS：火系傳說鎖定")
      ok(await A.evaluate("(()=>{fg={s:'w',e:'水',t:4};return !forgeH().includes('需要先討伐')})()"),"已討伐水 BOSS：水系傳說解鎖")
      # 同帳號第二處登入 → 踢掉第一個
      A2=await mkpage(ctx,url,errs)
      await login(A2,"勇者甲","secret1")
      ok(await started(A2),"同帳號在新分頁登入")
      await A.wait_for_timeout(600)
      ok(await A.evaluate("kicked")==1 and await A.is_visible("#uOver"),"舊連線被踢下線並顯示提示")
      await A.screenshot(path=OUT+f"/s_kicked_{mode}.png")
      # 登出
      await B.evaluate("logout()");await B.wait_for_timeout(1200)
      ok(await B.is_visible("#uStart"),"登出後回到登入畫面")
      pl=(await db(A2))["evana"]["players"];ok(len(pl)<=2,f"登出後線上節點清掉（剩 {len(pl)}）")
      ok(not errs,"沒有頁面 JS 錯誤："+(errs[0][:150] if errs else ""))
      await ctx.close()
    # 單機試玩
    print("\n===== 單機試玩 =====")
    ctx=await b.new_context(viewport={"width":1000,"height":640});errs=[]
    A=await mkpage(ctx,f"http://localhost:{PORT}/simple.html",errs)
    await A.click("#uLocal");await A.fill("#uName","獨行俠");await A.click("#uGo");await A.wait_for_timeout(600)
    ok(await started(A) and await A.evaluate("MODE")=="local","單機模式可開始")
    ok("evana" not in json.dumps(await db(A)) ,"單機不寫入雲端")
    ok(not errs,"單機沒有 JS 錯誤")
    await b.close()
  srv.terminate()
  print("\n失敗項目：",fails if fails else "無")
asyncio.run(main())
