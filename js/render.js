"use strict";
/* ===== render.js：畫布繪圖：地圖、怪物、BOSS、玩家、NPC ===== */
/* ===== 繪圖 ===== */
const cvs=document.querySelector("canvas"),c=cvs.getContext("2d");
let camX=0,camY=0;
const rs=()=>{cvs.width=innerWidth;cvs.height=innerHeight};addEventListener("resize",rs);rs();
function txt(s,x,y,col,sz=12){c.font=`${sz}px sans-serif`;c.textAlign="center";c.lineWidth=3;c.strokeStyle="rgba(0,0,0,.7)";c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)}
function bar(x,y,w,f,col){c.fillStyle="rgba(0,0,0,.65)";c.fillRect(x,y,w,4);c.fillStyle=col;c.fillRect(x,y,w*Math.max(0,Math.min(1,f)),4)}
let myDir=0,myMv=0;
function bubble(x,y,s){c.font="12px sans-serif";const w=Math.min(190,c.measureText(s).width+16);c.fillStyle="rgba(255,255,255,.93)";c.beginPath();if(c.roundRect)c.roundRect(x-w/2,y-18,w,22,8);else c.rect(x-w/2,y-18,w,22);c.fill();c.fillStyle="#222";c.textAlign="center";c.fillText(s,x,y-3)}
function drawBoss(px,py,e,ts,cx,nr){return(function(c){
  const col=EL[e],R=36+Math.sin(ts/500)*2;
  if(!nr){c.save();c.translate(px,py+20);c.scale(1,.42);c.globalAlpha=.6;c.strokeStyle=col;c.lineWidth=4;c.beginPath();c.arc(0,0,100,0,7);c.stroke();c.lineWidth=2;c.beginPath();c.arc(0,0,76,0,7);c.stroke();
  for(let i=0;i<8;i++){const a=i*Math.PI/4+ts/3000;c.beginPath();c.moveTo(Math.cos(a)*76,Math.sin(a)*76);c.lineTo(Math.cos(a)*100,Math.sin(a)*100);c.stroke()}
  c.restore()}
  const g=c.createRadialGradient(px,py,4,px,py,R*2.2);g.addColorStop(0,col+"99");g.addColorStop(1,col+"00");c.fillStyle=g;c.beginPath();c.arc(px,py,R*2.2,0,7);c.fill();
  c.fillStyle="rgba(0,0,0,.35)";c.beginPath();c.ellipse(px,py+R*.95,R*.9,R*.28,0,0,7);c.fill();
  c.lineCap="round";
  if(e=="水")for(let i=-2;i<=2;i++){c.strokeStyle=col;c.lineWidth=8;c.beginPath();c.moveTo(px+i*12,py+R*.5);c.quadraticCurveTo(px+i*14+Math.sin(ts/300+i)*10,py+R*1.25,px+i*16+Math.sin(ts/260+i)*9,py+R*1.7);c.stroke()}
  else if(e=="火"){c.fillStyle="#ffb347";for(let i=-3;i<=3;i++){const h=R*(.5+.35*Math.abs(Math.sin(ts/180+i*1.7)));c.beginPath();c.moveTo(px+i*10-6,py-R*.7);c.lineTo(px+i*10,py-R*.7-h);c.lineTo(px+i*10+6,py-R*.7);c.fill()}}
  else if(e=="地"){c.fillStyle="#8a7040";c.strokeStyle="#000";c.lineWidth=3;[-1,1].forEach(s=>{c.beginPath();c.rect(px+s*R*.85-12,py-R*.5,24,30);c.fill();c.stroke()})}
  else{c.fillStyle="rgba(190,255,220,.85)";c.strokeStyle="#000";c.lineWidth=3;[-1,1].forEach(s=>{c.save();c.translate(px+s*R*.8,py-4);c.rotate(s*(.5+Math.sin(ts/260)*.15));c.beginPath();c.ellipse(0,-R*.5,12,R*.9,0,0,7);c.fill();c.stroke();c.restore()})}
  c.fillStyle=col;c.strokeStyle="#000";c.lineWidth=4;c.beginPath();c.arc(px,py,R,0,7);c.fill();c.stroke();
  c.fillStyle="#ffd76a";c.lineWidth=2;c.beginPath();c.moveTo(px-R*.55,py-R*.75);c.lineTo(px-R*.4,py-R*1.25);c.lineTo(px-R*.15,py-R*.85);c.lineTo(px,py-R*1.35);c.lineTo(px+R*.15,py-R*.85);c.lineTo(px+R*.4,py-R*1.25);c.lineTo(px+R*.55,py-R*.75);c.closePath();c.fill();c.stroke();
  c.fillStyle="#fff";[-1,1].forEach(s=>{c.beginPath();c.ellipse(px+s*R*.38,py-R*.1,7,9,0,0,7);c.fill()});c.fillStyle="#d00";[-1,1].forEach(s=>{c.beginPath();c.arc(px+s*R*.38,py-R*.06,3.5,0,7);c.fill()});
  c.lineCap="butt";return R;
  })(cx||c)}
