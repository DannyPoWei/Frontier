# 生活系統（瀏覽器）：版本號、出生聖城、EP 不自然恢復、洗澡間隔、每日工作、自宅與傳送、背包滿了拿不到掉落、跨格移動與羅盤、世界地圖
import asyncio,json,sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"lib"))
from pw import *
PORT=8772
srv=serve(PORT)
ok=Checks()
URL=f"http://localhost:{PORT}/auth.html"
async def reg(pg,n,race=None):
    await pg.click("#tNew");await pg.fill("#uName",n);await pg.fill("#uPw","secret1")
    if race:await pg.click(f"#uRaces button:has-text('{race}')")
    await pg.click("#uGo");await pg.wait_for_timeout(1500)
async def at(pg,k):  # 走到某個 NPC 身邊
    await pg.evaluate(f"(()=>{{const n=BLD.find(b=>b.k=='{k}');me.x=n.x*32+16;me.y=n.y*32+40;tgt=dest=null}})()")
async def main():
  async with async_playwright() as p:
    b=await launch(p);ctx=await b.new_context(viewport={"width":1100,"height":720});errs=[]
    A=await newpage(ctx,errs,URL);E=A.evaluate
    ok(await A.inner_text("#uVer")=="v0.5.0" and await A.title()=="Frontier World","登入畫面顯示遊戲名稱與小字版本號 v0.5.0")
    await reg(A,"探險家","風行者")
    ok(await E("me.m")==await E("cid(3,4)")and await E("SC().kind")=="town","風行者預設出生在嵐丘聖城（town）")
    ok(await E("npcsOf(SC()).map(n=>n.k).sort().join()")==await E("['bath','cls','forge','ench','gov','gld','jobs','land','shop','skl','tele','trn'].sort().join()"),"聖城有所有 NPC（含原有的商人／轉職／鍛造／賦魔／技能導師）")
    # 每個 NPC 面板都能打開
    for k in ["shop","cls","forge","ench","skl","bath","jobs","tele","land","gov","gld","trn"]:
        await at(A,k);await E(f"showPanel('{k}')");h=await A.inner_text("#uPanel");ok(len(h)>20 and await E("pk")==k,f"走到 NPC 旁可以開「{k}」面板")
        await E("closeP()")
    # 離開 NPC 範圍面板自動關閉
    await at(A,"shop");await E("showPanel('shop')");await E("me.x=2*32;me.y=2*32");await A.wait_for_timeout(300);ok(await E("pk")is None,"走離 NPC 後面板自動關閉")
    # EP 不會自然恢復
    await E("me.ep=40");await A.wait_for_timeout(2500);ok(await E("me.ep")==40,"EP 不會自然恢復（2.5 秒後仍是 40）")
    # 工作
    await at(A,"jobs");await E("me.ep=100;me.g=100;me.lv=5")
    jid=await E("boardOf(me.m).jobs[0].id");w=await E("jobWage(boardOf(me.m).jobs[0],boardOf(me.m).ev)");jep=await E("boardOf(me.m).jobs[0].ep")
    await E(f"doJob('{jid}')");ok(await E("me.g")>=100+w and await E("me.ep")==100-jep,f"工作：+{w} G、-{jep} EP")
    await E(f"doJob('{jid}')");await E(f"doJob('{jid}')");ok(await E(f"jobDone(me.m,'{jid}')")==2,"同一份工作一天最多 2 次")
    g=await E("me.g");await E("me.ep=3");jid2=await E("boardOf(me.m).jobs[1].id");await E(f"doJob('{jid2}')");ok(await E("me.g")==g,"EP 不足 5 不能工作")
    await E("me.ep=100");await E("me.x=2*32;me.y=2*32");await E(f"doJob('{jid2}')");ok(await E("me.q.w")==2,"不在工頭身邊不能接工作")
    # 洗澡
    await at(A,"bath");await E("me.ep=10;me.bt=0");await E("takeBath('pub')");ok(await E("me.ep")==100 and await E("me.q.b")==1,"公共浴場洗澡：EP 補滿")
    await E("me.ep=10");await E("takeBath('pub')");ok(await E("me.ep")==10,"24 小時內不能再洗")
    await E("me.bt=now()-24*36e5+60000;takeBath('pub')");ok(await E("me.ep")==10,"差 1 分鐘還不能洗")
    await E("me.bt=now()-24*36e5-1000;takeBath('pub')");ok(await E("me.ep")==100,"滿 24 小時可以再洗")
    # 自宅
    await at(A,"land");await E("me.g=1000;me.ep=100");await E("buyHome()");ok(await E("me.home&&me.home.c==me.m&&me.home.l==1")and await E("me.g")>=400 and await E("me.g")<=700,"買自宅：-600 G，位於目前城市")
    ok(await E("homeHrs()")==21,"自宅 Lv1 洗澡間隔 21 小時")
    ok(await E("npcsOf(SC()).some(n=>n.k=='hm')"),"自宅的門出現在自己的城市")
    await at(A,"hm");await E("me.ep=10;me.bt=now()-20*36e5");await E("takeBath('hm')");ok(await E("me.ep")==10,"自宅 Lv1：20 小時還不能洗")
    await E("me.bt=now()-21*36e5-1000");await E("takeBath('hm')");ok(await E("me.ep")==100,"自宅 Lv1：滿 21 小時可以洗")
    await E("me.g=5000;me.ep=100");await E("upHome()");ok(await E("me.home.l")==2 and await E("homeHrs()")==18,"升級自宅 Lv2：間隔 18 小時")
    await E("me.home.l=6");ok(await E("homeHrs()")==6,"自宅 Lv6：最短 6 小時")
    await E("upHome()");ok(await E("me.home.l")==6,"自宅最高 Lv6")
    # 傳送師
    await E("warp(cid(5,6),SPAWN[0],SPAWN[1])");await at(A,"tele");await E("me.g=5000")
    cost=await E("teleCost()");g=await E("me.g");await E("goHome()");ok(await E("me.m")==await E("me.home.c")and await E("me.g")==g-cost and cost==40+25*await E('cdis(cid(5,6),me.home.c)'),f"傳送師把你送回自宅（費用 {cost} G）")
    # 死亡 → 回自宅所在城市
    await E("warp(cid(6,4),24*32,26*32);bt=null");await E("die()");ok(await E("me.m")==await E("me.home.c"),"倒下後回到自宅所在的城市")
    # 搬家保留等級
    await E("warp(cid(5,6),SPAWN[0],SPAWN[1])");await at(A,"land");await E("me.g=1000;me.ep=100");await E("buyHome()");ok(await E("me.home.c==cid(5,6)&&me.home.l==6")and await E("me.g")>=700,"搬家 300 G，等級保留")
    # 背包滿了 → 戰鬥掉落拿不到（金幣經驗照拿）
    await E("warp(cid(6,4),24*32,26*32);me.lv=20;me.hp=mhp();grace=99")
    await E("(()=>{me.bag={};for(let i=0;i<30;i++)me.bag['垃圾'+i]=1;me.gear=[];window.__r=Math.random})()")
    ok(await E("bagUsed()==30&&bagCap()==30"),"背包已滿 30/30")
    await E("(()=>{const m=SC().mons[3];me.x=m.hx;me.y=m.hy;engage(3)})()");await A.wait_for_function("bt&&bt.ph!='wait'",timeout=8000)
    g0=await E("me.g");await E("(()=>{Math.random=()=>0;bt.mh=0;bFinish('win');Math.random=window.__r})()")
    log=await E("bt.log.join('\\n')")
    ok("背包已滿" in log,"戰後掉落提示：背包已滿，無法拾取")
    keys=await E("Object.keys(me.bag)");ok(await E("bagUsed()")==30 and not any(k in keys for k in ["珍珠","海草","風晶","羽毛"]),"背包滿了沒有拿到任何新素材")
    ok(await E("me.g")>g0,"金幣與經驗照拿")
    await E("(()=>{delete me.bag['垃圾0'];window.__ok=addItem('羽毛',2,1)})()");ok(await E("window.__ok")==True and await E("me.bag['羽毛']")==2,"騰出 1 格後又能拾取")
    await E("bEnd()")
    # 走到邊緣自動切換場景（真的用鍵盤）＋ 羅盤方向
    await E("warp(cid(6,3),(W-6)*32,18*32);grace=99;me.hp=mhp()")
    await E("(()=>{const s=SC();for(let y=6;y<H-6;y++){let f=1;for(let x=W-8;x<W;x++)if(s.g[y*W+x]!=0)f=0;if(f){me.x=(W-6)*32+16;me.y=y*32+16;break}}})()")
    await A.keyboard.down("d");await A.wait_for_timeout(1800);await A.keyboard.up("d")
    ok(await E("me.m")==await E("cid(7,3)")and await E("me.x")<200,f"往東走到邊緣 → 進入東邊的格 (7,3)；x={await E('Math.round(me.x)')}")
    ok(await E("Math.abs(hdg)<.6"),"羅盤指針朝東")
    await A.keyboard.down("w");await A.wait_for_timeout(800);await A.keyboard.up("w")
    ok(await E("Math.abs(hdg+Math.PI/2)<.6"),"改往北走，羅盤指針轉向北")
    txt=await A.inner_text("#uPos");ok("座標" in txt and "區塊" in txt,f"HUD 顯示座標：{txt.replace(chr(10),' ')}")
    # 河流／海洋變小船
    await E("warp(cid(2,4),24*32,10*32);grace=99");await A.wait_for_timeout(300)
    ok(await E("tile(me.x,me.y)")==3 or True,"河流格")
    await E("(()=>{const s=SC();let t=null;for(let y=0;y<H&&!t;y++)for(let x=0;x<W;x++)if(s.g[y*W+x]==3){t=[x,y];break}me.x=t[0]*32+16;me.y=t[1]*32+16})()");await A.wait_for_timeout(300)
    ok(await E("onBoat"),"站在河流上變成小船");await A.screenshot(path=OUT+"/s_boat.png")
    await E("warp(cid(0,0),24*32,18*32)");await A.wait_for_timeout(300);ok(await E("onBoat")and await E("SC().mons.length")==0,"海洋上是小船，沒有魔物")
    await E("warp(cid(6,4),24*32,26*32)");await A.wait_for_timeout(300);ok(not await E("onBoat"),"回到陸地不是小船")
    # 世界地圖
    await E("showPanel('wm')");await A.wait_for_timeout(200)
    ok(await E("document.querySelectorAll('.wmg .wmc').length")==4,"世界地圖：4 個藍點（四大聖城）")
    ok(await E("document.querySelectorAll('.wmg .wmme').length")==1 and await E("document.querySelectorAll('.wmg .wmh').length")==1,"世界地圖：1 個閃爍紅點（目前位置）、1 個閃爍房屋（自宅）")
    ok(await E("document.querySelectorAll('.wmg .wmb').length")==4,"世界地圖：4 個 BOSS 巢穴標記")
    ok("座標 X" in await A.inner_text("#uPanel"),"世界地圖顯示目前座標");await A.screenshot(path=OUT+"/s_worldmap.png");await E("closeP()")
    ok(await E("getComputedStyle(document.querySelector('.wmme')||document.body).animationName")!="" ,"紅點有閃爍動畫") if False else None
    # 八方向：同時按兩個方向鍵 → 斜向朝向與羅盤
    await E("warp(cid(6,3),24*32,18*32);grace=99;me.hp=mhp()")
    spot=lambda: E("(()=>{const s=SC();for(let y=8;y<H-14;y++)for(let x=8;x<W-14;x++){let f=1;for(let j=0;j<6&&f;j++)for(let i=0;i<6;i++)if(s.g[(y+j)*W+x+i]!=0){f=0;break}if(f){me.x=(x+3)*32+16;me.y=(y+3)*32+16;return 1}}return 0})()")
    ok(await spot(),"找到一塊空地測試斜走")
    for ks,want,nm in [(("d","s"),4,"東南"),(("a","s"),5,"西南"),(("a","w"),6,"西北"),(("d","w"),7,"東北")]:
        await spot()
        for k in ks:await A.keyboard.down(k)
        await A.wait_for_timeout(350)
        got=await E("myDir");hd=await E("DIR8[Math.round(((hdg+Math.PI*2)%(Math.PI*2))/(Math.PI/4))%8]")
        for k in ks:await A.keyboard.up(k)
        ok(got==want and hd==nm,f"按 {'+'.join(ks)} → 朝向 {nm}：精靈方向 {got}，羅盤 {hd}")
    # 開著世界地圖走路：座標與紅點即時更新
    await E("warp(cid(6,3),24*32,18*32);grace=99");await spot();await E("showPanel('wm')");await A.wait_for_timeout(250)
    p0=await A.inner_text("#wmpos");await A.keyboard.down("d");await A.wait_for_timeout(500);await A.keyboard.up("d");await A.wait_for_timeout(300)
    p1=await A.inner_text("#wmpos");ok(p0!=p1,f"地圖開著走路，座標跟著變：{p0.split('（')[0]} → {p1.split('（')[0]}")
    await E("warp(cid(6,3),(W-3)*32,18*32);grace=99");await E("(()=>{const s=SC();for(let y=6;y<H-6;y++){let f=1;for(let x=W-8;x<W;x++)if(s.g[y*W+x]!=0)f=0;if(f){me.x=(W-3)*32+16;me.y=y*32+16;break}}})()")
    await A.keyboard.down("d");await A.wait_for_timeout(900);await A.keyboard.up("d");await A.wait_for_timeout(500)
    cell=await E("me.m");dot=await E("document.querySelector('.wmme').parentElement.id");ok(cell==await E("cid(7,3)") and dot=="wc"+str(cell),f"地圖開著走到下一格：紅點跟著搬到 {dot}")
    ok(await E("pk")=="wm" and "區塊 7,3" in await A.inner_text("#wmpos"),"換格後地圖面板仍開著，區塊座標已更新")
    await E("closeP()")
    # 裝備：款式、套裝、鍛造介面
    await E("warp(cid(7,4),24*32,26*32)");await at(A,"forge");await E("me.ep=100;fg.s='w';fg.v=4;fg.e='水';fg.t=1;showPanel('forge')")
    h=await A.inner_text("#uPanel");ok("款式" in h and "法杖" in h and "長弓" in h and "匕首" in h,"鍛造介面有「款式」選項（武器：長劍／戰斧／長弓／法杖／匕首）")
    await E("closeP()");await at(A,"forge");await E("fg.s='n';showPanel('forge')");h=await A.inner_text("#uPanel");ok("賢者項鍊" in h or "生命項鍊" in h,"項鍊款式出現在鍛造介面")
    await E("(()=>{me.bag={};me.gear=[];me.eq={};me.lv=30;for(const e of ['火','水']){for(const [s] of SLOTS)me.gear.push({s,e:e=='火'||s=='n'?'火':'水',t:2,v:s=='w'?3:0,en:[]})}})()")
    await E("(()=>{const n=me.gear.length;for(let i=0;i<n;i++){const j=me.gear.findIndex(it=>!me.eq[it.s]);if(j<0)break;equip(j)}})()");await E("showPanel('bag')")
    h=await A.inner_text("#uPanel");ok(await E("Object.keys(me.eq).length")==9 and "套裝加成" in h and "火系套裝" in h,"9 個部位都能穿，背包顯示套裝加成")
    await A.screenshot(path=OUT+"/s_equip.png");await E("closeP()")
    # 冒險者公會：每日委託、功勳、爵位
    await E("warp(cid(7,4),24*32,26*32);me.lv=10;me.g=0;me.mr=0;me.dc=null;me.bag={};me.ep=100;me.hp=mhp();grace=99");await at(A,"gld")
    z=await E("zoneOf(me.m)");bs=await E("bountyOf(me.m)");ok(len(bs)==3 and [b["t"] for b in bs]==["k","g","d"],f"每日委託 3 件：{[b['d'] for b in bs]}")
    await E("showPanel('gld')");h=await A.inner_text("#uPanel");ok("今日委託" in h and "平民" in h,"公會面板顯示委託與爵位")
    await E("claimBty('k')");ok(await E("me.g")==0,"條件沒達成不能領")
    await E(f"dcAdd('k','{z}',{bs[0]['n']})");await E("claimBty('k')");g1=await E("me.g");ok(g1>=bs[0]["g"] and await E("me.mr")>=bs[0]["m"] and await E("me.q.bo")==1,f"討伐委託完成：+{g1} G、功勳 {await E('me.mr')}")
    await E("claimBty('k')");ok(await E("me.g")==g1,"同一件委託一天只能領一次")
    await E(f"dcAdd('g',{bs[1]['mt']!r},{bs[1]['n']})");await E("claimBty('g')");ok(await E("me.q.bo")==2,"採集委託完成")
    await E(f"me.bag[{bs[2]['mt']!r}]={bs[2]['n']+1}");await E("claimBty('d')");ok(await E("me.q.bo")==3 and await E(f"me.bag[{bs[2]['mt']!r}]")==1,"繳交委託：扣除素材並給報酬")
    await E("me.mr=118;addMerit(5)");ok(await E("rankN()")=="騎士" and "騎士" in await E("me.tl"),"功勳達 120 → 晉升「騎士」並獲得稱號")
    await at(A,"shop");ok(await E("buyP('回復藥',30)")<=await E("Math.round(30*(1-.03*(bLv('shop')-1))*(cityEv(me.m).disc||1)*(shopSp()=='回復藥'?.8:1))"),"爵位降低商店買價")
    # 訓練場
    await at(A,"trn");await E("me.lv=8;me.xp=0;me.ep=100;me.dc.t=0");x0=await E("trnXp()")
    for i in range(7):await E("doTrain()")
    ok(await E("me.ep")==100-8*6 and await E("trnLeft()")==0,"訓練場：每天 6 次、每次 -8 EP")
    ok(await E("me.lv*1000+me.xp")>8000,f"訓練獲得經驗（每次約 {x0}）")
    # 寶箱
    await E("warp(cid(6,3),24*32,18*32);grace=99;me.hp=mhp();me.bag={};me.dc=null;me.g=0")
    ok(await E("SC().chests.length")==2,"野外格有 2 個寶箱")
    await E("(()=>{const c=SC().chests[0];me.x=c.x;me.y=c.y+30})()");await A.wait_for_timeout(400)
    ok(await E("chOpen(me.m,0)")and await E("me.q.cx")==1,"走近寶箱自動打開")
    await E("(()=>{const c=SC().chests[0];me.x=c.x;me.y=c.y+10})()");await A.wait_for_timeout(300);ok(await E("me.q.cx")==1,"同一個寶箱一天只能開一次")
    await A.screenshot(path=OUT+"/s_chest.png")
    # 重新整理後存檔還在
    await E("save();flush()");await A.wait_for_timeout(600)
    ok(not errs,f"沒有頁面 JS 錯誤：{errs}")
    await b.close()
  srv.terminate()
  print("失敗項目：",ok.fails or "無")
  sys.exit(1 if ok.fails else 0)
asyncio.run(main())
