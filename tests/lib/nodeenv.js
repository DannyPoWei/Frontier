// Node 測試環境：用假的 DOM／Canvas（Proxy）載入全部遊戲模組，回傳可存取遊戲內部名稱的物件 T
// 用法：const T=require("./lib/nodeenv.js")("begin,SC,scn,...")  ——  逗號分隔想取用的名稱（函式或 const 都可以）
module.exports=function(names,opts={}){
  let js=require("./loadgame.js")();
  js=js.replace("const sl=ms=>new Promise(r=>setTimeout(r,ms/BSPD))","const sl=ms=>Promise.resolve()");
  const mk=()=>new Proxy(function(){},{get:(t,k)=>{if(k==='style')return {};if(k==='children')return [];if(k===Symbol.toPrimitive)return()=>0;if(k==='drawImage')return()=>{};if(k==='measureText')return()=>({width:40});if(k==='dataset')return {};if(k==='getContext')return()=>mk();if(k==='toDataURL')return()=>"data:,";return mk()},set:()=>true,apply:()=>mk(),construct:()=>mk()});
  const el=mk();
  global.window=global;global.innerWidth=900;global.innerHeight=600;
  global.document={getElementById:()=>el,querySelector:()=>({width:900,height:600,getContext:()=>mk(),addEventListener(){}}),createElement:()=>mk(),activeElement:null,addEventListener(){}};
  global.addEventListener=()=>{};global.requestAnimationFrame=()=>{};global.performance={now:()=>Date.now()};
  const store={};global.localStorage=new Proxy(store,{get:(t,k)=>t[k],set:(t,k,v)=>{t[k]=String(v);return true}});
  global.setInterval=()=>1;global.clearInterval=()=>{};global.crypto={subtle:null};
  const w=console.warn;console.warn=()=>{}; // 單機模式的 Firebase 警告
  (0,eval)(js+`;globalThis.T={${names},get me(){return me},get bt(){return bt},get askOn(){return askOn},set grace(v){grace=v},get onBoat(){return onBoat},set pk(v){pk=v},get pk(){return pk}};`);
  console.warn=w;
  return globalThis.T;
};
