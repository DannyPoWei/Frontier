"use strict";
/* ===== world.js：世界行動：共用狀態、採集、BOSS 詢問、死亡／傳送、移動與每幀更新 ===== */
/* ===== 戰鬥與採集 ===== */
let fx=[],fl=[],tgt=null,dest=null,cd=0,grace=0,lastSave=0;
const flt=(x,y,s,c)=>fl.push({x,y,s:String(s),c,t:performance.now()});
function gather(i){
  if(me.ep<5){say("精力不足（EP<5）無法採集");tgt=null;return}
  const m=MAPS[me.m],r=m.res[i],mt=m.mat[r.mi];
  txn(`res/${me.m}/${i}`,cur=>cur&&now()-cur.t<=30000?undefined:{t:SV},()=>{me.ep-=3;const n=1+(Math.random()<.4?1:0);me.q.g++;addItem(mt[0],n);flt(r.x,r.y-14,`+${n} ${mt[0]}`,"#9fffb0");tgt=null});
}
let askOn=-1;
function askBoss(i){
  const mm=MAPS[me.m].mons[i],r=REC[`mon/${me.m}/${i}`],h=eff(mm,r),n=Object.values(OTH).filter(o=>o.m==me.m&&o.f==2&&alive(o)).length;askOn=i;tgt=dest=null;
  $("uAsk").innerHTML=`<b style="color:#ff9a7a">⚠ BOSS【${mm.nm}】</b><br>Lv${mm.lv}・${MAPS[me.m].e}屬性・目前 HP ${Math.ceil(h/mm.mhp*100)}%${n?`・${n} 人正在討伐`:""}<br><small class="dim">血量全服共用，可以和其他玩家一起打。建議 Lv${mm.lv+3} 以上、穿好精良以上的裝備並帶足回復藥，或找朋友一起打。</small><br><button onclick="goBoss()">挑戰</button><button onclick="noBoss(true)">先不要</button>`;
  $("uAsk").style.display="block";
}
function goBoss(){const i=askOn;noBoss(false);engage(i)}
function noBoss(g){askOn=-1;$("uAsk").style.display="none";if(g)grace=8}
function die(){say("你倒下了…回到伊凡那城");me.hp=mhp();warp(0,W/2*TS+16,H/2*TS+16)}
function warp(k,x,y){noBoss(false);if(!k)me.mp=mmp();me.m=k;me.x=x;me.y=y;tgt=dest=null;listen();push(true);save();say(MAPS[k].n)}
const toMap=k=>warp(k,W/2*TS+16,(H-5)*TS+16);
const toTown=k=>{const p=TP[k];warp(0,(p[0]+Math.sign(W/2-p[0])*3)*TS+16,(p[1]+Math.sign(H/2-p[1])*3)*TS+16)};

/* ===== 移動 ===== */
const K={};
const bl=(x,y)=>MAPS[me.m].g[(y/TS|0)*W+(x/TS|0)];
function mv(dx,dy){const R=9;for(const[ax,ay]of[[dx,0],[0,dy]]){const nx=me.x+ax,ny=me.y+ay;if(![[-R,-R],[R,-R],[-R,R],[R,R]].some(([a,b])=>bl(nx+a,ny+b))){me.x=nx;me.y=ny}}}
function step(x,y,dt){const dx=x-me.x,dy=y-me.y,d=Math.hypot(dx,dy)||1,s=Math.min(d,spd()*dt);mv(dx/d*s,dy/d*s)}

function update(dt){
  cd-=dt;grace-=dt;const m=MAPS[me.m],T=now(),ox=me.x,oy=me.y;
  if(pk&&NPCK.includes(pk)&&!npcAt(pk)){pk=null;showPanel()} // 離開 NPC 範圍自動關閉面板
  const dx=((K.d||K.arrowright)?1:0)-((K.a||K.arrowleft)?1:0),dy=((K.s||K.arrowdown)?1:0)-((K.w||K.arrowup)?1:0);
  if(dx||dy){tgt=dest=null;const l=Math.hypot(dx,dy),s=spd()*dt;mv(dx/l*s,dy/l*s)}
  else if(tgt){
    let px,py,reach;
    if(tgt.k=="m"){const mm=m.mons[tgt.i],r=REC[`mon/${me.m}/${tgt.i}`];if(eff(mm,r)<=0||locked(r))tgt=null;else{[px,py]=mp(mm,T);reach=0}}
    else if(tgt.k=="n"){px=tgt.n.x*TS+16;py=tgt.n.y*TS+16;reach=60}
    else{if(!rAvail(tgt.i))tgt=null;else{const r=m.res[tgt.i];px=r.x;py=r.y;reach=40}}
    if(tgt){
      if(Math.hypot(px-me.x,py-me.y)>reach*.9)step(px,py,dt);
      else if(tgt.k=="n"){const k=tgt.n.k;tgt=null;pk=null;showPanel(k)}
      else if(cd<=0&&tgt.k=="r"){cd=.8;gather(tgt.i)}
    }
  }else if(dest){if(Math.hypot(dest.x-me.x,dest.y-me.y)<5)dest=null;else step(dest.x,dest.y,dt)}
  // 傳送門
  (me.m?[BP]:TP.slice(1)).forEach((p,i)=>{if(Math.hypot(p[0]*TS+16-me.x,p[1]*TS+16-me.y)<26){if(me.m)toTown(me.m);else toMap(i+1)}});
  // 碰到怪物 → 切換到回合制戰鬥畫面（BOSS：靠近會先詢問）
  if(askOn>=0){const bm=m.mons[askOn],[p,q]=mp(bm,T);if(!me.m||bt||Math.hypot(p-me.x,q-me.y)>150)noBoss(false)}
  if(me.m&&!bt&&grace<=0)for(let i=0;i<m.mons.length;i++){
    const mm=m.mons[i],r=REC[`mon/${me.m}/${i}`];
    if(eff(mm,r)<=0||locked(r))continue;
    const[p,q]=mp(mm,T),d=Math.hypot(p-me.x,q-me.y);
    if(mm.boss){if(d<100&&askOn<0)askBoss(i);continue}
    if(d<30){engage(i);break}
  }
  me.hp=Math.min(mhp(),me.hp+dt*(me.m?(SUP.includes(me.c)?2:.6):6));
  me.mp=Math.min(mmp(),me.mp+dt*.5);me.ep=Math.min(MEP,me.ep+dt*(me.m?.3:1.5));
  {const ex=me.x-ox,ey=me.y-oy,m1=Math.abs(ex)+Math.abs(ey);if(m1>.05&&m1<30){myDir=Math.abs(ex)>Math.abs(ey)?(ex<0?2:3):(ey<0?1:0);myMv=performance.now()}}
  push();
  const t=performance.now();if(t-lastSave>5000){lastSave=t;save(1)}
}
