"use strict";
/* ===== data-map.js：世界格網：聖城、BOSS 格、河流與海洋、場景（一格 = 一個 48×36 的場景）生成、城鎮建築、國家領地覆蓋 =====
   世界由 WGW×WGH 格組成，格編號 i = y*WGW + x，玩家的 me.m 就是目前所在格。
   場景由格編號決定性生成（所有玩家看到一樣的地形、怪物位置、資源點），不需要存進資料庫。 */
const WGW=11,WGH=9,NCELL=WGW*WGH,cxo=i=>i%WGW,cyo=i=>(i/WGW)|0,cid=(x,y)=>y*WGW+x,inW=(x,y)=>x>=0&&y>=0&&x<WGW&&y<WGH;
/* 四大聖城（系統城）：每座只佔 1 格，地圖上顯示為藍點；城內有全部 NPC */
const CITIES=[{e:"水",n:"潮音聖城",x:5,y:2},{e:"火",n:"赫爐聖城",x:7,y:4},{e:"地",n:"岩冠聖城",x:5,y:6},{e:"風",n:"嵐丘聖城",x:3,y:4}].map(c=>({...c,i:cid(c.x,c.y)}));
const CITYAT={};CITIES.forEach(c=>CITYAT[c.i]=c);
const BOSSAT={[cid(5,0)]:"水",[cid(10,4)]:"火",[cid(5,8)]:"地",[cid(0,4)]:"風"}; // BOSS 所在格（各在自己屬性區的最外圍）
const SEAS=new Set([[0,0],[1,0],[0,1],[10,0],[9,0],[10,1],[0,8],[1,8],[0,7],[10,8],[9,8],[10,7]].map(([x,y])=>cid(x,y))); // 四個角落是海
const RIVERS=[2,8]; // 這兩欄各有一條南北向的河（可以直接航行通過）
const zoneOf=i=>BOSSAT[i]||CITIES.reduce((b,c)=>{const d=Math.hypot(c.x-cxo(i),c.y-cyo(i));return d<b[0]-1e-9?[d,c.e]:b},[1e9,""])[1]; // 屬性區：離哪座聖城近
const cdist=i=>Math.min(...CITIES.map(c=>Math.max(Math.abs(c.x-cxo(i)),Math.abs(c.y-cyo(i)))));         // 到最近聖城的格數
const lvBase=i=>{let v=Math.max(1,1+3*(cdist(i)-1));const b=BOSSAT[i];if(b)v=Math.max(v,BOSS[b].lv-5);return v};
const cellKind=i=>SEAS.has(i)?"sea":CITYAT[i]?"city":BOSSAT[i]?"boss":"wild";

/* 國家領地：NAT 由資料庫 nations 即時同步（見 nation.js），CNID 是「格 → 國家 id」 */
let NAT={},CNID={};
function natSet(v){NAT=v||{};CNID={};for(const id in NAT)String(NAT[id].cs||"").split(",").forEach(s=>{if(s!=="")CNID[+s]=id})}
const isCap=i=>{const n=NAT[CNID[i]];return !!n&&n.cap==i};

/* 城鎮建築（聖城與國家首都共用同一個配置）。x,y＝NPC 站的格子；建築在 NPC 正上方 3 格高，w＝建築寬（格）
   做新建築：在這裡加一筆，並在 ui-world.js／ui.js 寫對應的面板函式、登記進 PANELS */
const BLD=[
  {k:"gov",n:"政務官",bn:"政廳",r:"人類",l:"官員",x:8,y:7,col:"#5f7cc4"},
  {k:"cls",n:"轉職導師",bn:"轉職所",r:"風行者",l:"導師",x:24,y:7,col:"#8466c4"},
  {k:"tele",n:"傳送師",bn:"傳送陣",r:"人魚",l:"傳送師",x:40,y:7,col:"#33a09e"},
  {k:"shop",n:"道具商人",bn:"道具商店",r:"人類",l:"商人",x:8,y:13,col:"#c27a30"},
  {k:"forge",n:"鍛造師",bn:"鍛造所",r:"矮人",l:"鐵匠",x:40,y:13,col:"#8f7458"},
  {k:"ench",n:"賦魔師",bn:"賦魔所",r:"人魚",l:"賦魔師",x:8,y:29,col:"#4560b8"},
  {k:"skl",n:"技能導師",bn:"技能學院",r:"人類",l:"學者",x:24,y:29,col:"#389a7c"},
  {k:"bath",n:"澡堂師傅",bn:"公共浴場",r:"矮人",l:"澡堂師",x:40,y:29,col:"#5aa6c8"},
  {k:"hm",n:"自宅",bn:"住宅區",x:16,y:29,w:3,col:"#a98558",nospr:1},
  {k:"trn",n:"訓練官",bn:"訓練場",r:"矮人",l:"訓練官",x:24,y:13,col:"#4e8a4a"},
  {k:"gld",n:"公會長",bn:"冒險者公會",r:"風行者",l:"公會長",x:32,y:29,col:"#a04848"},
  {k:"jobs",n:"工頭",r:"矮人",l:"工頭",x:19,y:17,board:1},
  {k:"land",n:"地產商",r:"人類",l:"地產商",x:29,y:17}];
const SPAWN=[W/2*TS+16,(H/2+4)*TS+16]; // 進城／重生時站的位置（廣場中央偏下）

/* 河流中心線：每一格的上、下邊緣各有一個 x 位置，相鄰格剛好接起來 */
const rvx=(cx,k)=>W/2+Math.floor(rng(cx*977+k*31+5)()*9)-4;

