"use strict";
/* ===== ui.js：介面：共用面板元件、各選單（背包／角色／手札／商人／鍛造／賦魔／轉職／技能）、HUD ===== */
/* ===== 介面共用元件：標題列＋分頁＋卡片列（所有選單共用） ===== */
const PT={bag:"eq",at:"at",shop:"buy",skl:"gen"},TC=["","#d7dde8","#7fe08a","#5fb4ff","#ffb347"],SLI={w:"sword",h:"helm",a:"armor",b:"boot",r:"ring"},SLN=Object.fromEntries(SLOTS);
const pnl=(ti,ic,tb,body,rt="")=>`<div class="ph">${ico(ic,22)}<b>${ti}</b>${rt}<span class="px" onclick="closeP()" title="關閉（Esc）">✕</span></div>${tb}<div class="pb">${body}</div>`;
const tbs=(k,a)=>`<div class="tbs">`+a.map(([v,n])=>`<button class="${PT[k]==v?"on":""}" onclick="PT.${k}='${v}';showPanel()">${n}</button>`).join("")+`</div>`;
const sec=t=>`<div class="sec">${t}</div>`,chip=(a,b,c="")=>`<span class="chip ${c}">${a} <b>${b}</b></span>`,pgb=f=>`<div class="pg"><i style="width:${Math.max(0,Math.min(1,f))*100}%"></i></div>`,none=t=>`<div class="none">${t}</div>`;
const card=(ic,main,sub,act,cl="")=>`<div class="cd ${cl}">${ic?ico(ic,28):""}<div class="m">${main}${sub?`<small>${sub}</small>`:""}</div>${act||""}</div>`;
const gname=it=>`<b style="color:${TC[it.t]}">${gn(it)}</b>`,goldT=()=>`<span class="gd">${ico("coin",16)} ${me.g}</span>`,EFX={HP:"回復 HP",MP:"回復 MP",EP:"回復精力 EP"};
const src=k=>{for(const m of MAPS.slice(1))if(m.mat.some(x=>x[0]==k))return `${m.n}採集`;for(const e of EL4){if(DROP[e].includes(k))return `${e}屬性魔物掉落`;if(SP[e]==k)return `${e}屬性稀有怪掉落`;if(BD[e].includes(k))return `${e}屬性 BOSS 掉落`}return ""};
const SIMG={},sprI=(r,c,h=44)=>{const k=r+c;if(!SIMG[k])SIMG[k]=spr(r,c,0,4).toDataURL();return `<img class="ic" src="${SIMG[k]}" height="${h}" alt="">`};
const stats=()=>`<div class="chips">${chip("HP",mhp())}${chip("MP",mmp())}${chip("物攻",patk()|0)}${chip("魔攻",matk()|0)}${chip("物防",def())}${chip("魔防",mdef())}</div>`;

