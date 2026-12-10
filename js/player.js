"use strict";
/* ===== player.js：玩家角色：me、屬性公式、存檔 save()、升級 gain()、加屬性點 upAt() ===== */
/* ===== 角色 ===== */
let me=null;
const mhp=()=>Math.round((50+me.lv*12+me.at.end*2)*RACE[me.r].hp*CLS[me.c][0]*(1+pv("hb")))+gv("hp");   // 耐力 → HP
/* ===== 六項屬性（每升一級 +3 AP 自由分配）=====
   力量 → 物攻　耐力 → 物防、HP　敏捷 → 時間條速度、閃避　反應 → 命中率　智慧 → 魔攻、魔防、MP　幸運 → 暴擊、掉寶 */
const MEP=100,ATN=[["str","力量","物攻"],["end","耐力","物防・HP"],["agi","敏捷","時間條速度・閃避"],["rea","反應","命中率"],["wis","智慧","魔攻・魔防・MP"],["luk","幸運","暴擊率・掉寶率"]];
const RA={人類:{luk:2},人魚:{wis:3,luk:1,str:-1},矮人:{end:3,str:1,agi:-1},風行者:{agi:3,rea:2,end:-1}}; // 種族屬性加成
const baseAt=r=>{const a={};ATN.forEach(([k])=>a[k]=5+((RA[r]||{})[k]||0));return a};
const patk=()=>(4+me.at.str*1.7+gv("pa"))*CLS[me.c][1]*(1+pv("pa"));   // 力量 → 物攻（+裝備）
const matk=()=>(4+me.at.wis*1.7+gv("ma"))*CLS[me.c][1]*(1+pv("ma"));   // 智慧 → 魔攻（+裝備）
const mdef=()=>Math.round(me.at.wis*.7+gv("mf"));                       // 智慧 → 魔防（+裝備）
const hitr=mm=>Math.min(.98,Math.max(.4,.85+pv("ht")+gv("ht")+(me.at.rea-(3+mm.lv*1.2))*.02)); // 反應 → 命中率
const atbr=()=>(.15+me.at.agi*.03)*(1+pv("ag")+gv("ag"));               // 敏捷 → 時間條每秒集氣量
const critR=()=>Math.min(.75,.03+me.at.luk*.004+pv("cr")+gv("cr"));     // 幸運 → 暴擊率（基礎 3%）
const evaR=()=>Math.min(.5,me.at.agi*.003+pv("ev")+gv("ev"));           // 敏捷 → 閃避率
const dpb=()=>pv("dp")+gv("dp")+me.at.luk*.008;                         // 幸運 → 掉寶率加成
const def=()=>Math.round(me.at.end*.8+gv("df")+(me.lv>>1));   // 耐力 → 物防（+裝備、+等級）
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
/* ===== 背包格數：初期 30 格，最多 65 格；同名素材疊在同一格，每件未穿的裝備各佔 1 格 =====
   「修滿」＝主動技能與被動技能都已向技能導師學會：一轉（基本）職業 +1 格，二轉與最終（高階）職業各 +2 格 */
const BAG0=30,BAGMAX=65;
const clsTier=c=>!ADV[c]?1:ADV[c].from.length>1?3:2;                 // 1 一轉　2 二轉　3 最終職業
const clsMastered=c=>!!CS[c]&&me.sk.includes(CS[c][0])&&me.ps.includes(c);
const bagBonus=()=>me.cl.reduce((a,c)=>a+(clsMastered(c)?(clsTier(c)==1?1:2):0),0);
const bagCap=()=>Math.min(BAGMAX,BAG0+bagBonus());
const bagUsed=()=>Object.keys(me.bag).length+me.gear.length;
const canTake=n=>!!me.bag[n]||bagUsed()<bagCap();                    // 已有同名素材 → 疊在同一格，不佔新格
const fullMsg=n=>`🎒 背包已滿（${bagUsed()}/${bagCap()}），無法拾取 ${n}`;
function addItem(n,k=1,quiet){if(!canTake(n)){if(!quiet)say(fullMsg(n));return false}me.bag[n]=(me.bag[n]||0)+k;save();if(pk)showPanel();return true}
function addGear(it,quiet){if(bagUsed()>=bagCap()){if(!quiet)say(fullMsg(gn(it)));return false}me.gear.push(it);return true}
/* ===== EP：只在建設、工作、生產（採集）、製造時消耗，不會自然恢復，只能靠洗澡補滿（見 life.js）；EP 不足 5 時什麼都不能做 ===== */
const epOk=(c,w)=>{if(me.ep<Math.max(5,c)){say(`精力不足（需要 EP ${Math.max(5,c)}）${w?"，無法"+w:""}。洗個澡可以恢復`);return false}return true};
function gain(x){me.xp+=Math.round(x*(1+pv("ex")+gv("ex")+rankExp()));let up=0;while(me.xp>=need()){me.xp-=need();me.lv++;me.ap+=LVAP;me.sp+=LVSP;up++}if(up){me.hp=mhp();me.mp=mmp();say(`⬆ 升級！Lv ${me.lv}　AP +${LVAP*up}　SP +${LVSP*up}`);save()}}
const lvLog=lv0=>{if(me.lv>lv0)blog(`⬆ 升級！Lv ${me.lv}　AP +${LVAP*(me.lv-lv0)}　SP +${LVSP*(me.lv-lv0)}`)};

function upAt(k,n=1){n=Math.min(n,me.ap);if(n<1)return;me.ap-=n;me.at[k]+=n;me.hp=Math.min(me.hp,mhp());save();showPanel()}
