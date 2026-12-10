"use strict";
/* ===== ui-world.js：世界相關選單：世界地圖、公共浴場、自宅、工作公告、傳送師、地產商、政廳（聖城／國家）；載入後登記進 PANELS ===== */
/* ----- 世界地圖（M）：藍點＝聖城、閃爍紅點＝目前位置、閃爍房屋＝自宅、☠＝BOSS 巢穴、彩色格＝玩家國家 ----- */
let wmMode=null,wmSet=new Set(),wmSel=null,wmName="";            // wmMode：null／"found"（選建國領地）／"expand"（選擴張的格）
const ZC={水:"#47958e",火:"#a8704a",地:"#948556",風:"#68a45a"},natCol=id=>`hsl(${hsh(id)%360},58%,42%)`;
const wmClick=i=>{if(wmMode=="found"){if(i!=me.m){wmSet.has(i)?wmSet.delete(i):wmSet.add(i)}}else if(wmMode=="expand")return expandNation(i);else wmSel=i;showPanel()};
const wmStart=m=>{wmMode=m;wmSet=new Set([me.m]);showPanel()},wmStop=()=>{wmMode=null;wmSet=new Set();showPanel()};
const wmPos=()=>{const[gx,gy]=gpos();return `目前座標 <b>X ${gx}　Y ${gy}</b>（區塊 ${cxo(me.m)},${cyo(me.m)}）　${cName(me.m)}${onBoat?" ⛵":""}`};
const gpos=()=>[cxo(me.m)*W+(me.x/TS|0),cyo(me.m)*H+(me.y/TS|0)];
let wmM=-1; // 地圖面板上次畫的「目前所在格」；走到別格就要更新紅點
function wmH(){
  wmM=me.m;const sel=wmSel==null?me.m:wmSel,cells=[];
  for(let y=0;y<WGH;y++)for(let x=0;x<WGW;x++){
    const i=cid(x,y),f=cellInfo(i);let bg=f.k=="sea"?"#2b6fb4":f.nid?natCol(f.nid):ZC[f.z]||"#444",inn="";
    const riv=RIVERS.includes(x)&&f.k!="sea"&&f.k!="city"?"background-image:linear-gradient(90deg,transparent 38%,#4aa3ff 38%,#4aa3ff 62%,transparent 62%);":"";
    if(f.k=="city")inn+=`<i class="wmc"></i>`;
    if(f.k=="boss")inn+=`<span class="wmb">☠</span>`;
    if(f.k=="cap")inn+=`<span class="wmb">⚑</span>`;
    if(me.home&&me.home.c==i)inn+=`<span class="wmh">${ico("home",15)}</span>`;
    if(me.m==i)inn+=`<i class="wmme"></i>`;
    cells.push(`<div id="wc${i}" class="wc${sel==i?" sel":""}${wmSet.has(i)?" pick":""}" style="background-color:${bg};${riv}" title="(${x},${y}) ${f.n}" onclick="wmClick(${i})">${inn}</div>`);
  }
  const f=cellInfo(sel),n=f.nid?NAT[f.nid]:null,[gx,gy]=gpos();
  let d=`<div class="cd"><div class="m"><b>${f.n}</b>${f.z?`<span class="tag" style="background:${EL[f.z]}55">${f.z}屬性</span>`:""}<small>區塊 (${cxo(sel)},${cyo(sel)})　${sel==me.m?"你在這裡":`距離你 ${cdis(sel,me.m)} 格`}${f.lv?`　建議 Lv${f.lv}～${f.lv+2}`:""}</small>`
    +(f.k=="city"?`<small>系統城（1 格）：所有 NPC 都在城裡，不屬於任何玩家。</small>`:"")
    +(n?`<small>君主 ${n.on}　國家 Lv${natLv(n)}　領土 ${ncells(n).length} 格　國庫 ${n.tr||0} G</small>`:"")
    +(f.k=="boss"?`<small>區域 BOSS 的巢穴，血量全服共用。</small>`:"")+(f.k=="sea"?`<small>海洋：走進去就會變成小船，沒有魔物。</small>`:"")
    +(me.home&&me.home.c==sel?`<small>★ 這裡有你的自宅（Lv${me.home.l}）</small>`:"")+`</div></div>`;
  let act="";
  if(wmMode=="found"){
    const bad=foundCheck(wmSet),ok=!bad&&me.g>=NFOUND.g&&me.ep>=Math.max(5,NFOUND.ep)&&!!db&&MODE!="local";
    act=sec("建立國家")+`<div class="tip">目前所在的格是<b>首都</b>。點選與它相連的野外格加入領地（再點一次取消），至少 ${NMIN} 格、最多 ${NMAX} 格。<br>費用：${NFOUND.g} G ＋ ${NFOUND.ep} EP。首都會自動擁有所有 NPC 與建築。</div>`
      +`<input id="wmName" maxlength="8" placeholder="國名（2～8 字）" value="${wmName.replace(/"/g,"")}" oninput="wmName=this.value" style="width:100%;margin:6px 0">`
      +`<div class="chips">${chip("已選",wmSet.size+" 格",wmSet.size>=NMIN?"ok":"no")}${chip("金幣",`${me.g}/${NFOUND.g}`,me.g>=NFOUND.g?"ok":"no")}${chip("EP",`${Math.floor(me.ep)}/${NFOUND.ep}`,me.ep>=NFOUND.ep?"ok":"no")}</div>`
      +(bad?`<div class="warn">${bad}</div>`:"")+`<div style="display:flex;gap:6px;margin-top:8px"><button class="bt2" style="flex:1" ${ok?"":"disabled"} onclick="foundNation(wmName,wmSet)">建立國家</button><button onclick="wmStop()">取消</button></div>`;
  }else if(wmMode=="expand")act=sec("擴張領地")+`<div class="tip">點選與你的國家相鄰的野外格（費用 ${NEXP.g} G 國庫＋${NEXP.ep} EP）。</div><button onclick="wmStop()">取消</button>`;
  else{
    const k=SC().kind,can=k=="wild"&&!CNID[me.m]&&!myNat();
    act=`<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${can?`<button class="bt2" onclick="wmStart('found')">在這裡建國</button>`:""}${sel!=me.m?`<button onclick="wmSel=null;showPanel()">回到我的位置</button>`:""}</div>`
      +(!myNat()&&!can?`<div class="dim" style="margin-top:6px;font-size:12px">想建國：走到未被佔領的野外格（非聖城、海洋、BOSS 巢穴），再打開地圖。</div>`:"");
  }
  const key=`<div class="dim" style="font-size:11.5px;line-height:1.7;margin-top:8px"><i class="wmc" style="display:inline-block;vertical-align:middle"></i> 聖城　<i class="wmme" style="display:inline-block;vertical-align:middle"></i> 你　${ico("home",13)} 自宅　☠ BOSS　⚑ 國家首都　<span style="color:#4aa3ff">▮</span> 河流</div>`;
  return pnl("世界地圖","map","",`<div class="tip" id="wmpos">${wmPos()}</div><div class="wmg" style="margin-top:8px">${cells.join("")}</div>${key}`+d+act,`<span class="gd">${cName(me.m)}</span>`);
}