/* ----- 背包 ----- */
function bagP(){
  let b;
  if(PT.bag=="eq")b=stats()+sec("裝備中")+SLOTS.map(([s,n])=>{const it=me.eq[s];return it?card(SLI[s],`<span class="dim">${n}</span>　${gname(it)}`,gd(it),`<button onclick="unequip('${s}')">卸下</button>`,"t"+it.t):card(SLI[s],`<span class="dim">${n}</span>　未裝備`,"","","off")}).join("")
    +sec(`裝備庫（${me.gear.length}）`)+(me.gear.map((it,i)=>card(SLI[it.s],`<span class="dim">${SLN[it.s]}</span>　${gname(it)}`,gd(it),`<button class="bt2" onclick="equip(${i})">裝備</button>`,"t"+it.t)).join("")||none("沒有多餘的裝備，蒐集素材去找鍛造師打造吧"));
  else{const ks=Object.keys(me.bag),us=ks.filter(k=>ITEM[k]),ms=ks.filter(k=>!ITEM[k]);
    b=sec("消耗品")+(us.map(k=>card(itI(k),`<b>${k}</b>　× ${me.bag[k]}`,`${EFX[ITEM[k][0]]} ${ITEM[k][1]}`,`<button class="bt2" onclick="useIt('${k}')">使用</button>`)).join("")||none("沒有消耗品"))
     +sec("素材")+(ms.map(k=>card(itI(k),`<b>${k}</b>　× ${me.bag[k]}`,src(k))).join("")||none("沒有素材，去野外採集或打怪吧"))}
  return pnl("背包","bag",tbs("bag",[["eq","裝備"],["it",`道具（${Object.keys(me.bag).length}）`]]),b,goldT());
}
/* ----- 角色：屬性／技能 ----- */
function attrH(){
  let b=`<div class="lvb"><b style="font-size:16px">Lv ${me.lv}</b>　${me.r}・${me.c}${me.ti?`　<span style="color:#ffd76a">「${me.ti}」</span>`:""}${pgb(me.xp/need())}<small class="dim">經驗值 ${me.xp} / ${need()}</small></div>`;
  if(PT.at=="at")b+=stats()+`<div class="chips" style="margin-top:5px">${chip("命中率（對同級）",pc(hitr({lv:me.lv}))+"%")}${chip("時間條速度",atbr().toFixed(2)+"/秒")}</div>`+sec(`屬性（1 AP = +1　每升一級 +${LVAP} AP）`)
    +ATN.map(([k,n,d])=>card(null,`<b>${n}</b><span class="val">${me.at[k]}</span>`,d,`<span class="bs"><button class="${me.ap?"bt2":""}" ${me.ap<1?"disabled":""} onclick="upAt('${k}')">+1</button><button ${me.ap<5?"disabled":""} onclick="upAt('${k}',5)">+5</button></span>`)).join("");
  else b+=sec("主動技能")+(skl().map(k=>card(skIcon(k),`<b>${k}</b><span class="tag a">主動</span>`,skd(k),"","learned")).join("")||none("還沒有學會任何技能"))
    +sec("被動技能")+(me.ps.map(c=>card("buff",`<b>${CS[c][2]}</b><span class="tag p">被動</span><span class="tag">${c}</span>`,psd(CS[c][3]),"","learned")).join("")||none("還沒有學會任何被動"))
    +`<div class="tip">${me.sp?`你有 ${me.sp} 點 SP 可以使用，`:""}到城中央最上方的「技能導師」學習技能。</div>`;
  return pnl("角色","star",tbs("at",[["at","屬性"],["sk","技能"]]),b,`<span class="gd ${me.ap?"hot":""}">AP ${me.ap}</span><span class="gd ${me.sp?"hot":""}">SP ${me.sp}</span>`);
}
/* ----- 手札 ----- */
function qsH(){
  const row=q=>{const done=me.qd[q.id],v=Math.min(q.t,q.f());return `<div class="cd ${done?"off":""}"><div class="m"><b>${done?"✔ ":""}${q.n}</b><small>${q.d}</small>${done?"":pgb(v/q.t)+`<small>${v}/${q.t}　獎勵 ${rwT(q.rw)}${q.ti?`・稱號「${q.ti}」`:""}</small>`}</div></div>`};
  const tl=me.tl.length?`<div class="chips">`+me.tl.map(t=>`<button class="chip ${me.ti==t?"hot":""}" ${me.ti==t?"disabled":""} onclick="setTi('${t}')">${t}</button>`).join("")+(me.ti?`<button class="chip" onclick="setTi('')">不戴</button>`:"")+`</div>`:none("還沒有稱號");
  const todo=QS.filter(q=>!me.qd[q.id]),fin=QS.filter(q=>me.qd[q.id]);
  return pnl("冒險手札","scroll","",`<div class="tip">${hint()}</div>`+sec("稱號（顯示在名字上方）")+tl+sec(`進行中（${todo.length}）`)+(todo.map(row).join("")||none("全部完成了！"))+(fin.length?sec(`已完成（${fin.length}）`)+fin.map(row).join(""):""));
}
/* ----- 道具商人 ----- */
function shopH(){
  let b;
  if(PT.shop=="buy")b=SHOP.map(([k,p])=>card(itI(k),`<b>${k}</b>　<small style="display:inline" class="dim">持有 ${me.bag[k]||0}</small>`,`${EFX[ITEM[k][0]]} ${ITEM[k][1]}`,`<button class="bt2" ${me.g<p?"disabled":""} onclick="buy('${k}',${p})">${p} G</button>`)).join("");
  else if(PT.shop=="mat")b=`<div class="tip">一般素材 3G・魔物素材 10G・精魄 40G・BOSS 素材 120G（單價）</div>`+(Object.entries(me.bag).map(([k,v])=>card(itI(k),`<b>${k}</b>　× ${v}`,`單價 ${sp(k)} G`,`<span class="bs"><button onclick="sell('${k}')">賣 1</button>${v>1?`<button onclick="sellAll('${k}')">全賣 ${sp(k)*v}G</button>`:""}</span>`)).join("")||none("沒有可以賣的東西"));
  else b=me.gear.map((it,i)=>card(SLI[it.s],gname(it),gd(it),`<button onclick="sellG(${i})">賣 ${gp(it)} G</button>`,"t"+it.t)).join("")||none("沒有多餘的裝備（身上穿的不會被賣掉）");
  return pnl("道具商人","coin",tbs("shop",[["buy","購買"],["mat","賣素材"],["gear","賣裝備"]]),b,goldT());
}
/* ----- 鍛造師 ----- */
function forgeH(){
  const rc=rcp(fg.e,fg.t,fg.s),lk=fg.t>3&&!me.bk[fg.e],ok=!lk&&me.ep>=5&&Object.entries(rc).every(([k,v])=>has(k,v)),it={s:fg.s,e:fg.e,t:fg.t,en:[]};
  const sel=(a,key)=>`<div class="seg">`+a.map(([v,n])=>`<button class="${fg[key]==v?"on":""}" onclick="fg.${key}=${typeof v=="number"?v:`'${v}'`};showPanel()">${n}</button>`).join("")+`</div>`;
  const b=sec("部位")+sel(SLOTS,"s")+sec("系列")+sel(EL4.map(x=>[x,x]),"e")+sec("品階")+sel([[1,"粗製"],[2,"精良"],[3,"傑作"],[4,"傳說"]],"t")
    +sec("成品")+card(SLI[it.s],gname(it),gd(it),"","t"+it.t)
    +sec("所需材料")+`<div class="chips">`+Object.entries(rc).map(([k,v])=>`<span class="chip ${has(k,v)?"ok":"no"}">${ico(itI(k),16)} ${k} <b>${me.bag[k]||0}/${v}</b></span>`).join("")+`</div>`
    +(lk?`<div class="warn">需要先討伐 ${BOSS[fg.e].n}，才能鍛造傳說裝備。</div>`:"")
    +`<button class="bt2 big" ${ok?"":"disabled"} onclick="forge()">${me.ep<5?"精力不足（EP 5 以上才能鍛造）":"鍛造（-10 EP）"}</button>`;
  return pnl("鍛造師","sword","",b,`<span class="gd">EP ${Math.floor(me.ep)}</span>`);
}
/* ----- 賦魔師 ----- */
function enchH(){
  const rows=allG().map((it,i)=>{const c=ecost(it),ok=me.g>=c.g&&has(c.d,c.n),btn=(j,t)=>`<button class="${j<0?"bt2":""}" ${ok?"":"disabled"} onclick="ench(${i},${j})">${t}</button>`;
    return `<div class="cd t${it.t}" style="display:block"><div class="rw">${ico(SLI[it.s],26)}<div class="m">${gname(it)}${me.eq[it.s]===it?`<span class="tag">裝備中</span>`:""}<small>${gd(it)}</small></div></div>`
      +it.en.map(([k,v],j)=>`<div class="rw en"><span>✦ ${fs(k,v)}</span>${btn(j,"重鑄")}</div>`).join("")
      +(it.en.length<it.t?`<div class="rw en"><span class="dim">✦ 空位（已賦魔 ${it.en.length}/${it.t}）</span>${btn(-1,"賦魔")}</div>`:"")
      +`<small style="margin-top:4px">每次 ${c.g} G ＋ ${c.d} × ${c.n}（持有 ${me.bag[c.d]||0}）</small></div>`}).join("");
  return pnl("賦魔師","star","",`<div class="tip">隨機賦予能力；有空位時新增，滿了可以重鑄其中一條。</div>`+(rows||none("沒有裝備可以賦魔")),goldT());
}
/* ----- 轉職導師 ----- */
function clsH(){
  const row=k=>{const a=ADV[k],ok=reqOk(k),cur=k==me.c,had=me.cl.includes(k);
    const rq=a?`Lv${a.lv}・曾為 ${a.from.join("＋")}${Object.entries(a.at).map(([x,v])=>"・"+ATN.find(t=>t[0]==x)[1]+" "+v).join("")}`:"需要 Lv5";
    return `<div class="cd ${ok||cur?"":"off"}">${sprI(me.r,k)}<div class="m"><b>${k}</b>${cur?`<span class="tag">目前</span>`:had?`<span class="tag">學過</span>`:""}<small>主動【${CS[k][0]}】　被動【${CS[k][2]}】</small>${ok||cur?"":`<small style="color:#ffb0a0">🔒 ${rq}</small>`}</div><button class="${ok&&!cur?"bt2":""}" ${cur||!ok?"disabled":""} onclick="chg('${k}')">轉職</button></div>`};
  return pnl("轉職導師","star","",`<div class="tip">轉職後，已學會的技能與被動都會保留。新職業的技能要到「技能導師」用 SP 學習。</div>`+sec("基本職業")+Object.keys(CLS).filter(k=>!ADV[k]).map(row).join("")+sec("高階職業")+Object.keys(ADV).map(row).join(""));
}
/* ----- 技能導師：主動、被動技能都在這裡用 SP 學習 ----- */
const skCard=k=>{const cc=clsOf(k),lock=cc&&!me.cl.includes(cc),c=spc(skCost(k)),ln=me.sk.includes(k);
  return card(skIcon(k),`<b>${k}</b><span class="tag a">主動</span>${cc?`<span class="tag">${cc}</span>`:""}`,skd(k),ln?`<span class="ok">✔ 已學</span>`:`<button class="bt2" ${lock||me.sp<c?"disabled":""} onclick="learnSk('${k}')">${c} SP</button>`,ln?"learned":lock?"off":"")};
