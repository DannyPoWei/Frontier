"use strict";
/* ===== battle.js：ATB 回合制戰鬥、BOSS 戰、戰鬥畫面與指令面板、戰利品 ===== */
/* ===== ATB 時間條戰鬥：敏捷決定集氣速度，集滿才能操作 攻擊／技能／道具（選單開啟時時間暫停） ===== */
const mmp=()=>Math.round((20+me.lv*3+me.at.wis*2)*(1+pv("mq")))+gv("mp");   // 智慧 → MP
const locked=r=>r&&r.lk&&r.lk!=uid&&now()-r.lt<90000; // 別人正在跟這隻怪戰鬥
const BSPD=1.5; // 戰鬥節奏：時間條與動畫停頓的加速倍率（調高 → 更快）
const sl=ms=>new Promise(r=>setTimeout(r,ms/BSPD));
const loot=(n,k,pre="獲得 ")=>addItem(n,k,1)?blog(`${pre}${n}${k>1?" × "+k:""}`):blog(fullMsg(n));
let bt=null;
function engage(i){
  if(bt)return;
  const m=SC(),mm=m.mons[i],path=`mon/${me.m}/${i}`;
  const b=bt={i,mm,m,path,mh:mm.mhp,ph:"wait",pb:Math.min(.95,.5+pv("fs")),mb:.2,ready:0,busy:0,menu:0,n:0,guard:0,log:[],pi:mm.boss?BOSS[m.e].pi:mm.nm==m.mon[0]?0:1,boss:mm.boss?1:0};
  if(mm.boss){const h=eff(mm,REC[path]);if(h<=0){bt=null;return}b.mh=h;return openBattle()} // BOSS：不上鎖，大家共用血量
  const fail=()=>{if(bt==b){bt=null;grace=1.5}};
  setTimeout(()=>{if(bt==b&&b.ph=="wait")fail()},4000);
  const free=()=>txn(path,c=>c&&c.lk==uid?{hp:mm.mhp,t:SV}:undefined,()=>{});
  txn(path,cur=>{if(eff(mm,cur)<=0||locked(cur))return;return{hp:mm.mhp,t:SV,lk:uid,lt:SV}},()=>{if(bt==b)openBattle();else free()},fail);
}
function openBattle(){
  const b=bt,e=$("uBattle");b.ph="run";
  e.style.background="#0b1020";
  e.innerHTML=`<div id="bSc" style="background:linear-gradient(#4a78b0,#9cc2dc 50%,${b.m.c} 52%,${b.m.c2} 100%)"><div id="bIm" class="bi box"><div id="bImT"></div><div class="bar"><i id="bImH" style="background:#5fd36b"></i></div><small id="bImS"></small><div class="bar" style="height:5px"><i id="bImM" style="background:#4aa3ff"></i></div><div id="bImE"></div><div class="atb" id="bPw"><span>行動</span><div class="bar"><i id="bP" style="background:#ffd76a;width:0"></i></div></div></div><div id="bIn" class="bi box"><div id="bInT"></div><div class="bar"><i id="bInH" style="background:#e5484d"></i></div><small id="bInS"></small><div class="atb"><span>行動</span><div class="bar"><i id="bE" style="background:#ff8a4a;width:0"></i></div></div></div><canvas id="bMe" width="${SPR.SW*4}" height="${SPR.SH*4}"></canvas><div id="bMon" class="bc${b.boss?" bos":""}"${b.boss?"":` style="background:${EL[b.m.e]}"`}>${b.boss?`<canvas id="bMonC" width="240" height="230"></canvas>`:dn(b.mm)}</div></div><div id="bPan"></div>`;
  e.style.display="flex";b.log=[b.boss?`⚔ BOSS【${b.mm.nm}】現身！（Lv${b.mm.lv}・${b.m.e}屬性・${b.pi?"魔法":"物理"}型）與其他玩家一起打倒它吧！`:`遭遇 Lv${b.mm.lv} ${dn(b.mm)}（${b.m.e}屬性・${b.pi?"魔法":"物理"}型）！`];
  b.iv=setInterval(()=>tick(.05),50);bUpd();bPanel();push(true);
}
function tick(dt){
  const b=bt;if(!b)return;if(b.ph!="end"){bSpr(b);if(b.boss)bBoss(b)}if(b.ph!="run"||b.busy)return;
  if(b.boss){ // 與其他玩家共用 BOSS 血量
    b.mh=Math.min(b.mh,eff(b.mm,REC[b.path]));if((b.uc=(b.uc||0)+dt)>.4){b.uc=0;bUpd()}
    if(b.mh<=0)return bFinish("win");
  }
  if(!b.ready){ // 輪到你操作時（選單開啟）雙方時間條都暫停
    b.pb=Math.min(1,b.pb+atbr()*dt*BSPD*(b.slow>0?.5:1));if(b.slow>0)b.slow-=dt;
    b.mb=Math.min(1,b.mb+(b.boss?.3*(b.phase==3?1.3:1):.2+b.mm.lv*.02)*dt*BSPD);
    if(b.pb>=1){b.ready=1;b.menu=0;bPanel()}else if(b.mb>=1)mAct(b);
  }
  $("bP").style.width=b.pb*100+"%";$("bE").style.width=b.mb*100+"%";$("bPw").classList.toggle("full",b.pb>=1);
}
function bUpd(){
  const b=bt;bSpr(b);
  const st=`${b.slow>0?"🌀減速 ":""}${b.burn?"🔥灼燒 ":""}${b.arm?"🪨攻擊減弱 ":""}${b.bf?"⚔攻擊提升 ":""}${b.guard?"🛡防禦 ":""}`;
  $("bImT").innerHTML=`<b>${me.n}</b><span class="lvt2">Lv ${me.lv}</span>`;
  $("bImH").style.width=Math.max(0,me.hp/mhp()*100)+"%";$("bImM").style.width=Math.max(0,me.mp/mmp()*100)+"%";
  $("bImS").textContent=`HP ${Math.max(0,Math.ceil(me.hp))}/${mhp()}　MP ${Math.floor(me.mp)}/${mmp()}`;
  $("bImE").innerHTML=st?`<small>${st}</small>`:"";
  const r=b.mh/b.mm.mhp,ph=r>.6?1:r>.3?2:3,n=b.boss?1+Object.values(OTH).filter(o=>o.m==me.m&&o.f==2&&alive(o)).length:0;
  $("bInT").innerHTML=`<b>${b.boss?"BOSS ":""}${dn(b.mm)}</b><span class="lvt2">Lv ${b.mm.lv}</span> <span style="color:${EL[b.m.e]}">${b.m.e}</span>`;
  $("bInH").style.width=Math.max(0,r*100)+"%";
  $("bInS").textContent=`HP ${Math.max(0,Math.ceil(b.mh))}/${b.mm.mhp}${b.boss?`　第${ph}階段・討伐者 ${n} 人`:""}`;
}
const CMDS=[["atk","攻擊","sword","bAct('普攻')"],["skl","技能","star","bt.menu='sk';bPanel()"],["itm","道具","potR","bt.menu='it';bPanel()"],["flee","逃跑","boot","bAct('逃跑')"]];
const cmdH=on=>`<div class="cmd">`+CMDS.map(([c,n,i,f])=>`<button class="${c}" ${on?"":"disabled"} onclick="${f}">${ico(i,32)}<span>${n}</span></button>`).join("")+`</div>`;
const skd2=k=>skd(k).split("，").slice(1).join("，");
function bPanel(){
  const b=bt,back=`<button class="bk" onclick="bt.menu=0;bPanel()">← 返回</button>`;
  let m;
  if(b.ph=="end")m=`<button class="bt2" style="width:100%;padding:12px;font-size:15px" onclick="bEnd()">離開戰場</button>`;
  else if(b.busy||!b.ready)m=cmdH(0)+`<div class="bh">${b.busy?"行動中…":"時間條集氣中…（敏捷越高越快）"}</div>`;
  else if(b.menu=="sk")m=`<div class="sub">`+(skl().map(k=>`<button ${me.mp<SK[k].c?"disabled":""} onclick="bAct('${k}')">${ico(skIcon(k),24)}<span><b>${k}</b>${SK[k].c?`　MP ${SK[k].c}`:""}<small>${skd2(k)}</small></span></button>`).join("")||`<span class="dim" style="grid-column:1/-1">還沒學會技能。回城找「技能導師」，用升級獲得的 SP 學習。</span>`)+back+`</div>`;
  else if(b.menu=="it")m=`<div class="sub">`+(Object.keys(ITEM).filter(k=>me.bag[k]&&ITEM[k][0]!="EP").map(k=>`<button onclick="bAct('@${k}')">${ico(itI(k),24)}<span><b>${k}</b> × ${me.bag[k]}<small>${EFX[ITEM[k][0]]} ${ITEM[k][1]}</small></span></button>`).join("")||`<span class="dim" style="grid-column:1/-1">沒有可用道具</span>`)+back+`</div>`;
  else m=cmdH(1)+`<div class="bh" style="color:#ffe27a">時間條已滿，輪到你了！</div>`;
  $("bPan").innerHTML=`<div class="bw"><div id="bLog">${b.log.slice(-30).join("<br>")}</div><div class="bm">${m}</div></div>`;$("bLog").scrollTop=1e9;
}
const blog=s=>{bt.log.push(s);bPanel()};
function bBoss(b){const e=$("bMonC");if(!e||!e.getContext)return;const x=e.getContext("2d");x.clearRect(0,0,e.width,e.height);x.save();x.scale(1.6,1.6);drawBoss(75,82,b.m.e,performance.now(),x,1);x.restore()}
function bSpr(b){const e=$("bMe");if(!e||!e.getContext)return;const x=e.getContext("2d"),t=performance.now();x.clearRect(0,0,e.width,e.height);x.fillStyle="rgba(0,0,0,.3)";x.beginPath();x.ellipse(44,114,30,6,0,0,7);x.fill();
  drawSpr(x,me.r,me.c,3,t<(b.lgT||0)?(t/80|0)%4:((t/450|0)%2?5:4),(SPR.OX+8)*4,(SPR.OY+24)*4,4)}
