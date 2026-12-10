/* ===== Version 53: family messages — remind or ask someone in the family about a payment; it pops up on their phone.
   Messages go through the family's own Google sync space (document "<space>__nudge"), so the existing Firebase rules
   (only the space's members can read or write) already protect them. ===== */
const NU={items:[],unsub:null,q:[],
  shown:new Set((()=>{try{return JSON.parse(localStorage.getItem("ds-nu-shown")||"[]")}catch(e){return []}})()),
  later:(()=>{try{return JSON.parse(localStorage.getItem("ds-nu-later")||"{}")}catch(e){return {}}})(),
  told:new Set((()=>{try{return JSON.parse(localStorage.getItem("ds-nu-told")||"[]")}catch(e){return []}})())};
const nuSave=()=>{try{localStorage.setItem("ds-nu-shown",JSON.stringify([...NU.shown].slice(-300)));localStorage.setItem("ds-nu-later",JSON.stringify(NU.later));localStorage.setItem("ds-nu-told",JSON.stringify([...NU.told].slice(-300)))}catch(e){}};
const nuMe=()=>String((typeof meMail=="function"&&meMail())||"").toLowerCase();
const nuName=e=>!e?"family":e=="all"?"Everyone":(typeof mName=="function"?mName(e):String(e).split("@")[0]);
const nuOn=()=>{try{return !!(typeof fdb!="undefined"&&fdb&&SY.space&&nuMe())}catch(e){return false}};
const nuRef=()=>fdb.collection("spaces").doc(SY.space+"__nudge");
const nuMembers=()=>{const m=new Set([...(SY.members||[])].map(x=>String(x).toLowerCase()));if(nuMe())m.add(nuMe());return [...m]};
/* how messages travel; the tests swap this for an in-memory copy */
NU.io={
  async add(item){const ref=nuRef();await fdb.runTransaction(async tx=>{const d=await tx.get(ref),L=(d.exists&&d.data().items)||[];tx.set(ref,{members:nuMembers(),items:[item,...L].slice(0,80)},{merge:true})})},
  async patch(id,fn){const ref=nuRef();await fdb.runTransaction(async tx=>{const d=await tx.get(ref);if(!d.exists)return;tx.set(ref,{members:nuMembers(),items:(d.data().items||[]).map(x=>x.id==id?{...x,...fn(x)}:x)},{merge:true})})},
  async members(){const ref=nuRef();await fdb.runTransaction(async tx=>{const d=await tx.get(ref);if(!d.exists)return;const want=nuMembers().sort().join(","),have=[...(d.data().members||[])].sort().join(",");if(want!=have)tx.update(ref,{members:nuMembers()})})},
  listen(cb){return nuRef().onSnapshot(sn=>cb(sn.exists?(sn.data().items||[]):[]),e=>{console.warn("family messages",e&&e.code);try{NU.unsub&&NU.unsub()}catch(x){}NU.unsub=null;if((NU.retry=(NU.retry||0)+1)<6)setTimeout(nuStart,60000*NU.retry)})}};
/* the changes Done makes, worked out on the copy inside the transaction so two people answering at once both count */
function nuDoneCh(x,m){if(x.to!="all")return {done:true,doneAt:Date.now(),doneByE:m};const by={...(x.doneBy||{}),[m]:Date.now()},need=nuMembers().filter(e=>e!=x.from);
  return need.every(e=>by[e])?{doneBy:by,done:true,doneAt:Date.now(),doneByE:"all"}:{doneBy:by}}
const nuForMe=x=>{const m=nuMe();return x&&x.from!=m&&(x.to==m||x.to=="all")};
const nuPending=()=>NU.items.filter(x=>nuForMe(x)&&!x.done&&!(x.doneBy||{})[nuMe()]&&Date.now()-(+x.t||0)<14*864e5);
const nuHash=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};

/* start listening once sync is signed in; the phone also checks every 15 minutes while the app is closed */
function nuStart(){if(nuOn()&&Date.now()-(NU.mAt||0)>6e5){NU.mAt=Date.now();NU.io.members&&NU.io.members().catch(()=>{})}if(!nuOn()||NU.unsub)return;try{NU.unsub=NU.io.listen(nuOnItems)}catch(e){console.warn("nudge listen",e);return}nuNative()}
function nuNative(){try{if(!isApp()||!nuOn()||!SY.cfg)return;const u=window.firebase&&firebase.auth&&firebase.auth().currentUser;const seen={};NU.shown.forEach(id=>seen[id]=Date.now());
  NP("DueNative","nudgeCfg",{on:true,key:SY.cfg.apiKey||"",project:SY.cfg.projectId||"",space:SY.space,email:nuMe(),rt:(u&&u.refreshToken)||"",seen:JSON.stringify(seen)}).catch(()=>{})}catch(e){}}
