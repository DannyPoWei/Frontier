"use strict";
/* ===== icons.js：16×16 像素圖示、道具圖示對照（ITICO）、技能圖示判斷（skIcon） ===== */
/* ===== 像素圖示：16×16，程式繪製（戰鬥指令、技能、道具用） ===== */
const IC=(()=>{
const N=16,HC={};
const hx=c=>HC[c]||(HC[c]=c.length==4?[1,2,3].map(i=>parseInt(c[i]+c[i],16)):[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));
const hs=a=>"#"+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0")).join("");
const dk=(c,k)=>hs(hx(c).map(v=>v*k)),lt=(c,k)=>hs(hx(c).map(v=>v+(255-v)*k));
function B(){
  const d=new Uint8ClampedArray(N*N*4);
  const P=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=N||y>=N)return;const k=(y*N+x)*4,v=hx(c);d[k]=v[0];d[k+1]=v[1];d[k+2]=v[2];d[k+3]=255};
  const R=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)P(x+i,y+j,c)};
  const L=(x0,y0,x1,y1,c)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))||1;for(let i=0;i<=n;i++)P(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,c)};
  const F=(fn,c)=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(fn(x,y))P(x,y,c)};
  return{d,P,R,L,F};
}
const out=d=>{
  const o=new Uint8ClampedArray(d);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const k=(y*N+x)*4;if(d[k+3])continue;
    for(const[dx,dy]of[[0,1],[1,0],[-1,0],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=N||yy>=N)continue;const q=(yy*N+xx)*4;if(d[q+3]){o[k]=d[q]*.3;o[k+1]=d[q+1]*.3;o[k+2]=d[q+2]*.3;o[k+3]=255;break}}
  }
  return o;
};
const I={
  sword(b){const{P,L}=b;
    L(5,9,12,2,"#f4f8ff");L(6,9,13,2,"#b9c6d6");L(6,10,12,4,"#8b9bb0");
    L(3,8,7,12,"#e3b83c");L(4,8,8,12,"#b88a1e");
    L(4,11,2,13,"#7a4a2a");P(1,14,"#e3b83c");},
  star(b){const{P,F}=b,s=(x,y)=>[Math.abs(x-7.5),Math.abs(y-7.5)];
    F((x,y)=>{const[a,c]=s(x,y);return a*c<=3.4&&Math.max(a,c)<=6.5},"#ffd45e");
    F((x,y)=>{const[a,c]=s(x,y);return a*c<=1.3&&Math.max(a,c)<=3.5},"#ffffff");
    [[3,3],[2,3],[4,3],[3,2],[3,4],[12,12],[11,12],[13,12],[12,11],[12,13]].forEach(([x,y])=>P(x,y,"#8fd3ff"));},
  pot(b,c){const{P,R}=b,rows={5:[6,9],6:[5,10],7:[4,11],8:[4,11],9:[4,11],10:[4,11],11:[4,11],12:[5,10],13:[6,9]};
    R(6,1,4,2,"#b07a3e");R(7,3,2,2,"#e6f4fa");
    for(const y in rows){const[a,z]=rows[y];R(a,+y,z-a+1,1,"#e6f4fa")}
    for(let y=8;y<=13;y++){const[a,z]=rows[y];R(a+1,y,z-a-1,1,y==8?lt(c,.45):y==13?dk(c,.7):c)}
    P(5,6,"#ffffff");P(5,7,"#ffffff");},
  potR(b){I.pot(b,"#e5484d")},potB(b){I.pot(b,"#3b82f6")},potG(b){I.pot(b,"#3fbf6f")},
  boot(b){const{R}=b;
    R(6,2,4,8,"#c98b4a");R(6,2,4,2,"#e8c28a");R(6,9,8,3,"#c98b4a");R(6,12,9,2,"#5a3d2b");R(12,9,2,1,"#e8c28a");
    R(1,4,3,1,"#cfe3ff");R(0,7,4,1,"#cfe3ff");R(1,10,3,1,"#cfe3ff");},
  shield(b){const{R,P}=b;
    [10,10,10,10,10,9,8,7,6,4,2].forEach((w,i)=>R(Math.round(8-w/2),2+i,w,1,"#8fa6c2"));
    R(3,2,10,1,"#c5d3e4");R(7,3,2,8,"#e3b83c");R(4,5,8,2,"#e3b83c");P(4,3,"#ffffff");},
  heal(b){const{R}=b;R(6,2,4,12,"#3fbf6f");R(2,6,12,4,"#3fbf6f");R(7,3,1,10,"#8ff0b0");R(3,7,10,1,"#8ff0b0");},
  flame(b){const{F}=b,hw=y=>({2:1,3:1,4:2,5:2,6:3,7:4,8:4,9:5,10:5,11:5,12:4,13:3})[y]||0;
    F((x,y)=>{const h=hw(y),c=y<=4?8.5:8;return h&&Math.abs(x-c)<h+.1},"#ff7a2a");
    F((x,y)=>{const h=hw(y)-2;return y>=8&&h>0&&Math.abs(x-8)<h+.1},"#ffd45e");},
  drop(b){const{F,P}=b,hw=y=>({2:1,3:1,4:1.5,5:2,6:3,7:3,8:4,9:4,10:5,11:5,12:4,13:3})[y]||0;
    F((x,y)=>{const h=hw(y);return h&&Math.abs(x-7.5)<h},"#4aa3ff");
    F((x,y)=>y>=10&&Math.abs(x-7.5)<hw(y)-1.5&&x>8,"#2f7fd8");P(5,9,"#ffffff");P(5,10,"#ffffff");P(6,8,"#cfe8ff");},
  rock(b){const{R}=b,rows={3:[6,9],4:[4,11],5:[3,12],6:[2,13],7:[2,13],8:[2,13],9:[2,13],10:[3,13],11:[3,12],12:[5,11]};
    for(const y in rows){const[a,z]=rows[y];R(a,+y,z-a+1,1,"#a89463")}
    for(const y in rows){if(y>=8){const z=rows[y][1];R(z-3,+y,4,1,"#7a6a44")}}
    R(6,3,3,1,"#d9c58f");R(4,4,3,1,"#d9c58f");R(3,5,2,1,"#d9c58f");R(5,8,2,1,"#8c7b50");R(8,6,2,1,"#8c7b50");},
  wind(b){const{P}=b;[[4,"#8ff0d0"],[8,"#4fc9a4"],[12,"#8ff0d0"]].forEach(([y0,c])=>{for(let x=2;x<=13;x++){P(x,y0+Math.sin((x-2)*.65)*1.3,c);P(x,y0+1+Math.sin((x-2)*.65)*1.3,c)}})},
  burst(b){const{F}=b,f=(x,y,k)=>{const dx=x-7.5,dy=y-7.5;return Math.hypot(dx,dy)<=k*(4.6+2.6*Math.cos(8*Math.atan2(dy,dx)))};
    F((x,y)=>f(x,y,1),"#ff7a2a");F((x,y)=>f(x,y,.62),"#ffd45e");F((x,y)=>f(x,y,.3),"#ffffff");},
  buff(b){const{R}=b,c="#7fe08a";
    R(7,2,2,1,c);R(6,3,4,1,c);R(5,4,6,1,c);R(4,5,8,1,c);R(3,6,10,1,c);R(6,7,4,7,c);R(7,3,1,10,"#c8ffd0");},
  leaf(b){const{F,L,P}=b,v=(x,y)=>[((x-7.5)-(y-7.5))/Math.SQRT2,((x-7.5)+(y-7.5))/Math.SQRT2];
    F((x,y)=>{const[a,u]=v(x,y);return Math.abs(a)<=7&&Math.abs(u)<=3.6*(1-(a/7.4)**2)},"#4fcf6a");
    F((x,y)=>{const[a,u]=v(x,y);return Math.abs(a)<=6&&u<-.3&&Math.abs(u)<=3*(1-(a/7)**2)},"#8ff0a0");
    L(4,11,11,4,"#2a8a46");L(2,13,4,11,"#7a5a2a");},
  helm(b){const{R}=b,c="#8fa0b8";R(7,1,2,2,"#d33f3f");R(5,3,6,1,c);R(4,4,8,1,c);R(3,5,10,5,c);R(3,5,10,1,lt(c,.5));R(5,8,6,2,"#1c2438");R(3,10,2,3,dk(c,.8));R(11,10,2,3,dk(c,.8));R(7,10,2,4,lt(c,.15));R(9,5,4,4,dk(c,.9));R(9,5,4,1,c)},
  armor(b){const{R}=b,c="#8fa6c2";R(1,3,4,3,lt(c,.2));R(11,3,4,3,lt(c,.2));R(4,3,8,11,c);R(4,3,8,1,lt(c,.45));R(6,3,4,2,"#26304a");R(7,5,2,9,lt(c,.35));R(4,9,8,1,"#e3b83c");R(4,13,8,1,dk(c,.7));R(10,5,2,8,dk(c,.85));R(2,6,2,1,dk(c,.8));R(12,6,2,1,dk(c,.8))},
  ring(b){const{F,R,P}=b;F((x,y)=>{const d=Math.hypot(x-7.5,y-9.5);return d<=5.3&&d>=3.2},"#e3b83c");F((x,y)=>{const d=Math.hypot(x-7.5,y-9.5);return d<=5.3&&d>=3.2&&x+y>18},"#b88a1e");R(6,2,4,4,"#6ad0ff");R(6,2,4,1,"#bfeaff");P(7,3,"#ffffff");R(6,5,4,1,"#3b8fc0")},
  book(b){const{R}=b;R(3,2,10,12,"#3b5bd6");R(3,2,2,12,"#27479c");R(5,2,8,1,"#6f8cf0");R(6,5,5,2,"#f0d36a");R(6,8,4,1,"#f0d36a");R(4,13,9,1,"#f4f0e0");R(13,3,1,10,"#f4f0e0")},
  coin(b){const{F,R}=b;F((x,y)=>Math.hypot(x-7.5,y-7.5)<=6,"#e3b83c");F((x,y)=>{const d=Math.hypot(x-7.5,y-7.5);return d<=4.8&&d>=3.8},"#b88a1e");F((x,y)=>Math.hypot(x-7.5,y-7.5)<=6&&x+y<10,"#f6d36a");R(7,5,2,6,"#b88a1e");R(6,5,4,1,"#b88a1e");R(6,10,4,1,"#b88a1e")},
  bag(b){const{R}=b,rows={5:[6,9],6:[4,11],7:[3,12],8:[3,12],9:[3,12],10:[3,12],11:[3,12],12:[4,11],13:[5,10]};for(const y in rows){const[a,z]=rows[y];R(a,+y,z-a+1,1,"#b9803f")}R(5,3,6,2,"#7a5230");R(6,2,4,1,"#7a5230");R(4,7,8,1,"#d9a45f");R(7,8,2,3,"#e3b83c");for(let y=8;y<=13;y++)R(11,y,1,1,"#8a5a2a");R(4,12,8,1,"#8a5a2a")},
  map(b){const{R}=b;R(2,3,12,10,"#e8d9a8");R(2,3,12,1,"#b98f4a");R(2,12,12,1,"#b98f4a");R(5,3,1,10,"#cdb87e");R(10,3,1,10,"#cdb87e");R(3,5,2,3,"#6ba0d8");R(6,8,3,3,"#7fc07a");R(11,5,2,2,"#d86b4a");R(8,6,1,1,"#c0392b")},
  home(b){const{R}=b;R(7,2,2,1,"#c0392b");R(6,3,4,1,"#c0392b");R(5,4,6,1,"#c0392b");R(4,5,8,1,"#c0392b");R(3,6,10,1,"#a8302a");R(4,7,8,6,"#e8d9b0");R(7,9,2,4,"#6b4a2a");R(5,8,2,2,"#7ad7ff");R(10,8,2,2,"#7ad7ff")},
  bath(b){const{R}=b;R(3,8,10,4,"#9fd8ee");R(2,7,12,2,"#e8e8f0");R(4,12,2,2,"#9aa");R(10,12,2,2,"#9aa");R(5,4,1,2,"#fff");R(8,3,1,3,"#fff");R(11,4,1,2,"#fff")},
  scroll(b){const{R}=b;R(3,3,10,10,"#f0e6c8");R(2,2,12,2,"#c98b4a");R(2,12,12,2,"#c98b4a");R(2,2,12,1,"#e8c28a");R(5,6,6,1,"#9a8a6a");R(5,8,6,1,"#9a8a6a");R(5,10,4,1,"#9a8a6a")},
  gem(b,c="#6ad0ff"){const{F,P}=b;F((x,y)=>y>=3&&y<=7&&Math.abs(x-7.5)<=(y<5?3.2:5.6),c);F((x,y)=>y>7&&y<=13&&Math.abs(x-7.5)<=(13.6-y)*.9,dk(c,.78));F((x,y)=>y>=3&&y<=4&&Math.abs(x-7.5)<=3.2,lt(c,.5));F((x,y)=>y>=5&&y<=7&&x>=8&&Math.abs(x-7.5)<=5.6,dk(c,.88));P(5,5,"#ffffff");P(6,4,"#ffffff")},
  ore(b,c="#b8c0cc"){const{R,P}=b,rows={3:[6,9],4:[4,11],5:[3,12],6:[2,13],7:[2,13],8:[2,13],9:[2,13],10:[3,13],11:[3,12],12:[5,11]};for(const y in rows){const[a,z]=rows[y];R(a,+y,z-a+1,1,c)}for(const y in rows)if(y>=8){const z=rows[y][1];R(z-3,+y,4,1,dk(c,.65))}R(6,3,3,1,lt(c,.55));R(4,4,3,1,lt(c,.55));R(3,5,2,1,lt(c,.55));P(8,7,"#ffffff");P(5,9,lt(c,.7));P(9,10,lt(c,.7))},
  wood(b){const{R,F,P}=b;R(3,5,11,6,"#a0703a");R(3,5,11,1,"#c08a4e");R(3,10,11,1,"#7a5230");R(6,7,7,1,"#7a5230");R(8,9,5,1,"#7a5230");F((x,y)=>Math.hypot((x-3.5)/2,(y-8)/3.2)<=1,"#e8c28a");F((x,y)=>{const d=Math.hypot((x-3.5)/2,(y-8)/3.2);return d<=.65&&d>=.4},"#b9803f");P(3,8,"#8a5a2a")},
  feather(b){const{F,L}=b,v=(x,y)=>[((x-7.5)-(y-7.5))/Math.SQRT2,((x-7.5)+(y-7.5))/Math.SQRT2];F((x,y)=>{const[a,u]=v(x,y);return Math.abs(a)<=7&&Math.abs(u)<=3.4*(1-(a/7.4)**2)},"#f2f0c8");F((x,y)=>{const[a,u]=v(x,y);return Math.abs(a)<=6&&u<-.3&&Math.abs(u)<=2.8*(1-(a/7)**2)},"#ffffff");L(4,11,11,4,"#b9a56a");L(2,13,4,11,"#8a6a3b")},
  scale(b,c="#4aa3ff"){const{F,P}=b;F((x,y)=>Math.hypot((x-7.5)/5.6,(y-8)/6.6)<=1,c);F((x,y)=>Math.hypot((x-7.5)/5.6,(y-8)/6.6)<=1&&x+y>15,dk(c,.75));F((x,y)=>Math.abs(x-7.5)<=.6&&y>=4&&y<=12,lt(c,.35));F((x,y)=>Math.abs(y-8)<=.5&&x>=4&&x<=11,lt(c,.35));P(5,4,"#ffffff");P(6,4,lt(c,.7))},
  orb(b,c="#ff6a3d"){const{F,P}=b;F((x,y)=>Math.hypot(x-7.5,y-8)<=5.8,c);F((x,y)=>Math.hypot(x-7.5,y-8)<=4,lt(c,.45));F((x,y)=>Math.hypot(x-7.5,y-8)<=2,lt(c,.85));F((x,y)=>Math.hypot(x-7.5,y-8)<=5.8&&x+y>17,dk(c,.7));[[1,2],[14,3],[13,13],[2,13]].forEach(([x,y])=>P(x,y,lt(c,.6)))},
  crown(b,c="#c77dff"){const{R,P}=b;R(3,9,10,4,"#e3b83c");R(3,5,2,4,"#e3b83c");R(7,3,2,6,"#e3b83c");R(11,5,2,4,"#e3b83c");R(3,12,10,1,"#b88a1e");R(3,9,10,1,"#f6d36a");P(3,4,"#fff4b0");P(7,2,"#fff4b0");P(11,4,"#fff4b0");R(7,10,2,2,c);P(4,11,c);P(11,11,c)},
  pearl(b){const{F,R}=b;
    F((x,y)=>Math.hypot(x-7.5,y-7.5)<=5.2,"#f3eeff");
    F((x,y)=>Math.hypot(x-7.5,y-7.5)<=5.2&&(x-7.5)+(y-7.5)>3,"#cbbfea");R(5,5,2,2,"#ffffff");},
  /* —— 裝備款式圖示（c = 系列顏色）—— */
  bow(b,c="#4aa3ff"){const{P,L}=b;[[11,1],[12,2],[13,4],[13,6],[13,8],[13,10],[13,12],[12,13],[11,14]].forEach(([x,y])=>{P(x,y,"#a0703a");P(x-1,y,"#7a5230")});
    L(11,1,11,14,"#eef0f4");L(2,8,11,8,"#c98b4a");P(1,8,"#dfe6ee");P(2,7,"#dfe6ee");P(2,9,"#dfe6ee");P(12,7,c);P(12,9,c);P(13,8,c)},
  staff(b,c="#4aa3ff"){const{L,F,P}=b;L(2,14,9,7,"#7a5230");L(3,14,10,7,"#a0703a");F((x,y)=>Math.hypot(x-11,y-4.5)<=3.3,c);F((x,y)=>Math.hypot(x-11,y-4.5)<=1.8,lt(c,.6));P(10,3,"#ffffff")},
  dagger(b,c="#4aa3ff"){const{L,P}=b;L(12,2,6,8,"#f4f8ff");L(12,3,7,8,"#aab6c6");L(4,7,9,12,"#e3b83c");L(5,7,9,11,c);L(5,10,2,13,"#7a4a2a");P(2,14,"#e3b83c")},
  hammer(b,c="#4aa3ff"){const{L,R}=b;L(3,14,9,7,"#7a5230");L(4,14,10,7,"#a0703a");R(7,2,8,5,"#aeb7c4");R(7,2,8,1,"#e9eef5");R(7,6,8,1,dk("#aeb7c4",.7));R(7,3,8,1,c);R(7,5,8,1,c)},
  book(b,c="#4aa3ff"){const{R,P}=b;R(3,2,10,12,c);R(3,2,10,1,lt(c,.4));R(3,2,2,12,dk(c,.65));R(13,3,1,10,"#f4f0e6");R(5,13,8,1,dk(c,.7));R(7,5,4,1,"#f6e08a");R(8,4,2,3,"#f6e08a");P(9,8,"#f6e08a");R(7,10,4,1,"#f6e08a")},
  quiver(b,c="#4aa3ff"){const{R,L,P}=b;R(5,5,6,9,"#8a5a2b");R(5,5,6,1,"#b98a52");R(5,9,6,1,c);[6,8,10].forEach(x=>{L(x,5,x+(x-8),1,"#e8e8e8");P(x+(x-8),1,c)})},
  glove(b,c="#4aa3ff"){const{R}=b;R(4,7,8,6,c);R(4,3,2,5,c);R(6,2,2,6,c);R(8,3,2,5,c);R(10,4,2,4,c);R(2,8,3,3,c);R(4,13,8,2,"#e3b83c");R(4,7,8,1,lt(c,.4));R(11,8,1,5,dk(c,.7))},
  cloak(b,c="#4aa3ff"){const{F,R,L}=b;F((x,y)=>y>=3&&y<=14&&Math.abs(x-7.5)<=2.2+(y-3)*.42,c);F((x,y)=>y>=3&&y<=14&&x>=8&&Math.abs(x-7.5)<=2.2+(y-3)*.42,dk(c,.78));R(4,2,8,2,"#e3b83c");R(7,4,2,2,"#d33f3f");L(7,6,5,14,dk(c,.65));L(9,6,11,14,dk(c,.65))},
  amulet(b,c="#4aa3ff"){const{L,F,P}=b;L(3,1,7,8,"#e3b83c");L(12,1,8,8,"#e3b83c");F((x,y)=>Math.hypot(x-7.5,y-10.5)<=3.6,"#b88a1e");F((x,y)=>Math.hypot(x-7.5,y-10.5)<=2.8,c);F((x,y)=>Math.hypot(x-7.5,y-10.5)<=2.8&&x+y>19,dk(c,.7));P(6,9,"#ffffff")},
  hat(b,c="#4aa3ff"){const{F,R,P}=b;F((x,y)=>y>=1&&y<=10&&Math.abs(x-7.5)<=.5+(y-1)*.62,c);F((x,y)=>y>=1&&y<=10&&x>=8&&Math.abs(x-7.5)<=.5+(y-1)*.62,dk(c,.78));R(1,11,14,2,dk(c,.7));R(4,9,8,1,"#e3b83c");P(7,4,"#ffffff")}
};
const names=Object.keys(I).filter(k=>k!="pot");
return{names,make:(n,c)=>{const b=B();I[n](b,c);return out(b.d)},N};
})();

