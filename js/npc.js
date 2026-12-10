"use strict";
/* ===== npc.js：NPC 清單與互動範圍、道具商人買賣（價格受國家建築等級與每日活動影響） ===== */
const NPCK=["shop","cls","forge","ench","skl","bath","jobs","tele","land","gov","hm","gld","trn"]; // 需要走近才能操作的面板（離開範圍會自動關閉）
/* 目前場景裡的 NPC：只有城鎮（聖城／國家首都）有；自宅的門只在自己買了房的城市出現 */
const npcsOf=s=>s.kind=="town"?BLD.filter(b=>b.k!="hm"||(me.home&&me.home.c==s.i)):[];
const npcAt=k=>{const n=npcsOf(SC()).find(q=>q.k==k);return !!n&&Math.hypot(n.x*TS+16-me.x,n.y*TS+16-me.y)<120};
// 道具商人（精力飲已移除：EP 只能靠洗澡恢復）
const SHOP=[["回復藥",30],["魔力藥",40]],sp=k=>Object.values(BD).some(a=>a.includes(k))?120:Object.values(SP).includes(k)?40:Object.values(DROP).some(a=>a.includes(k))?10:3,gp=it=>15*it.t*it.t+it.en.length*20;
const shopSp=()=>SHOP[hsh(GDAY(),me.m,"sp")%SHOP.length][0];                                  // 今日特價商品（每個城市、每天不同）
const buyP=(k,p)=>Math.max(1,Math.round(p*(1-.03*(bLv("shop")-1))*(cityEv(me.m).disc||1)*(k==shopSp()?.8:1)*rankDisc()));
const sellM=()=>(1+.04*(bLv("shop")-1))*(cityEv(me.m).sell||1);
const sellP=k=>Math.max(1,Math.round(sp(k)*sellM())),sellGP=it=>Math.round(gp(it)*sellM());
function buy(k,p){const q=buyP(k,p);if(!npcAt("shop")||me.g<q)return;if(!addItem(k,1))return;me.g-=q;save();showPanel()}
function sell(k){if(!npcAt("shop")||!has(k,1))return;me.g+=sellP(k);use(k,1);save();showPanel()}
function sellAll(k){if(!npcAt("shop")||!has(k,1))return;const n=me.bag[k];me.g+=sellP(k)*n;use(k,n);save();showPanel()}
function sellG(i){if(!npcAt("shop")||!me.gear[i])return;me.g+=sellGP(me.gear[i]);me.gear.splice(i,1);save();showPanel()}