function makeScene(i){
  const X=cxo(i),Y=cyo(i),city=CITYAT[i],nid=CNID[i],nat=nid&&NAT[nid],sea=SEAS.has(i),boss=BOSSAT[i],zone=zoneOf(i),Z=ZONES[zone];
  const r=rng(i*7919+17),g=new Uint8Array(W*H);
  const s={i,cx:X,cy:Y,g,mons:[],res:[],bi:-1,e:zone,c:Z.c,c2:Z.c2,dc:Z.dc,mat:Z.mat,mon:Z.mon,kind:"wild",nid:nid||"",nat:nat||null,bld:[]};
  const edge=(x,y)=>(x==0&&X==0)||(x==W-1&&X==WGW-1)||(y==0&&Y==0)||(y==H-1&&Y==WGH-1); // 世界邊界：不能再往外走
  if(sea){
    g.fill(3);s.kind="sea";s.n=cdist(i)>3?"外海":"內海";s.c="#2b6fb4";s.c2="#2868ab";s.mat=[];s.mon=[];s.e="";
  }else if(city||(nat&&nat.cap==i)){
    s.kind="town";s.c="#6a9a52";s.c2="#63924c";s.dc="#356e3c";s.mat=[];s.mon=[];s.city=city||null;s.e=city?city.e:"";s.n=city?city.n:nat.n;
    BLD.forEach(b=>{if(!b.bn)return;const w2=((b.w||5)-1)/2;s.bld.push(b);for(let y=b.y-4;y<=b.y-2;y++)for(let x=b.x-w2;x<=b.x+w2;x++)g[y*W+x]=5});
  }else{
    const terr=!!nat,rv=RIVERS.includes(X),bz=boss?[W/2,H/2-2]:null;
    if(terr){s.kind="terr";s.n=nat.n+"領地"}else s.n=boss?BOSS[boss].n+"的巢穴":`${Z.n}（${X},${Y}）`;
    const wat=(x,y)=>{if(!rv)return 0;const u=Math.min(1,Math.max(0,(y-2)/(H-5))),c=rvx(X,Y)*(1-u)+rvx(X,Y+1)*u+1.6*Math.sin(3*Math.PI*u);return Math.abs(x+.5-c)<2.2}; // 上下各 2 列固定在控制點上 → 相鄰格的河一定接得起來
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      if(wat(x,y)){g[y*W+x]=3;continue}
      const nb=x<3||y<3||x>=W-3||y>=H-3; // 靠近邊緣不放障礙，才能順利跨格
      g[y*W+x]=(!nb&&!(bz&&Math.hypot(bz[0]-x,bz[1]-y)<6)&&r()<(terr?.03:.08))?2:0;
    }
    const spot=()=>{let x,y,n=0;do{x=4+(r()*(W-8)|0);y=4+(r()*(H-8)|0)}while((g[y*W+x]||(bz&&Math.hypot(bz[0]-x,bz[1]-y)<8))&&n++<80);return[x,y]};
    if(!terr){
      const lvb=lvBase(i);
      for(let k=0;k<12;k++){const[x,y]=spot(),lv=lvb+k%3,rr=k==3||k==9; // 第 3、9 隻是稀有怪（較強，掉精魄）
        s.mons.push({hx:x*TS+16,hy:y*TS+16,ph:r()*6.28,lv:lv+(rr?2:0),nm:Z.mon[k%2],mhp:Math.round((20+lv*14)*(rr?2.6:1)),atk:Math.round((3+lv*2)*(rr?1.3:1)),exp:(8+lv*5)*(rr?3:1),rare:rr?1:0})}
      if(boss){const B=BOSS[boss];s.mons.push({hx:W/2*TS+16,hy:(H/2-2)*TS+16,ph:0,lv:B.lv,nm:B.n,mhp:B.hp,atk:B.atk,exp:B.exp,boss:1});s.bi=s.mons.length-1}
    }
    for(let k=0;k<(terr?8:10);k++){const[x,y]=spot();s.res.push({x:x*TS+16,y:y*TS+16,mi:k%2})}
    s.chests=[];if(!terr&&!boss)for(let k=0;k<2;k++){const[x,y]=spot();s.chests.push({x:x*TS+16,y:y*TS+16})} // 探索寶箱（guild.js）
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(edge(x,y))g[y*W+x]=1;
  return s;
}
const SCN=[];
function scn(i){const nv=CNID[i]||"";let s=SCN[i];if(!s||s.nv!==nv){s=SCN[i]=makeScene(i);s.nv=nv}return s}
/* 目前所在場景 */
const SC=()=>scn(me.m);
/* 世界地圖用的輕量資料（不用生成整個場景） */
function cellInfo(i){
  const k=cellKind(i),nid=CNID[i],nat=nid&&NAT[nid],z=zoneOf(i);
  if(k=="sea")return{k,n:"海洋",z:""};
  if(k=="city")return{k,n:CITYAT[i].n,z:CITYAT[i].e};
  if(nat)return{k:isCap(i)?"cap":"terr",n:nat.n+(isCap(i)?"（首都）":"領地"),z,nid};
  if(k=="boss")return{k,n:BOSS[BOSSAT[i]].n+"的巢穴",z,lv:BOSS[BOSSAT[i]].lv};
  return{k,n:ZONES[z].n,z,lv:lvBase(i)};
}
const nearCity=i=>CITIES.reduce((b,c)=>{const d=Math.abs(c.x-cxo(i))+Math.abs(c.y-cyo(i));return d<b[0]?[d,c]:b},[1e9,null])[1];
const cdis=(a,b)=>Math.abs(cxo(a)-cxo(b))+Math.abs(cyo(a)-cyo(b)); // 兩格的曼哈頓距離
const cName=i=>cellInfo(i).n;
const tileAtG=(s,x,y)=>s.g[(y/TS|0)*W+(x/TS|0)];
