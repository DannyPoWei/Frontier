"use strict";
/* ===== network.js：多人連線：玩家位置、怪物與資源共用狀態、交易式寫入、聊天 ===== */
/* ===== 網路：玩家、怪物、資源、聊天 ===== */
let sub=null;
function listen(){ // 切換地圖時，重新訂閱該地圖的怪物與資源狀態
  if(sub)sub.forEach(f=>f());sub=[];
  if(!db)return;
  for(const k in REC)delete REC[k];
  {const s=SC();if(!s.mons.length&&!s.res.length)return} // 聖城、海洋沒有怪物與資源，不用訂閱
  for(const t of["mon","res"]){
    const r=db.ref(`${ROOT}/${t}/${me.m}`),pre=`${t}/${me.m}/`;
    const f=r.on("value",s=>{for(const k in REC)if(k.startsWith(pre))delete REC[k];const v=s.val()||{};for(const i in v)REC[pre+i]=v[i]});
    sub.push(()=>r.off("value",f));
  }
}
const alive=o=>!o.t||now()-o.t<40000,BUB={}; // 超過 40 秒沒心跳的玩家視為離線
function initNet(){
  if(!db)return;
  initNations();
  const pr=db.ref(ROOT+"/players");mine=pr.child(uid);mine.onDisconnect().remove();
  const up=s=>{if(s.key==uid)return;const v=s.val(),o=OTH[s.key]||{};if(o.rx==null||o.m!=v.m){o.rx=v.x;o.ry=v.y}Object.assign(o,v);OTH[s.key]=o};
  pr.on("child_added",up);pr.on("child_changed",up);pr.on("child_removed",s=>{delete OTH[s.key]});
  db.ref(ROOT+"/chat").limitToLast(30).on("child_added",s=>addChat(s.val()));
}
let lastPush=0,lx=0,ly=0;
function push(force){
  if(!mine)return;const t=performance.now();
  if(!force&&(t-lastPush<130||(Math.abs(me.x-lx)+Math.abs(me.y-ly)<1&&t-lastPush<1500)))return;
  lastPush=t;lx=me.x;ly=me.y;
  mine.set({n:me.n,r:me.r,c:me.c,l:me.lv,m:me.m,x:Math.round(me.x),y:Math.round(me.y),f:bt?(bt.boss?2:1):0,ti:me.ti||"",t:SV});
}
function txn(path,fn,cb,fail){ // 交易式更新：多人同時操作同一隻怪也不會互相覆蓋
  if(db)db.ref(`${ROOT}/${path}`).transaction(fn,(e,ok,s)=>{if(ok&&!e)cb(s.val());else if(fail)fail()},false);
  else{const v=fn(REC[path]);if(v){if(v.t===SV)v.t=Date.now();REC[path]=v;cb(v)}else if(fail)fail()}
}
function addChat(v){
  const l=$("uLog"),d=document.createElement("div"),fresh=typeof v.t!="number"||Math.abs(now()-v.t)<20000; // 剛登入時讀到的舊訊息只進紀錄，不彈出
  d.textContent=`${v.n}：${v.s}`;if(v.sys)d.style.color="#ffd76a";
  if(v.u&&!v.sys&&fresh)BUB[v.u]={s:v.s.slice(0,30),t:performance.now()};
  l.append(d);l.scrollTop=1e9;while(l.children.length>60)l.firstChild.remove();
  if(fresh){const f=$("uFeed"),e=document.createElement("div");e.className="fm";e.textContent=d.textContent;if(v.sys)e.style.color="#ffd76a";e.onanimationend=()=>e.remove();f.append(e);while(f.children.length>5)f.firstChild.remove()}
}
function sendChat(s){s=s.trim().slice(0,80);if(!s||!me)return;const o={n:me.n,s,u:uid,t:SV};if(db)db.ref(ROOT+"/chat").push(o);else addChat(o)}
function announce(s){const o={n:"【公告】",s,sys:1,t:SV};if(db)db.ref(ROOT+"/chat").push(o);else addChat(o)}
