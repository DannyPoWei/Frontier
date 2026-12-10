"use strict";
/* ===== config.js：Firebase 設定、全域常數（ROOT／TS／W／H）、連線狀態 ===== */
/* ===== 設定：Firebase =====
 Firebase 專案 mmorpg-3448d 的 Web 設定（apiKey 本來就是公開的，真正的保護是資料庫規則，見 firebase-rules.json）。
 有 apiKey → 「正式登入」（Firebase Authentication：電子郵件/密碼＋Google）；把 apiKey 清空則退回「簡易帳號」模式（安全性低，只適合測試）。 */
const CFG={
  apiKey:"AIzaSyD-JnEHz3MKgcKgXyv70P2_55M8QB8cfIY",
  authDomain:"mmorpg-3448d.firebaseapp.com",
  databaseURL:"https://mmorpg-3448d-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId:"mmorpg-3448d",
  storageBucket:"mmorpg-3448d.firebasestorage.app",
  messagingSenderId:"388427384485",
  appId:"1:388427384485:web:fa85c4cec63e1eb4d42f4c"};
/* 遊戲名稱與版本（顯示在登入畫面）。每次發佈新版請一起更新；資料庫根節點 ROOT 維持 "evana"，這樣舊玩家的雲端存檔與規則都不用動 */
const GAME={name:"Frontier World",ver:"0.3.0"};
const ROOT="evana",TS=32,W=48,H=36,$=id=>document.getElementById(id);
let db=null,mine=null,off=0,online=false,auth=null;
try{firebase.initializeApp(CFG);db=firebase.database();if(CFG.apiKey&&typeof firebase.auth=="function")auth=firebase.auth()}catch(e){console.warn("Firebase 未啟用，單機模式",e)}
let MODE=!db?"local":auth?"auth":"simple"; // auth＝Firebase 正式登入　simple＝簡易帳號　local＝單機
const SV=db?firebase.database.ServerValue.TIMESTAMP:0;
function netTxt(){$("uNet").textContent=!db?"⚪ 單機模式（不連線）":online?"🟢 已連線・同一個世界":"🔴 連線中…"}
if(db){
  db.ref(".info/serverTimeOffset").on("value",s=>off=s.val()||0);
  db.ref(".info/connected").on("value",s=>{online=!!s.val();if(online&&mine)mine.onDisconnect().remove();netTxt()});
}
const now=()=>Date.now()+off;
const rid=()=>Math.random().toString(36).slice(2,10);
let uid;try{uid=localStorage.evana_uid||(localStorage.evana_uid=rid())}catch(e){uid=rid()}
