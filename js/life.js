"use strict";
/* ===== life.js：生活系統：遊戲日、每日活動、城市工作（耗 EP 賺錢）、洗澡（唯一的 EP 恢復方式）、自宅、傳送回家 ===== */
/* 遊戲日：以台灣時間 0 點換日（用伺服器時間，不受玩家電腦時鐘影響） */
const GDAY=()=>Math.floor((now()+8*36e5)/864e5);
const hsh=(...a)=>{let h=2166136261;for(const v of a){const s=String(v);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=95;h=Math.imul(h,16777619)}return h>>>0}; // 穩定雜湊：同一天同一座城市，所有玩家看到一樣的內容

/* ----- 每日活動：每座城市每天不同（影響工作薪水、商店價格） ----- */
const EVT=[
  {n:"平凡的一天",d:"一切照舊。"},
  {n:"市集日",d:"商店收購價 +15%。",sell:1.15},
  {n:"建設週",d:"建築類工作薪水 +30%。",tag:"建",w:1.3},
  {n:"豐收祭",d:"農務類工作薪水 +30%。",tag:"農",w:1.3},
  {n:"武術大會",d:"戰鬥類工作薪水 +30%。",tag:"戰",w:1.3},
  {n:"商隊抵達",d:"跑腿類工作薪水 +40%，商店商品 9 折。",tag:"跑",w:1.4,disc:.9}];
const cityEv=i=>EVT[hsh(GDAY(),i,"evt")%EVT.length];

/* ----- 城市工作：花 EP 賺錢。每座城市每天從工作池抽 6 份，薪水也會浮動；同一份工作一天最多做 2 次 ----- */
const JOBS=[
  {id:"carry",n:"搬運貨物",ep:8,w:70,t:"力",d:"把貨箱從倉庫搬到市集。"},
  {id:"dock",n:"碼頭卸貨",ep:10,w:90,t:"力",d:"商船靠岸了，需要人手。"},
  {id:"farm",n:"田間收成",ep:8,w:65,t:"農",d:"城外農田的作物熟了。"},
  {id:"herb",n:"藥草分揀",ep:6,w:50,t:"農",d:"把採來的藥草依品質分類。"},
  {id:"cook",n:"酒館廚房幫手",ep:7,w:55,t:"廚",d:"切菜、洗盤子、顧火。"},
  {id:"fish",n:"漁獲整理",ep:7,w:60,t:"廚",d:"處理今天的漁獲。"},
  {id:"copy",n:"抄寫文書",ep:6,w:50,t:"文",d:"替政廳抄寫公文。"},
  {id:"tutor",n:"替孩子們上課",ep:8,w:75,t:"文",d:"教城裡的孩子認字與算數。"},
  {id:"wall",n:"修補城牆",ep:12,w:110,t:"建",d:"魔物撞出的裂縫要補起來。"},
  {id:"road",n:"鋪設道路",ep:10,w:85,t:"建",d:"把石板路鋪到新的街區。"},
  {id:"errand",n:"跑腿送信",ep:5,w:40,t:"跑",d:"把信件送到城裡各處。"},
  {id:"guide",n:"商隊嚮導",ep:11,w:100,t:"跑",d:"帶商隊走過附近的路。"},
  {id:"smith",n:"鐵匠助手",ep:10,w:95,t:"工",d:"替鍛造師拉風箱、遞工具。"},
  {id:"lamp",n:"點燈與維修",ep:7,w:60,t:"工",d:"檢查並修理街燈與水管。"},
  {id:"patrol",n:"城內巡邏",ep:9,w:80,t:"戰",d:"在街上巡視，維持治安。"},
  {id:"hunt",n:"驅趕城郊野獸",ep:11,w:105,t:"戰",d:"趕走闖到城外的小型魔物。"}];
