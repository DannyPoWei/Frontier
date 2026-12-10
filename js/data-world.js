"use strict";
/* ===== data-world.js：世界資料：屬性、種族、職業基礎值、地圖與怪物生成、BOSS 表、掉落 ===== */
/* ===== 資料表 ===== */
const EL={水:"#4aa3ff",火:"#ff6a3d",地:"#c49a55",風:"#6fe0a0"},BEAT={水:"火",火:"風",風:"地",地:"水"};
const mult=(a,b)=>!a||!b?1:BEAT[a]==b?1.5:BEAT[b]==a?.7:1;
const RACE={
  人類:{e:"",hp:1,atk:1,spd:1,c:"#f0c8a0",d:"均衡全能"},
  人魚:{e:"水",hp:.9,atk:1.2,spd:1,c:"#6ad0ff",d:"水靈祝福・高魔力"},
  矮人:{e:"地",hp:1.35,atk:1,spd:.9,c:"#d0a060",d:"荒野求生・高體質"},
  風行者:{e:"風",hp:.9,atk:1,spd:1.25,c:"#a0f0c0",d:"高敏捷"}};
/* 職業：[生命, 攻擊, 射程px, 速度] —— 要加職業就在這裡加一行 */
const CLS={拳法家:[1.1,1.1,36,1.05],騎士:[1.3,.95,40,.95],戰士:[1.25,1.1,40,.95],武者:[1.05,1.2,44,1],盜賊:[.9,1.15,36,1.2],弓箭手:[.9,1.1,170,1],魔法師:[.8,1.4,150,.95],元素師:[.85,1.3,140,1],數位解析師:[.9,1.2,130,1.05],念力師:[.85,1.25,140,1],結界師:[1.1,.9,120,.95],舞蹈家:[.95,1,100,1.15],吟遊詩人:[.9,1,130,1.05],占卜師:[.85,1.1,130,1],修士:[1.15,.95,90,1],大神官:[1.1,1,120,1]};
const SUP=["結界師","舞蹈家","吟遊詩人","占卜師","修士","大神官"];
const MAPS=[
  {n:"伊凡那城",c:"#3f6b3f",c2:"#3a643b",dc:"#2a5e30"},
  {n:"水之海岸",e:"水",c:"#2f6f8f",c2:"#2a6585",dc:"#8fd0ee",mat:[["珍珠","#f4f4ff"],["海草","#3fbf7f"]],mon:["水母","魚人"]},
  {n:"火之荒原",e:"火",c:"#7a3b2c",c2:"#703526",dc:"#3a1a14",mat:[["火晶","#ff8a4a"],["熔岩礦","#e05a2a"]],mon:["火蜥","炎魔"]},
  {n:"大地礦脈",e:"地",c:"#6b5a3a",c2:"#62532f",dc:"#4a3f2a",mat:[["鐵礦","#b8c0cc"],["木材","#a0703a"]],mon:["岩蜥","石像鬼"]},
  {n:"風之高原",e:"風",c:"#4a7a5a",c2:"#437152",dc:"#8ab89a",mat:[["羽毛","#f0f0c0"],["風晶","#8ff0d0"]],mon:["風妖","猛禽"]}];
const TP=[0,[W/2,3],[W-3,H/2],[W/2,H-3],[3,H/2]],BP=[W/2,H-3]; // 城內通往各地圖的傳送門 / 地圖內返回城鎮的傳送門

const BRESP=300000; // BOSS 被擊敗後 5 分鐘重生
const BOSS={ // 各屬性地圖右上角的區域 BOSS：全服共用血量，可多人同時討伐；pi：0 物理型 1 魔法型
  水:{n:"潮聲海妖 瀾姬",lv:12,hp:3800,atk:30,exp:260,pi:1},
  火:{n:"熔岩巨像 赫菲斯",lv:14,hp:4600,atk:34,exp:320,pi:0},
  地:{n:"山嶽泰坦 岩脊",lv:14,hp:5400,atk:32,exp:320,pi:0},
  風:{n:"風暴龍 嵐翼",lv:16,hp:4400,atk:38,exp:380,pi:1}};
const BD={水:["海妖王冠","瀾姬之淚"],火:["巨像熔心","赫菲斯鎚片"],地:["泰坦之心","岩脊碎片"],風:["暴風龍珠","嵐翼之鱗"]}; // BOSS 專屬掉落（第一個必掉）
const SP={水:"水之精魄",火:"火之精魄",地:"地之精魄",風:"風之精魄"};                                                  // 稀有怪掉落
const dn=mm=>(mm.rare?"★稀有 ":"")+mm.nm;
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// 所有玩家用同一個種子生成地圖、怪物、資源點 → 世界一致
MAPS.forEach((m,k)=>{
  const r=rng(k*7919+17),g=m.g=new Uint8Array(W*H),ps=k?[BP]:TP.slice(1);
  const near=(x,y,d)=>ps.some(p=>Math.hypot(p[0]-x,p[1]-y)<d)||(k?Math.hypot(W/2-x,H-5-y)<4||Math.hypot(W-9-x,9-y)<6:Math.hypot(W/2-x,H/2-y)<5);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)g[y*W+x]=(x==0||y==0||x==W-1||y==H-1)?1:(!near(x,y,5)&&r()<(k?.09:.04))?2:0;
  m.mons=[];m.res=[];if(!k)return;
  const spot=()=>{let x,y,n=0;do{x=2+(r()*(W-4)|0);y=2+(r()*(H-4)|0)}while((g[y*W+x]||near(x,y,7))&&n++<60);return[x,y]};
  for(let i=0;i<16;i++){const[x,y]=spot(),lv=(x>W/2?5:1)+i%3,rr=i==5||i==12; // 第 5、12 隻是稀有怪（較強，掉精魄）
    m.mons.push({hx:x*TS+16,hy:y*TS+16,ph:r()*6.28,lv:lv+(rr?2:0),nm:m.mon[i%2],mhp:Math.round((20+lv*14)*(rr?2.6:1)),atk:Math.round((3+lv*2)*(rr?1.3:1)),exp:(8+lv*5)*(rr?3:1),rare:rr?1:0})}
  {const B=BOSS[m.e];m.mons.push({hx:(W-9)*TS+16,hy:9*TS+16,ph:0,lv:B.lv,nm:B.n,mhp:B.hp,atk:B.atk,exp:B.exp,boss:1})} // 最後一個 = 區域 BOSS
  for(let i=0;i<14;i++){const[x,y]=spot();m.res.push({x:x*TS+16,y:y*TS+16,mi:i%2})}
});
const mp=(mm,T)=>mm.boss?[mm.hx,mm.hy+Math.sin(T/700)*3]:[mm.hx+Math.sin(T/1900+mm.ph)*30,mm.hy+Math.cos(T/2300+mm.ph*1.7)*30]; // 怪物位置只由時間決定，不需同步
const eff=(mm,r)=>{if(!r)return mm.mhp;const dt=now()-r.t;if(mm.boss)return r.hp<=0?(dt>BRESP?mm.mhp:0):(dt>180000?mm.mhp:r.hp);return r.hp<=0?(dt>15000?mm.mhp:0):(dt>20000?mm.mhp:r.hp)}; // 目前血量（死亡15秒重生）
const REC={},OTH={};
const rAvail=i=>{const r=REC[`res/${me.m}/${i}`];return !r||now()-r.t>30000}; // 資源點30秒重生
