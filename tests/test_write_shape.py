import asyncio,json,sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"lib"))
from pw import *
PORT=8768
srv=serve(PORT)
async def mk(ctx,errs): return await newpage(ctx,errs,f'http://localhost:{PORT}/auth.html')
async def reg(pg,n,pw):
    await pg.click("#tNew");await pg.fill("#uName",n);await pg.fill("#uPw",pw);await pg.click("#uGo");await pg.wait_for_timeout(1500)
async def main():
  async with async_playwright() as p:
    b=await launch(p)
    ctx=await b.new_context(viewport={"width":1000,"height":640});errs=[]
    A=await mk(ctx,errs);await reg(A,"甲甲","secret1")
    B=await mk(ctx,errs);await B.evaluate("window.__gid='G9'");await B.click("#uGoogle");await B.wait_for_timeout(700)
    await B.fill("#uName","乙乙");await B.click("#uGo");await B.wait_for_timeout(1500)
    for pg in (A,B): await pg.evaluate("toMap(1);me.lv=18;me.hp=mhp();grace=0")
    # 採集、普通怪（勝利／逃跑／鎖定解除）、稱號、聊天、公告、轉職
    await A.evaluate("me.ep=100;gather(0)");await A.wait_for_timeout(300)
    await A.evaluate("setTi('');sendChat('hi');announce('測試公告');me.ti='x';push(true)");await A.wait_for_timeout(300)
    await A.evaluate("(()=>{const m=MAPS[1].mons[0];me.x=m.hx;me.y=m.hy;engage(0)})()");await A.wait_for_function("bt&&bt.ph!='wait'",timeout=8000)
    await A.evaluate("bt.pb=1");await A.wait_for_timeout(200);await A.evaluate("bAct('逃跑')");await A.wait_for_timeout(1200)
    await A.evaluate("if(bt&&bt.ph=='end')bEnd();grace=0;bt=null;($('uBattle').style.display='none')")
    await A.evaluate("(()=>{const m=MAPS[1].mons[1];me.x=m.hx;me.y=m.hy;grace=0;engage(1)})()");await A.wait_for_function("bt&&bt.ph!='wait'",timeout=8000)
    await A.evaluate("bt.mh=1;bt.pb=1");await A.wait_for_timeout(200);await A.evaluate("bAct('普攻')");await A.wait_for_timeout(1500)
    await A.evaluate("if(bt)bEnd()")
    # BOSS：兩人打，B 補最後一刀
    boss=await A.evaluate("(()=>{const m=MAPS[1].mons;const b=m[m.length-1];return[b.hx,b.hy,m.length-1]})()")
    for pg in (A,B): await pg.evaluate(f"me.x={boss[0]-70};me.y={boss[1]};grace=0;")
    await A.wait_for_timeout(400)
    for pg in (A,B): await pg.evaluate(f"askBoss({boss[2]});goBoss()")  # 不靠遊戲迴圈觸發詢問，避免背景分頁計時不穩
    await A.wait_for_timeout(400)
    for pg in (A,B):
        for _ in range(3):
            await pg.evaluate("bt.pb=1");await pg.wait_for_timeout(150);await pg.evaluate("bAct('普攻')");await pg.wait_for_timeout(800)
    await B.evaluate(f"txn('mon/1/{boss[2]}',cur=>({{hp:3,t:SV}}),()=>{{}})");await B.wait_for_timeout(300)
    for _ in range(4):
        await B.evaluate("if(bt&&bt.ph=='run'){bt.pb=1}");await B.wait_for_timeout(150);await B.evaluate("if(bt&&bt.ph=='run')bAct('普攻')");await B.wait_for_timeout(800)
    await A.wait_for_timeout(1200)
    await A.evaluate("save();flush()");await B.evaluate("save();flush()");await A.wait_for_timeout(500)
    await A.evaluate("logout()");await A.wait_for_timeout(1000)
    log=json.loads(await B.evaluate("localStorage.__wlog||'[]'"))
    json.dump(log,open(OUT+"/wlog.json","w"),ensure_ascii=False)
    print("writes logged:",len(log),"page errors:",errs)
    await b.close()
  srv.terminate()
asyncio.run(main())