function nuOnItems(L){NU.items=Array.isArray(L)?L:[];const m=nuMe();let fresh=[];
  nuPending().forEach(x=>{if(!NU.shown.has(x.id)){NU.shown.add(x.id);fresh.push(x)}});
  /* your own messages that someone has dealt with */
  NU.items.filter(x=>x.from==m&&x.done&&!NU.told.has(x.id)).forEach(x=>{NU.told.add(x.id);if(Date.now()-(+x.doneAt||0)<864e5)toast(`${nuName(x.doneByE||x.to)} marked “${String(x.text).slice(0,40)}” as done`)});
  NU.items.filter(x=>x.kind=="reply"&&x.to==m&&!NU.shown.has(x.id)).forEach(x=>{NU.shown.add(x.id);fresh.push(x)});
  if(fresh.length){nuSave();if(document.hidden)fresh.forEach(nuNotify);else{try{navigator.vibrate&&navigator.vibrate([120,60,120])}catch(e){}fresh.forEach(nuNotify)}if(isApp())nuNative()}
  if(!document.hidden)nuPopNext();try{render()}catch(e){}}
/* a phone notification on the alerts channel: it pops up, and becomes a sticky card when pop-ups are on */
function nuNotify(x){if(!isApp())return;try{NP("LocalNotifications","schedule",{notifications:[{id:23000+nuHash(x.id)%900,title:(x.kind=="reply"?"Reply from ":"Message from ")+nuName(x.from),body:String(x.text||""),extra:{nudge:x.id}}]}).catch(()=>{})}catch(e){}}

/* ---------- the pop-up on the other phone ---------- */
function nuPopNext(){if($("#over").innerHTML)return;const now=Date.now(),x=[...nuPending(),...NU.items.filter(y=>y.kind=="reply"&&y.to==nuMe()&&!(y.doneBy||{})[nuMe()])].find(x=>!(NU.later[x.id]>now));if(x)nuPop(x.id)}
function nuRefCard(r){if(!r)return "";const ex=r.t=="tx"?S.tx.some(t=>t.id==r.id):r.t=="due"?S.dates.some(d=>d.id==r.id):false;
  return `<div class="nuref">${v51svg(r.t=="due"?"cal":"bill",18)}<span>${esc(r.label||"")}</span>${ex?`<button class="btn sm ghost" data-act="nuOpenRef" data-id="${esc(r.t+":"+r.id)}">Open</button>`:""}</div>`}
function nuPop(id){const x=NU.items.find(y=>y.id==id);if(!x)return;
  sheet(`<div class="nupop"><div class="nuhd"><span class="v51ci h6">${v51svg(x.kind=="reply"?"send":"bell",20)}</span><div><small>${x.kind=="reply"?"Reply from":"Message from"} ${esc(nuName(x.from))} · ${new Date(+x.t||Date.now()).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</small><h2>${esc(NUK[x.kind]||"Message")}</h2></div></div>
    <p class="nutext">${esc(x.text||"")}</p>${nuRefCard(x.ref)}
    <label for="nu_reply">Reply (optional)</label><textarea id="nu_reply" rows="2" placeholder="Done — it was for the school fees"></textarea>
    <div class="acts"><button class="btn" data-act="nuDone" data-id="${esc(x.id)}">${x.kind=="reply"?"OK":"Done"}</button><button class="btn ghost" data-act="nuReply" data-id="${esc(x.id)}">Send reply</button><button class="btn ghost" data-act="nuLater" data-id="${esc(x.id)}">Later</button></div></div>`)}
const NUK={update:"Please update this payment",ask:"Can you clarify this?",pay:"Please pay this",note:"Message",reply:"Reply"};

