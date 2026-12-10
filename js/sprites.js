"use strict";
/* ===== sprites.js：像素角色繪製引擎（程式即時產生 22×30 精靈）與精靈快取 ===== */
/* ===== 像素角色繪製引擎：以程式即時產生角色精靈，不需任何圖檔 =====
 render(race,cls,dir,frame) → 22×30 RGBA 像素（含自動描邊）
 dir：0=下(正面) 1=上(背面) 2=左 3=右；4=東南 5=西南 6=西北 7=東北（四個斜向：以正面／背面為底，頭部轉向行進方向）；frame：0-3 走路、4 待機、5 待機呼吸 */
const SPR=(()=>{
const SW=22,SH=30,OX=3,OY=5,HC={};
const hx=c=>HC[c]||(HC[c]=c.length==4?[1,2,3].map(i=>parseInt(c[i]+c[i],16)):[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]);
const hs=a=>"#"+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0")).join("");
const dk=(c,k=.72)=>hs(hx(c).map(v=>v*k)),lt=(c,k=.3)=>hs(hx(c).map(v=>v+(255-v)*k));

/* 種族：膚色／髮色／體型。tw=軀幹寬 tH=軀幹高 legH=腿長（矮人短、風行者長） */
const RACES={
  人類:{skin:"#f2c9a0",sk2:"#d9a77d",hair:"#6b4423",hair2:"#4a2e16",eye:"#3b2a20",tw:6,tH:7,legH:6,hs:"short"},
  人魚:{skin:"#d3ecf3",sk2:"#a9d0dc",hair:"#25b5c9",hair2:"#1a8798",eye:"#1b6fd1",tw:6,tH:7,legH:6,hs:"long",fin:"#5fd3e8"},
  矮人:{skin:"#e2aa7c",sk2:"#bd8659",hair:"#b5521e",hair2:"#8a3c12",eye:"#2a1c12",tw:8,tH:6,legH:4,hs:"short",beard:1},
  風行者:{skin:"#f6dec6",sk2:"#dfba97",hair:"#b9e38c",hair2:"#8dbf5d",eye:"#2f9e5c",tw:6,tH:7,legH:7,hs:"tail",elf:1}
};
/* 職業造型：c=主色 a=點綴色 hat=頭飾 w=武器 robe=長袍 arm=肩甲 sh=盾牌 oc=法球色 */
const LOOK={
  拳法家:{c:"#c8412c",a:"#f2c94c",hat:"band",hc:"#f5f0e0",w:"fist"},
  騎士:{c:"#8fa3b8",a:"#e5c54a",hat:"helm",pl:"#d33f3f",arm:1,w:"sword",sh:1},
  戰士:{c:"#8a5a3a",a:"#b7bcc5",arm:1,w:"axe"},
  武者:{c:"#2c3e6b",a:"#e8e1d0",hat:"knot",w:"katana"},
  盜賊:{c:"#3a3d46",a:"#c0392b",hat:"hood",w:"dagger"},
  弓箭手:{c:"#4f8a3c",a:"#c8a24a",hat:"cap",fe:"#e8e1d0",w:"bow"},
  魔法師:{c:"#3b5bd6",a:"#f0d36a",hat:"witch",robe:1,w:"staff",oc:"#7ad7ff"},
  元素師:{c:"#1f9d8f",a:"#ff9a3c",hat:"circlet",gem:"#ff9a3c",robe:1,w:"staff",oc:"#ff9a3c"},
  數位解析師:{c:"#e9f3f7",a:"#26c6da",hat:"visor",robe:1,coat:1,w:"tablet"},
  念力師:{c:"#7a45c4",a:"#ffd0ff",hat:"circlet",gem:"#ffd0ff",robe:1,w:"orb",oc:"#ffd0ff"},
  結界師:{c:"#f1ece0",a:"#e8c34a",hat:"halo",robe:1,w:"wand"},
  舞蹈家:{c:"#e75a9a",a:"#ffd45e",hat:"flower",w:"ribbon",oc:"#ffd45e"},
  吟遊詩人:{c:"#2f8f6a",a:"#e8c34a",hat:"cap",fe:"#d33f3f",w:"lute"},
  占卜師:{c:"#4b2a7a",a:"#e0b84a",hat:"hood",robe:1,w:"crystal",oc:"#c9a8ff"},
  修士:{c:"#a58963",a:"#f0ece0",robe:1,w:"ring"},
  大神官:{c:"#f4f0e6",a:"#e3b83c",hat:"mitre",robe:1,w:"ring"},
  聖騎士:{c:"#f1f1f4",a:"#e3b83c",hat:"helm",pl:"#e3b83c",hm:"#e8ecf2",arm:1,w:"sword",sh:1},
  劍聖:{c:"#e9e5d8",a:"#c0392b",hat:"knot",hc:"#c0392b",w:"katana"},
  狂戰士:{c:"#7a2c1e",a:"#cfcfd6",hat:"horn",arm:1,w:"axe",big:1},
  暗殺者:{c:"#1f2026",a:"#c0392b",hat:"hood",mask:"#c0392b",w:"dagger",two:1},
  神射手:{c:"#2e7d4f",a:"#e3b83c",hat:"cap",fe:"#e3b83c",w:"bow",big:1},
  大魔導師:{c:"#4a2a9c",a:"#f0d36a",hat:"witch",robe:1,w:"staff",oc:"#c77dff"},
  元素領主:{c:"#c0392b",a:"#ffd45e",hat:"crown",robe:1,w:"staff",oc:"#ff7a2a"},
  賢者:{c:"#e8f1f4",a:"#2bb0a6",hat:"circlet",gem:"#2bb0a6",robe:1,w:"tome"},
  星象師:{c:"#1b2a5e",a:"#ffd45e",hat:"circlet",gem:"#ffd45e",robe:1,w:"star"},
  結界宗師:{c:"#f6f1e4",a:"#6ad0ff",hat:"halo",robe:1,w:"wand"},
  樂舞宗師:{c:"#d65a9c",a:"#7bdff2",hat:"flower",w:"ribbon",oc:"#7bdff2"},
  // —— NPC 專用造型（不屬於 27 職業） ——
  商人:{npc:1,c:"#a8672e",a:"#f5c542",hat:"cap",fe:"#f5c542",w:"none"},
  導師:{npc:1,c:"#6b4ab5",a:"#f2d98a",hat:"circlet",gem:"#ffd0ff",robe:1,w:"staff",oc:"#ffd0ff"},
  鐵匠:{npc:1,c:"#5e4636",a:"#d9a441",arm:1,w:"hammer"},
  賦魔師:{npc:1,c:"#2a3f8f",a:"#6ad0ff",hat:"circlet",gem:"#6ad0ff",robe:1,w:"crystal",oc:"#6ad0ff"},
  學者:{npc:1,c:"#2f7f6a",a:"#f0d36a",hat:"knot",hc:"#d9d2c0",robe:1,w:"tome"},
  官員:{npc:1,c:"#2f3f7a",a:"#e3b83c",hat:"crown",robe:1,w:"tome"},
  傳送師:{npc:1,c:"#23294f",a:"#8ff0d0",hat:"witch",robe:1,w:"orb",oc:"#8ff0d0"},
  澡堂師:{npc:1,c:"#7fc4d6",a:"#ffffff",hat:"band",hc:"#ffffff",w:"none"},
  公會長:{npc:1,c:"#8a2f2f",a:"#e3b83c",hat:"helm",pl:"#e5484d",hm:"#c9a24a",w:"sword"},
  訓練官:{npc:1,c:"#3d7a4a",a:"#f2e6b8",hat:"band",hc:"#d33f3f",w:"axe"},
  工頭:{npc:1,c:"#d9822b",a:"#f2e6b8",hat:"helm",pl:"#f5c542",hm:"#f5c542",w:"hammer"},
  地產商:{npc:1,c:"#8a3c3c",a:"#f0d36a",hat:"cap",fe:"#ffffff",coat:1,w:"tablet"}
};

function Buf(){
  const d=new Uint8ClampedArray(SW*SH*4);
  const P=(x,y,c)=>{x+=OX;y+=OY;if(x<0||y<0||x>=SW||y>=SH)return;const k=(y*SW+x)*4,v=hx(c);d[k]=v[0];d[k+1]=v[1];d[k+2]=v[2];d[k+3]=255};
  const R=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)P(x+i,y+j,c)};
  const X=(x,y)=>{x+=OX;y+=OY;if(x<0||y<0||x>=SW||y>=SH)return;d[(y*SW+x)*4+3]=0};
  return{d,P,R,X};
}
// 自動描邊：外緣像素用鄰近顏色的深色版本（比純黑自然）
function outline(d){
  const o=new Uint8ClampedArray(d);
  for(let y=0;y<SH;y++)for(let x=0;x<SW;x++){
    const k=(y*SW+x)*4;if(d[k+3])continue;
    for(const[dx,dy]of[[0,1],[1,0],[-1,0],[0,-1]]){
      const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=SW||yy>=SH)continue;
      const q=(yy*SW+xx)*4;if(d[q+3]){o[k]=d[q]*.3;o[k+1]=d[q+1]*.3;o[k+2]=d[q+2]*.3;o[k+3]=255;break}
    }
  }
  return o;
}