const psCard=cc=>{const c=spc(CSP[cc].p),ln=me.ps.includes(cc),lock=!me.cl.includes(cc);
  return card("buff",`<b>${CS[cc][2]}</b><span class="tag p">被動</span><span class="tag">${cc}</span>`,psd(CS[cc][3]),ln?`<span class="ok">✔ 已學</span>`:`<button class="bt2" ${lock||me.sp<c?"disabled":""} onclick="learnPs('${cc}')">${c} SP</button>`,ln?"learned":lock?"off":"")};
function sklH(){
  let b;
  if(PT.skl=="gen")b=`<div class="tip">主動與被動技能都要在這裡用 SP 學習。每升一級獲得 ${LVSP} SP；悟性越高，SP 消耗越少。</div>`+sec("一般技能")+Object.keys(SKC).map(skCard).join("");
  else{const mine=[me.c,...me.cl.filter(c=>c!=me.c)],other=Object.keys(CS).filter(c=>!me.cl.includes(c));
    b=mine.map(c=>sec(c==me.c?`${c}（目前職業）`:c)+skCard(CS[c][0])+psCard(c)).join("")
      +(other.length?sec("尚未轉職的職業（轉職後才能學）")+`<div class="dim" style="font-size:12px;line-height:1.75">`+other.map(c=>`${c}：${CS[c][0]} ${spc(CSP[c].a)}SP・${CS[c][2]} ${spc(CSP[c].p)}SP`).join("<br>")+`</div>`:"")}
  return pnl("技能導師","book",tbs("skl",[["gen","一般技能"],["cls","職業技能"]]),b,`<span class="gd ${me.sp?"hot":""}">SP ${me.sp}</span>`);
}

