"use strict";
/* ===== start.js：開始畫面：登入、建立角色、Google 登入、begin() 進入遊戲與舊存檔轉換 ===== */
/* ===== 開始畫面：登入 / 建立角色 ===== */
$("uVer").textContent=`v${GAME.ver}`;document.title=GAME.name;
let selR="人類",tab=MODE=="local"?"new":"login";
Object.entries(RACE).forEach(([k,v])=>{
  const b=document.createElement("button");b.innerHTML=`<b>${k}</b><br><small>${v.d}</small>`;
  b.onclick=()=>{selR=k;[...$("uRaces").children].forEach(x=>x.style.borderColor=x==b?"#ffd76a":"");setCity()};
  if(k==selR)b.style.borderColor="#ffd76a";$("uRaces").append(b);
});
const RCITY={人類:"火",人魚:"水",矮人:"地",風行者:"風"}; // 各種族預設的出生聖城（建立角色時可以改）
$("uCity").innerHTML=CITIES.map(c=>`<option value="${c.i}">出生聖城：${c.n}（${c.e}）</option>`).join("");
const setCity=()=>{$("uCity").value=CITIES.find(c=>c.e==RCITY[selR]).i};
$("uCls").innerHTML=Object.keys(CLS).filter(k=>!ADV[k]).map(k=>`<option>${k}</option>`).join("");
const prevT=setInterval(()=>{const e=$("uPrev"),x=e.getContext("2d"),f=(Date.now()/130|0)%4;x.clearRect(0,0,e.width,e.height);x.imageSmoothingEnabled=false;[0,2,1,3].forEach((d,i)=>x.drawImage(spr(selR,$("uCls").value||"拳法家",d,f),i*66,0,66,90))},130);
setCity();
const newChar=n=>({n,r:selR,c:$("uCls").value,v:4,lv:1,ap:0,sp:0,xp:0,at:baseAt(selR),sk:[],ps:[],ep:MEP,bt:0,bag:{},wl:0,al:0,m:+$("uCity").value,x:SPAWN[0],y:SPAWN[1],hp:0});
const err=s=>$("uErr").textContent=s||"";
const EM={"auth/email-already-in-use":"這個角色名稱已被使用","auth/invalid-credential":"名稱或密碼錯誤","auth/wrong-password":"名稱或密碼錯誤","auth/user-not-found":"名稱或密碼錯誤","auth/invalid-login-credentials":"名稱或密碼錯誤","auth/weak-password":"密碼至少 6 個字元","auth/network-request-failed":"網路連線失敗，請稍後再試","auth/too-many-requests":"嘗試次數過多，請稍後再試","auth/operation-not-allowed":"Firebase 尚未啟用「電子郵件/密碼」登入（請看 README）","auth/configuration-not-found":"Firebase 尚未啟用 Authentication（請看 README）","auth/invalid-api-key":"apiKey 設定錯誤（請看 README）","auth/popup-blocked":"瀏覽器擋住了登入視窗，請允許此網站的彈出視窗後再試","auth/popup-closed-by-user":"已取消 Google 登入","auth/cancelled-popup-request":"已取消 Google 登入","auth/unauthorized-domain":"這個網址還沒加入 Firebase 的「已授權網域」（請看 README）"};
const errMsg=e=>(e&&(e.msg||EM[e.code]||(/permission/i.test(e.code+e.message)?"資料庫規則拒絕存取（請看 README 的規則設定）":e.message)))||"發生錯誤，請稍後再試";
let gNew=0; // 已用 Google 登入、但還沒有角色
function setTab(t){tab=t;$("tLogin").classList.toggle("on",t=="login");$("tNew").classList.toggle("on",t=="new");$("uCreate").style.display=t=="new"?"block":"none";$("uGo").textContent=MODE=="local"?"開始冒險":t=="login"&&!gNew?"登入":"建立角色並開始";err("")}
function applyMode(){
  const loc=MODE=="local";$("uPw").style.display=loc?"none":"";$("uTabs").style.display=loc?"none":"flex";$("uLocal").style.display=loc?"none":"";
  $("uGoogle").style.display=MODE=="auth"&&!gNew?"":"none";
  $("uWarn").textContent=MODE=="simple"?"目前是「簡易帳號」模式：密碼雜湊後存在資料庫，請不要使用你平常用的密碼。":"";
  setTab(loc?"new":tab);netTxt();
}
$("tLogin").onclick=()=>setTab("login");$("tNew").onclick=()=>setTab("new");
$("uLocal").onclick=()=>{MODE="local";db=null;mine=null;applyMode();showLocalSave()};
function showLocalSave(){let sv=null;try{sv=JSON.parse(localStorage.evana_save)}catch(e){}
  if(MODE=="local"&&sv&&sv.n&&RACE[sv.r]&&CLS[sv.c]){$("uSaved").style.display="block";$("uCont").textContent=`繼續：${sv.n}（Lv${sv.lv} ${sv.r}・${sv.c}）`;$("uCont").onclick=()=>begin(sv)}else if(MODE=="local")$("uSaved").style.display="none"}
