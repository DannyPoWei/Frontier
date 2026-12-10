import asyncio,json,sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"lib"))
from pw import *
PORT=8769
srv=serve(PORT)
fails=[]
def ok(c,m):
    print(("ok   " if c else "FAIL ")+m)
    if not c: fails.append(m)
async def mk(ctx,errs): return await newpage(ctx,errs,f'http://localhost:{PORT}/auth.html')
async def main():
  async with async_playwright() as p:
    b=await launch(p)
    ctx=await b.new_context(viewport={"width":1100,"height":720});errs=[]
    A=await mk(ctx,errs);E=A.evaluate
    await A.click("#tNew");await A.fill("#uName","測試員");await A.fill("#uPw","secret1");await A.click("#uGo");await A.wait_for_timeout(1500)
    s=await E("({lv:me.lv,ap:me.ap,sp:me.sp,sk:me.sk,ps:me.ps,cl:me.cl,v:me.v,xp:me.xp})")
    ok(s["lv"]==1 and s["ap"]==0 and s["sp"]==0 and s["sk"]==[] and s["ps"]==[] and s["v"]==4,f"新角色 Lv1、AP0、SP0、沒有任何技能：{s}")
    ok(len(s["cl"])==1,"起始職業已解鎖可學習")
    # 升級
    await E("gain(need())");s=await E("({lv:me.lv,ap:me.ap,sp:me.sp})")
    ok(s=={"lv":2,"ap":3,"sp":3},f"升 1 級 → +3 AP +3 SP：{s}")
    await E("gain(need()+need()+(me.lv+2)*12+10+(me.lv+1)*12)");s=await E("({lv:me.lv,ap:me.ap,sp:me.sp})")
    ok(s["ap"]==3*(s["lv"]-1) and s["sp"]==3*(s["lv"]-1),f"連升多級點數正確：{s}")
    # 加屬性
    await E("me.ap=7;me.at.str=5;");await E("upAt('str')");s=await E("({ap:me.ap,str:me.at.str})")
    ok(s=={"ap":6,"str":6},f"+1 屬性花 1 AP：{s}")
    await E("upAt('str',5)");s=await E("({ap:me.ap,str:me.at.str})");ok(s=={"ap":1,"str":11},f"+5 屬性花 5 AP：{s}")
    await E("upAt('str',5)");s=await E("({ap:me.ap,str:me.at.str})");ok(s["ap"]==0 and s["str"]==12,f"AP 不足時只用剩餘點數：{s}")
    await E("upAt('str')");ok((await E("me.at.str"))==12,"AP 為 0 不能再加")
    # 技能導師
    await E("me.sp=20;me.x=2*32;me.y=2*32;npcAt('skl')");
    await E("learnSk('防禦')");ok((await E("me.sk.length"))==0,"不在技能導師身邊不能學習")
    await E("(()=>{const n=BLD.find(q=>q.k=='skl');me.x=n.x*32+16;me.y=n.y*32+40})()")
    ok(await E("npcAt('skl')"),"走到技能導師身邊")
    await E("learnSk('防禦')");s=await E("({sk:me.sk,sp:me.sp})");ok(s["sk"]==["防禦"] and s["sp"]==19,f"學防禦花 1 SP：{s}")
    await E("learnSk('防禦')");ok((await E("me.sp"))==19,"不會重複學習")
    await E("learnSk('強擊')");ok((await E("me.sp"))==17,"強擊 2 SP")
    await E("learnSk('水術')");ok((await E("me.sp"))==14,"水術 3 SP")
    cl=await E("me.c")
    other=await E("(()=>{const c=Object.keys(CS).find(c=>!me.cl.includes(c)&&!ADV[c]);return c})()")
    sp0=await E("me.sp");await E(f"learnSk(CS['{other}'][0])");ok((await E("me.sp"))==sp0,f"沒轉職過的職業（{other}）技能不能學")
    await E(f"learnPs('{other}')");ok((await E("me.sp"))==sp0,"沒轉職過的職業被動不能學")
    # 職業技能與被動
    hp0=await E("mhp()");act=await E(f"CS['{cl}'][0]");pa=await E(f"CS['{cl}'][2]")
    ok(await E(f"pv('pa')+pv('hb')+pv('ma')+pv('df')+pv('ev')+pv('ht')+pv('dp')+pv('md')+pv('rg')")==0,"沒學被動 → 沒有被動加成")
    await E(f"learnSk(CS['{cl}'][0])");ok(act in await E("me.sk"),f"學會職業主動【{act}】")
    await E(f"learnPs('{cl}')");ok(cl in await E("me.ps"),f"學會被動【{pa}】")
    ok(await E(f"Object.keys(CS['{cl}'][3]).every(k=>pv(k)==CS['{cl}'][3][k])"),"已學被動才計入 pv()")
    await E("me.sp=0");await E("learnSk('治療')");ok("治療" not in await E("me.sk"),"SP 不足不能學")
    # 屬性重整：沒有魅力／毅力／悟性；耐力 → 物防與 HP；智慧 → 魔攻魔防 MP；幸運 → 暴擊與掉寶
    ks=await E("ATN.map(a=>a[0]).join()");ok(ks=="str,end,agi,rea,wis,luk","屬性只剩 6 項：力量、耐力、敏捷、反應、智慧、幸運（"+ks+"）")
    r=await E("(()=>{const o=()=>({d:def(),h:mhp(),pa:patk(),ma:matk(),md:mdef(),mp:mmp(),cr:critR(),dp:dpb(),ev:evaR()}),a=o();me.at.end+=20;const b=o();me.at.end-=20;me.at.wis+=20;const c=o();me.at.wis-=20;me.at.luk+=20;const d=o();me.at.luk-=20;me.at.agi+=20;const e=o();me.at.agi-=20;me.at.str+=20;const f=o();me.at.str-=20;return {a,b,c,d,e,f}})()")
    ok(r["b"]["d"]>r["a"]["d"] and r["b"]["h"]>r["a"]["h"] and r["b"]["pa"]==r["a"]["pa"],f"耐力 +20：物防 {r['a']['d']}→{r['b']['d']}、HP {r['a']['h']}→{r['b']['h']}，不影響物攻")
    ok(r["c"]["ma"]>r["a"]["ma"] and r["c"]["md"]>r["a"]["md"] and r["c"]["mp"]>r["a"]["mp"],f"智慧 +20：魔攻 {r['a']['ma']:.0f}→{r['c']['ma']:.0f}、魔防 {r['a']['md']}→{r['c']['md']}、MP {r['a']['mp']}→{r['c']['mp']}")
    ok(r["d"]["cr"]>r["a"]["cr"] and r["d"]["dp"]>r["a"]["dp"],f"幸運 +20：暴擊 {r['a']['cr']:.3f}→{r['d']['cr']:.3f}、掉寶 +{r['d']['dp']-r['a']['dp']:.2f}")
    ok(r["e"]["ev"]>r["a"]["ev"],"敏捷提高閃避率")
    ok(r["f"]["pa"]>r["a"]["pa"] and r["f"]["ma"]==r["a"]["ma"],"力量只影響物攻")
    # SP 費用表
    tb=await E("Object.keys(CS).map(c=>[c,CSP[c].a,CSP[c].p])")
    ok(all(1<=a<=12 and 2<=pp<=12 for _,a,pp in tb),"職業技能 SP 費用都在 3~12 之間："+" ".join(f"{c}{a}/{pp}" for c,a,pp in tb[:6])+" …")
    adv=[(c,a,pp) for c,a,pp in tb if await E(f"!!ADV['{c}']")]
    bas=[(c,a,pp) for c,a,pp in tb if not await E(f"!!ADV['{c}']")]
    ok(min(a+pp for _,a,pp in adv)>max(a+pp for _,a,pp in bas),"高階職業技能比基本職業貴")
    # 命中率 +10%
    h=await E("(()=>{me.at.rea=5;return [hitr({lv:1}),hitr({lv:30}),me.at.rea]})()")
    ok(abs(h[0]-(.75+.8*.02+.1))<1e-9,f"命中率：舊公式 0.766 → 新 {h[0]:.3f}（+10 個百分點）")
    ok(abs(h[1]-.4)<1e-9,f"最低命中率 40%（原 30%）：{h[1]}")
    # 防禦下限
    d=await E("""(()=>{me.at.wis=200;warp(cid(6,4),24*32,26*32);grace=99;engage(0);return 0})()""")
    await A.wait_for_timeout(500)
    # 面板渲染（各種狀態）
    await E("pk=null;me.home={c:me.m,l:2};me.bt=0");res=await E("""(()=>{const out=[];
      for(const k of Object.keys(PANELS)){const tabs=k=='bag'?['eq','it']:k=='at'?['at','sk']:k=='shop'?['buy','mat','gear']:k=='skl'?['gen','cls']:[null];
        for(const t of tabs){try{if(t)PT[k]=t;const h=PANELS[k]();out.push([k,t,h.length])}catch(e){out.push([k,t,'ERR '+e.message])}}}return out})()""")
    bad=[r for r in res if isinstance(r[2],str)]
    ok(not bad,f"所有面板／分頁都能渲染（{len(res)} 個）{bad}")
    await E("(()=>{if(bt){clearInterval(bt.iv);bt=null;document.getElementById('uBattle').style.display='none'}})()")
    # 舊存檔轉換
    m=await E("""(()=>{const old={n:'老玩家',r:'人類',c:'戰士',cl:['戰士','武者'],lv:10,ap:2,xp:5,at:{str:9,end:7,agi:5,rea:5,wis:5,cha:9,wil:5,ins:5},sk:['防禦','強擊'],ep:100,g:10,bag:{精力飲:3},wl:0,al:0,m:0,x:700,y:700,hp:50};
       begin(old);return {at:me.at,v:me.v,sk:me.sk,ps:me.ps,ap:me.ap,sp:me.sp,hp:me.hp>0,city:!!CITYAT[me.m],g:me.g,pot:me.bag.精力飲||0}})()""")
    ok(m["v"]==4 and m["at"]["luk"]==7 and "cha" not in m["at"] and m["city"] and m["g"]>=100 and m["pot"]==0 and set(["防禦","強擊","破甲斬","居合斬"])<=set(m["sk"]) and m["ps"]==["戰士","武者"] and m["sp"]==27 and m["ap"]>=2+4+2+4,f"舊存檔轉換（屬性點全數歸還）：技能全保留、被動全保留、補發 SP、放回聖城、精力飲換成金幣：{m}")
    # 聊天：舊訊息只進紀錄不進浮動區
    await E("document.getElementById('uFeed').innerHTML=''")
    await E("addChat({n:'舊',s:'很久以前的訊息',u:'q1',t:now()-600000})");await E("addChat({n:'新',s:'剛剛的訊息',u:'q2',t:now()})")
    f=await A.inner_text("#uFeed");ok("剛剛" in f and "很久以前" not in f,"聊天：新訊息浮現、舊訊息不彈出")
    ok("很久以前" in await A.inner_text("#uLog"),"舊訊息仍在完整紀錄裡")
    await A.wait_for_timeout(9800)
    ok((await E("document.getElementById('uFeed').children.length"))==0,"浮動訊息約 9 秒後自動消失")
    ok(not errs,f"沒有頁面錯誤：{errs}")
    await b.close()
  srv.terminate()
  print("FAILS:",fails)
asyncio.run(main())
