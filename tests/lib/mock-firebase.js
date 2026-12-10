/* 測試用：以 localStorage 模擬 Firebase（同網域的多個分頁共用同一個「資料庫」） */
(function(){
const KEY="__mockdb",AK="__mockauth";
const rd=()=>{try{return JSON.parse(localStorage[KEY]||"{}")}catch(e){return{}}},wr=d=>{localStorage[KEY]=JSON.stringify(d)};
const split=p=>String(p).split("/").filter(Boolean);
const getp=(d,ps)=>{let x=d;for(const k of ps){if(x==null||typeof x!="object")return undefined;x=x[k]}return x};
function setp(d,ps,v){if(!ps.length)return v||{};let x=d;for(let i=0;i<ps.length-1;i++){if(x[ps[i]]==null||typeof x[ps[i]]!="object")x[ps[i]]={};x=x[ps[i]]}const k=ps[ps.length-1];if(v===undefined||v===null)delete x[k];else x[k]=v;return d}
function prune(o){if(o&&typeof o=="object"){for(const k of Object.keys(o)){prune(o[k]);if(o[k]&&typeof o[k]=="object"&&!Object.keys(o[k]).length)delete o[k]}}return o}
const rv=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v),(k,x)=>x&&typeof x=="object"&&x[".sv"]=="timestamp"?Date.now():x);
const clone=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
const L=[];let seq=0;
const wlog=(ps,v)=>{try{const a=JSON.parse(localStorage.__wlog||'[]');a.push({p:ps.join('/'),v});localStorage.__wlog=JSON.stringify(a)}catch(e){}};
const snap=(key,val)=>({key,val:()=>clone(val),exists:()=>val!=null});
function notify(){const d=rd();for(const l of L.slice()){
  const cur=getp(d,l.ps),js=JSON.stringify(cur===undefined?null:cur);
  if(l.type=="value"){if(l.last!==js){l.last=js;setTimeout(()=>l.cb(snap(l.ps[l.ps.length-1]||null,cur)),0)}}
  else{
    const now={};if(cur&&typeof cur=="object")for(const k of Object.keys(cur))now[k]=JSON.stringify(cur[k]);
    const prev=l.kids||(l.kids=l.init?{}:null);
    if(prev===null){ // first notify: deliver existing (limitToLast)
      l.kids={};let keys=Object.keys(now).sort();if(l.lim)keys=keys.slice(-l.lim);
      for(const k of Object.keys(now))l.kids[k]=now[k];
      if(l.type=="child_added")for(const k of keys)setTimeout(()=>l.cb(snap(k,cur[k])),0);
      continue}
    for(const k of Object.keys(now)){if(!(k in prev)){if(l.type=="child_added")setTimeout(()=>l.cb(snap(k,cur[k])),0)}else if(prev[k]!==now[k]&&l.type=="child_changed")setTimeout(()=>l.cb(snap(k,cur[k])),0)}
    for(const k of Object.keys(prev))if(!(k in now)&&l.type=="child_removed"){const o=JSON.parse(prev[k]);setTimeout(()=>l.cb(snap(k,o)),0)}
    l.kids=now;
  }}}
