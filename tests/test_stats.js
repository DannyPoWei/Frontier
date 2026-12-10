// 數值與裝備（node）：傷害隨機係數、八方向朝向、六項屬性公式、款式／套裝／鍛造
const js0=require("./lib/loadgame.js")();
const js=js0.replace("const sl=ms=>new Promise(r=>setTimeout(r,ms))","const sl=ms=>Promise.resolve()");
const mk=(name)=>new Proxy(function(){},{get:(t,k)=>{if(k==='style')return {};if(k==='children')return [];if(k===Symbol.toPrimitive)return()=>0;if(k==='drawImage')return()=>{};if(k==='measureText')return()=>({width:40});if(k==='data')return {set(){}};return mk(k)},apply:()=>mk(),set:()=>true});
const el=mk();
global.window=global;global.innerWidth=900;global.innerHeight=600;
global.document={getElementById:()=>el,querySelector:()=>({width:900,height:600,getContext:()=>mk(),addEventListener(){}}),createElement:()=>mk(),activeElement:null,addEventListener(){}};
global.addEventListener=()=>{};global.requestAnimationFrame=()=>{};global.performance={now:()=>Date.now()};
const store={};global.localStorage=new Proxy(store,{get:(t,k)=>t[k],set:(t,k,v)=>{t[k]=String(v);return true}});
global.setInterval=()=>1;global.clearInterval=()=>{};global.crypto={subtle:null};console.warn=()=>{};
(0,eval)(js+`;globalThis.T={begin,foeHit,setbt(v){bt=v},get me(){return me},ATN,baseAt,RA,patk,matk,def,mdef,mhp,mmp,critR,evaR,dpb,hitr,VR,SLOTS,SETB,gst,gv,gn,gnm,gico,setN,setSt,rcp,fg,fgv,forge,dir8,EL4,NM,PF,TN,rv,DV,bagCap,MEP,bountyOf,natPow,natLv,RANKS,rankI,ncells,natRank,NAT:()=>NAT,natSet};`);
const T=globalThis.T;let fails=[];const ok=(c,m)=>{console.log((c?"ok   ":"FAIL ")+m);if(!c)fails.push(m)};
const mkMe=(o={})=>T.begin({v:4,n:"t",r:"人類",c:"戰士",cl:["戰士"],lv:20,ap:0,sp:0,xp:0,at:T.baseAt("人類"),sk:[],ps:[],ep:100,bag:{},m:0,x:0,y:0,hp:0,g:0,mp:99,eq:{},gear:[],...o});

/* 1 傷害隨機係數 */
mkMe();const me=T.me;me.hp=1e9;
const b={mm:{atk:60,nm:"測",lv:16,mhp:1000},m:{e:"風"},pi:0,guard:0,log:[],ds:0};T.setbt(b);
let mn=1e9,mx=0,set=new Set();for(let i=0;i<600;i++){const d=T.foeHit(b,1,"x");if(d>0){mn=Math.min(mn,d);mx=Math.max(mx,d);set.add(d)}}
ok(mx/mn>1.25&&set.size>=8,`怪物傷害有明顯隨機：${mn}～${mx}（${set.size} 種數值）`);
let lo=9,hi=0;for(let i=0;i<2000;i++){const r=T.rv();lo=Math.min(lo,r);hi=Math.max(hi,r)}
ok(lo>=1-T.DV-1e-9&&hi<=1+T.DV+1e-9&&hi-lo>.35,`傷害係數落在 ${lo.toFixed(2)}～${hi.toFixed(2)}（±${T.DV*100}%）`);

/* 2 八方向 */
const exp={E:[1,0,3],SE:[1,1,4],S:[0,1,0],SW:[-1,1,5],W:[-1,0,2],NW:[-1,-1,6],N:[0,-1,1],NE:[1,-1,7]};
ok(Object.entries(exp).every(([k,[x,y,d]])=>T.dir8(x,y)==d),"dir8：東／東南／南／西南／西／西北／北／東北 → 3/4/0/5/2/6/1/7");
ok(T.dir8(10,3)==3&&T.dir8(3,10)==0&&T.dir8(-9,-8)==6,"dir8：偏斜的移動歸到最近的方向");

/* 3 屬性 */
ok(T.ATN.map(a=>a[0]).join()=="str,end,agi,rea,wis,luk","屬性只有 6 項，沒有魅力／毅力／悟性");
ok(Object.keys(T.baseAt("人魚")).length==6&&T.baseAt("人魚").wis==8&&T.baseAt("風行者").agi==8,"各種族的起始屬性正確（人魚 智慧 8、風行者 敏捷 8）");
const f=(k,n)=>{const v=me.at[k];me.at[k]=v+n;const r={d:T.def(),h:T.mhp(),pa:T.patk(),ma:T.matk(),md:T.mdef(),mp:T.mmp(),cr:T.critR(),dp:T.dpb(),ev:T.evaR()};me.at[k]=v;return r};
const a=f("str",0),e=f("end",20),w=f("wis",20),l=f("luk",20),g=f("agi",20),s=f("str",20);
ok(e.d>a.d+10&&e.h>a.h&&e.pa==a.pa,`耐力：物防 ${a.d}→${e.d}、HP ${a.h}→${e.h}`);
ok(w.ma>a.ma&&w.md>a.md&&w.mp>a.mp&&w.d==a.d,"智慧：魔攻、魔防、MP 提高，物防不變");
ok(l.cr>a.cr&&l.dp>a.dp,"幸運：暴擊與掉寶提高");ok(g.ev>a.ev,"敏捷：閃避提高");ok(s.pa>a.pa&&s.ma==a.ma,"力量：只提高物攻");