function draw(B,Rc,Lk,dir,f){
  const{P,R,X}=B,walk=f<4,ph=walk?f:0,by=walk?-(f&1):(f==5?-1:0);
  const tw=Rc.tw,tH=Rc.tH,legTop=24-Rc.legH,ty=legTop-tH+by,hy=ty-9;
  const x0=8-tw/2,fr=dir==0,bk=dir==1,sd=dir==2;
  const sk=Rc.skin,sk2=Rc.sk2,c=Lk.c,d=Lk.d||dk(c,.72),a=Lk.a,pants=Lk.p||dk(c,.7),boot=Lk.b||"#4a3328",steel="#aeb7c4",wood="#8a6a3b";
  const lw=tw==8?3:2,hairC=Rc.hair,hair2=Rc.hair2,hl=lt(hairC,.4),fc=Rc.fin||"#5fd3e8",fl=lt(fc,.55);
  const aA=walk?[2,0,-2,0][ph]:0,lL=walk?[0,1,0,0][ph]:0,lR=walk?[0,0,0,1][ph]:0,sa=walk?[1,0,-1,0][ph]:0;
  const hand=Lk.w=="fist"?a:sk,rb=Lk.robe?(Lk.coat?2:3):0,O=Lk.oc||a;
  const L0=sd?4:3,Wd=sd?9:10,cx=sd?8:7.5,cen=w=>Math.round(cx-(w-1)/2);
  const sx0=tw==8?5:6,sw=tw==8?7:5,eyeY=hy+(Rc.beard?4:5),sway=[0,1,0,-1][f&3];
  const long=Rc.hs=="long",tail=Rc.hs=="tail";
  const leg=(x,w,lift,col)=>{const top=legTop-1,bot=23-lift;R(x,top,w,bot-top+1,col);R(x,bot-1,w,2,boot);P(x,bot-1,lt(boot,.3))};
  const legS=(x,lift,col,bc)=>{const top=legTop-1,bot=23-lift;R(x,top,3,bot-top+1,col);R(x,bot-1,3,2,bc);P(x-1,bot,bc)};
  const skirt=(xs,w,sh)=>{if(!rb)return;const sy=ty+tH;R(xs,sy,w,rb,c);R(xs+w-1,sy,1,rb,d);R(xs+sh,sy+rb-1,w,1,a)};
  const torso=(xs,w)=>{R(xs,ty,w,tH,c);R(xs+w-1,ty,1,tH,d);R(xs,ty+tH-2,w,1,Lk.arm?"#5a3d2b":a);R(xs,ty+tH-1,w,1,d);if(Lk.arm&&fr)R(xs+1,ty+1,w-2,3,lt(c,.28))};

  /* ---- 武器（gx=握把欄位，gy=握把底端，s=+1/-1 向外側） ---- */
  const wp=(k,gx,gy,s)=>{
    const RS=(off,w,y,h,col)=>R(s>0?gx+off:gx-off-w+1,y,w,h,col);
    switch(k){
    case"sword":R(gx,gy-9,1,6,"#e6edf5");P(gx,gy-10,"#fff");R(gx-1,gy-3,3,1,a);R(gx,gy-2,1,3,"#6b4a2f");P(gx,gy+1,a);break;
    case"katana":R(gx,gy-12,1,9,"#e9eef5");P(gx+s,gy-13,"#fff");R(gx-1,gy-3,3,1,"#2a2a33");R(gx,gy-2,1,3,"#2a2a33");P(gx,gy+1,a);break;
    case"axe":{const b=Lk.big;R(gx,gy-8,1,12,"#7a5230");RS(1,b?4:3,gy-9,b?6:4,steel);RS(b?4:3,1,gy-9,b?6:4,"#f4f7fb");break}
    case"hammer":R(gx,gy-7,1,10,"#7a5230");R(gx-2,gy-10,5,4,steel);R(gx-2,gy-10,5,1,lt(steel,.5));break;
    case"dagger":R(gx,gy-4,1,3,"#e6edf5");R(gx-1,gy-1,3,1,a);R(gx,gy,1,2,"#4a3328");break;
    case"bow":{const o=[0,1,1,2,2,2,2,2,2,1,1,0];R(gx,gy-8,1,10,"#e8e8e8");o.forEach((v,i)=>P(gx+s*v,gy-9+i,"#8a5a2b"));if(Lk.big){P(gx+s*2,gy-6,a);P(gx+s*2,gy-1,a)}break}
    case"staff":R(gx,gy-12,1,15,wood);R(gx-1,gy-15,3,3,O);X(gx-1,gy-15);X(gx+1,gy-15);X(gx-1,gy-13);X(gx+1,gy-13);P(gx,gy-14,lt(O,(f>>1)&1?.85:.6));break;
    case"ring":R(gx,gy-11,1,14,"#e3b83c");[[-1,-15],[0,-15],[1,-15],[-1,-14],[1,-14],[-1,-13],[0,-13],[1,-13]].forEach(([i,j])=>P(gx+i,gy+j,"#e3b83c"));P(gx,gy-14,lt(a,.6));break;
    case"wand":R(gx,gy-5,1,8,"#d9c7a0");P(gx,gy-8,a);P(gx-1,gy-7,a);P(gx+1,gy-7,a);P(gx,gy-6,a);P(gx,gy-7,"#fff");break;
    case"star":R(gx,gy-12,1,15,"#6b5a3b");R(gx-2,gy-14,5,1,a);R(gx,gy-16,1,5,a);P(gx,gy-14,"#fff");P(gx-1,gy-15,lt(a,.5));P(gx+1,gy-13,lt(a,.5));break;
    case"tome":R(gx-1,gy-5,4,5,dk(a,.8));R(gx+2,gy-4,1,3,"#f4f0e6");P(gx,gy-3,a);P(gx,gy-2,a);break;
    case"lute":R(gx-1,gy-3,4,4,"#a8672e");X(gx-1,gy+0);P(gx,gy-1,"#3a2412");R(gx+1,gy-9,1,6,"#6b4a2f");R(gx+1,gy-10,2,1,"#6b4a2f");break;
    case"tablet":R(gx-1,gy-6,4,6,"#3b4a55");R(gx,gy-5,2,4,"#8ff3ff");P(gx,gy-5+(f&1),"#fff");break;
    case"orb":{const y=gy-7+((f>>1)&1);R(gx-1,y,3,3,O);X(gx-1,y);X(gx+1,y);X(gx-1,y+2);X(gx+1,y+2);P(gx,y+1,"#fff");P(gx+2,y-2+(f&1),lt(O,.7));break}
    case"crystal":R(gx-1,gy-5,4,4,O);X(gx-1,gy-5);X(gx+2,gy-5);X(gx-1,gy-2);X(gx+2,gy-2);P(gx,gy-4,"#fff");P(gx+1,gy-3,lt(O,(f>>1)&1?.8:.4));R(gx-1,gy-1,4,1,"#6b4a2f");break;
    case"ribbon":for(let i=0;i<7;i++){const x=gx+s*(1+Math.round(Math.sin((i+f*1.6)*.9)*1.6));P(x,gy-2-i,i&1?O:c);P(x+s,gy-2-i,i&1?c:O)}break;
    }
  };
  const shield=(x,y)=>{R(x,y,5,4,steel);R(x+1,y+4,3,1,steel);P(x+2,y+5,steel);R(x,y,5,1,a);R(x+2,y+1,1,3,a);R(x+1,y+2,3,1,a)};

  /* ---- 頭飾 ---- */
  const hat=()=>{
    const k=Lk.hat;if(!k)return;const hc=Lk.hc||a,h1=Lk.hm||steel;
    if(Lk.mask){if(sd)R(4,hy+6,3,2,Lk.mask);else if(fr)R(L0+1,hy+6,Wd-2,2,Lk.mask)}
    switch(k){
    case"band":R(L0,hy+3,Wd,1,hc);if(sd){P(13,hy+3,hc);P(14,hy+4+(f&1),hc);P(14,hy+5+(f&1),hc)}else if(bk){R(7,hy+4,2,1,hc);R(5+((f>>1)&1),hy+4,2,1,hc);R(9-((f>>1)&1),hy+4,2,1,hc);R(5+((f>>1)&1),hy+5,1,2,hc);R(10-((f>>1)&1),hy+5,1,2,hc)}break;
    case"helm":case"horn":{
      R(L0,hy-1,Wd,4,h1);X(L0,hy-1);X(L0+Wd-1,hy-1);R(L0,hy+2,Wd,1,dk(h1,.75));
      if(fr){R(L0,hy+3,1,3,h1);R(L0+Wd-1,hy+3,1,3,h1);R(L0+1,hy,2,1,lt(h1,.5))}
      if(bk){R(L0,hy+3,Wd,5,h1);X(L0,hy+7);X(L0+Wd-1,hy+7);R(L0+1,hy+6,Wd-2,1,dk(h1,.8))}
      if(sd){R(9,hy+3,4,5,h1);R(4,hy+3,1,2,h1);R(5,hy,2,1,lt(h1,.5))}
      if(k=="helm"){const pl=Lk.pl||"#d33f3f";if(sd){R(8,hy-3,3,2,pl);R(11+((f>>1)&1),hy-2,2,2,pl)}else{R(cen(2),hy-4,2,3,pl);P(cen(2)+((f>>1)&1?1:0),hy-5,pl)}}
      else{const b="#efe6cf";if(sd){P(8,hy-2,b);P(7,hy-3,b);P(7,hy-4,b)}else{[[-1,1],[-2,0],[-2,-1],[-1,-2]].forEach(([i,j])=>{P(L0+i,hy+j,b);P(L0+Wd-1-i,hy+j,b)})}}
      break}
    case"knot":{R(cen(4),hy-3,4,3,hairC);X(cen(4),hy-3);X(cen(4)+3,hy-3);R(cen(2),hy,2,1,hc);break}
    case"hood":{
      if(fr){R(L0,hy-1,Wd,4,c);X(L0,hy-1);X(L0+Wd-1,hy-1);R(L0,hy+3,2,5,c);R(L0+Wd-2,hy+3,2,5,c);R(L0,hy+2,Wd,1,d)}
      else if(bk){R(L0,hy-1,Wd,10,c);X(L0,hy-1);X(L0+Wd-1,hy-1);R(L0+Wd-2,hy+1,1,7,d)}
      else{R(4,hy-1,9,4,c);X(4,hy-1);R(9,hy+3,4,6,c);R(4,hy+2,9,1,d)}
      break}
    case"cap":{
      const fe=Lk.fe||"#d33f3f";R(L0,hy-1,Wd,3,c);X(L0,hy-1);X(L0+Wd-1,hy-1);R(L0-1,hy+2,Wd+2,1,dk(c,.75));
      if(fr){P(L0+Wd,hy-1,fe);P(L0+Wd+1,hy-2,fe);P(L0+Wd+1,hy-3,fe)}
      else if(bk){P(L0+Wd-1,hy-2,fe);P(L0+Wd,hy-3,fe);P(L0+Wd,hy-4,fe)}
      else{P(12,hy-1,fe);P(13,hy-2,fe);P(14,hy-2-sway,fe)}
      break}
    case"witch":{
      const H=hy<2?5:6;R(L0-2,hy+1,Wd+4,1,d);R(L0-1,hy,Wd+2,1,c);
      const wd=[8,6,4,4,2,2];for(let i=0;i<H;i++){const w=wd[i],sh=i>=4?1:0;R(cen(w)+sh,hy-1-i,w,1,i==0?a:c)}
      R(cen(8)+7,hy-1,1,1,d);break}
    case"circlet":{R(L0,hy+3,Wd,1,a);if(fr)R(cen(2),hy+3,2,2,Lk.gem||a);else if(sd)P(4,hy+3,Lk.gem||a);break}
    case"visor":{if(fr){R(L0+1,hy+5,Wd-2,2,a);P(L0+2,hy+5,lt(a,.7))}else if(sd){R(4,hy+5,5,2,a);P(4,hy+5,lt(a,.7))}else R(L0,hy+5,Wd,1,dk(a,.7));break}
    case"halo":{const y=hy-4;R(cen(4),y,4,1,a);P(cen(4)-1,y+1,a);P(cen(4)+4,y+1,a);R(cen(4),y+2,4,1,a);P(cen(4),y,lt(a,.6));break}
    case"mitre":{R(cen(8),hy-1,8,3,c);R(cen(6),hy-2,6,1,c);R(cen(4),hy-3,4,1,c);R(cen(2),hy-4,2,1,c);R(cen(2),hy-5,2,6,a);R(cen(8),hy+1,8,1,a);break}
    case"crown":{R(L0+1,hy,Wd-2,2,a);[0,3,6].forEach(i=>R(L0+1+i,hy-1,2,1,a));P(cen(2),hy,"#ff3b4a");if(!sd)P(cen(2)+1,hy,"#ff3b4a");break}
    case"flower":{const x=bk?L0+2:L0+Wd-3,y=hy+2;P(x,y-1,O);P(x,y+1,O);P(x-1,y,O);P(x+1,y,O);P(x,y,"#fff3a0");break}
    }
  };

  /* ================= 正面 / 背面 ================= */
  if(fr||bk){
    leg(x0,lw,lL,pants);leg(x0+tw-lw,lw,lR,dk(pants,.88));
    skirt(x0-1,tw+2,walk?[1,0,-1,0][ph]:0);
    torso(x0,tw);
    if(fr){R(7,ty,2,1,sk);P(6,ty,a);P(9,ty,a);P(7,ty+1,a);P(8,ty+1,a)}
    const arm=(x,y,left)=>{R(x,y,2,3,c);R(left?x:x+1,y,1,3,d);R(x,y+3,2,2,hand);if(Lk.arm)R(left?x-1:x,y-1,3,2,steel)};
    const aLx=x0-2,aRx=x0+tw,aLy=ty+1+sa,aRy=ty+1-sa;
    arm(aLx,aLy,1);arm(aRx,aRy,0);
    if(Lk.sh)shield(fr?aLx-3:aRx-1,aLy);
    // 頭
    if(fr){
      R(3,hy,10,9,sk);X(3,hy);X(12,hy);X(3,hy+8);X(12,hy+8);R(4,hy+8,8,1,sk2);R(12,hy+3,1,5,sk2);
      R(5,eyeY,2,2,Rc.eye);R(9,eyeY,2,2,Rc.eye);P(5,eyeY,"#fff");P(9,eyeY,"#fff");
      if(Rc.beard){R(4,eyeY-1,3,1,hair2);R(9,eyeY-1,3,1,hair2)}else{P(7,hy+7,"#b4604f");P(8,hy+7,"#b4604f");P(4,hy+7,"#f3a6a0");P(11,hy+7,"#f3a6a0")}
      // 耳朵
      if(Rc.elf){[[2,5],[2,4],[1,4],[1,3],[0,2]].forEach(([i,j])=>{P(i,hy+j,sk);P(15-i,hy+j,sk)})}
      else if(Rc.fin){[[2,3],[1,3],[1,2],[0,2],[0,1]].forEach(([i,j],n)=>{const col=n==2||n==4?fl:fc;P(i,hy+j,col);P(15-i,hy+j,col)})}
      else{R(2,hy+5,1,2,sk2);R(13,hy+5,1,2,sk2)}
      // 頭髮
      R(3,hy,10,3,hairC);X(3,hy);X(12,hy);P(5,hy+1,hl);P(6,hy+1,hl);R(11,hy+1,2,2,hair2);
      if(tail){R(3,hy+3,5,1,hairC);R(10,hy+3,3,1,hairC);R(3,hy+4,1,5,hairC);R(12,hy+4,1,5,hairC);P(8,hy+3,hair2)}
      else if(Rc.beard){R(3,hy+3,1,7,hairC);R(12,hy+3,1,7,hairC)}
      else{R(3,hy+3,4,1,hairC);R(9,hy+3,4,1,hairC);R(3,hy+4,1,2,hairC);R(12,hy+4,1,2,hairC)}
      if(Rc.beard){R(4,hy+6,8,3,hairC);R(5,hy+9,6,3,hairC);R(6,hy+12,4,1,hair2);R(5,hy+11,6,1,hair2);R(4,hy+8,8,1,hair2);R(7,hy+7,2,1,lt(hairC,.25))}
      if(long){R(2,hy+4,2,10,hairC);R(12,hy+4,2,10,hairC);R(2,hy+4,1,10,hair2);R(13,hy+4,1,10,hair2);X(2,hy+13);X(13,hy+13);P(4,hy+2,"#fff")}
    }else{
      R(3,hy,10,9,hairC);X(3,hy);X(12,hy);X(3,hy+8);X(12,hy+8);
      R(4,hy+5,8,3,hair2);R(6,hy+2,1,6,hair2);R(9,hy+2,1,6,hair2);P(5,hy+1,hl);P(6,hy+1,hl);
      if(Rc.elf){[[2,5],[2,4],[1,4],[1,3],[0,2]].forEach(([i,j])=>{P(i,hy+j,sk);P(15-i,hy+j,sk)})}
      else if(Rc.fin){[[2,3],[1,3],[1,2],[0,2],[0,1]].forEach(([i,j],n)=>{const col=n==2||n==4?fl:fc;P(i,hy+j,col);P(15-i,hy+j,col)})}
      else{R(2,hy+5,1,2,sk2);R(13,hy+5,1,2,sk2)}
      if(long){R(3,hy+9,10,6,hairC);R(3,hy+9,10,1,hair2);R(5,hy+10,1,5,hair2);R(8,hy+10,1,5,hair2);R(10,hy+10,1,5,hair2);X(3,hy+14);X(12,hy+14);X(4,hy+14);X(11,hy+14)}
      else if(tail){const px=7+sway;R(7,hy+2,2,2,a);R(px,hy+4,2,5,hairC);R(px+(sway>0?1:0),hy+9,2,2,hair2)}
      else if(Rc.beard){R(3,hy+6,1,3,hairC);R(12,hy+6,1,3,hairC)}
    }
    hat();
    if(fr){wp(Lk.w,aRx+2,aRy+4,1);if(Lk.w=="ribbon")wp("ribbon",aLx-1,aLy+4,-1);if(Lk.two)wp("dagger",aLx-1,aLy+4,-1)}
    else{wp(Lk.w,aLx-1,aLy+4,-1);if(Lk.w=="ribbon")wp("ribbon",aRx+2,aRy+4,1);if(Lk.two)wp("dagger",aRx+2,aRy+4,1)}
  }
  /* ================= 側面（面向左） ================= */
  else{
    // 身體後方的長髮 / 馬尾
    if(long){R(9,hy+3,4,12,hairC);R(12,hy+3,1,12,hair2);X(9,hy+14);X(12,hy+14)}
    if(tail){const px=13+(sway>0?1:0);R(12,hy+2,1,2,a);R(13,hy+3,2,2,hairC);R(px,hy+5,2,4,hairC);R(px,hy+8,1,2,hair2)}
    legS(7+aA,lR,dk(pants,.8),dk(boot,.8));legS(7-aA,lL,pants,boot);
    skirt(sx0-1,sw+2,-Math.sign(aA));
    torso(sx0,sw);R(7,ty,2,1,sk);
    const nx=7+aA/2,fx=8-aA/2;
    R(fx,ty+1,2,3,dk(c,.8));R(fx,ty+4,2,2,dk(hand,.85));
    R(nx,ty+1,2,3,c);R(nx,ty+4,2,2,hand);R(nx,ty+1,1,3,lt(c,.15));
    if(Lk.arm)R(nx-1,ty,3,2,steel);
    if(Lk.sh){R(sx0-2,ty+1,3,5,steel);P(sx0-2,ty+6,steel);R(sx0-2,ty+1,3,1,a);P(sx0-1,ty+3,a)}
    wp(Lk.w,nx-2,ty+5,-1);if(Lk.w=="ribbon")wp("ribbon",fx+3,ty+5,1);
    // 頭
    R(4,hy,9,9,sk);X(4,hy);X(12,hy);X(12,hy+8);X(4,hy+8);R(5,hy+8,7,1,sk2);
    R(5,eyeY,1,2,Rc.eye);P(3,hy+6,sk);if(!Rc.beard){P(4,hy+7,"#b4604f");P(6,hy+7,"#f3a6a0")}else R(4,hy+3,3,1,hair2);
    R(4,hy,9,3,hairC);X(4,hy);X(12,hy);P(6,hy+1,hl);P(7,hy+1,hl);R(9,hy+3,4,5,hairC);R(11,hy+3,2,5,hair2);R(4,hy+3,2,1,hairC);
    if(Rc.beard){R(4,hy+6,5,3,hairC);R(5,hy+9,4,3,hairC);R(5,hy+11,4,1,hair2);R(4,hy+8,5,1,hair2)}
    if(Rc.elf){R(9,hy+5,2,1,sk);R(11,hy+4,2,1,sk);P(13,hy+3,sk)}
    else if(Rc.fin){R(9,hy+4,2,3,fc);P(10,hy+3,fc);P(11,hy+3,fl);P(11,hy+4,fl)}
    else{R(9,hy+5,1,2,sk2)}
    hat();
  }
}