let busy=0;
const NAMEOK=/^[一-鿿A-Za-z0-9_\-]{2,10}$/;
function enterGoogleCreate(){ // Google 已登入、還沒有角色 → 只需要取名字、選種族職業（不用密碼）
  gNew=1;$("uPw").style.display="none";$("uTabs").style.display="none";$("uGoogle").style.display="none";setTab("new");
  $("uWarn").textContent="已用 Google 登入。請替你的角色取個名字，並選擇種族與職業。";
}
async function afterGoogle(){
  const raw=(await tmo(cref().child("d").once("value"))).val();
  if(raw)return begin(pickNewer(JSON.parse(raw)));
  enterGoogleCreate();
}
$("uGoogle").onclick=async()=>{
  if(busy||MODE!="auth")return;err("");busy=1;$("uGoogle").disabled=true;
  try{const r=await tmo(auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()),180000);uid=r.user.uid;await afterGoogle()}
  catch(e){console.warn(e);err(errMsg(e))}
  busy=0;$("uGoogle").disabled=false;
};
$("uGo").onclick=async()=>{
  if(busy)return;err("");const n=$("uName").value.trim().slice(0,10),pw=$("uPw").value;
  if(MODE=="local")return begin(newChar(n||"旅人"));
  if(!NAMEOK.test(n))return err("角色名稱請用 2～10 個中英文字或數字");
  if(gNew){busy=1;$("uGo").disabled=true;try{if(!(await claimName(n)))throw{msg:"這個角色名稱已被使用"};begin(newChar(n))}catch(e){console.warn(e);err(errMsg(e))}busy=0;$("uGo").disabled=false;return}
  if(pw.length<6)return err("密碼至少 6 個字元");
  busy=1;$("uGo").disabled=true;
  try{
    if(tab=="new"){await acctRegister(n,pw);begin(newChar(n))}
    else{const c=await acctLogin(n,pw);begin(c||newChar(n))}
  }catch(e){console.warn(e);err(errMsg(e))}
  busy=0;$("uGo").disabled=false;
};
async function contAuth(u){ // 瀏覽器還記得登入狀態時，一鍵繼續
  uid=u.uid;try{const raw=(await tmo(cref().child("d").once("value"))).val();if(!raw)throw 0;begin(pickNewer(JSON.parse(raw)))}catch(e){err("讀取角色失敗，請重新登入")}
}
if(auth)auth.onAuthStateChanged(async u=>{
  if(me){if((!u||u.uid!=uid)&&!kicked){kicked=1;if(mine)mine.remove();$("uOver").firstChild.textContent="這個瀏覽器的登入帳號已改變，連線已中斷。";$("uOver").style.display="flex"}return} // 同瀏覽器在別的分頁換帳號／登出
  if(!u||busy)return; // busy：正在註冊／登入中，由該流程自己處理
  try{const s=(await db.ref(`${ROOT}/chars/${u.uid}`).once("value")).val();
    if(s&&s.n&&!me){$("uSaved").style.display="block";$("uCont").textContent=`繼續：${s.n}（Lv${s.lv} ${s.r}・${s.c}）`;$("uCont").onclick=()=>contAuth(u)}
    else if(!s&&!me&&!busy){uid=u.uid;enterGoogleCreate()}}catch(e){}
});
try{const ln=localStorage.evana_last;if(ln&&MODE=="simple")$("uName").value=ln}catch(e){}
function begin(d){
  me=d;if(!me.cl)me.cl=[me.c];
  if(!me.v){ // 舊版（潛能點數制）存檔：已經會的技能全部保留，並依等級補發 AP／SP
    const base=baseAt(me.r),used=me.at?Object.keys(base).reduce((a,k)=>a+Math.max(0,(me.at[k]||base[k])-base[k]),0):0;
    me.sk=[...new Set([...(me.sk||["防禦"]),...me.cl.map(c=>CS[c][0])])];me.ps=[...me.cl];
    me.ap=Math.max(me.ap||0,LVAP*(me.lv-1)-used);me.sp=LVSP*(me.lv-1);me.v=2;me.at=me.at||baseAt(me.r);
  }
  if(me.v<3){ // v3：世界改成格網。舊存檔的地圖編號 0～4 不再適用 → 放回該種族的出生聖城；精力飲已移除，換成金幣
    const c=CITIES.find(c=>c.e==RCITY[me.r])||CITIES[1];me.m=c.i;me.x=SPAWN[0];me.y=SPAWN[1];
    if(me.bag&&me.bag.精力飲){me.g=(me.g||0)+me.bag.精力飲*30;delete me.bag.精力飲}me.v=3;
  }
  if(me.v<4){ // v4：屬性改版（移除魅力／毅力／悟性，新增幸運）。舊的配點全部歸還成 AP，讓玩家照新規則重新分配；裝備資料補上款式
    const OLDRA={人魚:{cha:3,wis:1,str:-1},矮人:{end:3,wil:1,agi:-1},風行者:{agi:3,rea:2,end:-1}},ob=k=>5+((OLDRA[me.r]||{})[k]||0);
    const spent=Object.keys(me.at||{}).reduce((a,k)=>a+Math.max(0,(me.at[k]||0)-ob(k)),0);
    me.ap=(me.ap||0)+spent;me.at=baseAt(me.r);me.v=4;if(spent)setTimeout(()=>say(`屬性系統改版：已歸還 ${spent} 點屬性點，請重新分配（按 C）`),1500);
  }
  me.sp=me.sp||0;me.ps=me.ps||[];me.ap=me.ap||0;me.eq=me.eq||{};me.gear=Array.isArray(me.gear)?me.gear:Object.values(me.gear||{});me.gear.forEach(it=>it.en=it.en||[]);Object.values(me.eq).forEach(it=>it.en=it.en||[]);
  if(me.g==null)me.g=100;me.bag=me.bag||{};me.hp=me.hp>0?Math.min(me.hp,mhp()):mhp();if(me.mp==null)me.mp=mmp();if(!me.at)me.at=baseAt(me.r);me.sk=me.sk||[];if(me.ep==null)me.ep=MEP;
  me.q=Object.assign({k:0,g:0,f:0,e:0,r:0,w:0,b:0,s:0,t:0,n:0,bo:0,tr:0,cx:0},me.q);me.mr=me.mr||0;me.bt=me.bt||0;me.home=me.home||null;
  if(!(me.m>=0&&me.m<NCELL))me.m=CITIES[1].i;
  if(blocked(me.x,me.y)){const s=SC();if(s.kind=='town'){me.x=SPAWN[0];me.y=SPAWN[1]}else{let ok=0;for(let r=1;r<12&&!ok;r++)for(let a=0;a<16&&!ok;a++){const x=me.x+Math.cos(a*.39)*r*TS,y=me.y+Math.sin(a*.39)*r*TS;if(!blocked(x,y)){me.x=x;me.y=y;ok=1}}if(!ok){me.x=W/2*TS;me.y=H/2*TS}}}
  me.qd=me.qd||{};me.bk=me.bk||{};me.tl=me.tl||[];me.ti=me.ti||"";
  try{if(MODE!="local")localStorage.evana_last=me.n}catch(e){}
  clearInterval(prevT);$("uStart").style.display="none";initNet();listen();push(true);save();
  if(MODE!="local"){startSession();flush()}
  say(`歡迎來到 ${GAME.name}・${cName(me.m)}`);
}