/* ----- 公共浴場 ----- */
function bathH(){
  const left=bathLeft(BATH_PUB),r=left<=0;
  return pnl("公共浴場","bath","",`<div class="tip">EP 只能靠洗澡恢復到上限。公共浴場每 24 小時（現實時間）可以洗 1 次；有自宅可以縮短間隔（最短 6 小時）。洗完 EP、HP、MP 都會補滿。</div>`
    +card("bath",`<b>EP ${Math.floor(me.ep)} / ${MEP}</b>`,r?"現在可以洗澡":`下次可洗澡：<span id="bcd" data-t="${me.bt||0}" data-h="${BATH_PUB}">${hms(left)}</span>後`,`<button class="bt2" ${r?"":"disabled"} onclick="takeBath('pub')">洗澡</button>`)
    +(me.home?`<div class="dim" style="font-size:12.5px;margin-top:6px">你的自宅（${cName(me.home.c)}，Lv${me.home.l}）洗澡間隔是 ${homeHrs()} 小時；洗澡時間是共用的，在哪裡洗都會重新計時。</div>`:`<div class="dim" style="font-size:12.5px;margin-top:6px">還沒有自宅？到地產商購買，之後洗澡間隔會縮短。</div>`),`<span class="gd">EP ${Math.floor(me.ep)}</span>`);
}
/* ----- 自宅 ----- */
function hmH(){
  const h=me.home,hr=homeHrs(),left=bathLeft(hr),r=left<=0,up=h.l<HM_MAX?hmUpCost(h.l):null;
  return pnl("自宅","home","",`<div class="tip">${cName(h.c)}　自宅 Lv${h.l}／${HM_MAX}。等級越高，洗澡間隔越短：Lv1 21 小時 … Lv6 6 小時。</div>`
    +card("bath",`<b>自宅浴室</b>　<small style="display:inline" class="dim">間隔 ${hr} 小時</small>`,r?"現在可以洗澡":`下次可洗澡：<span id="bcd" data-t="${me.bt||0}" data-h="${hr}">${hms(left)}</span>後`,`<button class="bt2" ${r?"":"disabled"} onclick="takeBath('hm')">洗澡</button>`)
    +card("star","<b>休息</b>","免費回復 HP／MP（不會恢復 EP）",`<button onclick="restHome()">睡一覺</button>`)
    +(up?card("home",`<b>擴建自宅 → Lv${h.l+1}</b>`,`洗澡間隔 ${Math.max(6,BATH_PUB-3*(h.l+1))} 小時　費用 ${up.g} G＋${up.ep} EP`,`<button class="bt2" ${me.g<up.g||me.ep<Math.max(5,up.ep)?"disabled":""} onclick="upHome()">升級</button>`):`<div class="none">自宅已經是最高等級</div>`),goldT()+`<span class="gd">EP ${Math.floor(me.ep)}</span>`);
}
/* ----- 工作公告（工頭）：每座城市每天內容不同 ----- */
function jobsH(){
  const bd=boardOf(me.m),ev=bd.ev,apt=aptTags();
  return pnl("工作公告","scroll","",`<div class="tip">今日活動【${ev.n}】${ev.d}　每份工作一天最多做 2 次，需要 EP（EP 靠洗澡恢復）。你的職業適合：${apt.map(t=>JTAG[t]).join("、")}（薪水 +25%）</div>`
    +bd.jobs.map(j=>{const w=jobWage(j,ev),dn=jobDone(me.m,j.id),lock=dn>=2||me.ep<Math.max(5,j.ep);
      return card("coin",`<b>${j.n}</b><span class="tag${apt.includes(j.t)?" p":""}">${JTAG[j.t]}</span>${ev.tag==j.t?`<span class="tag a">${ev.n}</span>`:""}`,`${j.d}　EP −${j.ep}　今日 ${dn}/2`,`<button class="bt2" ${lock?"disabled":""} onclick="doJob('${j.id}')">${w} G</button>`,dn>=2?"off":"")}).join("")
    +(nt()?`<div class="dim" style="font-size:12px;margin-top:6px">在 ${nt().n} 工作時，國家會抽 40% 的稅（另外補貼，不會從你的薪水扣）。工作所 Lv${bLv("jobs")}：薪水 +${5*(bLv("jobs")-1)}%。</div>`:""),goldT()+`<span class="gd">EP ${Math.floor(me.ep)}</span>`);
}
/* ----- 傳送師 ----- */
function teleH(){
  const h=me.home,c=teleCost();
  return pnl("傳送師","orb","",`<div class="tip">這個世界沒有主動回城的技能。想回自宅，就從附近的城市搭傳送陣；費用依距離計算。</div>`
    +(h?card("home",`<b>傳送回家</b>`,`${cName(h.c)}　距離 ${cdis(me.m,h.c)} 格　費用 ${c} G`,`<button class="bt2" ${me.m==h.c||me.g<c?"disabled":""} onclick="goHome()">${me.m==h.c?"已在此城":"傳送"}</button>`):none("你還沒有自宅。到地產商購買後，這裡就能傳送回家。")),goldT());
}
/* ----- 地產商 ----- */
function landH(){
  const h=me.home,here=h&&h.c==me.m;
  return pnl("地產商","coin","",`<div class="tip">自宅可以縮短洗澡間隔，也是傳送師帶你回去的地方。每人 1 間，可以搬到其他城市（保留等級）。</div>`
    +(!h?card("home",`<b>購買自宅（${cName(me.m)}）</b>`,`${HM_COST} G ＋ 10 EP　Lv1：洗澡間隔 21 小時`,`<button class="bt2" ${me.g<HM_COST?"disabled":""} onclick="buyHome()">購買</button>`)
     :here?card("home",`<b>你的自宅就在這裡</b>`,`Lv${h.l}　到住宅區的「自宅」門口可以洗澡、升級`,"")
     :card("home",`<b>搬家到 ${cName(me.m)}</b>`,`目前自宅在 ${cName(h.c)}（Lv${h.l}）　費用 ${HM_MOVE} G ＋ 5 EP，等級保留`,`<button class="bt2" ${me.g<HM_MOVE?"disabled":""} onclick="buyHome()">搬家</button>`)),goldT()+`<span class="gd">EP ${Math.floor(me.ep)}</span>`);
}
/* ----- 政廳：聖城＝城市資訊；國家＝國政（建築、國庫、領地） ----- */
function govH(){
  const s=SC(),ev=cityEv(me.m),n=nt(),sps=shopSp();
  let b=`<div class="tip">今日活動【${ev.n}】${ev.d}<br>道具商人今日特價：<b>${sps}</b> 8 折</div>`;
  if(!n)return pnl("政廳","crown","",b+card("crown",`<b>${s.n}</b><span class="tag">${s.e}屬性</span>`,"四大聖城是系統城，只佔世界地圖 1 格，不屬於任何玩家。城裡有所有 NPC 與設施（等級固定 Lv2）。")
    +sec("天下國力榜")+(natRank().slice(0,5).map((x,i)=>`<div class="rw en"><span>${i+1}. ${x.n.n}　<span class="dim">君主 ${x.n.on}</span></span><span>Lv${natLv(x.n)}　${x.p}</span></div>`).join("")||none("還沒有玩家建立國家"))
    +`<div class="tip" style="margin-top:8px">想要自己的國家？存到 ${NFOUND.g} G，走到野外打開世界地圖（M）就能建國——領地至少 ${NMIN} 格，首都有跟聖城一樣齊全的 NPC。</div>`,goldT());
  const ruler=isRuler(),cs=ncells(n);
  b+=card("crown",`<b>${n.n}</b><span class="tag">國家等級 Lv${natLv(n)}</span>`,`君主 ${n.on}　領土 ${cs.length} 格　國力 ${natPow(n)}　首都 ${cName(n.cap)}<br>等級加成：工作薪水 +${2*(natLv(n)-1)}%、領地稅 +${5*(natLv(n)-1)} G／格／天`,"")
    +card("coin",`<b>國庫 ${n.tr||0} G</b>`,"工作稅收與捐款都會進國庫，用來升級建築",`<span class="bs"><button ${me.g<100?"disabled":""} onclick="donate(100)">捐 100</button><button ${me.g<1000?"disabled":""} onclick="donate(1000)">捐 1000</button></span>`)
    +sec("國家建築")+`<div class="dim" style="font-size:12px;margin-bottom:4px">聖城級設施（轉職所、技能學院、浴場、傳送陣、地產商）首都一建國就有；下面六項可以升級。</div>`
    +NUP.map(k=>{const l=bLv(k),c=nUpCost(l);return card("star",`<b>${NUPN[k]}</b><span class="tag">Lv${l}</span>`,`${NUPD[k]}${ruler&&l<NLVMAX?`　升級：國庫 ${c.g} G＋你的 ${c.ep} EP`:""}`,ruler?(l>=NLVMAX?`<span class="ok">已滿級</span>`:`<button class="bt2" ${(n.tr||0)<c.g||me.ep<Math.max(5,c.ep)?"disabled":""} onclick="upBld('${k}')">升級</button>`):"")}).join("");
  if(ruler){
    const pend=taxPending(n);
    b+=sec("君主事務")+card("coin",`<b>領地稅收</b>`,`每塊領地每天 40 G，最多累積 7 天。目前可領 ${pend} G`,`<button class="bt2" ${pend<1?"disabled":""} onclick="taxCollect()">領取</button>`)
      +card("map",`<b>擴張領地</b>`,`+1 格（需與領地相鄰）　國庫 ${NEXP.g} G＋${NEXP.ep} EP　${cs.length}/${NMAX} 格`,`<button class="bt2" ${cs.length>=NMAX||(n.tr||0)<NEXP.g?"disabled":""} onclick="wmStart('expand');openP('wm')">選擇</button>`);
  }
  b+=sec("天下國力榜")+natRank().slice(0,5).map((x,i)=>`<div class="rw en"><span>${i+1}. ${x.n.n}${x.id==SC().nid?" ★":""}　<span class="dim">君主 ${x.n.on}</span></span><span>Lv${natLv(x.n)}　${x.p}</span></div>`).join("");
  return pnl("政廳・"+n.n,"crown","",b,goldT());
}
/* ----- 冒險者公會：每日委託、功勳與爵位 ----- */
function gldH(){
  const ci=me.m,bs=bountyOf(ci),ri=rankI(),nx=RANKS[ri+1],mr=me.mr||0,mul=btyMul();
  const b=`<div class="tip"><b>${rankN()}</b>　功勳 ${mr}${nx?` / ${nx[0]}（下一階：${nx[1]}）`:"（最高爵位）"}${nx?pgb((mr-RANKS[ri][0])/(nx[0]-RANKS[ri][0])):""}爵位加成：商店買價 −${2*ri}%、經驗 +${ri}%。公會 Lv${bLv("gld")}：委託報酬與功勳 +${Math.round((mul-1)*100)}%。${SC().nid?`在 ${nt().n} 完成委託，國庫也會得到報酬的一半。`:""}</div>`
   +sec("今日委託（每種每天一次；進度從今天 0 點起算）")
   +bs.map(x=>{const have=Math.min(x.n,Math.max(0,btyHave(x))),dn=btyDone(ci,x.id),ok=have>=x.n&&!dn,g=Math.round(x.g*mul),m=Math.round(x.m*mul);
      return card(x.t=="k"?"sword":x.t=="g"?"leaf":"scroll",`<b>${x.d}</b>`,`進度 ${have}/${x.n}　報酬 ${g} G＋功勳 ${m}${x.t=="d"?"（會扣除繳交的素材）":""}`,dn?`<span class="ok">已完成</span>`:`<button class="bt2" ${ok?"":"disabled"} onclick="claimBty('${x.id}')">領取</button>`,dn?"off":"")}).join("")
   +sec("爵位一覽")+`<div class="dim" style="font-size:12px;line-height:1.8">`+RANKS.map(([m,n],i)=>`<span style="${i==ri?"color:#ffd76a;font-weight:700":""}">${n}（${m}）</span>`).join("　")+`</div>`
   +`<div class="dim" style="font-size:12px;margin-top:6px">功勳來源：委託、城市工作（+1）、討伐 BOSS（+25）、捐款給國家、探索寶箱。</div>`;
  return pnl("冒險者公會","scroll","",b,goldT());
}
/* ----- 訓練場：EP 換經驗 ----- */
function trnH(){
  const left=trnLeft(),x=trnXp(),ok=left>0&&me.ep>=Math.max(5,TRN.ep);
  return pnl("訓練場","sword","",`<div class="tip">在訓練官的指導下鍛鍊，花 EP 換取經驗值。每次 EP −${TRN.ep}，經驗值 +${x}（升級所需的 ${Math.round(TRN.pct*100)}%，訓練場每級 +15%）。每天最多 ${TRN.max} 次。訓練場 Lv${bLv("trn")}。</div>`
    +card("sword",`<b>基礎訓練</b>`,`今日剩餘 ${left}/${TRN.max} 次　目前 EP ${Math.floor(me.ep)}`,`<button class="bt2" ${ok?"":"disabled"} onclick="doTrain()">訓練</button>`,left<=0?"off":"")
    +(me.ep<Math.max(5,TRN.ep)?`<div class="warn">精力不足，去洗澡恢復 EP。</div>`:""),goldT()+`<span class="gd">EP ${Math.floor(me.ep)}</span>`);
}
Object.assign(PANELS,{gld:gldH,trn:trnH,wm:wmH,bath:bathH,hm:hmH,jobs:jobsH,tele:teleH,land:landH,gov:govH});
/* 倒數：只更新文字，不重畫面板（重畫會吃掉正在按的按鈕）；倒數到 0 才重畫 */
function tickPanel(){
  if(pk=="wm"){ // 開著世界地圖走路：座標每次都更新；走到別的格，紅點跟著移動
    const e=$("wmpos");if(!e)return;
    if(wmM!=me.m){
      wmM=me.m;if(wmMode=="found")wmSet=new Set([me.m]); // 建國模式下首都就是目前所在格
      const ty=document.activeElement&&document.activeElement.id=="wmName"; // 正在輸入國名時不要整個重畫，只移動紅點
      if(!ty)return showPanel();
      const o=document.querySelector(".wmg .wmme");if(o)o.remove();const c=$("wc"+me.m);if(c)c.insertAdjacentHTML("beforeend",`<i class="wmme"></i>`);
    }
    const h=wmPos();if(e.innerHTML!=h)e.innerHTML=h;return;
  }
  const e=$("bcd");if(!e||!pk||(pk!="bath"&&pk!="hm"))return;
  const l=bathLeft(+e.dataset.h);if(l<=0)showPanel();else e.textContent=hms(l);
}
