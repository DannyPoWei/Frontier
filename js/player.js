"use strict";
/* ===== player.js：玩家角色：me、屬性公式、存檔 save()、升級 gain()、加屬性點 upAt() ===== */
/* ===== 角色 ===== */
let me=null;
const mhp=()=>Math.round((50+me.lv*12)*RACE[me.r].hp*CLS[me.c][0]*(1+pv("hb")))+gv("hp");
const MEP=100,ATN=[["str","力量","物攻"],["end","耐力","物攻"],["agi","敏捷","時間條速度"],["rea","反應","命中率"],["wis","智慧","魔攻(少)"],["cha","魅力","魔攻(多)"],["wil","毅力","魔防"],["ins","悟性","降低SP消耗"]];
const RA={人類:{},人魚:{cha:3,wis:1,str:-1},矮人:{end:3,wil:1,agi:-1},風行者:{agi:3,rea:2,end:-1}}; // 種族屬性加成
const baseAt=r=>{const a={};ATN.forEach(([k])=>a[k]=5+((RA[r]||{})[k]||0));return a};
const patk=()=>(4+me.at.str*1.2+me.at.end*.6+gv("pa"))*CLS[me.c][1]*(1+pv("pa"));   // 力量、耐力 → 物攻（+裝備）
const matk=()=>(4+me.at.cha*1.4+me.at.wis*.4+gv("ma"))*CLS[me.c][1]*(1+pv("ma"));   // 魅力(大)、智慧(小) → 魔攻（+裝備）
const mdef=()=>Math.round(me.at.wil*.8+gv("mf"));                           // 毅力 → 魔防（+裝備）
const hitr=mm=>Math.min(.98,Math.max(.4,.85+pv("ht")+gv("ht")+(me.at.rea-(3+mm.lv*1.2))*.02)); // 反應 → 命中率
const atbr=()=>(.15+me.at.agi*.03)*(1+pv("ag")+gv("ag"));                                        // 敏捷 → 時間條每秒集氣量
const def=()=>gv("df")+(me.lv>>1);
const spd=()=>120*RACE[me.r].spd*CLS[me.c][3];
const LVAP=3,LVSP=3,need=()=>10+me.lv*12; // 升級所需經驗；每升 1 級獲得 3 點 AP（自由加屬性）與 3 點 SP（向技能導師學技能）
let lastCloud=0;
function save(soft){ // 先存本機；重要變動（戰利品、升級、鍛造…）延遲 2.5 秒合併後存到雲端，例行自動存檔（soft）每 60 秒才上傳一次
  if(!me)return;
  if(!inQ){inQ=1;try{chkQ()}finally{inQ=0}}
  me.sv=Date.now();try{localStorage[MODE=="local"?"evana_save":"evana_save_"+uid]=JSON.stringify(me)}catch(e){}
  if(soft===1&&performance.now()-lastCloud<60000)return;
  lastCloud=performance.now();dirty=1;if(!cT&&cloudOn())cT=setTimeout(flush,2500);
}
addEventListener("beforeunload",()=>{if(me){save();flush()}});addEventListener("pagehide",()=>{if(me){save();flush()}});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&me)flush()});
let sayT;function say(s){const e=$("uMsg");e.textContent=s;clearTimeout(sayT);sayT=setTimeout(()=>e.textContent="",2600)}
function addItem(n,k){me.bag[n]=(me.bag[n]||0)+k;save();if(pk)showPanel()}
function gain(x){me.xp+=Math.round(x*(1+pv("ex")));let up=0;while(me.xp>=need()){me.xp-=need();me.lv++;me.ap+=LVAP;me.sp+=LVSP;up++}if(up){me.hp=mhp();me.mp=mmp();say(`⬆ 升級！Lv ${me.lv}　AP +${LVAP*up}　SP +${LVSP*up}`);save()}}
const lvLog=lv0=>{if(me.lv>lv0)blog(`⬆ 升級！Lv ${me.lv}　AP +${LVAP*(me.lv-lv0)}　SP +${LVSP*(me.lv-lv0)}`)};

function upAt(k,n=1){n=Math.min(n,me.ap);if(n<1)return;me.ap-=n;me.at[k]+=n;me.hp=Math.min(me.hp,mhp());save();showPanel()}