function lunge(id,dir){if(id=="bMe"&&bt)bt.lgT=performance.now()+260;const e=$(id);e.style.transform=`translateX(${dir*60}px)`;setTimeout(()=>e.style.transform="",180)}
function pop(id,s,col){const e=$(id),d=document.createElement("div");d.className="dmg";d.textContent=s;d.style.cssText=`left:${e.offsetLeft+e.offsetWidth/2-14}px;top:${e.offsetTop-12}px;color:${col}`;$("bSc").append(d);setTimeout(()=>d.remove(),900)}
function rollEn(){const[k,v0]=EN[Math.random()*EN.length|0],r=Math.random();return[k,+(v0*(r<.05?2.2:r<.3?1.5:1)).toFixed(3)]}
function bossHit(d){ // 把傷害寫進全服共用的 BOSS 血量（交易式，多人同時打不會互相覆蓋）
  const b=bt,mm=b.mm;b.dealt=(b.dealt||0)+d;
  txn(b.path,cur=>{const h=eff(mm,cur);if(h<=0)return;const nh=Math.max(0,h-d);return nh>0?{hp:nh,t:SV}:{hp:0,t:SV,kb:me.n}},s=>{if(s&&s.hp<=0&&s.kb==me.n)b.last=1});
}
const DV=.2,rv=()=>1-DV+Math.random()*DV*2; // 傷害隨機係數：每一擊在 ±20% 之間浮動（玩家與怪物都適用）
async function bAct(s){ // 玩家行動
  const b=bt;if(!b||b.ph!="run"||!b.ready||b.busy)return;
  b.busy=1;b.ready=0;b.pb=0;b.menu=0;bPanel();
  if(s=="逃跑"){if(Math.random()<.6){b.busy=0;blog("成功逃脫！");return bFinish("flee")}blog("逃跑失敗！")}
  else if(s[0]=="@"){const k=s.slice(1),[t,v]=ITEM[k];me.bag[k]--;if(!me.bag[k])delete me.bag[k];
    if(t=="HP")me.hp=Math.min(mhp(),me.hp+v);else me.mp=Math.min(mmp(),me.mp+v);
    blog(`${me.n} 使用${k}，${t}回復 ${v}`);pop("bMe","+"+v,t=="HP"?"#7dff9a":"#7db8ff")}
  else{
    const sk=SK[s],had=b.bf;me.mp-=sk.c;
    if(sk.m){
      lunge("bMe",1);
      const el=sk.e=="W"?Object.keys(BEAT).find(k=>BEAT[k]==b.m.e):sk.e=="R"?RACE[me.r].e:sk.e,mu=mult(el,b.m.e);
      let tot=0,crit=0;
      for(let i=0;i<(sk.n||1);i++){
        if(!sk.ah&&Math.random()>hitr(b.mm))continue;
        const cr=Math.random()<critR();crit+=cr;
        tot+=Math.max(1,Math.round((sk.t=="m"?matk():patk())*sk.m*rv()*mu*(1+gv("e"+el))*(had?1+had[0]:1)*(b.arm?.7:1)*(cr?1.6:1)));
      }
      if(!tot){blog(`${me.n} 使用${s}…但是 Miss 了！`);pop("bMon","Miss","#ccc")}
      else{b.mh-=tot;if(b.boss)bossHit(tot);blog(`${me.n} 使用${s}${sk.n>1?`（${sk.n}連擊）`:""}，造成 ${tot} ${sk.t=="m"?"魔法":"物理"}傷害${crit?"（暴擊！）":""}${mu>1?"（剋制！）":mu<1?"（被抵抗）":""}`);pop("bMon",tot,crit?"#ff9a3c":"#ffe27a");
        const dr=(sk.dr||0)+pv("dr")+gv("dr");if(dr){const h=Math.round(tot*dr);me.hp=Math.min(mhp(),me.hp+h);pop("bMe","+"+h,"#7dff9a")}}
    }else blog(`${me.n} 使用${s}`);
    if(sk.hl){const h=Math.round(mhp()*sk.hl*(1+pv("hl"))*(SUP.includes(me.c)?1.5:1));me.hp=Math.min(mhp(),me.hp+h);blog(`回復 ${h} HP`);pop("bMe","+"+h,"#7dff9a")}
    if(sk.mp)me.mp=Math.min(mmp(),me.mp+sk.mp);
    if(sk.sh){b.guard=sk.sh;blog("進入防禦狀態")}
    if(sk.bf){b.bf=[...sk.bf];blog(`攻擊力提升 ${pc(sk.bf[0])}%（${sk.bf[1]}次行動）`)}
    if(sk.ds){b.ds=[...sk.ds];blog(`敵方傷害降低 ${pc(sk.ds[0])}%（${sk.ds[1]}次）`)}
    if(sk.dl){b.mb=Math.max(0,b.mb-sk.dl);blog("敵方時間條被拖慢！")}
    if(sk.hs)b.pb=sk.hs;
    if(had&&b.bf===had&&--had[1]<=0)b.bf=0;
  }
  me.mp=Math.min(mmp(),me.mp+pv("rg"));if(pv("hr"))me.hp=Math.min(mhp(),me.hp+Math.round(mhp()*pv("hr")));
  if(b.arm)b.arm--;
  if(b.burn){b.burn--;const d=Math.max(2,Math.round(mhp()*.05));me.hp-=d;blog(`🔥 灼燒，受到 ${d} 傷害`);pop("bMe","-"+d,"#ff9a5c")}
  if(b.boss)b.mh=Math.min(b.mh,eff(b.mm,REC[b.path]));
  bUpd();await sl(650);if(bt!=b)return;
  b.busy=0;if(b.mh<=0)return bFinish("win");if(me.hp<=0)return bFinish("lose");bPanel();
}
function foeHit(b,f,tag){ // 怪物對玩家的一次攻擊；物理吃防禦與物減，魔法吃魔防(毅力)與魔減；回傳傷害（0=閃避）
  const raw=b.mm.atk*f*rv()*mult(b.m.e,RACE[me.r].e)*(1-Math.min(.6,pv(b.pi?"md":"df")))*(1-Math.min(.5,gv("r"+b.m.e)));
  let d=Math.max(1,Math.round(Math.max(raw*.35,raw-(b.pi?mdef():def())))); // 防禦最多擋掉 65%（升級點數多了，不能讓人堆到完全免傷）
  const g=b.guard,w=b.ds;if(g){d=Math.max(1,Math.round(d*g));b.guard=0}
  if(w){d=Math.max(1,Math.round(d*(1-w[0])));if(--w[1]<=0)b.ds=0}
  if(Math.random()<evaR()){blog(`${dn(b.mm)} ${tag}，但你閃開了！`);pop("bMe","閃避","#ccc");return 0}
  me.hp-=d;blog(`${dn(b.mm)} ${tag}，你受到 ${d} 傷害${g?"（防禦減傷）":""}`);pop("bMe","-"+d,"#ff6b6b");return d;
}
async function bossAct(b){ // BOSS 行動：依共用血量分三階段，二階段起會施放招牌技
  const mm=b.mm,e=b.m.e,r=b.mh/mm.mhp,ph=r>.6?1:r>.3?2:3,n=b.n++;
  if(ph>(b.phase||1))blog(ph==2?`⚠ ${mm.nm} 被激怒了！開始使出招牌技！`:`⚠ ${mm.nm} 進入狂暴狀態，時間條變快了！`);
  b.phase=ph;lunge("bMon",-1);
  const heavy=n%4==3,sig=ph>=2&&n%3==2;
  if(sig&&e=="水"){foeHit(b,.9,"發動「水牢」");b.pb=0;b.slow=6;blog("🌀 你被水牢困住：時間條歸零並減速！")}
  else if(sig&&e=="火"){foeHit(b,1.2,"噴出「灼燒烈焰」");b.burn=3;blog("🔥 你被點燃了！接下來 3 次行動都會受到灼燒")}
  else if(sig&&e=="地"){foeHit(b,1.3,"發動「震地」");b.arm=3;blog("🪨 岩脊的皮膚硬化了！你的攻擊威力降低（3 次行動）")}
  else if(sig&&e=="風"){for(let i=0;i<3;i++){foeHit(b,.7,`颶風斬 第${i+1}擊`);bUpd();await sl(260)}}
  else if(heavy)foeHit(b,1.9,"使出全力一擊");
  else foeHit(b,1,b.pi?"施放魔法":"攻擊");
}
async function mAct(b){
  b.busy=1;b.mb=0;
  if(b.boss)await bossAct(b);
  else{const heavy=PAT[b.pi][b.n++%5];lunge("bMon",-1);foeHit(b,heavy?1.8:1,heavy?"發動強攻":b.pi?"施放魔法":"攻擊")}
  bUpd();await sl(650);if(bt!=b)return;
  b.busy=0;if(me.hp<=0)return bFinish("lose");
  if(b.boss){b.mh=Math.min(b.mh,eff(b.mm,REC[b.path]));if(b.mh<=0)return bFinish("win")}
  bPanel();
}
function bossLoot(b){
  const mm=b.mm,e=b.m.e,B=BD[e],part=(b.dealt||0)/mm.mhp;
  if(part<.03&&!b.last){blog(`${mm.nm} 倒下了！但你的貢獻不足 3%，沒有獲得報酬。下次多出點力吧！`);return}
  const lv0=me.lv;gain(mm.exp);blog(`🏆 討伐成功！獲得經驗值 ${mm.exp}`);lvLog(lv0);
  const g=Math.round(mm.exp*(1.5+part));me.g+=g;blog(`獲得 ${g} 金幣`);
  loot(B[0],1);
  if(Math.random()<.75){const n=1+(Math.random()<.35?1:0);loot(B[1],n)}
  const sn=1+(Math.random()<.5?1:0);loot(SP[e],sn);
  for(const[mt]of b.m.mat){const n=2+(Math.random()*3|0);loot(mt,n)}
  if(Math.random()<.15+(b.last?.2:0)+part*.3){const s=SLOTS[Math.random()*SLOTS.length|0][0],it={s,e,t:4,v:Math.random()*VR[s].length|0,en:[rollEn()]};if(addGear(it,1)){blog(`✨ 寶物！獲得 ${gn(it)}`);announce(`${me.n} 從 ${mm.nm} 身上獲得了 ${gn(it)}！`)}else blog(fullMsg(gn(it)))}
  me.bk[e]=(me.bk[e]||0)+1;me.q.k++;dcAdd("k",e,3);addMerit(25);
  if(b.last)announce(`${me.n} 給了 ${mm.nm} 致命一擊！`);
}
function bFinish(r){
  const b=bt,mm=b.mm;clearInterval(b.iv);b.ph="end";b.res=r;b.busy=0;
  if(r=="win"){
    if(b.boss)bossLoot(b);
    else{
      const lv0=me.lv,e=b.m.e;gain(mm.exp);blog(`🏆 勝利！獲得經驗值 ${mm.exp}`);lvLog(lv0);
      if(mm.rare||Math.random()<.6+dpb()){const mt=b.m.mat[Math.random()*2|0],n=1+(Math.random()<.4?1:0);loot(mt[0],n)}
      if(mm.rare||Math.random()<.3+(mm.lv>=5?.25:0)+dpb()){const dm=DROP[e][b.pi],n=mm.rare&&Math.random()<.5?2:1;loot(dm,n,"獲得魔物素材 ")}
      if(mm.rare&&Math.random()<.5+dpb())loot(SP[e],1,"✨ 獲得稀有素材 ");
      const gd0=Math.round(mm.exp*(.8+Math.random()*.6));me.g+=gd0;blog(`獲得 ${gd0} 金幣`);
      me.q.k++;dcAdd("k",e);if(mm.rare)me.q.r++;
      txn(b.path,()=>({hp:0,t:SV}),()=>{}); // 怪物對所有玩家死亡，15秒後重生
    }
  }else{
    if(r=="lose"){me.hp=0;blog("💀 HP 歸零，你倒下了…")}
    if(!b.boss)txn(b.path,cur=>cur&&cur.lk==uid?{hp:mm.mhp,t:SV}:undefined,()=>{}); // 解除鎖定
  }
  bUpd();bPanel();save();
}
function bEnd(){const b=bt;clearInterval(b.iv);$("uBattle").style.display="none";bt=null;grace=b.res=="win"?1:3;push(true);if(b.res=="lose")die()}
