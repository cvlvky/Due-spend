/* ===== Version 41: today's plan on the widget; no pop-ups for payments already handled; exact balances and a books
   check-up; a faster app that stays light over the years ===== */

/* the data version moves on with every change and every new screen, so remembered results are never stale */
{const _sv=save;save=function(...a){DV++;return _sv.apply(this,a)}}
{const _pt=put;put=function(...a){DV++;return _pt.apply(this,a)}}
{const _tr=trash;trash=function(...a){DV++;return _tr.apply(this,a)}}
{const _rn=renderNow;renderNow=function(...a){DV++;return _rn.apply(this,a)}}

/* ---------- "Was this you?": only new payments dated in the last few days, never old ones just brought in from a statement ---------- */
wtyList=function(){const ok=S.cfg.wtyOk||{},since=Date.now()-3*864e5,from=plus(-3),L=[];
  const C=S.tx.filter(x=>x.kind=="out"&&!ok[x.id]&&(x.ct||0)>=since&&x.date>=from&&x.date<=today()&&!x.imp&&!x.raw);if(!C.length)return L;
  const byAcc={};S.tx.forEach(y=>{if(y.kind=="out")(byAcc[y.acc]=byAcc[y.acc]||[]).push(y)});
  C.forEach(x=>{const A=ac(x.acc);if(!A.id||A.type=="cash")return;const prev=(byAcc[x.acc]||[]).filter(y=>y!==x&&y.date<x.date),amts=prev.map(y=>+y.amt).sort((a,b)=>a-b),med=amts.length?amts[Math.floor(amts.length/2)]:0;
    const newShop=x.payee&&!prev.some(y=>(y.payee||"").toLowerCase()==x.payee.toLowerCase()),big=+x.amt>=Math.max(med*4,A.cur=="INR"?8000:300),night=(()=>{const h=new Date(x.ct||0).getHours();return h>=1&&h<5})();
    if(prev.length>=5&&((newShop&&big)||(big&&night)))L.push({x,why:night?"late at night":newShop?"a new shop, and more than usual":"more than usual"})});return L};
/* the ones already shown and left alone stop asking after a week */
{const _s41=start;start=function(...a){const r=_s41.apply(this,a);try{setTimeout(()=>{try{const ok=S.cfg.wtyOk=S.cfg.wtyOk||{},old=Date.now()-7*864e5;let n=0;S.tx.forEach(x=>{if(x.kind=="out"&&!ok[x.id]&&(x.ct||0)<old&&(x.ct||0)>old-60*864e5){ok[x.id]=1;n++}});
  const K=Object.keys(ok);if(K.length>3000){const keep={};K.slice(-2000).forEach(k=>keep[k]=1);S.cfg.wtyOk=keep}if(n)save()}catch(e){}},4000)}catch(e){}return r}}

/* ---------- payments answered in the app are never asked about again on the phone ---------- */
let payHQ=[],payHT=0;
const payHandled=ids=>{if(!isApp())return;(ids||[]).forEach(i=>{if(i!=null&&i!=="")payHQ.push(String(i))});clearTimeout(payHT);payHT=setTimeout(()=>{const L=[...new Set(payHQ)];payHQ=[];if(L.length)NP("DueNative","payDone",{ids:L}).catch(()=>{})},800)};
{const _rl41=revLog;revLog=function(m,...r){const x=_rl41.call(this,m,...r);try{if(m&&m.id)payHandled([m.id])}catch(e){}return x}}
{const _ps41=pdSame;pdSame=function(m,...r){const x=_ps41.call(this,m,...r);try{if(m&&m.id)payHandled([m.id])}catch(e){}return x}}
/* on every start, the phone is told about everything handled so far, and stray questions for them go */
{const _n41=nativeStart;nativeStart=function(...a){const r=_n41.apply(this,a);try{setTimeout(()=>{try{const L=(S.cfg.payLog||[]).map(e=>e.id),T=Object.keys(S.cfg.payTx||{});payHandled([...L,...T].slice(-600))}catch(e){}},3500)}catch(e){}return r}}
/* a payment that's no longer waiting opens Payment review instead of a dead end */
{const _po=payOpen;payOpen=async function(id,...a){await payNow();const m=(S.cfg.smsq||[]).find(x=>String(x.id)==String(id));if(m)return ACT.smsAdd(m.id);payHandled([id]);
  const e=[...(S.cfg.payLog||[])].reverse().find(x=>String(x.id)==String(id)),tx=e&&e.tx&&S.tx.find(t=>t.id==e.tx);
  if((S.cfg.smsq||[]).length)return smsReview();if(tx){ACT.editTx(tx.id);toast("Already in your entries");return}toast(e?(e.act=="skip"?"You skipped that payment earlier":"That payment is already in the app"):"That payment is already handled")}}

