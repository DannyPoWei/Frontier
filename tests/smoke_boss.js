// 單機（無 Firebase）煙霧測試：BOSS 戰全流程、手札、傳說裝備、稀有怪
const js0=require("./lib/loadgame.js")();
let js=js0;
js=js.replace("const sl=ms=>new Promise(r=>setTimeout(r,ms/BSPD))","const sl=ms=>Promise.resolve()");
if(!js.includes("const sl=ms=>Promise.resolve()"))throw new Error("找不到 sl 定義，測試的取代字串要跟著改");
const mk=(name)=>new Proxy(function(){},{get:(t,k)=>{if(k==='style')return {};if(k==='children')return [];if(k===Symbol.toPrimitive)return()=>0;if(k==='drawImage')return()=>{};if(k==='measureText')return()=>({width:40});if(k==='data')return {set(){}};return mk(k)},apply:()=>mk(),set:()=>true});
const el=mk();
global.window=global;global.innerWidth=900;global.innerHeight=600;
global.document={getElementById:()=>el,querySelector:()=>({width:900,height:600,getContext:()=>mk(),addEventListener(){}}),createElement:()=>mk(),activeElement:null,addEventListener(){}};
global.addEventListener=()=>{};global.requestAnimationFrame=()=>{};global.performance={now:()=>Date.now()};
const store={};global.localStorage=new Proxy(store,{get:(t,k)=>t[k],set:(t,k,v)=>{t[k]=String(v);return true}});
const timers=[];global.setInterval=(f)=>{timers.push(f);return timers.length};global.clearInterval=()=>{};
global.crypto={subtle:null};
(0,eval)(js+`;globalThis.T={begin,update,draw,engage,tick,K,hud,bAct,warp,BOSS,BOSSAT,CITIES,cid,scn,SPAWN,REC,rcp,forge,fg,showPanel,chkQ,gn,gst,hint,qsH,forgeH,mhp,patk,matk,eff,mAct,bFinish,bEnd,sk:SK,get me(){return me},get bt(){return bt},set grace(v){grace=v},get askOn(){return askOn},goBoss,addItem,bossHit,flush,syncTxt,QS,OTH,save};`);
const T=globalThis.T;
const ok=(c,m)=>{if(!c){console.error("FAIL:",m);process.exitCode=1}else console.log("ok  ",m)};
T.begin({n:"測試",r:"人類",c:"戰士",lv:12,ap:3,xp:0,at:{str:16,end:14,agi:10,rea:12,wis:5,cha:5,wil:8,ins:5},sk:["防禦","強擊"],ep:100,bag:{回復藥:20,魔力藥:5},v:3,m:51,x:24*32+16,y:22*32+16,hp:0,g:1000});
const me=T.me;
ok(me.q&&me.bk&&me.qd&&Array.isArray(me.tl),"新欄位已初始化");
for(const[ci,e]of Object.entries(T.BOSSAT)){const m=T.scn(+ci),b=m.mons[m.bi];ok(b&&b.boss&&b.nm==T.BOSS[e].n,`${e}系 BOSS 格 ${ci}：${b&&b.nm}`);ok(m.mons.filter(x=>x.rare).length==2,`${e}系 BOSS 格有 2 隻稀有怪`);
  const bx=b.hx/32|0,by=b.hy/32|0;let blocked=0;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)if(m.g[(by+dy)*48+bx+dx])blocked++;ok(blocked==0,`${e}系 BOSS 場地淨空`)}
// 走到 BOSS 旁會詢問
const wc=+Object.keys(T.BOSSAT).find(k=>T.BOSSAT[k]=="水"),m1=T.scn(wc),bi=m1.bi,bs=m1.mons[bi];T.warp(wc,bs.hx-80,bs.hy);me.x=bs.hx-80;me.y=bs.hy;T.grace=0;T.update(.016);
ok(T.askOn==bi,"靠近 BOSS 會跳出挑戰詢問");
T.goBoss();ok(T.bt&&T.bt.boss==1,"確認後進入 BOSS 戰");
const b=T.bt;ok(b.mh==bs.mhp,"BOSS 血量 = "+bs.mhp);
// 模擬戰鬥直到結束
let acts=0,maxPhase=0,logs=new Set();
async function run(){
  for(let guard=0;guard<60000&&T.bt&&T.bt.ph=="run";guard++){
    const bb=T.bt;
    if(me.hp<me.hp*0+mhpv()*.45&&me.bag.回復藥&&bb.ready){await T.bAct("@回復藥");acts++;continue}
    if(bb.ready&&!bb.busy){await T.bAct(me.mp>=6&&bb.mh>0?"強擊":"普攻");acts++;maxPhase=Math.max(maxPhase,bb.phase||1)}
    else T.tick(.05);
    await new Promise(r=>setImmediate(r));
  }
}
const mhpv=()=>T.mhp();
run().then(()=>{
  const bb=T.bt;console.log("battle end:",bb&&bb.res,"acts",acts,"phase",maxPhase,"hp",me.hp,"bossHP",bb&&bb.mh);
  ok(bb&&bb.ph=="end","戰鬥結束");
  if(bb.res=="win"){ok(me.bk.水==1,"擊敗後記錄 bk.水");ok(me.bag["海妖王冠"]==1,"必掉王核 海妖王冠");ok(me.qd.b水,"手札：海妖終結者 達成");ok(me.ti=="海妖終結者","自動佩戴稱號");
    // 傳說鍛造需要材料；測試配方
    const rc=T.rcp("水",4,"w");console.log("傳說武器配方",JSON.stringify(rc));
    ok(Object.keys(rc).length==7,"傳說配方 7 種素材");
    const it={s:"w",e:"水",t:4,en:[]};console.log("傳說武器數值",T.gn(it),JSON.stringify(T.gst(it)));
  }
  T.bEnd();
  ok(!T.bt,"離開戰場");
  ok(typeof T.qsH()=="string"&&T.qsH().includes("手札"),"手札面板可渲染");
  console.log("hint:",T.hint());
  console.log("sync text:",T.syncTxt());
  T.forge&&0;
  console.log(process.exitCode?"SOME FAILED":"ALL PASSED");
});