function ply(x,y,n,r,cl,lv,self,dir,mv,ts,k,ti,f){
  const fy=y+12;c.fillStyle="rgba(0,0,0,.3)";c.beginPath();c.ellipse(x,fy-1,13,4.5,0,0,7);c.fill();
  if(self){c.strokeStyle="rgba(255,215,106,.7)";c.lineWidth=2;c.beginPath();c.ellipse(x,fy-1,16,6,0,0,7);c.stroke()}
  drawSpr(c,r,cl,dir,mv?((ts/120|0)%4):((ts/450|0)%2?5:4),x,fy,SSC);
  txt(`Lv${lv} ${n}${f?" ⚔":""}`,x,y-50,self?"#ffe9a0":"#fff");txt(cl||"",x,y-62,"#9fb0d8",11);
  let top=y-62;if(ti){txt(`「${ti}」`,x,y-74,"#ffd76a",11);top=y-74}
  const bb=BUB[k];if(bb&&ts-bb.t<5000)bubble(x,top-14,bb.s);
}
function draw(ts){
  const m=MAPS[me.m],w=cvs.width,h=cvs.height,T=now();
  camX=W*TS<=w?(W*TS-w)/2:Math.min(Math.max(me.x-w/2,0),W*TS-w);
  camY=H*TS<=h?(H*TS-h)/2:Math.min(Math.max(me.y-h/2,0),H*TS-h);
  c.fillStyle="#0b1020";c.fillRect(0,0,w,h);
  const x0=Math.max(0,camX/TS|0),x1=Math.min(W-1,(camX+w)/TS|0),y0=Math.max(0,camY/TS|0),y1=Math.min(H-1,(camY+h)/TS|0);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const t=m.g[y*W+x],px=x*TS-camX,py=y*TS-camY;
    c.fillStyle=t==1?"#0f1626":(x+y)&1?m.c:m.c2;c.fillRect(px,py,TS,TS);
    if(t==2){c.fillStyle=m.dc;c.beginPath();c.arc(px+16,py+16,13,0,7);c.fill()}
  }
  if(me.m){ // 左半弱敵區、右半強敵區
    c.fillStyle="rgba(150,0,0,.14)";c.fillRect(W/2*TS-camX,-camY,W/2*TS,H*TS);
    txt("◀ 弱敵區",W/2*TS-70-camX,50-camY,"#d8ffd8",14);txt("強敵區 ▶",W/2*TS+70-camX,50-camY,"#ffb0b0",14);
  }
  (me.m?[BP]:TP.slice(1)).forEach((p,i)=>{
    const px=p[0]*TS+16-camX,py=p[1]*TS+16-camY;
    c.fillStyle="rgba(181,140,255,.35)";c.beginPath();c.arc(px,py,22+Math.sin(ts/300)*3,0,7);c.fill();
    c.strokeStyle="#c9a8ff";c.lineWidth=2;c.stroke();txt(me.m?"伊凡那城":MAPS[i+1].n,px,py-30,"#e6d6ff",13);
  });
  if(!me.m)NPC.forEach(n=>{const px=n.x*TS+16-camX,py=n.y*TS+16-camY;c.fillStyle="rgba(0,0,0,.3)";c.beginPath();c.ellipse(px,py+11,13,4.5,0,0,7);c.fill();drawSpr(c,n.r,n.l,0,(ts/600|0)%2?5:4,px,py+12,SSC);txt(n.n,px,py-48,"#ffe9a0",13)});
  m.res.forEach((r,i)=>{
    const mt=m.mat[r.mi],px=r.x-camX,py=r.y-camY;
    if(rAvail(i)){c.fillStyle=mt[1];c.beginPath();c.moveTo(px,py-11);c.lineTo(px+9,py);c.lineTo(px,py+11);c.lineTo(px-9,py);c.fill();txt(mt[0],px,py+26,"#fff",11)}
    else{c.fillStyle="#555";c.fillRect(px-3,py-3,6,6)}
  });
  m.mons.forEach((mm,i)=>{
    const r=REC[`mon/${me.m}/${i}`],hp=eff(mm,r);if(mm.boss&&hp<=0){const[p,q]=mp(mm,T);c.fillStyle="rgba(0,0,0,.25)";c.beginPath();c.ellipse(p-camX,q-camY+20,70,28,0,0,7);c.fill();return}if(hp<=0)return;
    const[p,q]=mp(mm,T),px=p-camX,py=q-camY;
    if(mm.boss){const R=drawBoss(px,py,m.e,ts);txt(`⚠ BOSS　Lv${mm.lv} ${mm.nm}`,px,py-R*1.35-22,"#ffb0a0",14);c.fillStyle="rgba(0,0,0,.7)";c.fillRect(px-45,py-R*1.35-14,90,8);c.fillStyle="#e5484d";c.fillRect(px-45,py-R*1.35-14,90*hp/mm.mhp,8);return}
    const rr=12+mm.lv*.5+(mm.rare?4:0);
    if(mm.rare){c.fillStyle="rgba(255,215,106,"+(.25+.15*Math.sin(ts/250))+")";c.beginPath();c.arc(px,py,rr+8,0,7);c.fill()}
    c.fillStyle=EL[m.e];c.beginPath();c.arc(px,py,rr,0,7);c.fill();
    c.strokeStyle=tgt&&tgt.k=="m"&&tgt.i==i?"#fff":mm.rare?"#ffd76a":"#000";c.lineWidth=mm.rare?3:2;c.stroke();
    c.fillStyle="#000";c.fillRect(px-5,py-4,3,3);c.fillRect(px+2,py-4,3,3);
    txt(`Lv${mm.lv} ${dn(mm)}${locked(r)?" ⚔戰鬥中":""}`,px,py-rr-10,mm.rare?"#ffe9a0":"#fff");
    if(hp<mm.mhp)bar(px-14,py+rr+6,28,hp/mm.mhp,"#e5484d");
  });
  const PL=[];for(const k in OTH){const o=OTH[k];if(o.m!=me.m||!alive(o))continue;const ex=o.x-o.rx,ey=o.y-o.ry;if(Math.abs(ex)+Math.abs(ey)>.8){o.d=Math.abs(ex)>Math.abs(ey)?(ex<0?2:3):(ey<0?1:0);o.mt=ts}o.rx+=ex*.25;o.ry+=ey*.25;PL.push([o.ry,()=>ply(o.rx-camX,o.ry-camY,o.n,o.r,o.c,o.l,0,o.d||0,ts-(o.mt||-1e9)<250,ts,k,o.ti,o.f)])}
  PL.push([me.y,()=>{ply(me.x-camX,me.y-camY,me.n,me.r,me.c,me.lv,1,myDir,ts-myMv<200,ts,uid,me.ti,0);bar(me.x-camX-14,me.y-camY+20,28,me.hp/mhp(),"#5fd36b")}]);PL.sort((p,q)=>p[0]-q[0]).forEach(q=>q[1]());
  fx=fx.filter(f=>ts-f.t<150);fx.forEach(f=>{c.strokeStyle=f.c;c.lineWidth=3;c.beginPath();c.moveTo(f.a-camX,f.b-camY);c.lineTo(f.x-camX,f.y-camY);c.stroke()});
  fl=fl.filter(f=>ts-f.t<900);fl.forEach(f=>{const a=(ts-f.t)/900;c.globalAlpha=1-a;txt(f.s,f.x-camX,f.y-camY-a*30,f.c,16);c.globalAlpha=1});
}