/* ===== HUD ===== */
let lastBd="";
function hud(){
  $("uTitle").textContent=me.n;$("uLv").textContent="Lv "+me.lv;$("uSub").textContent=`${me.r}・${me.c}${me.ti?`　「${me.ti}」`:""}`;
  $("uHp").style.width=Math.max(0,me.hp/mhp()*100)+"%";$("uHpT").textContent=`${Math.max(0,Math.ceil(me.hp))}/${mhp()}`;
  $("uMp").style.width=Math.max(0,me.mp/mmp()*100)+"%";$("uMpT").textContent=`${Math.floor(me.mp)}/${mmp()}`;
  $("uXp").style.width=me.xp/need()*100+"%";$("uXpT").textContent=`${me.xp}/${need()}`;
  const bd=`<span class="chip">${ico("coin",14)} <b>${me.g}</b></span><span class="chip">EP <b>${Math.floor(me.ep)}</b></span>`
    +(me.ap?`<span class="chip hot" onclick="openP('at','at')" title="點一下分配屬性">AP <b>${me.ap}</b></span>`:"")
    +(me.sp?`<span class="chip hot" onclick="say('到城中央最上方的「技能導師」學習技能')" title="找技能導師學技能">SP <b>${me.sp}</b></span>`:"");
  if(bd!=lastBd){lastBd=bd;$("uBd").innerHTML=bd}
  $("uMap").textContent=`${MAPS[me.m].n}　${db&&online?"線上 "+(Object.values(OTH).filter(alive).length+1)+" 人":"單機"}　${syncTxt()}`;
  let bl="";if(me.m){const ms=MAPS[me.m].mons,i=ms.length-1,mm=ms[i],r=REC[`mon/${me.m}/${i}`],h=eff(mm,r);
    if(h<=0)bl=`☠ BOSS ${mm.nm} 已被擊敗，${Math.max(0,Math.ceil((BRESP-(now()-(r?r.t:0)))/1000/60))} 分鐘後重生`;
    else{const n=Object.values(OTH).filter(o=>o.m==me.m&&o.f==2&&alive(o)).length;bl=`⚔ BOSS ${mm.nm} HP ${Math.ceil(h/mm.mhp*100)}%${n?`（${n} 人討伐中）`:""}`}}
  $("uBoss").textContent=bl;
}