/* ---------- writing one ---------- */
function nuCompose(ref,kind){if(!nuOn()){sheet(`<h2>Family messages</h2><p class="sub">Send a reminder or a question to someone in the family — it pops up on their phone. This works through Google sync, so set up sync with your family first (both phones signed in to the same space).</p><div class="acts"><button class="btn" data-act="syncOpen">Set up sync</button><button class="btn ghost" data-act="closeX">Close</button></div>`);return}
  const M=nuMembers().filter(e=>e!=nuMe());window.__nuRef=ref||null;const k=kind||(ref?"update":"note");
  sheet(`<h2>Message the family</h2><p class="sub">It pops up on their phone straight away when Personal Diary is open, otherwise within about 15 minutes.</p>
    <label>To</label><div class="nuchips" id="nu_to">${M.map((e,i)=>`<button class="nuchip${i==0?" on":""}" data-act="nuPick" data-id="${esc(e)}">${esc(nuName(e))}</button>`).join("")}${M.length>1?`<button class="nuchip" data-act="nuPick" data-id="all">Everyone</button>`:""}</div>
    ${M.length?"":`<p class="note">Nobody else is in your sync space yet. Add family members under Sync and sharing.</p>`}
    <label>About</label><div class="nuchips" id="nu_k">${Object.entries(NUK).filter(([key])=>key!="reply").map(([key,l])=>`<button class="nuchip${key==k?" on":""}" data-act="nuKind" data-id="${key}">${esc(l)}</button>`).join("")}</div>
    ${nuRefCard(ref)}<label for="nu_text">Message</label><textarea id="nu_text" rows="3">${esc(nuText(k,ref))}</textarea>
    <div class="acts"><button class="btn" data-act="nuSend"${M.length?"":" disabled"}>Send</button><button class="btn ghost" data-act="closeX">Cancel</button></div>`)}
function nuText(k,r){const l=r&&r.label?` (${r.label})`:"";return k=="update"?`Please update this payment in Personal Diary${l}.`:k=="ask"?`What was this for${l}?`:k=="pay"?`Please pay this${l}.`:""}
const nuTxRef=t=>({t:"tx",id:t.id,label:[t.payee||t.cat||KIND[t.kind]||"Entry",fmx(+t.amt||0,t.cur||ac(t.acc).cur),fmt(t.date)].join(" · ")});
const nuDueRef=d=>({t:"due",id:d.id,label:[d.name,d.amt?fmx(+d.amt,d.cur||"INR"):"",d.date?"due "+fmt(d.date):""].filter(Boolean).join(" · ")});

/* ---------- the list ---------- */
function nuList(){const m=nuMe(),R=NU.items.filter(x=>x.to==m||x.to=="all"&&x.from!=m),Sx=NU.items.filter(x=>x.from==m);
  const row=(x,mine)=>`<div class="nurow ${x.done||(x.doneBy||{})[m]?"done":""}" ${mine?"":`data-act="nuPopX" data-id="${esc(x.id)}"`}><span class="v51ci ${x.done?"h2":"h6"}">${v51svg(x.done?"leaf":x.kind=="reply"?"send":"bell",18)}</span><span><b>${esc(mine?"To "+nuName(x.to):nuName(x.from))}</b><small>${esc(String(x.text||"").slice(0,110))}</small><small>${new Date(+x.t||0).toLocaleDateString("en-GB",{day:"numeric",month:"short"})} · ${x.done?"Done"+(x.doneByE&&x.doneByE!="all"?" by "+esc(nuName(x.doneByE)):x.doneByE=="all"?" by everyone":""):mine&&x.to=="all"?Object.keys(x.doneBy||{}).length+" of "+nuMembers().filter(e=>e!=x.from).length+" done":mine?"Waiting":"Open"}</small></span></div>`;
  sheet(`<h2>Family messages</h2>${nuOn()?"":`<p class="note">Turn on Google sync with your family to send and receive messages.</p>`}
    <div class="acts"><button class="btn" data-act="nuNew">New message</button></div>
    <h3>For you</h3>${R.length?R.map(x=>row(x,false)).join(""):`<p class="note">No messages for you.</p>`}
    <h3>Sent</h3>${Sx.length?Sx.map(x=>row(x,true)).join(""):`<p class="note">Nothing sent yet.</p>`}
    <div class="acts"><button class="btn ghost" data-act="closeX">Close</button></div>`)}

