"use strict";
/* ===== guild.js：冒險者公會（每日委託・功勳・爵位）、訓練場（EP 換經驗）、探索寶箱、國力 =====
   核心循環：冒險（打怪、採集、開寶箱）→ 完成委託 → 金幣＋功勳＋（所在國家的）國庫 → 國家升級建築 → 公會與訓練場更強 → 冒險更有效率。
   每日內容用「日期＋城市」雜湊決定，所有玩家看到相同的委託。進度存在 me.dc（每天自動歸零）。 */
/* ----- 功勳與爵位：功勳來自委託、工作、討伐 BOSS、捐款；爵位越高，商店買價越低、經驗越多 ----- */
const RANKS=[[0,"平民"],[40,"見習騎士"],[120,"騎士"],[300,"男爵"],[650,"子爵"],[1200,"伯爵"],[2100,"侯爵"],[3500,"公爵"]];
const rankI=()=>{let r=0;RANKS.forEach(([m],i)=>{if((me.mr||0)>=m)r=i});return r};
const rankN=()=>RANKS[rankI()][1];
const rankDisc=()=>1-.02*rankI(),rankExp=()=>.01*rankI();            // 每階：買價 −2%、經驗 +1%
function addMerit(n){
  if(!n)return;const r0=rankI();me.mr=(me.mr||0)+n;const r1=rankI();
  if(r1>r0){const t=RANKS[r1][1];if(!me.tl.includes(t))me.tl.push(t);say(`🎖 晉升爵位：${t}！商店買價 −${2*r1}%、經驗 +${r1}%`);addChat({n:"公會",s:`${me.n} 晉升為「${t}」`,sys:1})}
}
/* ----- 每日進度：討伐數（依屬性）、採集數（依素材）、已用掉的量、已領的委託、訓練次數、已開的寶箱 ----- */
const dcDay=()=>{const d=GDAY();if(!me.dc||me.dc.d!=d)me.dc={d,k:{},g:{},ku:{},gu:{},c:{},t:0,o:{}};return me.dc};
const dcAdd=(t,k,n=1)=>{const c=dcDay();c[t][k]=(c[t][k]||0)+n};

/* ----- 每日委託：每座城市每天 3 件（討伐／採集／繳交）。公會等級每級 +10% 報酬 ----- */
function bountyOf(ci){
  const r=rng(hsh(GDAY(),ci,"bty")),z=zoneOf(ci),Z=ZONES[z],lm=1+me.lv*.03;
  const nk=4+(r()*5|0),mt=Z.mat[r()*2|0][0],ng=6+(r()*5|0),dm=DROP[z][r()*2|0],nd=3+(r()*4|0);
  return[
    {id:"k",t:"k",e:z,n:nk,d:`擊敗 ${nk} 隻${z}屬性魔物`,g:Math.round((50+nk*16)*lm),m:6+nk},
    {id:"g",t:"g",mt,n:ng,d:`採集 ${ng} 個「${mt}」`,g:Math.round((40+ng*9)*lm),m:5+(ng>>1)},
    {id:"d",t:"d",mt:dm,n:nd,d:`繳交 ${nd} 個「${dm}」（魔物掉落）`,g:Math.round((40+nd*26)*lm),m:6+nd}];
}
const btyHave=b=>{const c=dcDay();return b.t=="k"?(c.k[b.e]||0)-(c.ku[b.e]||0):b.t=="g"?(c.g[b.mt]||0)-(c.gu[b.mt]||0):(me.bag[b.mt]||0)};
const btyDone=(ci,id)=>!!dcDay().c[ci+":"+id];
const btyMul=()=>1+.1*(bLv("gld")-1);
function claimBty(id){
  if(!npcAt("gld"))return say("請走到公會長身邊");
  const ci=me.m,b=bountyOf(ci).find(x=>x.id==id);if(!b||btyDone(ci,id))return;
  if(btyHave(b)<b.n)return say("條件還沒達成");
  const c=dcDay(),mul=btyMul();
  if(b.t=="k")c.ku[b.e]=(c.ku[b.e]||0)+b.n;else if(b.t=="g")c.gu[b.mt]=(c.gu[b.mt]||0)+b.n;else use(b.mt,b.n);
  const g=Math.round(b.g*mul),m=Math.round(b.m*mul),nid=SC().nid,tax=Math.round(g*.5);
  c.c[ci+":"+id]=1;me.g+=g;me.q.bo=(me.q.bo||0)+1;gain(Math.round(g/10));addMerit(m);
  if(nid&&db)txn(`nations/${nid}/tr`,v=>(v||0)+tax,()=>{}); // 國家另外得到報酬的一半（系統補貼，不從你的報酬扣）
  save();say(`委託完成！+${g} G、功勳 +${m}${nid?`，${NAT[nid].n}國庫 +${tax}`:""}`);showPanel();
}