const IMG={};
function ico(n,sz=24){if(!IMG[n]){const[nm,col]=n.split(":"),cv=document.createElement("canvas");cv.width=cv.height=IC.N;const x=cv.getContext("2d"),im=x.createImageData(IC.N,IC.N);im.data.set(IC.make(nm,col));x.putImageData(im,0,0);IMG[n]=cv.toDataURL()}return `<img class="ic" width="${sz}" height="${sz}" src="${IMG[n]}" alt="">`}
const ITICO={海草:"leaf",珍珠:"pearl",回復藥:"potR",魔力藥:"potB",精力飲:"potG",火晶:"gem:#ff8a4a",風晶:"gem:#8ff0d0",熔岩礦:"ore:#e05a2a",鐵礦:"ore:#b8c0cc",木材:"wood",羽毛:"feather"},itI=k=>ITICO[k]||"star"; // 道具／素材圖示（"圖示名:顏色"）
const skIcon=k=>{const o=SK[k];if(!o)return"star";if(o.g||o.sh)return"shield";if(o.hl)return"heal";if(o.bf||o.ds)return"buff";
  if(o.m){const e={水:"drop",火:"flame",地:"rock",風:"wind"}[o.e];if(e)return e;return o.t=="m"?"star":(o.n>1||o.m>=1.6?"burst":"sword")}return"star"};
