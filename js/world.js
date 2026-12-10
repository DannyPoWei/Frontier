"use strict";
/* ===== world.js：世界行動：共用狀態、採集、BOSS 詢問、死亡／傳送、移動與每幀更新 ===== */
/* ===== 戰鬥與採集 ===== */
let fx=[],fl=[],tgt=null,dest=null,cd=0,grace=0,lastSave=0,onBoat=false,hdg=-Math.PI/2; // onBoat：站在水上（河流／海洋）變成小船；hdg：行走方向（弧度，0＝東、-π/2＝北），給羅盤用
const flt=(x,y,s,c)=>fl.push({x,y,s:String(s),c,t:performance.now()});
function gather(i){
  const m=SC(),r=m.res[i],mt=m.mat[r.mi];
  if(!epOk(3,"採集")){tgt=null;return}
  if(!canTake(mt[0])){say(`🎒 背包已滿（${bagUsed()}/${bagCap()}），無法拾取 ${mt[0]}`);tgt=null;return}
  txn(`res/${me.m}/${i}`,cur=>cur&&now()-cur.t<=30000?undefined:{t:SV},()=>{me.ep-=3;const n=1+(Math.random()<.4?1:0);me.q.g++;if(addItem(mt[0],n))dcAdd("g",mt[0],n);flt(r.x,r.y-14,`+${n} ${mt[0]}`,"#9fffb0");tgt=null});
}
let askOn=-1;
function askBoss(i){
  const mm=SC().mons[i],r=REC[`mon/${me.m}/${i}`],h=eff(mm,r),n=Object.values(OTH).filter(o=>o.m==me.m&&o.f==2&&alive(o)).length;askOn=i;tgt=dest=null;
  $("uAsk").innerHTML=`<b style="color:#ff9a7a">⚠ BOSS【${mm.nm}】</b><br>Lv${mm.lv}・${SC().e}屬性・目前 HP ${Math.ceil(h/mm.mhp*100)}%${n?`・${n} 人正在討伐`:""}<br><small class="dim">血量全服共用，可以和其他玩家一起打。建議 Lv${mm.lv+3} 以上、穿好精良以上的裝備並帶足回復藥，或找朋友一起打。</small><br><button onclick="goBoss()">挑戰</button><button onclick="noBoss(true)">先不要</button>`;
  $("uAsk").style.display="block";
}
function goBoss(){const i=askOn;noBoss(false);engage(i)}
function noBoss(g){askOn=-1;$("uAsk").style.display="none";if(g)grace=8}
function die(){const c=me.home?me.home.c:nearCity(me.m).i;say(`你倒下了…回到${cName(c)}`);me.hp=mhp();warp(c,SPAWN[0],SPAWN[1])}
function warp(i,x,y){noBoss(false);me.m=i;me.x=x;me.y=y;tgt=dest=null;grace=1;if(SC().kind=="town")me.mp=mmp();listen();push(true);save();say(cName(i))}
/* ===== 移動 ===== */
const K={};
/* 世界座標 → 地形：0 草地　1 世界邊界　2 障礙（樹／岩）　3 水（河流／海洋）　5 建築。超出場景邊緣時，看相鄰格是否存在 */
function tile(x,y){
  if(x<0||y<0||x>=W*TS||y>=H*TS){const nx=cxo(me.m)+(x<0?-1:x>=W*TS?1:0),ny=cyo(me.m)+(y<0?-1:y>=H*TS?1:0);return inW(nx,ny)?0:1}
  return SC().g[(y/TS|0)*W+(x/TS|0)];
}
const blocked=(x,y)=>{const t=tile(x,y);return t==1||t==2||t==5};
function mv(dx,dy){const R=9;for(const[ax,ay]of[[dx,0],[0,dy]]){const nx=me.x+ax,ny=me.y+ay;if(![[-R,-R],[R,-R],[-R,R],[R,R]].some(([a,b])=>blocked(nx+a,ny+b))){me.x=nx;me.y=ny}}}
/* 走出場景邊緣 → 自動進入相鄰的格（沒有讀取畫面，直接接起來） */
function crossEdge(){
  const dx=me.x<0?-1:me.x>=W*TS?1:0,dy=me.y<0?-1:me.y>=H*TS?1:0;if(!dx&&!dy)return;
  const nx=cxo(me.m)+dx,ny=cyo(me.m)+dy;if(!inW(nx,ny)){me.x=Math.min(Math.max(me.x,3),W*TS-3);me.y=Math.min(Math.max(me.y,3),H*TS-3);return}
  me.x-=dx*W*TS;me.y-=dy*H*TS;me.m=cid(nx,ny);noBoss(false);tgt=dest=null;grace=Math.max(grace,.8);listen();push(true);save(1);say(cName(me.m));
}
function step(x,y,dt){const dx=x-me.x,dy=y-me.y,d=Math.hypot(dx,dy)||1,s=Math.min(d,spd()*dt*(onBoat?.8:1));mv(dx/d*s,dy/d*s)}