addEventListener("storage",e=>{if(e.key==KEY)notify()});
const DIS=[];function runDis(){for(const ps of DIS.splice(0)){const d=rd();setp(d,ps,null);wr(prune(d))}notify()}
addEventListener("pagehide",runDis);addEventListener("beforeunload",runDis);
function ref(path,lim){
  const ps=split(path);
  const r={key:ps[ps.length-1]||null,
    child:p=>ref(ps.concat(split(p)).join("/")),
    set(v){const d=rd();wlog(ps,rv(v)===undefined?null:rv(v));wr(prune(setp(d,ps,rv(v))));notify();return Promise.resolve()},
    update(o){const d=rd();for(const k in o){wlog(ps.concat(split(k)),rv(o[k]));setp(d,ps.concat(split(k)),rv(o[k]))}wr(prune(d));notify();return Promise.resolve()},
    remove(){return r.set(null)},
    push(v){const k="k"+Date.now().toString(36)+String(++seq).padStart(4,"0")+Math.random().toString(36).slice(2,5),c=r.child(k);c.key=k;if(v!==undefined)c.set(v);return c},
    once(t){const cur=getp(rd(),ps);return Promise.resolve(snap(r.key,cur))},
    on(t,cb){const l={ps,type:t,cb,lim,init:1};L.push(l);setTimeout(notify,0);return cb},
    off(t,cb){for(let i=L.length-1;i>=0;i--)if(L[i].ps.join("/")==ps.join("/")&&(!cb||L[i].cb===cb))L.splice(i,1)},
    transaction(fn,cb,ap){const d=rd(),cur=getp(d,ps),nv=fn(cur===undefined?null:clone(cur));
      if(nv===undefined){const res={committed:false,snapshot:snap(r.key,cur)};if(cb)setTimeout(()=>cb(null,false,res.snapshot),0);return Promise.resolve(res)}
      wlog(ps,rv(nv));wr(prune(setp(d,ps,rv(nv))));notify();const s=snap(r.key,getp(rd(),ps));if(cb)setTimeout(()=>cb(null,true,s),0);return Promise.resolve({committed:true,snapshot:s})},
    onDisconnect:()=>({remove(){DIS.push(ps);return Promise.resolve()}}),
    limitToLast:n=>ref(path,n)
  };
  if(path==".info/connected"){r.on=(t,cb)=>{setTimeout(()=>cb(snap("connected",true)),0)}}
  if(path==".info/serverTimeOffset"){r.on=(t,cb)=>{setTimeout(()=>cb(snap("o",0)),0)}}
  return r;
}
function database(){return{ref}}database.ServerValue={TIMESTAMP:{".sv":"timestamp"}};
// auth
const ard=()=>{let a;try{a=JSON.parse(localStorage[AK]||'{"users":{}}')}catch(e){a={users:{}}}a.cur=sessionStorage[AK+"cur"]||null;return a},awr=a=>{const c=a.cur;delete a.cur;localStorage[AK]=JSON.stringify(a);if(c)sessionStorage[AK+"cur"]=c;else delete sessionStorage[AK+"cur"]};
const ACB=[];
function auth(){return{
  createUserWithEmailAndPassword(e,p){const a=ard();if(a.users[e])return Promise.reject({code:"auth/email-already-in-use"});const uid="U"+Math.random().toString(36).slice(2,10);a.users[e]={uid,pw:p};a.cur=e;awr(a);ACB.forEach(f=>f({uid}));return Promise.resolve({user:{uid,delete(){const b=ard();delete b.users[e];b.cur=null;awr(b);ACB.forEach(f=>f(null));return Promise.resolve()}}})},
  signInWithPopup(p){const g=window.__gid;if(!g)return Promise.reject({code:"auth/popup-closed-by-user"});const a=ard(),k="google:"+g;a.users[k]={uid:g};a.cur=k;awr(a);ACB.forEach(f=>f({uid:g}));return Promise.resolve({user:{uid:g}})},
  signInWithEmailAndPassword(e,p){const a=ard(),u=a.users[e];if(!u||u.pw!==p)return Promise.reject({code:"auth/invalid-credential"});a.cur=e;awr(a);return Promise.resolve({user:{uid:u.uid}})},
  signOut(){const a=ard();a.cur=null;awr(a);ACB.forEach(f=>f(null));return Promise.resolve()},
  onAuthStateChanged(cb){ACB.push(cb);setTimeout(()=>{const a=ard();cb(a.cur?{uid:a.users[a.cur].uid}:null)},30)}
}}
auth.GoogleAuthProvider=function(){};window.firebase={initializeApp(){},database,auth};
window.__mockdb=()=>rd();
})();