/* ----- 訓練場：花 EP 換經驗（每天 6 次）。訓練場等級每級 +15% ----- */
const TRN={ep:8,pct:.05,max:6};
const trnLeft=()=>TRN.max-dcDay().t,trnXp=()=>Math.max(1,Math.round(need()*TRN.pct*(1+.15*(bLv("trn")-1))));
function doTrain(){
  if(!npcAt("trn"))return say("請走到訓練官身邊");if(trnLeft()<=0)return say("今天訓練得夠多了，明天再來吧");
  if(!epOk(TRN.ep,"訓練"))return;const x=trnXp();dcDay().t++;me.ep-=TRN.ep;me.q.tr=(me.q.tr||0)+1;gain(x);save();say(`訓練完成！經驗值 +${x}`);showPanel();
}

/* ----- 探索寶箱：每個野外格 2 個，每人每天每個只能開 1 次；走近就會打開 ----- */
const chOpen=(ci,k)=>!!dcDay().o[ci+":"+k];
function openChest(k){
  const s=SC(),ch=s.chests&&s.chests[k];if(!ch||chOpen(me.m,k)||Math.hypot(ch.x-me.x,ch.y-me.y)>48)return;
  const r=rng(hsh(GDAY(),me.m,k,"chest")),roll=r(),z=zoneOf(me.m),lv=lvBase(me.m);let msg;
  if(roll<.5){const g=Math.round((30+lv*12)*(.8+r()*.6));me.g+=g;msg=`${g} G`}
  else if(roll<.8){const mt=ZONES[z].mat[r()*2|0][0],n=2+(r()*3|0);if(!canTake(mt))return say(fullMsg(mt));addItem(mt,n,1);msg=`${mt} ×${n}`}
  else if(roll<.9){const k2=r()<.5?"回復藥":"魔力藥";if(!canTake(k2))return say(fullMsg(k2));addItem(k2,2,1);msg=`${k2} ×2`}
  else if(roll<.96){const m=6+(r()*8|0);addMerit(m);msg=`功勳 +${m}`}
  else{const sl=SLOTS[r()*SLOTS.length|0][0],it={s:sl,e:z,t:2,v:r()*VR[sl].length|0,en:[]};if(!addGear(it,1))return say(fullMsg(gn(it)));msg=`✨ ${gn(it)}`;announce(`${me.n} 在寶箱裡找到了 ${gn(it)}！`)}
  dcDay().o[me.m+":"+k]=1;me.q.cx=(me.q.cx||0)+1;save();flt(ch.x,ch.y-18,`寶箱：${msg}`,"#ffe27a");say(`📦 寶箱：${msg}`);if(pk)showPanel();
}

/* ----- 國力：領地、建築等級、國庫合成；國家等級影響工作薪水與領地稅 ----- */
const natPow=n=>ncells(n).length*20+Object.values(n.b||{}).reduce((a,v)=>a+(v||0),0)*15+Math.floor((n.tr||0)/100);
const natLv=n=>Math.min(10,1+Math.floor(natPow(n)/120));
const natRank=()=>Object.entries(NAT).map(([id,n])=>({id,n,p:natPow(n)})).sort((a,b)=>b.p-a.p);
