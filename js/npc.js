"use strict";
/* ===== npc.js：NPC 清單與互動範圍、道具商人買賣 ===== */
const NPCK=["shop","cls","forge","ench","skl"]; // 需要走近才能操作的面板
/* ===== NPC（伊凡那城中央）：走近點擊即可開啟 ===== */
const NPC=[{n:"道具商人",k:"shop",r:"人類",l:"商人",x:W/2-4,y:H/2-2},{n:"轉職導師",k:"cls",r:"風行者",l:"導師",x:W/2+4,y:H/2-2},{n:"鍛造師",k:"forge",r:"矮人",l:"鐵匠",x:W/2-4,y:H/2+2},{n:"賦魔師",k:"ench",r:"人魚",l:"賦魔師",x:W/2+4,y:H/2+2},{n:"技能導師",k:"skl",r:"人類",l:"學者",x:W/2,y:H/2-4}];
const npcAt=k=>{const n=NPC.find(q=>q.k==k);return !!n&&me.m==0&&Math.hypot(n.x*TS+16-me.x,n.y*TS+16-me.y)<120};
// 道具商人
const SHOP=[["回復藥",30],["魔力藥",40],["精力飲",40]],sp=k=>Object.values(BD).some(a=>a.includes(k))?120:Object.values(SP).includes(k)?40:Object.values(DROP).some(a=>a.includes(k))?10:3,gp=it=>15*it.t*it.t+it.en.length*20;
function buy(k,p){if(!npcAt("shop")||me.g<p)return;me.g-=p;addItem(k,1)}
function sell(k){if(!npcAt("shop")||!has(k,1))return;me.g+=sp(k);use(k,1);save();showPanel()}
function sellAll(k){if(!npcAt("shop")||!has(k,1))return;const n=me.bag[k];me.g+=sp(k)*n;use(k,n);save();showPanel()}
function sellG(i){if(!npcAt("shop")||!me.gear[i])return;me.g+=gp(me.gear[i]);me.gear.splice(i,1);save();showPanel()}
