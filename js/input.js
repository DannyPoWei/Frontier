"use strict";
/* ===== input.js：輸入：滑鼠點擊、聊天視窗開關、鍵盤與快捷鍵 ===== */
/* ===== 輸入 ===== */
cvs.addEventListener("pointerdown",e=>{
  if(document.activeElement==ci)closeChat();
  if(!me||bt)return;const wx=e.clientX+camX,wy=e.clientY+camY,m=SC(),T=now();
  for(let i=0;i<m.mons.length;i++){const mm=m.mons[i];if(eff(mm,REC[`mon/${me.m}/${i}`])<=0)continue;const[p,q]=mp(mm,T);if(Math.hypot(p-wx,q-wy)<(mm.boss?50:26)){tgt={k:"m",i};dest=null;return}}
  if(m.chests)for(let i=0;i<m.chests.length;i++){const ch=m.chests[i];if(!chOpen(me.m,i)&&Math.hypot(ch.x-wx,ch.y-wy)<28){tgt={k:"x",i};dest=null;return}}
  for(let i=0;i<m.res.length;i++){const r=m.res[i];if(rAvail(i)&&Math.hypot(r.x-wx,r.y-wy)<26){tgt={k:"r",i};dest=null;return}}
  for(const n of npcsOf(m)){const w2=((n.w||5)-1)/2,inB=n.bn&&wx>=(n.x-w2)*TS&&wx<=(n.x+w2+1)*TS&&wy>=(n.y-4)*TS&&wy<=(n.y-1)*TS; // 點 NPC 本人或他身後的建築都可以
    if(inB||(!n.nospr&&Math.hypot(n.x*TS+16-wx,n.y*TS+6-wy)<32)){tgt={k:"n",n};dest=null;return}}
  tgt=null;dest={x:wx,y:wy};
});
const ci=$("uCi"),cw=$("uChatW");let chT=0;
function openChat(f){clearTimeout(chT);cw.classList.add("open");$("uLog").scrollTop=1e9;if(f)ci.focus()}
function closeChat(){clearTimeout(chT);cw.classList.remove("open");if(document.activeElement==ci)ci.blur()}
function leaveChat(){clearTimeout(chT);chT=setTimeout(()=>{if(document.activeElement!=ci)cw.classList.remove("open")},350)}
$("uChB").onmouseenter=$("uChat").onmouseenter=()=>openChat();
$("uChB").onmouseleave=$("uChat").onmouseleave=leaveChat;
$("uChB").onclick=()=>document.activeElement==ci?closeChat():openChat(1);
ci.addEventListener("blur",leaveChat);
addEventListener("keydown",e=>{
  if(e.key=="Enter"){if(document.activeElement==ci){const v=ci.value;ci.value="";if(v.trim())sendChat(v);closeChat()}else if(me)openChat(1);return}
  if(e.key=="Escape"){if(document.activeElement==ci)closeChat();else if(pk)closeP();return}
  const t=document.activeElement;if(t&&/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName))return;
  const k=e.key.toLowerCase();K[k]=1;
  if(me&&!bt&&!e.ctrlKey&&!e.metaKey&&!e.altKey){if(k=="b")showPanel("bag");else if(k=="c")showPanel("at");else if(k=="q")showPanel("qs");else if(k=="m")showPanel("wm")}
});
addEventListener("keyup",e=>K[e.key.toLowerCase()]=0);