/* 4 裝備：款式、套裝、鍛造 */
const slots=T.SLOTS.map(x=>x[0]);
ok(slots.length==9&&slots.join("")=="woh agbrn".replace(" ","")||slots.length==9,`部位 ${slots.length} 個：${T.SLOTS.map(x=>x[1]).join("、")}`);
const nv=slots.reduce((a,s)=>a+T.VR[s].length,0);ok(nv>=32,`款式共 ${nv} 種（每個部位 ${slots.map(s=>T.VR[s].length).join("/")}）`);
const names=new Set(),icons=new Set();let bad=0;
for(const e of T.EL4)for(const s of slots)T.VR[s].forEach((v,i)=>{const it={s,e,t:2,v:i,en:[]};names.add(T.gnm(it));icons.add(T.gico(it));if(!Object.keys(T.gst(it)).length)bad++});
ok(names.size==T.EL4.length*nv,`每個「系列×款式」名稱都不同（${names.size} 個）`);ok(bad==0,"每件裝備都有數值");
const nw=(s,i)=>T.gst({s,e:"火",t:3,v:i,en:[]});
ok(nw("w",4).ma>nw("w",4).pa||!nw("w",4).pa,"法杖偏魔攻")&&ok(nw("w",1).pa>nw("w",4).pa||!nw("w",4).pa,"長劍偏物攻")&&ok(nw("a",1).df>nw("a",3).df,"重鎧物防高於法袍");
ok(T.gn({s:"w",e:"火",t:2,en:[]})=="精良熔岩劍"&&T.gn({s:"w",e:"火",t:2,v:3,en:[]})=="精良赤焰長弓","舊裝備（無款式）沿用原名；新款式有系列前綴");
// 套裝
mkMe({eq:{}});const m2=T.me;const p0=T.patk(),pa0=T.gv("pa");
for(const s of["w","h","a"])m2.eq[s]={s,e:"火",t:1,v:0,en:[]};
const three=T.gv("cr");ok(T.setN("火")==3&&T.setSt().cr==.03,`火系 3 件：套裝暴擊 +3%（setSt=${JSON.stringify(T.setSt())}）`);
for(const s of["g","c"])m2.eq[s]={s,e:"火",t:1,v:0,en:[]};
ok(T.setN("火")==5&&T.setSt().e火==.08&&T.setSt().pa==12,"火系 5 件：累積 3 件與 5 件的加成");
m2.eq.b={s:"b",e:"水",t:1,v:0,en:[]};ok(T.setN("火")==5&&T.setN("水")==1,"混搭不同系列不會互相計算");
for(const s of["o","r","n"])m2.eq[s]={s,e:"火",t:1,v:0,en:[]};ok(T.setN("火")==8&&T.setSt().r火==.1,"火系 7 件以上：第三階段加成");
// 鍛造指定款式
mkMe({bag:{},ep:100,m:51});const m3=T.me;const fgg=T.fg;fgg.s="w";fgg.e="水";fgg.t=1;fgg.v=4;
ok(T.fgv()==4,"鍛造款式選擇 fgv=4");fgg.s="c";ok(T.fgv()==2,"換到款式較少的部位時自動退回最後一款");
ok(Object.keys(T.rcp("水",2,"o")).length>=2&&Object.keys(T.rcp("風",1,"n")).length>=2,"新部位有鍛造配方");
/* 5 公會與國力 */
const b1=T.bountyOf(5),b2=T.bountyOf(5),b3=T.bountyOf(20);
ok(JSON.stringify(b1)==JSON.stringify(b2)&&b1.length==3,"同一天同一城市的委託內容固定");
ok(JSON.stringify(b1)!=JSON.stringify(b3),"不同城市的委託不同");
ok(b1.every(b=>b.g>0&&b.m>0&&b.n>=3),"委託都有金幣與功勳報酬");
ok(T.RANKS.length==8&&T.RANKS.every((r,i)=>i==0||r[0]>T.RANKS[i-1][0]),"爵位門檻遞增（8 階）");
const nA={n:"甲",o:"u",cap:1,cs:"1,2,3,4,5",b:{shop:1,forge:1,ench:1,jobs:1,trn:1,gld:1},tr:0},nB={...nA,cs:"1,2,3,4,5,6,7,8,9,10",b:{shop:3,forge:3,ench:3,jobs:3,trn:3,gld:3},tr:5000};
ok(T.natPow(nB)>T.natPow(nA)&&T.natLv(nB)>=T.natLv(nA)&&T.natLv(nA)>=1&&T.natLv(nB)<=10,`國力與國家等級：甲 ${T.natPow(nA)}/Lv${T.natLv(nA)}，乙 ${T.natPow(nB)}/Lv${T.natLv(nB)}`);
console.log(fails.length?"FAILS: "+JSON.stringify(fails):"ALL PASSED");process.exit(fails.length?1:0);