Object.assign(ACT,{
  nuNew(){nuCompose(null)},
  nuAsk(id){const t=S.tx.find(x=>x.id==id);nuCompose(t?nuTxRef(t):null,"update")},
  nuAskDue(id){const d=S.dates.find(x=>x.id==id);nuCompose(d?nuDueRef(d):null,"pay")},
  nuAskQ(){const m=rvItem&&rvItem();if(!m)return;const p=m.p||{};nuCompose({t:"q",id:m.id,label:[p.payee||String(m.from||"").replace(/^(SMS|Email)\s*·\s*/,""),p.amt?fmx(p.amt,p.cur||"INR"):"",p.date?fmt(p.date):""].filter(Boolean).join(" · ")},"ask")},
  nuPick(e){$$("#nu_to .nuchip").forEach(b=>b.classList.toggle("on",b.dataset.id==e))},
  nuKind(k){$$("#nu_k .nuchip").forEach(b=>b.classList.toggle("on",b.dataset.id==k));const t=$("#nu_text");if(t)t.value=nuText(k,window.__nuRef)},
  async nuSend(){const to=($("#nu_to .nuchip.on")||{dataset:{}}).dataset.id,k=($("#nu_k .nuchip.on")||{dataset:{}}).dataset.id||"note",text=(v("nu_text")||"").trim();
    if(!to)return toast("Choose who it’s for");if(!text)return toast("Write a message");const me0=nuMe();
    const item={id:"n"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),from:me0,fromName:nuName(me0)=="you"?me0.split("@")[0]:nuName(me0),to,kind:k,text:text.slice(0,500),ref:window.__nuRef||null,t:Date.now(),done:false};
    try{await NU.io.add(item);NU.items=[item,...NU.items];done();toast(`Sent to ${nuName(to)}`)}catch(e){console.warn(e);toast("Couldn’t send — check your internet and sync")}},
  async nuDone(id){const x=NU.items.find(y=>y.id==id),m=nuMe(),txt=(v("nu_reply")||"").trim();if(!x)return done();
    try{if(txt&&x.kind!="reply")await nuReplySend(x,txt);await NU.io.patch(id,y=>nuDoneCh(y,m));Object.assign(x,nuDoneCh(x,m));toast(txt?"Done — reply sent":"Marked done")}catch(e){toast("Couldn’t update it — check your internet")}done();setTimeout(nuPopNext,400)},
  async nuReply(id){const x=NU.items.find(y=>y.id==id),txt=(v("nu_reply")||"").trim();if(!x)return;if(!txt)return toast("Write a reply first");
    try{await nuReplySend(x,txt);toast("Reply sent")}catch(e){toast("Couldn’t send — check your internet")}done();setTimeout(nuPopNext,400)},
  nuLater(id){NU.later[id]=Date.now()+3*36e5;nuSave();done();setTimeout(nuPopNext,400)},
  nuPopX(id){done();setTimeout(()=>nuPop(id),50)},
  nuOpenRef(k){const [t,id]=String(k).split(":");done();if(t=="tx")setTimeout(()=>tForm(id),60);else if(t=="due")setTimeout(()=>ACT.editDate(id),60)},
  nuList(){nuList()}
});
async function nuReplySend(x,txt){const m=nuMe(),r={id:"n"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),from:m,fromName:m.split("@")[0],to:x.from,kind:"reply",text:txt.slice(0,500),ref:x.ref||null,replyTo:x.id,t:Date.now(),done:false};await NU.io.add(r);NU.items=[r,...NU.items]}

