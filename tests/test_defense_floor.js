// 防禦下限測試：毅力堆到 200，魔法傷害仍不能低於原始傷害的 35%
// 新等級制下的 Boss 平衡模擬：Lv 起算 3 AP/級，假設玩家把 AP 全加在主屬性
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
(0,eval)(js+`;globalThis.T={begin,REC,engage,tick,bAct,mhp,mmp,get me(){return me},get bt(){return bt},set grace(v){grace=v},bEnd,hitr,patk,matk,CS,foeHit,setbt(v){bt=v},mdef,def};`);

const T=globalThis.T;
T.begin({v:4,n:"t",r:"人類",c:"戰士",cl:["戰士"],lv:20,ap:0,sp:0,xp:0,at:{str:5,end:5,agi:5,rea:5,wis:5,cha:5,wis:200,ins:5},sk:[],ps:[],ep:100,bag:{},m:0,x:0,y:0,hp:0,g:0,mp:99,eq:{},gear:[]});
const me=T.me;me.hp=1e9;
const b={mm:{atk:38,nm:"風暴龍",lv:16,mhp:1000},m:{e:"風"},pi:1,guard:0,log:[],ds:0};
T.setbt(b);
let mn=1e9,mx=0;for(let i=0;i<500;i++){const d=T.foeHit(b,1,"x");if(!d)continue;mn=Math.min(mn,d);mx=Math.max(mx,d)}
if(mn<Math.round(38*.8*.35)-1){console.log("FAIL 防禦下限被突破",mn);process.exit(1)}
console.log("mdef",T.mdef(),"magic dmg range with huge wil:",mn,mx,"(raw≈38*風剋人類1.0; floor 35% ≈",Math.round(38*.9*.35),")");
