"use strict";
/* ===== account.js：帳號（Firebase Authentication／簡易帳號／單機）與雲端存檔、單一連線鎖 ===== */
/* ===== 帳號與雲端存檔 =====
 auth  ：角色名稱轉成內部 email → Firebase 登入 → 角色存在 chars/{uid}
 simple：密碼以 PBKDF2 雜湊後存在 acct/{名稱}（任何人可讀寫資料庫時並不安全，請勿用常用密碼）
 local ：單機，只存瀏覽器
 同一帳號只允許一個連線：後登入者會把前一個連線踢下線，避免兩邊互相覆蓋存檔。 */
const hex=u8=>[...new Uint8Array(u8)].map(b=>b.toString(16).padStart(2,"0")).join(""),te=s=>new TextEncoder().encode(s);
const akeyOf=n=>hex(te(n.toLowerCase())),mailOf=n=>"u"+akeyOf(n)+"@evana.game";
let akey="",SID=rid(),kicked=0,dirty=0,cT=0,sync="",inQ=0;
const cref=()=>db.ref(`${ROOT}/${MODE=="auth"?"chars/"+uid:"acct/"+akey}`);
const cloudOn=()=>!!(db&&MODE!="local"&&uid&&!kicked&&me);
const tmo=(p,ms=15000)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j({msg:"連線逾時，請稍後再試"}),ms))]);
async function pbk(pw,salt){
  if(!(window.crypto&&crypto.subtle))throw{msg:"此環境不支援加密功能（請用 https 網址開啟）"};
  const k=await crypto.subtle.importKey("raw",te(pw),"PBKDF2",false,["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({name:"PBKDF2",salt:te(salt),iterations:120000,hash:"SHA-256"},k,256));
}
async function claimName(n){ // 角色名稱登記表（Google 與電子郵件登入共用，名稱不可重複）
  const r=await tmo(db.ref(`${ROOT}/names/${akeyOf(n)}`).transaction(cur=>cur==null||cur===uid?uid:undefined));return r.committed;
}
async function acctRegister(n,pw){
  if(MODE=="auth"){const c=await tmo(auth.createUserWithEmailAndPassword(mailOf(n),pw));uid=c.user.uid;
    if(!(await claimName(n))){try{await c.user.delete()}catch(e){}throw{msg:"這個角色名稱已被使用"}}}
  else{
    akey=akeyOf(n);const s=rid()+rid(),h=await pbk(pw,s);
    const r=await tmo(db.ref(`${ROOT}/acct/${akey}`).transaction(cur=>cur?undefined:{s,h,n,t:SV}));
    if(!r.committed)throw{msg:"這個角色名稱已被使用"};uid="s_"+akey;
  }
}
async function acctLogin(n,pw){ // 回傳角色資料；帳號存在但還沒有角色時回傳 null
  let raw;
  if(MODE=="auth"){const c=await tmo(auth.signInWithEmailAndPassword(mailOf(n),pw));uid=c.user.uid;claimName(n).catch(()=>{});raw=(await tmo(cref().child("d").once("value"))).val()}
  else{
    akey=akeyOf(n);const a=(await tmo(db.ref(`${ROOT}/acct/${akey}`).once("value"))).val();
    if(!a||!a.h||(await pbk(pw,a.s))!==a.h)throw{msg:"名稱或密碼錯誤"};uid="s_"+akey;raw=a.d;
  }
  return raw?pickNewer(JSON.parse(raw)):null;
}
function pickNewer(c){try{const l=JSON.parse(localStorage["evana_save_"+uid]);if(l&&l.n==c.n&&(l.sv||0)>(c.sv||0))return l}catch(e){}return c} // 本機備份比雲端新（上次沒存成功）就用本機的
function startSession(){ // 宣告本連線為目前使用者；其他裝置同帳號會被踢下線
  const r=cref().child("sid");r.set(SID);
  r.on("value",s=>{const v=s.val();if(v&&v!==SID&&!kicked){kicked=1;if(mine)mine.remove();$("uOver").style.display="flex"}});
}
function flush(){
  cT=0;if(!dirty||!cloudOn())return Promise.resolve();dirty=0;sync="saving";
  return cref().update({d:JSON.stringify(me),n:me.n,lv:me.lv,r:me.r,c:me.c,t:SV})
    .then(()=>{sync="ok"}).catch(e=>{dirty=1;sync="err";console.warn("雲端存檔失敗",e)});
}
const syncTxt=()=>MODE=="local"?"本機存檔":kicked?"已中斷":sync=="saving"?"☁ 存檔中…":sync=="err"?"☁ 存檔失敗，重試中":dirty?"☁ 待存檔":"☁ 已同步";
async function logout(){
  if(me)save();await Promise.race([flush(),new Promise(r=>setTimeout(r,2500))]);
  try{if(mine)await mine.remove()}catch(e){}try{if(auth)await auth.signOut()}catch(e){}
  location.reload();
}
