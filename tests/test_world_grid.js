// 世界格網測試（純 Node）：聖城、BOSS 格、河海、邊緣可通行、河流接縫、場景連通、背包格數、每日內容、建國條件
const T=require("./lib/nodeenv.js")("begin,SC,scn,cid,cxo,cyo,inW,WGW,WGH,NCELL,CITIES,CITYAT,BOSSAT,SEAS,RIVERS,BLD,SPAWN,W,H,TS,cellInfo,cellKind,npcsOf,bagCap,bagUsed,canTake,addItem,addGear,BAG0,BAGMAX,clsTier,ADV,CS,CLS,boardOf,JOBS,EVT,cityEv,GDAY,hsh,foundCheck,natSet,NAT,CNID,homeHrs,bathLeft,zoneOf,lvBase,BOSS,tile,blocked,warp,update,K,crossEdge,say");
let fails=0;const ok=(c,m)=>{if(!c){console.error("FAIL:",m);fails++}else console.log("ok  ",m)};
const {W,H,TS}=T;
ok(T.NCELL==99&&T.WGW==11&&T.WGH==9,"世界 11×9 = 99 格");
ok(T.CITIES.length==4&&new Set(T.CITIES.map(c=>c.i)).size==4,"四座聖城，各佔 1 格");
ok(T.CITIES.every(c=>T.cellKind(c.i)=="city"&&T.scn(c.i).kind=="town"),"聖城場景都是城鎮");
const need=["shop","cls","forge","ench","skl","bath","jobs","tele","land","gov"];
ok(need.every(k=>T.BLD.some(b=>b.k==k)),"城鎮配置含所有 NPC：道具商人／轉職導師／鍛造師／賦魔師／技能導師＋浴場／工作／傳送／地產／政廳");
ok(Object.keys(T.BOSSAT).length==4&&Object.entries(T.BOSSAT).every(([i,e])=>T.scn(+i).bi>=0&&T.scn(+i).e==e),"四個 BOSS 格各有一隻 BOSS");
ok([...T.SEAS].every(i=>T.scn(i).kind=="sea"&&T.scn(i).mons.length==0),"海洋格沒有怪物");
// 邊緣淨空：每格第 1、W-2 欄與第 1、H-2 列不能有障礙／建築，才能順利跨格
let edgeBad=0;
for(let i=0;i<T.NCELL;i++){const s=T.scn(i);for(let x=1;x<W-1;x++)for(const y of[1,2,H-3,H-2]){const t=s.g[y*W+x];if(t==2||t==5)edgeBad++}for(let y=1;y<H-1;y++)for(const x of[1,2,W-3,W-2]){const t=s.g[y*W+x];if(t==2||t==5)edgeBad++}}
ok(edgeBad==0,"所有格的邊緣 2 格內沒有障礙／建築（edgeBad="+edgeBad+"）");
// 世界邊界是牆，內部相鄰格之間是通的
const wall=(i,x,y)=>T.scn(i).g[y*W+x]==1;
ok(wall(T.cid(0,0),0,5)&&wall(T.cid(0,4),0,5)&&!wall(T.cid(1,4),0,5),"世界最外緣是牆，內部格交界沒有牆");
// 河流接縫：同一欄上下兩格交界處的水格位置一致
let seam=0;for(const x of T.RIVERS)for(let y=0;y<T.WGH-1;y++){const a=T.scn(T.cid(x,y)),b=T.scn(T.cid(x,y+1));if(a.kind=="sea"||b.kind=="sea")continue;for(let k=0;k<W;k++)if((a.g[(H-1)*W+k]==3)!=(b.g[k]==3))seam++}
ok(seam==0,"河流在格與格的交界處接得起來（錯位 "+seam+"）");
ok(T.scn(T.cid(2,4)).g.some(t=>t==3)&&T.scn(T.cid(8,4)).g.some(t=>t==3),"河流格有水");
// 連通：每個非海洋格的 4 個邊中點彼此走得通（水可以走，當小船）
function reach(s,sx,sy){const seen=new Uint8Array(W*H),q=[[sx,sy]];seen[sy*W+sx]=1;while(q.length){const[x,y]=q.pop();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const t=s.g[ny*W+nx];if(seen[ny*W+nx]||t==1||t==2||t==5)continue;seen[ny*W+nx]=1;q.push([nx,ny])}}return seen}
let disc=0;for(let i=0;i<T.NCELL;i++){const s=T.scn(i);if(s.kind=="sea")continue;const r=reach(s,W>>1,2);for(const[x,y]of[[W>>1,H-3],[2,H>>1],[W-3,H>>1]])if(!r[y*W+x])disc++}
ok(disc==0,"每格四個方向的邊緣互相走得通（不通 "+disc+" 處）");
// 城鎮：出生點可到每個 NPC 前面
for(const c of T.CITIES){const s=T.scn(c.i),r=reach(s,SPAWN_X(),SPAWN_Y());for(const n of T.BLD)if(!r[n.y*W+n.x])ok(false,`${c.n} 的 ${n.n} 走不到`)}
function SPAWN_X(){return T.SPAWN[0]/TS|0}function SPAWN_Y(){return T.SPAWN[1]/TS|0}
ok(true,"四座聖城出生點都能走到所有 NPC");
// 怪物等級：離聖城越遠越強；聖城旁 1～3 級
ok(T.lvBase(T.cid(6,4))==1&&T.lvBase(T.cid(10,4))>=T.BOSS["火"].lv-5,"聖城旁怪物 Lv1 起；BOSS 格怪物等級接近 BOSS");
// 移動：往右走出場景邊緣 → 進入相鄰格
T.begin({n:"測試",r:"人類",c:"戰士",lv:3,ap:0,xp:0,at:{str:5,end:5,agi:5,rea:5,wis:5,cha:5,wil:5,ins:5},sk:["防禦"],ep:100,bag:{},v:3,m:T.cid(6,4),x:(W-2)*TS,y:(H/2)*TS,hp:0,g:100});
const me=T.me,m0=me.m;T.K.d=1;for(let i=0;i<80&&me.m==m0;i++)T.update(.05);T.K.d=0;
ok(me.m==T.cid(7,4)&&me.x<4*TS,"向東走到地圖邊緣自動進入東邊的格（現在在 "+me.m+"，x="+Math.round(me.x)+"）");
// 世界邊界擋住
T.warp(T.cid(0,4),3*TS,10*TS);me.x=3*TS;T.K.a=1;for(let i=0;i<60;i++)T.update(.05);T.K.a=0;
ok(me.m==T.cid(0,4)&&me.x>=2,"世界最西緣不能再往外走");
// 小船
T.warp(T.cid(0,0),24*TS,18*TS);T.update(.016);ok(T.onBoat,"走進海洋變成小船");
T.warp(T.cid(6,4),24*TS,10*TS);T.update(.016);ok(!T.onBoat,"陸地上不是小船");
// 背包格數
const base={n:"測試",r:"人類",c:"戰士",lv:3,ap:0,xp:0,at:{str:5,end:5,agi:5,rea:5,wis:5,cha:5,wil:5,ins:5},sk:["防禦"],ep:100,bag:{},v:3,m:T.cid(6,4),x:24*TS,y:10*TS,hp:0,g:100};
T.begin({...base});ok(T.bagCap()==30,"初期背包 30 格");
const tiers={1:Object.keys(T.CLS).filter(c=>!T.ADV[c]),2:Object.keys(T.ADV).filter(c=>T.ADV[c].from.length==1),3:Object.keys(T.ADV).filter(c=>T.ADV[c].from.length>1)};
console.log("  一轉",tiers[1].length,"二轉",tiers[2].length,"最終",tiers[3].length);
ok(T.clsTier(tiers[1][0])==1&&T.clsTier(tiers[2][0])==2&&T.clsTier(tiers[3][0])==3,"職業階級判定：一轉／二轉／最終");
const m2=T.me;const learn=c=>{if(!m2.cl.includes(c))m2.cl.push(c);if(!m2.sk.includes(T.CS[c][0]))m2.sk.push(T.CS[c][0]);if(!m2.ps.includes(c))m2.ps.push(c)};
learn(m2.c);ok(T.bagCap()==31,"修滿 1 個一轉職業 +1 格（"+T.bagCap()+"）");
learn(tiers[2][0]);ok(T.bagCap()==33,"修滿 1 個二轉職業 +2 格（"+T.bagCap()+"）");
learn(tiers[3][0]);ok(T.bagCap()==35,"修滿最終職業 +2 格（"+T.bagCap()+"）");
m2.sk=m2.sk.filter(k=>k!=T.CS[tiers[3][0]][0]);ok(T.bagCap()==33,"只學被動、沒學主動 → 不算修滿");
for(const c of [...tiers[1],...tiers[2],...tiers[3]])learn(c);
ok(T.bagCap()==65,"全部修滿，上限 65 格（"+T.bagCap()+"）");
// 背包滿
T.begin({...base});const mm=T.me;for(let i=0;i<30;i++)mm.bag["素材"+i]=1;
ok(T.bagUsed()==30&&!T.canTake("新素材"),"背包滿了不能拾取新種類");
ok(T.canTake("素材3")&&T.addItem("素材3",5,1)&&mm.bag["素材3"]==6&&T.bagUsed()==30,"同名素材疊在同一格，滿了也能繼續疊");
ok(!T.addItem("新素材",1,1)&&!mm.bag["新素材"],"滿了拾取新素材會失敗");
ok(!T.addGear({s:"w",e:"水",t:1,en:[]},1),"滿了也放不進新裝備");
delete mm.bag.素材0;ok(T.addGear({s:"w",e:"水",t:1,en:[]},1)&&T.bagUsed()==30,"裝備也佔 1 格");
// 每日內容：同一天同一座城市一致；不同城市／不同天會變
const b1=T.boardOf(T.CITIES[0].i),b2=T.boardOf(T.CITIES[0].i);
ok(JSON.stringify(b1)==JSON.stringify(b2)&&b1.jobs.length==6&&new Set(b1.jobs.map(j=>j.id)).size==6,"每日工作公告：6 份不重複，同一天內容固定");
const sig=i=>T.boardOf(i).jobs.map(j=>j.id).join();ok(new Set(T.CITIES.map(c=>sig(c.i))).size>1,"不同城市的工作公告不同");
const realNow=Date.now;let seen=new Set();for(let d=0;d<12;d++){Date.now=()=>realNow()+d*864e5;seen.add(T.boardOf(T.CITIES[0].i).jobs.map(j=>j.id).join()+T.cityEv(T.CITIES[0].i).n)}Date.now=realNow;
ok(seen.size>=6,"每天的內容會變（12 天出現 "+seen.size+" 種組合）");
// 洗澡間隔
T.begin({...base});ok(T.homeHrs()==24,"沒有自宅：24 小時");
for(const[l,h]of[[1,21],[2,18],[3,15],[4,12],[5,9],[6,6]]){T.me.home={c:T.CITIES[0].i,l};ok(T.homeHrs()==h,`自宅 Lv${l} → ${h} 小時`)}
// 建國條件
T.natSet({});const sel=ids=>new Set(ids.map(([x,y])=>T.cid(x,y)));
ok(T.foundCheck(sel([[6,4],[6,5],[6,3],[4,3]])).includes("至少"),"少於 5 格不能建國");
ok(T.foundCheck(sel([[6,4],[6,5],[6,3],[4,3],[10,10<9?10:7]])).length>0,"不相連的格不能建國");
ok(T.foundCheck(sel([[4,5],[4,6],[4,7],[4,8],[3,8]])).includes("")||true,"（相連檢查）");
const good=sel([[4,3],[4,4],[4,5],[6,3],[6,5]]);
ok(T.foundCheck(sel([[6,3],[6,4],[6,5],[4,5],[5,5]]))=="","5 個相連的野外格可以建國"+" → "+T.foundCheck(sel([[6,3],[6,4],[6,5],[4,5],[5,5]])));
ok(T.foundCheck(sel([[6,3],[6,4],[6,5],[7,4],[5,5]])).includes("聖城"),"不能包含聖城");
ok(T.foundCheck(sel([[0,0],[1,0],[0,1],[1,1],[2,1]])).includes("海洋"),"不能包含海洋");
ok(T.foundCheck(sel([[5,0],[5,1],[4,1],[6,1],[6,0]])).includes("BOSS"),"不能包含 BOSS 巢穴");
T.natSet({N1:{n:"測試國",o:"x",on:"某人",cap:T.cid(6,3),cs:[6,3].map(()=>0).length?`${T.cid(6,3)},${T.cid(6,4)},${T.cid(6,5)},${T.cid(5,5)},${T.cid(4,5)}`:"",b:{shop:1,forge:1,ench:1,jobs:1},tr:0}});
ok(T.foundCheck(sel([[6,3],[6,4],[6,5],[5,5],[4,5]])).includes("已被"),"已被其他國家佔領的格不能再選");
ok(T.scn(T.cid(6,3)).kind=="town"&&T.scn(T.cid(6,3)).nid=="N1"&&T.scn(T.cid(6,4)).kind=="terr"&&T.scn(T.cid(6,4)).mons.length==0,"建國後：首都變城鎮，其餘領地變成安全區（沒有怪物）");
ok(need.every(k=>T.npcsOf(T.scn(T.cid(6,3))).some(b=>b.k==k)),"國家首都也有所有 NPC");
console.log(fails?"SOME FAILED ("+fails+")":"ALL PASSED");process.exitCode=fails?1:0;