/* ===== 面板開關 ===== */
let pk=null,lastPk="";
const PANELS={bag:bagP,at:attrH,qs:qsH,shop:shopH,forge:forgeH,ench:enchH,cls:clsH,skl:sklH};
function showPanel(k){
  if(k!==undefined)pk=pk==k?null:k;
  const p=$("uPanel");if(!pk){p.style.display="none";lastPk="";return}
  const old=p.querySelector(".pb"),key=pk+"/"+(PT[pk]||""),sc=old&&lastPk==key?old.scrollTop:0;
  p.style.display="flex";p.innerHTML=PANELS[pk]();lastPk=key;
  const nb=p.querySelector(".pb");if(nb)nb.scrollTop=sc;
}
const closeP=()=>{pk=null;showPanel()},openP=(k,t)=>{if(t)PT[k]=t;pk=k;showPanel()};
$("uBtns").innerHTML=[["bag","bag","背包","B"],["at","star","角色","C"],["qs","scroll","手札","Q"]].map(([k,i,n,h])=>`<button onclick="showPanel('${k}')" title="${n}（${h}）">${ico(i,20)}<span>${n}</span><kbd>${h}</kbd></button>`).join("")+`<button onclick="logout()" title="存檔並登出">登出</button>`;
function chg(k){
  if(!npcAt("cls"))return say("請到轉職導師身邊轉職");
  if(!reqOk(k))return say("尚未達成轉職條件");
  me.c=k;const nw=!me.cl.includes(k);if(nw)me.cl.push(k);me.hp=Math.min(me.hp,mhp());save();showPanel();push(true);say(nw?`轉職 ${k}！到技能導師可以學習【${CS[k][0]}】與被動【${CS[k][2]}】`:`已轉職為 ${k}`);
}
