"use strict";
/* ===== skills.js：技能系統：被動加成 pv()、SP 費用、技能說明、向技能導師學習 ===== */
const pv=k=>(me.ps||[]).reduce((a,c)=>a+(CS[c]?CS[c][3][k]||0:0),0); // 已向技能導師學會的被動加總（me.ps 記錄職業名）
const skl=()=>me.sk.filter(k=>SK[k]);                                 // 已學會的主動技能
/* 技能導師：SP 消耗依強度而定。一般技能見 SKC；職業主動≈MP 消耗×0.6；職業被動＝基礎值＋加成總和×10（高階職業基礎值較高） */
const sumP=q=>Object.values(q).reduce((a,v)=>a+(v>=1?.1:v),0);
const CSP={};for(const c in CS)CSP[c]={a:Math.max(3,Math.round(CS[c][1].c*.6)),p:(ADV[c]?5:2)+Math.round(sumP(CS[c][3])*10)};
const clsOf=k=>Object.keys(CS).find(c=>CS[c][0]==k);
const skCost=k=>SKC[k]!=null?SKC[k]:CSP[clsOf(k)].a;
const spc=b=>Math.max(1,Math.round(b*(1-Math.min(me.at.ins,25)*.016))); // 悟性越高，SP 消耗越少（最多 -40%）
const reqOk=k=>{const a=ADV[k];return !a?me.lv>=5:me.lv>=a.lv&&a.from.every(c=>me.cl.includes(c))&&Object.entries(a.at).every(([x,v])=>me.at[x]>=v)};
const pc=v=>Math.round(v*100),PN={pa:"物攻",ma:"魔攻",hb:"HP",mq:"MP",df:"物理減傷",md:"魔法減傷",ht:"命中",ag:"時間條速度",cr:"暴擊率",dr:"吸血",hr:"每次行動回HP",ex:"經驗",dp:"掉寶率",ev:"閃避",fs:"初始時間條",hl:"治療量"};
const psd=q=>Object.entries(q).map(([k,v])=>k=="rg"?`每次行動回MP+${v}`:`${PN[k]}+${pc(v)}%`).join("、");
function skd(k){const o=SK[k],a=[`MP${o.c}`];
  if(o.m)a.push(`${o.t=="m"?"魔攻":"物攻"}×${o.m}${o.n>1?"×"+o.n+"連擊":""}${o.e=="W"?"（打弱點屬性）":""}`);
  if(o.ah)a.push("必中");if(o.dr)a.push(`吸血${pc(o.dr)}%`);if(o.hl)a.push(`回復${pc(o.hl)}%HP`);if(o.mp)a.push(`回MP ${o.mp}`);
  if(o.sh)a.push(`下次受傷×${o.sh}`);if(o.bf)a.push(`攻擊+${pc(o.bf[0])}%（${o.bf[1]}次行動）`);if(o.ds)a.push(`敵傷害-${pc(o.ds[0])}%（${o.ds[1]}次）`);
  if(o.dl)a.push(`敵時間條-${pc(o.dl)}%`);if(o.hs)a.push(`我方時間條回到${pc(o.hs)}%`);return a.join("，")}
function learnSk(k){ // 主動技能（一般＋職業）
  if(!npcAt("skl"))return say("請到技能導師身邊學習");
  const cc=clsOf(k);if(cc&&!me.cl.includes(cc))return say(`需要先轉職成「${cc}」`);
  const c=spc(skCost(k));if(me.sp<c||me.sk.includes(k))return;
  me.sp-=c;me.sk.push(k);save();say(`習得技能【${k}】`);showPanel();
}
function learnPs(cc){ // 職業被動
  if(!npcAt("skl"))return say("請到技能導師身邊學習");
  if(!me.cl.includes(cc))return say(`需要先轉職成「${cc}」`);
  const c=spc(CSP[cc].p);if(me.sp<c||me.ps.includes(cc))return;
  me.sp-=c;me.ps.push(cc);me.hp=Math.min(me.hp,mhp());save();say(`習得被動【${CS[cc][2]}】`);showPanel();
}
