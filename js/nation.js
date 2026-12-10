"use strict";
/* ===== nation.js：國家（SLG）：建國、領地、建築升級、國庫與稅收、擴張 =====
   國家資料存在 Firebase：nations/{id} = {n 名稱, o 君主uid, on 君主名, cap 首都格, cs "格,格,…", b {shop,forge,ench,jobs 等級}, tr 國庫, t 建立時間, tc 上次領稅日}
   cellmap/{格} = 國家 id（先搶佔格再建立國家，避免兩個人同時佔同一格）。系統城只佔 1 格，玩家國家至少 5 格（最多 12 格）。 */
const NMIN=5,NMAX=12,NFOUND={g:3000,ep:30},NEXP={g:800,ep:15},NUP=["shop","forge","ench","jobs","trn","gld"],NUPN={shop:"道具商店",forge:"鍛造所",ench:"賦魔所",jobs:"工作所",trn:"訓練場",gld:"冒險者公會"},NUPD={shop:"買價 −3%／收購價 +4%（每級）",forge:"鍛造 EP −1（每級）",ench:"賦魔金幣 −6%（每級）",jobs:"工作薪水 +5%（每級）",trn:"訓練獲得的經驗 +15%（每級）",gld:"委託報酬與功勳 +10%（每級）"};
const NLVMAX=5,nUpCost=l=>({g:500*l,ep:10*l});
function initNations(){if(!db)return;db.ref(ROOT+"/nations").on("value",s=>{natSet(s.val());if(me&&(pk=="gov"||pk=="wm"||pk=="land"))showPanel()})}
const nt=()=>{const s=SC();return s.nid?NAT[s.nid]:null};                   // 目前所在城市的國家（聖城為 null）
const bLv=k=>{const n=nt();return n?(n.b&&n.b[k])||1:2};                    // 建築等級：國家依升級；聖城固定 Lv2
const myNat=()=>Object.keys(NAT).find(id=>NAT[id].o==uid);                  // 我是君主的國家 id（一人一國）
const ncells=n=>String(n.cs||"").split(",").filter(x=>x!=="").map(Number);