/* ---------- where it shows up ---------- */
/* sync's listener starts the messages too */
{const _l=listen;listen=function(...a){const r=_l.apply(this,a);setTimeout(nuStart,300);return r}}
document.addEventListener("visibilitychange",()=>{if(!document.hidden){nuStart();setTimeout(nuPopNext,600)}});
{const _s53=start;start=function(...a){const r=_s53.apply(this,a);setTimeout(()=>{nuStart();nuPopNext()},2500);return r}}
/* an entry and a due get "Ask the family"; the review card too */
{const _tf=tForm;tForm=function(x,...a){const r=_tf.call(this,x,...a);try{const t=x&&typeof x=="object"?x:S.tx.find(q=>q.id==x),o=$("#over"),host=o&&(o.querySelector(".acts"));
  if(t&&t.id&&host&&!o.querySelector("[data-act=nuAsk]"))host.insertAdjacentHTML("beforebegin",`<button class="btn ghost nuask" data-act="nuAsk" data-id="${esc(t.id)}">${v51svg("fam",18)} Ask the family about this</button>`)}catch(e){}return r}}
{const _df=dForm;dForm=function(d,...a){const r=_df.call(this,d,...a);try{const o=$("#over"),host=o&&o.querySelector(".acts");
  if(d&&d.id&&host&&!o.querySelector("[data-act=nuAskDue]"))host.insertAdjacentHTML("beforebegin",`<button class="btn ghost nuask" data-act="nuAskDue" data-id="${esc(d.id)}">${v51svg("fam",18)} Remind the family</button>`)}catch(e){}return r}}
{const _rs=rvShow;rvShow=function(...a){const r=_rs.apply(this,a);try{const c=$("#rvcard");if(c&&!c.querySelector("[data-act=nuAskQ]")&&nuOn())c.insertAdjacentHTML("beforeend",`<p class="note nuaskq"><button data-act="nuAskQ">${v51svg("fam",15)} Not sure? Ask the family</button></p>`)}catch(e){}return r}}
/* More gets "Family messages"; the Home bell counts them and opens them first */
V49MORE.splice(2,0,["nuList","","Family messages",v51svg("fam",22)]);
{const T={"Family messages":"குடும்பச் செய்திகள்"};for(const k in T)if(TA[k]==null)TA[k]=T[k]}
{const _b=ACT.v51Bell;ACT.v51Bell=function(...a){if(nuPending().length)return nuList();return _b.apply(this,a)}}
{const _vh=vHome;vHome=function(...a){const h=_vh.apply(this,a);try{const n=nuPending().length;if(!n||typeof h!="string")return h;
  return h.replace(/(<button class="v51ib" data-act="v51Bell"[^>]*>[\s\S]*?)(<i class="v51dot">(\d+|9\+)<\/i>)?<\/button>/,(all,pre,dot,num)=>`${pre}<i class="v51dot">${Math.min(9,(+num||0)+n)}${(+num||0)+n>9?"+":""}</i></button>`)
    .replace('<div class="v51q"',`<button class="v51rev nurev" data-act="nuList"><span class="v51ci h6">${v51svg("fam",18)}</span><span><b>${n} family ${n==1?"message":"messages"}</b><small>Tap to read and answer</small></span>${v51svg("r",18)}</button><div class="v51q"`)}catch(e){return h}}}
/* the pop-up settings list it too */
if(typeof POPK!="undefined"&&!POPK.some(x=>x[0]=="k_nudge"))POPK.push(["k_nudge","👪 Family messages"]);
NEW27.unshift("👪 Family messages: ask someone in the family to update a payment, clarify an entry or pay a bill — it pops up on their phone, and they can mark it done or reply");

/* turning sync off stops the messages on this phone, including the background check */
function nuStop(){try{NU.unsub&&NU.unsub()}catch(e){}NU.unsub=null;NU.items=[];try{if(isApp())NP("DueNative","nudgeCfg",{on:false}).catch(()=>{})}catch(e){}}
{const _so=ACT.syncOff;ACT.syncOff=function(...a){nuStop();return _so.apply(this,a)}}
/* adding a member also lets them read the messages */
{const _am=ACT.addMember;ACT.addMember=async function(...a){const r=await _am.apply(this,a);try{if(nuOn())await NU.io.members()}catch(e){}return r}}
/* 3: tapping a message alert opens that message */
(function(){const C=window.Capacitor;if(C&&typeof C.addListener=="function")C.addListener("LocalNotifications","localNotificationActionPerformed",ev=>{const x=(ev&&ev.notification&&ev.notification.extra)||{};if(x.nudge)setTimeout(()=>{const l=$("#lock");if(!(l&&l.innerHTML)){done();nuPop(x.nudge)}},600)})})();
{const _nl=nativeLaunch;nativeLaunch=async function(n,...a){if(!isApp()||$("#lock").innerHTML)return _nl.call(this,n,...a);
  let raw="";try{const r=await NP("DueNative","getLaunch");raw=(r&&r.data)||""}catch(e){}
  try{const o=raw?JSON.parse(raw):{},k=String(o.add||"");if(/^nudge:/.test(k)){const id=k.slice(6);nuStart();const t0=Date.now();(function w(){if(NU.items.some(x=>x.id==id)){done();nuPop(id)}else if(Date.now()-t0<15000)setTimeout(w,700);else nuList()})();return}}catch(e){}
  const C=window.Capacitor,np=C.nativePromise;let used=false;C.nativePromise=function(p,m,...r){if(!used&&p=="DueNative"&&m=="getLaunch"){used=true;return Promise.resolve({data:raw})}return np.call(this,p,m,...r)};
  try{return await _nl.call(this,n,...a)}finally{C.nativePromise=np}}}
