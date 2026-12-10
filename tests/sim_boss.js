// Boss 平衡模擬（調整 BOSS 數值或升級點數後執行，看各等級／裝備的勝率與用藥量）
// 新等級制下：Lv 起算 3 AP/級，假設玩家把 AP 全加在主屬性
const js0=require("./lib/loadgame.js")();
let js=js0;
js=js.replace("const sl=ms=>new Promise(r=>setTimeout(r,ms))","const sl=ms=>Promise.resolve()");
const mk=(name)=>new Proxy(function(){},{get:(t,k)=>{if(k==='style')return {};if(k==='children')return [];if(k===Symbol.toPrimitive)return()=>0;if(k==='drawImage')return()=>{};if(k==='measureText')return()=>({width:40});if(k==='data')return {set(){}};return mk(k)},apply:()=>mk(),set:()=>true});
const el=mk();
global.window=global;global.innerWidth=900;global.innerHeight=600;
global.document={getElementById:()=>el,querySelector:()=>({width:900,height:600,getContext:()=>mk(),addEventListener(){}}),createElement:()=>mk(),activeElement:null,addEventListener(){}};
global.addEventListener=()=>{};global.requestAnimationFrame=()=>{};global.performance={now:()=>Date.now()};
const store={};global.localStorage=new Proxy(store,{get:(t,k)=>t[k],set:(t,k,v)=>{t[k]=String(v);return true}});
global.setInterval=(f)=>1;global.clearInterval=()=>{};global.crypto={subtle:null};
console.warn=()=>{};
(0,eval)(js+`;globalThis.T={begin,toMap,MAPS,REC,engage,tick,bAct,mhp,mmp,get me(){return me},get bt(){return bt},set grace(v){grace=v},bEnd,hitr,patk,matk,CS};`);
const T=globalThis.T;
const slots=["w","h","a","b","r"];
// 加點策略：把 AP 分到主屬性（均衡玩家）。total=3*(lv-1) 點，扣掉基礎 5
const SPEC={
 戰士:{str:.45,end:.2,rea:.2,agi:.1,wil:.05},
 魔法師:{cha:.45,wis:.1,rea:.2,agi:.1,wil:.15},
};
function build(c,lv,t,spec){
  const total=3*(lv-1),at={str:5,end:5,agi:5,rea:5,wis:5,cha:5,wil:5,ins:5};
  const sp=spec||SPEC[c];for(const k in sp)at[k]+=Math.round(total*sp[k]);
  return {lv,c,at,t};
}
const BUILDS={
 "Lv12 戰士 無裝備":build("戰士",12,0),
 "Lv15 戰士 精良裝":build("戰士",15,2),
 "Lv20 戰士 傑作裝":build("戰士",20,3),
 "Lv15 魔法師 精良裝":build("魔法師",15,2),
 "Lv20 魔法師 傑作裝":build("魔法師",20,3),
 "Lv25 戰士 傑作裝":build("戰士",25,3),
};
async function fight(k,B,potions){
  const act=T.CS[B.c][0];
  T.begin({v:2,n:"t",r:"人類",c:B.c,cl:[B.c],lv:B.lv,ap:0,sp:0,xp:0,at:{...B.at},sk:["防禦","強擊","水術","火術","地術","風術",act],ps:[B.c],ep:100,bag:{回復藥:potions,魔力藥:6},m:0,x:0,y:0,hp:0,g:0,mp:999,eq:{},gear:[]});
  const me=T.me;const el=["","水","火","地","風"][k];
  if(B.t)for(const s of slots)me.eq[s]={s,e:el,t:B.t,en:[]};
  me.hp=T.mhp();me.mp=T.mmp();
  T.toMap(k);for(const kk in T.REC)delete T.REC[kk];
  const m=T.MAPS[k],bs=m.mons.length-1;T.grace=0;T.engage(bs);
  let t=0,used=0,acts=0;
  const wm=B.c=="魔法師"?"魔力爆發":"強擊";
  for(let g=0;g<200000;g++){
    const b=T.bt;if(!b||b.ph!="run")break;
    if(b.ready&&!b.busy){
      if(me.hp<T.mhp()*.5&&me.bag.回復藥>0){await T.bAct("@回復藥");used++;acts++;continue}
      if(me.mp<9&&me.bag.魔力藥>0){await T.bAct("@魔力藥");continue}
      await T.bAct(me.mp>=9?wm:"普攻");acts++;
    }else{T.tick(.05);t+=.05}
    await Promise.resolve();
  }
  const b=T.bt;const r=b?b.res:"?";const left=b?b.mh:0;T.bEnd&&T.bt&&T.bEnd();
  return {r,t:Math.round(t),used,acts,left};
}
(async()=>{
  const N=8;
  for(const k of [1,2,3,4]){
    for(const [nm,B] of Object.entries(BUILDS)){
      let w=0,tt=0,u=0,left=0;
      for(let i=0;i<N;i++){const r=await fight(k,B,20);if(r.r=="win"){w++;tt+=r.t;u+=r.used}else left+=r.left}
      console.log(`BOSS${k}(${["","水","火","地","風"][k]}) ${nm.padEnd(16)} 勝率 ${w}/${N}  勝利平均${w?Math.round(tt/w):"-"}秒 用藥${w?(u/w).toFixed(1):"-"}  ${w<N?"敗時剩餘HP "+Math.round(left/(N-w)):""}`);
    }
  }
})();