const JTAG={力:"搬運",農:"農務",廚:"廚務",文:"文書",建:"建築",跑:"跑腿",工:"工匠",戰:"戰鬥"};
function boardOf(ci){
  const r=rng(hsh(GDAY(),ci,"job")),pool=[...JOBS],jobs=[];
  while(jobs.length<6){const j=pool.splice(r()*pool.length|0,1)[0];jobs.push({...j,w:Math.round(j.w*(.9+r()*.4))})}
  return{ev:cityEv(ci),jobs};
}
const aptTags=()=>SUP.includes(me.c)?["農","廚","跑"]:CLS[me.c][2]>=130?["文","工"]:["力","戰","建"]; // 職業適性：適合的工作薪水 +25%
const jobWage=(j,ev)=>Math.round(j.w*(1+me.lv*.04)*(ev.tag==j.t?ev.w:1)*(1+.05*(bLv("jobs")-1))*(aptTags().includes(j.t)?1.25:1)*(1+.02*((nt()?natLv(nt()):1)-1)));
const jobDone=(ci,id)=>{const d=GDAY();return me.jd&&me.jd.d==d?(me.jd.n[ci+":"+id]||0):0};
function doJob(id){
  if(!npcAt("jobs"))return say("請走到工頭身邊");
  const ci=me.m,bd=boardOf(ci),j=bd.jobs.find(x=>x.id==id);if(!j)return;
  if(jobDone(ci,id)>=2)return say("這份工作今天已經做過 2 次了，明天再來吧");
  if(!epOk(j.ep,"工作"))return;
  const d=GDAY();if(!me.jd||me.jd.d!=d)me.jd={d,n:{}};
  const w=jobWage(j,bd.ev);me.ep-=j.ep;me.jd.n[ci+":"+id]=(me.jd.n[ci+":"+id]||0)+1;me.g+=w;me.q.w=(me.q.w||0)+1;
  let extra="";if(Math.random()<.25){const mt=ZONES[zoneOf(ci)].mat[Math.random()*2|0][0];if(addItem(mt,1,1))extra=`，額外獲得 ${mt}`}
  const nid=SC().nid;if(nid&&db)txn(`nations/${nid}/tr`,v=>(v||0)+Math.round(w*.4),()=>{}); // 國家抽 40% 的稅（系統另外補貼，不從你的薪水扣）
  gain(Math.round(w/12));addMerit(1);save();say(`${j.n} 完成！+${w} G${extra}`);showPanel();
}

/* ----- 洗澡：EP 唯一的恢復方式。公共浴場每 24 小時（現實時間）1 次；自宅依房屋等級縮短，最短 6 小時 ----- */
const BATH_PUB=24,HM_MAX=6;
const homeHrs=()=>me.home?Math.max(6,BATH_PUB-3*me.home.l):BATH_PUB;      // 自宅等級 1→21h … 6→6h
const bathLeft=h=>Math.max(0,(me.bt||0)+h*36e5-now());                   // 距離下次可洗的毫秒數
const hms=ms=>{const s=Math.ceil(ms/1000),h=s/3600|0,m=s%3600/60|0;return `${h} 小時 ${String(m).padStart(2,"0")} 分`+(h<1?` ${String(s%60).padStart(2,"0")} 秒`:"")};
function takeBath(where){ // where："pub"（公共浴場）或 "hm"（自宅）
  if(!npcAt(where=="hm"?"hm":"bath"))return say(where=="hm"?"請走到自宅門口":"請走到浴場師傅身邊");
  const h=where=="hm"?homeHrs():BATH_PUB,left=bathLeft(h);
  if(left>0)return say(`還不能洗澡，${hms(left)}後才可以`);
  me.bt=now();me.ep=MEP;me.hp=mhp();me.mp=mmp();me.q.b=(me.q.b||0)+1;save();say("🛁 洗得很舒服！EP、HP、MP 都恢復了");showPanel();
}
function restHome(){if(!npcAt("hm"))return;me.hp=mhp();me.mp=mmp();save();say("在自己的床上睡了一覺，HP／MP 回復");showPanel()}

/* ----- 自宅：向地產商購買（可搬家）；等級影響洗澡間隔 ----- */
const HM_COST=600,HM_MOVE=300,hmUpCost=l=>({g:400*l,ep:8*l});
function buyHome(){
  if(!npcAt("land"))return say("請走到地產商身邊");
  const mvh=!!me.home;if(mvh&&me.home.c==me.m)return say("你的自宅就在這座城市");
  if(SC().kind!="town")return;
  const g=mvh?HM_MOVE:HM_COST,e=mvh?5:10;if(me.g<g)return say("金幣不足");if(!epOk(e,"辦理房屋"))return;
  me.g-=g;me.ep-=e;me.home={c:me.m,l:mvh?me.home.l:1};save();push(true);say(mvh?`搬家完成！新的自宅在 ${cName(me.m)}`:`購買自宅成功！位置：${cName(me.m)}`);showPanel();
}
function upHome(){
  if(!npcAt("hm")||!me.home)return;if(me.home.l>=HM_MAX)return say("自宅已經是最高等級");
  const c=hmUpCost(me.home.l);if(me.g<c.g)return say("金幣不足");if(!epOk(c.ep,"建設"))return;
  me.g-=c.g;me.ep-=c.ep;me.home.l++;save();say(`自宅升到 Lv${me.home.l}！洗澡間隔縮短為 ${homeHrs()} 小時`);showPanel();
}

/* ----- 傳送師：沒有主動回城技能，要回自宅就找附近的城市傳送；費用依距離 ----- */
const teleCost=()=>me.home?40+25*cdis(me.m,me.home.c):0;
function goHome(){
  if(!npcAt("tele"))return say("請走到傳送師身邊");if(!me.home)return say("你還沒有自宅，先到地產商購買");
  if(me.m==me.home.c)return say("你已經在自宅所在的城市了");
  const c=teleCost();if(me.g<c)return say("金幣不足");me.g-=c;warp(me.home.c,16*TS+16,31*TS+16);me.q.t=(me.q.t||0)+1;say(`傳送回家（-${c} G）`);
}