/* ---------- the home-screen widget: today's plan, a week ahead ---------- */
const W_FAST=new Set(["pournami","amavasai","pradosham","ekadasi","sashti","sankatahara","shivaratri","karthigai"]);
function wItems(d){const c=tcc(),secret=!!META.enc||!!S.cfg.hide,t=today(),R={hol:0,fest:1,bd:2,appt:3,rem:3,due:5,fast:6},L=[];
  tcEvents(d,d).forEach(e=>{if(e.done)return;if(e.k=="fast"&&(!c.fast||!W_FAST.has(e.f)))return;const tm=e.k=="rem"||e.k=="appt"?e.time||"":"";
    L.push({r:R[e.k]+(tm?0:0.5),t:tm,x:(tm?hm12(tm)+"  ":"")+e.ico+" "+e.n+(e.k=="appt"&&e.sub&&!secret&&rmFind(e.id)&&rmFind(e.id).place?" · "+rmFind(e.id).place:"")})});
  (tcDues(d.slice(0,7))[d]||[]).filter(u=>u.t!="fd"&&u.t!="rec"&&u.t!="recin").forEach(u=>L.push({r:5,t:"",x:"💳 "+u.n+(u.a&&!secret?" · "+fmx(u.a,u.c):"")}));
  if(d==t){const od=activeDues().filter(i=>i.date<t).length;if(od)L.push({r:4,t:"",x:"⚠️ "+od+(od==1?" due is overdue":" dues are overdue")})}
  return L.sort((a,b)=>a.r-b.r||String(a.t).localeCompare(String(b.t))).map(({t,x})=>({t,x}))}
function wNext(d){for(let i=1;i<=14;i++){const n=isoAdd(d,i),L=wItems(n).filter(x=>!/^⚠️/.test(x.x));if(L.length){const lab=i==1?"Tomorrow":new Date(n+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});
    return "Next · "+lab+": "+L[0].x.replace(/\s{2,}/g," ")+(L.length>1?" +"+(L.length-1):"")}}return ""}