function update(dt){
  cd-=dt;grace-=dt;const m=SC(),T=now(),ox=me.x,oy=me.y,town=m.kind=="town"||m.kind=="terr";
  if(pk&&NPCK.includes(pk)&&!npcAt(pk)){pk=null;showPanel()} // 離開 NPC 範圍自動關閉面板
  const dx=((K.d||K.arrowright)?1:0)-((K.a||K.arrowleft)?1:0),dy=((K.s||K.arrowdown)?1:0)-((K.w||K.arrowup)?1:0);
  if(dx||dy){tgt=dest=null;const l=Math.hypot(dx,dy),s=spd()*dt*(onBoat?.8:1);mv(dx/l*s,dy/l*s)}
  else if(tgt){
    let px,py,reach;
    if(tgt.k=="m"){const mm=m.mons[tgt.i],r=REC[`mon/${me.m}/${tgt.i}`];if(!mm||eff(mm,r)<=0||locked(r))tgt=null;else{[px,py]=mp(mm,T);reach=0}}
    else if(tgt.k=="n"){px=tgt.n.x*TS+16;py=tgt.n.y*TS+16;reach=60}
    else if(tgt.k=="x"){const ch=m.chests&&m.chests[tgt.i];if(!ch||chOpen(me.m,tgt.i))tgt=null;else{px=ch.x;py=ch.y;reach=30}}
    else{if(!m.res[tgt.i]||!rAvail(tgt.i))tgt=null;else{const r=m.res[tgt.i];px=r.x;py=r.y;reach=40}}
    if(tgt){
      if(Math.hypot(px-me.x,py-me.y)>reach*.9)step(px,py,dt);
      else if(tgt.k=="n"){const k=tgt.n.k;tgt=null;pk=null;showPanel(k)}
      else if(tgt.k=="x"){openChest(tgt.i);tgt=null}
      else if(cd<=0&&tgt.k=="r"){cd=.8;gather(tgt.i)}
    }
  }else if(dest){if(Math.hypot(dest.x-me.x,dest.y-me.y)<5)dest=null;else step(dest.x,dest.y,dt)}
  if(m.chests&&!bt&&!onBoat)for(let i=0;i<m.chests.length;i++)if(!chOpen(me.m,i)&&Math.hypot(m.chests[i].x-me.x,m.chests[i].y-me.y)<34)openChest(i); // 走近寶箱就會打開
  crossEdge();onBoat=tile(me.x,me.y)==3;if(onBoat&&!me.q.s)me.q.s=1;
  // 碰到怪物 → 切換到戰鬥畫面（BOSS：靠近會先詢問）。在水上（小船）不會遇敵
  if(askOn>=0){const bm=m.mons[askOn],[p,q]=bm?mp(bm,T):[1e9,1e9];if(!bm||bt||onBoat||Math.hypot(p-me.x,q-me.y)>150)noBoss(false)}
  if(!onBoat&&!bt&&grace<=0&&m.mons.length)for(let i=0;i<m.mons.length;i++){
    const mm=m.mons[i],r=REC[`mon/${me.m}/${i}`];
    if(eff(mm,r)<=0||locked(r))continue;
    const[p,q]=mp(mm,T),d=Math.hypot(p-me.x,q-me.y);
    if(mm.boss){if(d<100&&askOn<0)askBoss(i);continue}
    if(d<30){engage(i);break}
  }
  me.hp=Math.min(mhp(),me.hp+dt*(town?6:(SUP.includes(me.c)?2:.6)));me.mp=Math.min(mmp(),me.mp+dt*.5); // EP 不會自然恢復，只能洗澡（見 life.js）
  {const ex=me.x-ox,ey=me.y-oy,m1=Math.abs(ex)+Math.abs(ey);if(m1>.05&&m1<30){myDir=dir8(ex,ey);myMv=performance.now();const a=Math.atan2(ey,ex);let d=a-hdg;d=Math.atan2(Math.sin(d),Math.cos(d));hdg+=d*.35}}
  push();
  const t=performance.now();if(t-lastSave>5000){lastSave=t;save(1)}
}
