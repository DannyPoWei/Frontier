"use strict";
/* ===== quests.js：冒險手札（自動達成的成就）、稱號、新手提示 ===== */
/* ===== 冒險手札：自動記錄、達成自動領獎，沒有接任務／交任務的步驟 ===== */
const QS=[
  {id:"k5",n:"初試身手",d:"擊敗 5 隻怪物",f:()=>me.q.k,t:5,rw:{g:100}},
  {id:"k30",n:"熟練獵人",d:"擊敗 30 隻怪物",f:()=>me.q.k,t:30,rw:{ap:1,i:{回復藥:3}}},
  {id:"k100",n:"百獸剋星",d:"擊敗 100 隻怪物",f:()=>me.q.k,t:100,rw:{ap:2,g:300,i:{魔力藥:5}},ti:"獵人"},
  {id:"g15",n:"採集初學者",d:"採集 15 次",f:()=>me.q.g,t:15,rw:{i:{回復藥:2}}},
  {id:"g60",n:"資源達人",d:"採集 60 次",f:()=>me.q.g,t:60,rw:{g:250,i:{回復藥:3,魔力藥:2}},ti:"採集達人"},
  {id:"f1",n:"第一件作品",d:"鍛造 1 件裝備",f:()=>me.q.f,t:1,rw:{g:100}},
  {id:"f5",n:"鍛造匠人",d:"鍛造 5 件裝備",f:()=>me.q.f,t:5,rw:{g:300,ap:1},ti:"匠人"},
  {id:"e1",n:"魔力初體驗",d:"賦魔 1 次",f:()=>me.q.e,t:1,rw:{i:{魔力藥:2}}},
  {id:"c1",n:"新的道路",d:"轉職 1 次",f:()=>me.cl.length-1,t:1,rw:{g:150}},
  {id:"r3",n:"稀有獵手",d:"擊敗 3 隻稀有怪（★）",f:()=>me.q.r,t:3,rw:{ap:1,g:200},ti:"稀有獵手"},
  {id:"l10",n:"嶄露頭角",d:"達到 Lv10",f:()=>me.lv,t:10,rw:{g:300}},
  {id:"l20",n:"身經百戰",d:"達到 Lv20",f:()=>me.lv,t:20,rw:{g:800,ap:2},ti:"老練冒險者"},
  {id:"b水",n:"海妖終結者",d:"討伐 潮聲海妖 瀾姬",f:()=>me.bk.水||0,t:1,rw:{g:500,ap:2},ti:"海妖終結者"},
  {id:"b火",n:"巨像破壞者",d:"討伐 熔岩巨像 赫菲斯",f:()=>me.bk.火||0,t:1,rw:{g:600,ap:2},ti:"巨像破壞者"},
  {id:"b地",n:"泰坦撼動者",d:"討伐 山嶽泰坦 岩脊",f:()=>me.bk.地||0,t:1,rw:{g:600,ap:2},ti:"泰坦撼動者"},
  {id:"b風",n:"屠龍者",d:"討伐 風暴龍 嵐翼",f:()=>me.bk.風||0,t:1,rw:{g:700,ap:2},ti:"屠龍者"},
  {id:"b1",n:"第一次泡湯",d:"洗澡 1 次（EP 只能靠洗澡恢復）",f:()=>me.q.b||0,t:1,rw:{g:80}},
  {id:"w5",n:"打工新人",d:"在城市工作 5 次",f:()=>me.q.w||0,t:5,rw:{g:200,i:{回復藥:2}}},
  {id:"w30",n:"勤勞市民",d:"在城市工作 30 次",f:()=>me.q.w||0,t:30,rw:{g:600,ap:1},ti:"勤勞市民"},
  {id:"s1",n:"揚帆啟航",d:"在河流或海洋上航行（走進水裡就會變成小船）",f:()=>me.q.s||0,t:1,rw:{g:120}},
  {id:"h1",n:"有個家",d:"向地產商購買自宅",f:()=>me.home?1:0,t:1,rw:{g:150}},
  {id:"n1",n:"開國君主",d:"建立自己的國家",f:()=>me.q.n||0,t:1,rw:{g:500,ap:2},ti:"開國君主"},
  {id:"sx3",n:"成套的力量",d:"身上同一系列的裝備穿滿 3 件（套裝加成）",f:()=>Math.max(...EL4.map(setN)),t:3,rw:{g:200,ap:1}},
  {id:"sx7",n:"全副武裝",d:"身上同一系列的裝備穿滿 7 件",f:()=>Math.max(...EL4.map(setN)),t:7,rw:{g:900,ap:2},ti:"套裝達人"},
  {id:"eq9",n:"頭到腳趾",d:"9 個裝備部位全部穿上",f:()=>Object.keys(me.eq).length,t:9,rw:{g:500,ap:1}},
  {id:"ba",n:"元素制霸",d:"四大 BOSS 都討伐過",f:()=>EL4.filter(e=>me.bk[e]).length,t:4,rw:{g:2000,ap:3},ti:"伊凡那英雄"}];
const rwT=r=>[r.g&&r.g+"G",r.ap&&`AP+${r.ap}`,...Object.entries(r.i||{}).map(([k,v])=>`${k}×${v}`)].filter(Boolean).join("、");
function chkQ(){
  for(const q of QS){
    if(me.qd[q.id]||q.f()<q.t)continue;me.qd[q.id]=1;const r=q.rw||{};
    if(r.g)me.g+=r.g;if(r.ap)me.ap+=r.ap;for(const k in r.i||{})me.bag[k]=(me.bag[k]||0)+r.i[k];
    if(q.ti&&!me.tl.includes(q.ti)){me.tl.push(q.ti);if(!me.ti)me.ti=q.ti}
    say(`📖 手札達成：${q.n}　獎勵 ${rwT(r)}${q.ti?`　稱號「${q.ti}」`:""}`);addChat({n:"手札",s:`達成「${q.n}」，獲得 ${rwT(r)}${q.ti?`，稱號「${q.ti}」`:""}`,sys:1});
  }
}
function hint(){
  if(me.sp>0&&!me.sk.length)return "你有 SP 可以學技能了！到城裡的「技能學院」找技能導師學習主動與被動技能。";
  if(me.ap>=3)return "你有 AP 可以分配：按 C 打開「角色」，把點數加到想強化的能力上。";
  if(me.ep<5)return "EP 用完了！EP 只能靠洗澡恢復：到城裡的公共浴場（每 24 小時一次），或買自宅縮短間隔。";
  if(me.lv<5)return "走出聖城，在城外的野外打怪升到 Lv5，就能回城找轉職導師轉職。越靠近聖城的區域越弱。";
  if(!me.gear.length&&!Object.keys(me.eq).length)return "蒐集素材、回城找鍛造師打造第一件裝備，再找賦魔師加上能力。";
  if(!me.home)return "到城裡的地產商買一間自宅：洗澡間隔更短，也是傳送師能帶你回去的地方。";
  if(!EL4.some(e=>me.bk[e]))return "世界地圖（M）上標有 ☠ 的格是各屬性的 BOSS 巢穴（建議 Lv15 以上、精良裝備，或 2～3 人一起）。血量全服共用，路過的玩家也能一起打！";
  if(EL4.every(e=>me.bk[e]))return "四大 BOSS 都擊敗了！用王核與精魄鍛造傳說裝備，再賦魔挑戰極限。也可以存錢建立自己的國家。";
  return "稀有怪（★）會掉精魄；精魄＋BOSS 素材可以鍛造傳說裝備。其他屬性的 BOSS 還在等你。";
}
function setTi(t){me.ti=t;save();push(true);showPanel()}