function render(race,cls,dir,f){
  const Rc=RACES[race]||RACES.人類,Lk=LOOK[cls]||LOOK.拳法家,flip=dir==3,dg=dir>=4,base=dg?(dir<6?0:1):dir;
  const B=Buf();draw(B,Rc,Lk,flip?2:base,f);
  if(dg){ // 斜向：頭與上半身朝行進方向轉 1～2 像素，軀幹跟著偏一格，看起來像 3/4 視角
    const sg=(dir==4||dir==7)?1:-1,d=B.d,neck=24-Rc.legH-Rc.tH+OY,sh=(y0,y1,n)=>{for(let y=y0;y<y1;y++)for(let k=0;k<n;k++){if(sg>0){for(let x=SW-1;x>0;x--)for(let i=0;i<4;i++)d[(y*SW+x)*4+i]=d[(y*SW+x-1)*4+i];for(let i=0;i<4;i++)d[(y*SW)*4+i]=0}else{for(let x=0;x<SW-1;x++)for(let i=0;i<4;i++)d[(y*SW+x)*4+i]=d[(y*SW+x+1)*4+i];for(let i=0;i<4;i++)d[(y*SW+SW-1)*4+i]=0}}};
    sh(0,neck,2);sh(neck,neck+Math.max(2,Rc.tH-2),1);
  }
  const o=outline(B.d);
  if(flip)for(let y=0;y<SH;y++)for(let x=0;x<SW>>1;x++)for(let i=0;i<4;i++){const p=(y*SW+x)*4+i,q=(y*SW+(SW-1-x))*4+i,t=o[p];o[p]=o[q];o[q]=t}
  return o;
}
return{RACES,LOOK,SW,SH,OX,OY,render};
})();

/* ===== 八方向：由位移向量決定朝向（0下 1上 2左 3右 4東南 5西南 6西北 7東北） ===== */
const D8=[3,4,0,5,2,6,1,7]; // 角度分區（東、東南、南、西南、西、西北、北、東北）→ 精靈方向
const dir8=(dx,dy)=>D8[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8];

/* ===== 精靈快取與繪製：腳底中心 (fx,fy)，sc=放大倍率 ===== */
const SSC=2,SPCACHE={};
function spr(race,cls,dir,f){const k=race+"|"+cls+"|"+dir+"|"+f;let q=SPCACHE[k];if(!q){q=document.createElement("canvas");q.width=SPR.SW;q.height=SPR.SH;const x=q.getContext("2d"),im=x.createImageData(SPR.SW,SPR.SH);im.data.set(SPR.render(race,cls,dir,f));x.putImageData(im,0,0);SPCACHE[k]=q}return q}
function drawSpr(ctx,race,cls,dir,f,fx,fy,sc){ctx.imageSmoothingEnabled=false;ctx.drawImage(spr(race,cls,dir,f),Math.round(fx-(SPR.OX+8)*sc),Math.round(fy-(SPR.OY+24)*sc),SPR.SW*sc,SPR.SH*sc)}