/* 建國條件：選到的格要彼此相連、全是未被佔領的野外格（不能是海、聖城、BOSS 巢穴） */
function foundCheck(sel){
  const a=[...sel];if(a.length<NMIN)return `至少要 ${NMIN} 格（已選 ${a.length}）`;if(a.length>NMAX)return `最多 ${NMAX} 格`;
  for(const i of a){const k=cellKind(i);if(k!="wild")return `${cName(i)} 不能建國（${k=="sea"?"海洋":k=="city"?"聖城":"BOSS 巢穴"}）`;if(CNID[i])return `${cName(i)} 已被其他國家佔領`}
  const seen=new Set([a[0]]),q=[a[0]];while(q.length){const c=q.pop();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=cxo(c)+dx,ny=cyo(c)+dy;if(!inW(nx,ny))continue;const j=cid(nx,ny);if(sel.has(j)&&!seen.has(j)){seen.add(j);q.push(j)}}}
  return seen.size<a.length?"選到的格必須彼此相連":"";
}
const claim=(c,id)=>new Promise(res=>db.ref(`${ROOT}/cellmap/${c}`).transaction(v=>v&&NAT[v]?undefined:id,(e,ok)=>res(!e&&ok),false));
async function foundNation(name,sel){
  if(!db||MODE=="local")return say("單機模式無法建國（國家需要多人連線的世界）");
  name=String(name||"").trim();if(!/^[一-鿿A-Za-z0-9]{2,8}$/.test(name))return say("國名請用 2～8 個中英文字或數字");
  if(myNat())return say("你已經是一個國家的君主了");
  const bad=foundCheck(sel);if(bad)return say(bad);if(!sel.has(me.m))return say("目前所在的格必須是首都");
  if(SC().kind!="wild")return say("首都必須是野外格");
  if(me.g<NFOUND.g)return say(`金幣不足（建國需要 ${NFOUND.g} G）`);if(!epOk(NFOUND.ep,"建國"))return;
  const id=rid(),cs=[...sel],got=[];
  for(const c of cs){if(await claim(c,id))got.push(c);else{for(const x of got)db.ref(`${ROOT}/cellmap/${x}`).remove();return say(`${cName(c)} 剛剛被別人佔領了，建國失敗`)}}
  const o={n:name,o:uid,on:me.n,cap:me.m,cs:cs.join(","),b:{shop:1,forge:1,ench:1,jobs:1,trn:1,gld:1},tr:0,t:Date.now(),tc:GDAY()};
  try{await db.ref(`${ROOT}/nations/${id}`).set(o)}catch(e){for(const x of got)db.ref(`${ROOT}/cellmap/${x}`).remove();return say("建國失敗："+(e.message||e))}
  me.g-=NFOUND.g;me.ep-=NFOUND.ep;me.q.n=1;wmMode=null;wmSet=new Set();save();announce(`${me.n} 建立了新國家「${name}」，領土 ${cs.length} 格！`);say(`🏰 建國成功：${name}`);natSet({...NAT,[id]:o});showPanel();
}
/* 君主操作：升級建築（花國庫的錢＋君主的 EP）、領稅、擴張領地；任何人都可以捐款 */
const isRuler=()=>{const n=nt();return !!n&&n.o==uid};
function upBld(k){
  const n=nt(),id=SC().nid;if(!n||!isRuler()||!npcAt("gov"))return;const l=bLv(k);if(l>=NLVMAX)return say("已經是最高等級");
  const c=nUpCost(l);if((n.tr||0)<c.g)return say("國庫金幣不足");if(!epOk(c.ep,"建設"))return;
  txn(`nations/${id}/tr`,v=>(v||0)>=c.g?v-c.g:undefined,()=>{me.ep-=c.ep;db.ref(`${ROOT}/nations/${id}/b/${k}`).set(l+1);save();say(`${NUPN[k]} 升到 Lv${l+1}`)},()=>say("國庫金幣不足"));
}
function taxCollect(){
  const id=SC().nid;if(!isRuler()||!npcAt("gov"))return;
  txn(`nations/${id}`,cur=>{if(!cur)return;const days=Math.min(7,GDAY()-(cur.tc||GDAY()));const n=ncells(cur).length-1;if(days<1||n<1)return;cur.tr=(cur.tr||0)+days*(40+5*(natLv(cur)-1))*n;cur.tc=GDAY();return cur},v=>{say("已收取領地稅收");if(pk)showPanel()},()=>say("今天已經領過稅了（每天每塊領地 40 G＋國家等級加成，最多累積 7 天）"));
}
function donate(g){
  const id=SC().nid;if(!id||!npcAt("gov")||me.g<g)return say(me.g<g?"金幣不足":"");
  txn(`nations/${id}/tr`,v=>(v||0)+g,()=>{me.g-=g;addMerit(Math.max(1,g/100|0));save();say(`捐獻 ${g} G，國家感謝你！（功勳 +${Math.max(1,g/100|0)}）`)});
}
const taxPending=n=>{const d=Math.min(7,Math.max(0,GDAY()-(n.tc||GDAY())));return d*(40+5*(natLv(n)-1))*Math.max(0,ncells(n).length-1)};
async function expandNation(c){
  const id=myNat();if(!id)return;const n=NAT[id];
  if(ncells(n).length>=NMAX)return say(`領地已達上限 ${NMAX} 格`);
  if(cellKind(c)!="wild"||CNID[c])return say("這一格不能佔領");
  if(!ncells(n).some(x=>cdis(x,c)==1))return say("只能擴張到與領地相鄰的格");
  if((n.tr||0)<NEXP.g)return say(`國庫金幣不足（需要 ${NEXP.g} G）`);if(!epOk(NEXP.ep,"擴張領地"))return;
  if(!(await claim(c,id)))return say("這一格剛剛被別人佔領了");
  txn(`nations/${id}`,cur=>{if(!cur||(cur.tr||0)<NEXP.g)return;cur.tr-=NEXP.g;cur.cs=ncells(cur).concat(c).join(",");return cur},()=>{me.ep-=NEXP.ep;save();wmMode=null;say(`領地擴張：${cName(c)}`);showPanel()},()=>{db.ref(`${ROOT}/cellmap/${c}`).remove();say("擴張失敗")});
}
