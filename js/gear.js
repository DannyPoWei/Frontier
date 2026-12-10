"use strict";
/* ===== gear.js：裝備系統：數值計算、背包操作、鍛造、賦魔 ===== */
const fs=(k,v)=>`${SN[k]}+${FLAT.includes(k)?Math.round(v):+(v*100).toFixed(1)+"%"}`;
const vr=it=>VR[it.s][it.v||0]||VR[it.s][0];                                              // 這件裝備的款式
const gst=it=>{const o={},u=U[it.t];for(const g of[vr(it)[1],GT[it.e]])for(const k in g)o[k]=(o[k]||0)+g[k]*u;it.en.forEach(([k,v])=>o[k]=(o[k]||0)+v);return o};
const setN=e=>me.eq?SLOTS.filter(([s])=>me.eq[s]&&me.eq[s].e==e).length:0;               // 身上同系列裝備件數
const setSt=()=>{const o={};for(const e of EL4){const n=setN(e);for(const[m,g]of SETB[e])if(n>=m)for(const k in g)o[k]=(o[k]||0)+g[k]}return o}; // 套裝加成合計
const gv=k=>me.eq?SLOTS.reduce((a,[s])=>a+(me.eq[s]?gst(me.eq[s])[k]||0:0),0)+(setSt()[k]||0):0; // 已裝備的某項加成總和（含套裝）
const gnm=it=>it.v||!NM[it.e][it.s]?PF[it.e]+vr(it)[0]:NM[it.e][it.s];                   // 款式 0 沿用原本的專屬名稱
const gn=it=>`${TN[it.t]}${gnm(it)}${it.en.length?" ✦"+it.en.length:""}`;
const gico=it=>vr(it)[2]+":"+EL[it.e];                                                    // 圖示（用系列顏色上色）
const gd=it=>Object.entries(gst(it)).map(([k,v])=>fs(k,v)).join("　");
const allG=()=>[...SLOTS.filter(([s])=>me.eq[s]).map(([s])=>me.eq[s]),...me.gear];
const has=(k,n)=>(me.bag[k]||0)>=n,use=(k,n)=>{me.bag[k]-=n;if(me.bag[k]<=0)delete me.bag[k]};
// 鍛造配方：兩種野外採集素材 ×品階，精良起需要魔物素材
const rcp=(e,t,s)=>{const m=ZONES[e],k=KW[s],r={};
  if(t>3){r[m.mat[0][0]]=Math.round(8*k);r[m.mat[1][0]]=Math.round(8*k);r[DROP[e][0]]=Math.round(4*k);r[DROP[e][1]]=Math.round(4*k);r[SP[e]]=Math.round(2*k);r[BD[e][0]]=Math.round(k);r[BD[e][1]]=Math.round(2*k);return r}r[m.mat[0][0]]=Math.round(3*t*k);r[m.mat[1][0]]=Math.round(3*t*k);if(t>1)r[DROP[e][0]]=Math.round(2*(t-1)*k);if(t>2)r[DROP[e][1]]=Math.round(2*(t-2)*k+1);return r};
function equip(i){const it=me.gear.splice(i,1)[0],old=me.eq[it.s];if(old)me.gear.push(old);me.eq[it.s]=it;me.hp=Math.min(me.hp,mhp());save();showPanel()}
function useIt(k){const[t,v]=ITEM[k];if(t=="HP")me.hp=Math.min(mhp(),me.hp+v);else me.mp=Math.min(mmp(),me.mp+v);use(k,1);save();showPanel()}
function unequip(s){if(!addGear(me.eq[s]))return;delete me.eq[s];me.hp=Math.min(me.hp,mhp());save();showPanel()}
// 鍛造師
let fg={s:"w",e:"水",t:1,v:0};
const fgv=()=>Math.min(fg.v||0,VR[fg.s].length-1);                  // 目前選的款式（換部位後超出範圍就退回最後一款）
const forgeEP=t=>Math.max(3,5+2*t-(bLv("forge")-1)); // 鍛造耗 EP：品階越高越多，鍛造所等級越高越省
function forge(){
  if(!npcAt("forge"))return;const rc=rcp(fg.e,fg.t,fg.s),ec=forgeEP(fg.t);
  if(fg.t>3&&!me.bk[fg.e])return say("需先討伐該屬性的 BOSS");
  if(!epOk(ec,"鍛造"))return;
  if(!Object.entries(rc).every(([k,v])=>has(k,v)))return say("材料不足");
  const left=Object.keys(me.bag).filter(k=>(me.bag[k]-(rc[k]||0))>0).length+me.gear.length; // 材料用掉之後佔的格數
  if(left+1>bagCap())return say(`🎒 背包已滿（${bagUsed()}/${bagCap()}），放不下新的裝備`);
  for(const k in rc)use(k,rc[k]);me.ep-=ec;
  const it={s:fg.s,e:fg.e,t:fg.t,v:fgv(),en:[]};me.gear.push(it);me.q.f++;save();say(`鍛造完成：${gn(it)}`);showPanel();
}
// 賦魔師：每件裝備可賦魔「品階」條（粗製1／精良2／傑作3），隨機效果與強度；滿了可重鑄
const ecost=it=>({g:Math.round(60*it.t*(1-.06*(bLv("ench")-1))),d:DROP[it.e][0],n:2,ep:6});
function ench(i,j){
  const it=allG()[i];if(!it||!npcAt("ench")||(j<0&&it.en.length>=it.t))return;const c=ecost(it);
  if(me.g<c.g||!has(c.d,c.n))return say("金幣或素材不足");
  if(!epOk(c.ep,"賦魔"))return;
  const e=rollEn();
  me.g-=c.g;me.ep-=c.ep;use(c.d,c.n);if(j<0)it.en.push(e);else it.en[j]=e;
  me.q.e++;me.hp=Math.min(me.hp,mhp());save();say(`賦魔：${fs(...e)}`);showPanel();
}