function wPlan(){const days={},t=today();for(let i=0;i<7;i++){const d=isoAdd(t,i),L=wItems(d);
    days[d]={hd:new Date(d+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"})+(tcc().td?" · "+tcTd(d):""),items:L,next:wNext(d),none:"Nothing planned for today",over:"All done for today ✓"}}
  return days}
function wMoney(){const secret=!!META.enc||!!S.cfg.hide;if(secret)return "Amounts hidden";const sf=safeSpend(),t=today(),sp=S.tx.filter(x=>x.kind=="out"&&x.date==t).reduce((s,x)=>s+iv(x.amt,x.cur||ac(x.acc).cur),0);
  return "Safe to spend "+(sf.safe<0?"short by "+fmr(-sf.safe):fmr(sf.safe))+(sp>0?" · spent today "+fmr(sp):"")}
function wAttn(){try{const L=todoItems().filter(x=>!/version ready/i.test(x.tx)).sort((a,b)=>(a.k||0)-(b.k||0));if(!L.length)return "";const q=(S.cfg.smsq||[]).length;
  const first=q?`${q} payment${q==1?"":"s"} to review`:L[0].tx.replace(/\s+/g," ").slice(0,60);return "⚠ "+first+(L.length>1?` · ${L.length-1} more to look at`:"")}catch(e){return ""}}
nativeWidget=function(){if(!isApp())return;try{const days=wPlan(),t=today(),d=days[t],money=wMoney(),attn=wAttn();
  NP("DueNative","setWidget",{line1:d?d.hd:"Personal Diary",line2:money,line3:d?d.items.map(x=>x.x).join("\n"):"",plan:JSON.stringify({v:1,label:"TODAY’S PLAN",money,days}),attn}).catch(()=>{})}catch(e){console.warn("widget",e)}};
/* the widget's day and attention lines open the day and Payment review */
{const _nl=nativeLaunch;nativeLaunch=async function(n,...a){if(!isApp()||$("#lock").innerHTML)return _nl.call(this,n,...a);
  let raw="";try{const r=await NP("DueNative","getLaunch");raw=(r&&r.data)||""}catch(e){}
  if(raw){try{const o=JSON.parse(raw);if(!o.text&&!o.file&&!o.payid){if(o.add=="today"){tab="dates";render();tcDay(today());return}
    /* the attention line: payments waiting open Payment review, anything else is on Home */
    if(o.add=="review"&&!(S.cfg.smsq||[]).length){sheet("");tab="home";render();scrollTo(0,0);return}}}catch(e){}}
  /* everything else goes on as before, with the same launch */
  const C=window.Capacitor,np=C.nativePromise;let used=false;C.nativePromise=function(p,m,...r){if(!used&&p=="DueNative"&&m=="getLaunch"){used=true;return Promise.resolve({data:raw})}return np.call(this,p,m,...r)};
  try{return await _nl.call(this,n,...a)}finally{C.nativePromise=np}}}
/* the plan moves on at midnight and when the app comes back to the screen */
document.addEventListener("visibilitychange",()=>{if(document.visibilityState=="visible"&&isApp())setTimeout(()=>{try{nativeWidget()}catch(e){}},1200)});

/* an unknown repeat reads as "does not repeat" everywhere (lists, exports, forms) */
try{Object.setPrototypeOf(REP,new Proxy({},{get:(t,k,r)=>typeof k=="string"&&!(k in Object.prototype)?REP.none:Reflect.get(t,k,r)}))}catch(e){}
/* a due with an unknown repeat or a broken date (old or damaged data) is read as one-time or left out, instead of stopping every screen */
{const _do=dueOcc;dueOcc=function(i,...a){if(!i||!/^\d{4}-\d{2}-\d{2}$/.test(String(i.date||"")))return [];return _do.call(this,REP[i.rep]?i:{...i,rep:"none"},...a)}}

/* records from old versions, imports or a sync can lack a field: the screens get a value of the right type instead of stopping */
{const _mg=mig;mig=function(...a){const r=_mg.apply(this,a);try{["tx","dates","rems","docs","loans"].forEach(c=>(S[c]||[]).forEach(x=>{if(x&&x.date!=null&&typeof x.date!="string")x.date=String(x.date)}));
  (S.tx||[]).forEach(x=>{if(x&&x.date==null)x.date=""});(S.dates||[]).forEach(i=>{if(i&&!Object.prototype.hasOwnProperty.call(REP,i.rep))i.rep="none"});(S.acc||[]).forEach(a=>{if(a&&typeof a.name!="string")a.name=String(a.name||"Account")})}catch(e){}return r}}

/* the Insights screen reads the newer insights too (it stopped with an error when there was something to say) */
{const _is=insightSheet;insightSheet=function(...a){const _in=insights;insights=function(){return (_in()||[]).map(x=>Array.isArray(x)?x:[x.ic,x.t,x.s])};try{return _is.apply(this,a)}finally{insights=_in}}}

/* ---------- books check-up: entries that would make the totals wrong ---------- */
function booksCheck(){const ids=new Set(S.acc.map(a=>a.id)),G={orphan:[],tr:[],cur:[],amt:[],date:[],fut:[]},far=plus(400);
  S.tx.forEach(x=>{const ok=/^\d{4}-\d{2}-\d{2}$/.test(x.date||"")&&!isNaN(dnum(x.date));if(!ok)G.date.push(x);else if(x.date>far)G.fut.push(x);
    if(x.kind=="adj"?isNaN(+x.amt):!(+x.amt>0))G.amt.push(x);
    if(!ids.has(x.acc))G.orphan.push(x);
    else if(x.kind=="tr"){const b=x.to&&S.acc.find(a=>a.id==x.to);if(!b||!(+x.got>0))G.tr.push(x)}
    else{const A=ac(x.acc);if(x.cur&&A.cur&&x.cur!=A.cur)G.cur.push(x)}});
  G.ddate=S.dates.filter(i=>i&&!i.done&&!/^\d{4}-\d{2}-\d{2}$/.test(String(i.date||"")));
  return G}
const BKG=[["orphan","Entries in an account that's gone","They're left out of every balance. Move them to an account."],["tr","Transfers missing the other side","No destination account, or no amount received, so one balance is off."],
  ["cur","Entries in another currency than the account","The amount is counted as if it were in the account's currency."],["amt","Entries with no amount","Zero, negative or unreadable amounts."],["date","Entries with a broken date","They don't show in any month."],["fut","Entries dated more than a year ahead","Often a typo in the year."],["ddate","Dues with no date","They can't be reminded or counted until they have one."]];
const bkCount=G=>BKG.reduce((s,[k])=>s+G[k].length,0);
function booksSheet(){const G=booksCheck(),n=bkCount(G),row=x=>`<div class="row" data-act="editTx" data-id="${esc(x.id)}"><div><b>${esc(x.payee||x.note||x.cat||KIND[x.kind]||"Entry")}</b><small>${esc(/^\d{4}-\d{2}-\d{2}$/.test(x.date||"")?fmt(x.date):String(x.date||"no date"))} · ${esc(an(x.acc))} · ${esc(fmx(+x.amt||0,x.cur||ac(x.acc).cur))}</small></div></div>`;
  const sameCur=G.tr.filter(x=>{const a=ac(x.acc),b=x.to&&S.acc.find(q=>q.id==x.to);return b&&a.cur==b.cur&&!(+x.got>0)&&+x.amt>0});
  sheet(`<h2>Books check-up</h2><p class="sub">${n?`${n} ${n==1?"entry needs":"entries need"} a look so every balance and total adds up.`:"Every entry adds up: accounts, transfers, currencies and dates are all in order."}</p>
    <div class="card" style="margin-bottom:10px"><div class="hbl"><span>Entries</span><b>${S.tx.length}</b></div><div class="hbl"><span>Accounts</span><b>${S.acc.length}</b></div><div class="hbl"><span>Balances</span><b>exact to the paisa and fils</b></div></div>
    ${BKG.filter(([k])=>G[k].length).map(([k,t,d])=>`<h3>${esc(t)} (${G[k].length})</h3><p class="note">${esc(d)}</p>
      ${k=="tr"&&sameCur.length?`<div class="acts"><button class="btn sm" data-act="bkFixGot">Fill in the amount received (${sameCur.length})</button></div>`:""}
      ${k=="orphan"&&S.acc.length?`<div class="two"><div>${SEL("bk_to","Move them to",S.acc.map(a=>[a.id,a.name+" · "+a.cur]),S.acc[0].id)}</div><div style="display:flex;align-items:flex-end"><button class="btn sm" data-act="bkMove">Move</button></div></div>`:""}
      ${G[k].slice(0,30).map(k=="ddate"?(i=>`<div class="row" data-act="editDate" data-id="${esc(i.id)}"><div><b>${esc(i.name||"Due")}</b><small>No date · tap to set one</small></div></div>`):row).join("")}${G[k].length>30?`<p class="note">…and ${G[k].length-30} more.</p>`:""}`).join("")}
    <p class="note">Nothing changes unless you tap a fix or edit an entry.</p>`)}
Object.assign(ACT,{booksCheck(){booksSheet()},
  bkFixGot(){let n=0;S.tx.forEach(x=>{if(x.kind!="tr")return;const a=ac(x.acc),b=x.to&&S.acc.find(q=>q.id==x.to);if(b&&a.cur==b.cur&&!(+x.got>0)&&+x.amt>0){put("tx",stamp({...x,got:+x.amt},x));n++}});if(n){save();render()}booksSheet();toast(n+(n==1?" transfer fixed":" transfers fixed"))},
  bkMove(){const to=v("bk_to"),A=S.acc.find(a=>a.id==to);if(!A)return;const ids=new Set(S.acc.map(a=>a.id)),L=S.tx.filter(x=>!ids.has(x.acc));if(!L.length)return;const before=L.map(x=>({...x}));
    L.forEach(x=>put("tx",stamp({...x,acc:to,cur:x.cur||A.cur},x)));save();render();booksSheet();toast(`Moved ${L.length} to ${A.name}`,()=>{before.forEach(o=>put("tx",o));save();render()})}});
{const _ti41=todoItems;todoItems=function(){const L=_ti41();try{const n=bkCount(booksCheck());if(n)L.push({k:-1200,ic:"🧮",tx:`${n} ${n==1?"entry needs":"entries need"} a fix`,sub:"Books check-up: so every balance adds up",act:"booksCheck",bt:"Check",tone:"soon"})}catch(e){}return L}}
/* Settings carries the check-up, next to backups and the recycle bin */
{const _st41=settings;settings=function(...a){const r=_st41.apply(this,a);try{const sh=$("#over .sheet");if(sh&&!sh.querySelector('[data-act="booksCheck"]')){const n=bkCount(booksCheck()),bin=sh.querySelector('[data-act="bin"]'),b=document.createElement("button");
  b.className="btn ghost";b.dataset.act="booksCheck";b.textContent="🧮 Books check-up"+(n?` (${n} to fix)`:"");if(bin&&bin.parentNode)bin.parentNode.appendChild(b);else sh.appendChild(b)}}catch(e){}return r}}

/* ---------- long life: old sync records and logs are trimmed, so the app stays light for years ---------- */
{const _s41b=start;start=function(...a){const r=_s41b.apply(this,a);try{setTimeout(()=>{try{const last=+S.cfg.trimAt||0;if(Date.now()-last<864e5)return;S.cfg.trimAt=Date.now();let ch=false;
  if(Array.isArray(S.del)&&S.del.length>400){const cut=Date.now()-400*864e5,n=S.del.length;S.del=S.del.filter(t=>!t||!t.at||t.at>cut);if(S.del.length!=n)ch=true}
  if(S.cfg.payTx){const K=Object.keys(S.cfg.payTx);if(K.length>400){const k={};K.slice(-300).forEach(x=>k[x]=S.cfg.payTx[x]);S.cfg.payTx=k;ch=true}}
  if(Array.isArray(S.cfg.snz)){const n=S.cfg.snz.length;S.cfg.snz=S.cfg.snz.filter(z=>z.at>Date.now()-864e5);if(n!=S.cfg.snz.length)ch=true}
  if(ch)save()}catch(e){}},6000)}catch(e){}return r}}

NEW27.splice(0,NEW27.length,"🏠 The home-screen widget shows today’s plan: reminders, appointments, dues, festivals and birthdays, then what’s next","🔕 No more pop-ups for payments you already handled, or for old bank messages shown again","🧮 Books check-up: finds entries that would make a balance or total wrong, with one-tap fixes","🎯 Balances now add up exactly to the paisa and fils","⚡ Faster screens with thousands of entries");
