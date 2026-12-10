const js0=require("./lib/loadgame.js")();
const js=js0;
let calls={drawImage:0,ellipse:0};
const mk=(name)=>new Proxy(function(){},{get:(t,k)=>{if(k==='style')return {};if(k==='children')return [];if(k===Symbol.toPrimitive)return()=>0;if(k==='drawImage')return(...a)=>{calls.drawImage++;if(!a[0]||!(a[3]>0))throw new Error("bad drawImage "+JSON.stringify(a.slice(1)))};if(k==='ellipse')return()=>{calls.ellipse++};if(k==='data')return {set(){}};return mk(k)},apply:()=>mk(),set:()=>true});
const el=mk();
global.window=global;global.innerWidth=900;global.innerHeight=600;
global.document={getElementById:()=>el,querySelector:()=>({width:900,height:600,getContext:()=>mk(),addEventListener(){}}),createElement:()=>mk(),activeElement:null,addEventListener(){}};
global.addEventListener=()=>{};global.requestAnimationFrame=()=>{};global.performance={now:()=>Date.now()};global.localStorage={};global.crypto={subtle:null};
const timers=[];global.setInterval=(f)=>{timers.push(f);return timers.length};global.clearInterval=()=>{};
(0,eval)(js+`;globalThis.T={begin,update,draw,engage,tick,bSpr,spr,drawSpr,npcsOf,me:()=>me,bt:()=>bt,K,ply,SPR,hud,openBattle,bAct,warp,cid,SPAWN,scn,cellInfo,NCELL,SC,CITIES,CITYAT,BLD};`);
const T=globalThis.T;
T.begin({n:"測試",r:"風行者",c:"魔法師",lv:3,ap:3,xp:0,at:{str:5,end:5,agi:5,rea:5,wis:5,cha:5,wil:5,ins:5},sk:["防禦"],ep:100,bag:{},v:3,m:51,x:24*32+16,y:22*32+16,hp:0});
const me=T.me();
// 城內：移動並畫
T.K.d=1;for(let i=0;i<10;i++){T.update(.016);T.draw(1000+i*16)}
console.log("city draw ok, calls",calls);
T.K.d=0;T.K.w=1;for(let i=0;i<10;i++){T.update(.016);T.draw(2000+i*16)}
console.log("moved up ok");
// 進地圖並戰鬥
T.warp(T.cid(6,4),24*32+16,34*32);for(let i=0;i<5;i++){T.update(.016);T.draw(3000+i*16)}
console.log("field draw ok, map",me.m);
T.engage(0);
const b=T.bt();console.log("battle phase",b&&b.ph);
// 單人模式 txn 同步執行 → openBattle 已呼叫
for(let i=0;i<5;i++)T.tick(.05);
T.bSpr(T.bt());
console.log("battle sprite ok, drawImage calls",calls.drawImage);
// 全部職業×種族×方向×影格 皆可渲染
const S=T.SPR;let n=0;for(const r of Object.keys(S.RACES))for(const k of Object.keys(S.LOOK))for(const d of[0,1,2,3])for(const f of[0,1,2,3,4,5]){const o=S.render(r,k,d,f);if(o.length!=S.SW*S.SH*4)throw new Error("size");n++}
console.log("rendered",n,"sprite frames ok");
