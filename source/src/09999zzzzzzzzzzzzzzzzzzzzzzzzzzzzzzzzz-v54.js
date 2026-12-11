/* ===== Version 54: morning money note, Money ahead widget, which loan to clear first, split a payment with the family,
   bills found in messages become dues, and the month's report ready to share ===== */

/* ---------- 1. morning money note: safe to spend, what's due that day, family messages ---------- */
const MN={ids:[9050,9051,9052,9053,9054,9055,9056]};
const v54secret=()=>!!META.enc||!!S.cfg.hide;
const mnOn=()=>S.cfg.mnOn!==false,mnTime=()=>/^\d{2}:\d{2}$/.test(S.cfg.mnTime||"")?S.cfg.mnTime:"08:00";
function mnText(d){const now=d==today(),hid=v54secret();let sf=null;if(now&&!hid)try{sf=safeSpend().safe}catch(e){}
  const U=upcoming(d,d,false).filter(u=>+u.a&&u.t!="recin"),n=now&&typeof nuPending=="function"?nuPending().length:0,P=[];
  if(sf!=null)P.push(`Safe to spend: ${sf<0?"−":""}${fm(Math.round(Math.abs(sf)))}`);
  if(U.length)P.push(`Due today: ${U.slice(0,3).map(u=>u.n+(hid?"":" "+fmx(Math.round(u.a),u.c))).join(", ")}${U.length>3?" and "+(U.length-3)+" more":""}`);else P.push("Nothing due today");
  if(n)P.push(`${n} family ${n==1?"message":"messages"} waiting`);if(!now&&!hid)P.push("open the app for today’s safe-to-spend");return P.join(" · ")}
/* a note scheduled again with the same id replaces the old one, so cancelling is only needed when turned off */
async function mnSchedule(){if(!isApp())return;if(!mnOn()){try{await NP("LocalNotifications","cancel",{notifications:MN.ids.map(id=>({id}))})}catch(e){}return}
  const [hh,mm]=mnTime().split(":").map(Number),N=[];for(let i=0;i<MN.ids.length;i++){const d=addDays(today(),i),at=new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8),hh,mm);if(at.getTime()<Date.now()+6e4)continue;
    N.push({id:MN.ids[i],title:"Good morning — today’s money",body:mnText(d),schedule:{at:at.toISOString(),allowWhileIdle:true},extra:{mn:d}})}
  if(N.length)try{await NP("LocalNotifications","schedule",{notifications:N})}catch(e){console.warn("morning note",e)}}
let mnT=0;const mnSoon=()=>{clearTimeout(mnT);mnT=setTimeout(()=>v54ahead(),3000)};
/* the reminder refresh cancels every pending alert, so the morning notes are put back right after it */
{const _nn=nativeNotify;nativeNotify=async function(...a){const r=await _nn.apply(this,a);try{await mnSchedule()}catch(e){}return r}}
{const _s=start;start=function(...a){const r=_s.apply(this,a);setTimeout(()=>{mnSchedule();v54ahead()},4000);return r}}
{const _sv=save;save=function(...a){const r=_sv.apply(this,a);try{mnSoon()}catch(e){}return r}}
function mnSheet(){sheet(`<h2>Morning money note</h2><p class="sub">Each morning a quiet alert: what’s safe to spend, what’s due that day, and any family messages waiting.</p>
  <label class="chk"><input type="checkbox" id="mn_on"${mnOn()?" checked":""}> Send the morning note</label>${F("mn_t","At",mnTime(),"time")}
  <div class="v51card" style="margin:12px 0"><small style="color:var(--mute)">Today it would say</small><p style="margin:6px 0 0">${esc(mnText(today()))}</p></div>
  <div class="acts"><button class="btn" data-act="mnoSave">Save</button><button class="btn ghost" data-act="closeX">Cancel</button></div>`)}

/* ---------- 2. Money ahead widget ---------- */
function v54ahead(){if(!isApp())return;try{const F=v52fc(60),n=typeof nuPending=="function"?nuPending().length:0,md=new Date(F.min.d+"T00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"}),hid=v54secret();
  NP("DueNative","setAhead",{lbl:"IN 60 DAYS",end:hid?"Hidden":fm(Math.round(F.end)),low:hid?(F.risk=="neg"?"Runs short before then":F.risk=="low"?"Gets tight before then":""):`Lowest ${fm(Math.round(F.min.v))} on ${md}${F.risk=="neg"?" — runs short":F.risk=="low"?" — gets tight":""}`,risk:F.risk,nu:n?`${n} family ${n==1?"message":"messages"} waiting`:""}).catch(()=>{})}catch(e){}}
{const _no=nuOnItems;nuOnItems=function(...a){const r=_no.apply(this,a);try{v54ahead()}catch(e){}return r}}
/* the widget and the morning note open the right place */
(function(){const C=window.Capacitor;if(C&&typeof C.addListener=="function")C.addListener("LocalNotifications","localNotificationActionPerformed",ev=>{const x=(ev&&ev.notification&&ev.notification.extra)||{};if(x.mn)setTimeout(()=>{const l=$("#lock");if(!(l&&l.innerHTML)){tab="home";render()}},500)})})();
{const _nl=nativeLaunch;nativeLaunch=async function(n,...a){if(!isApp()||$("#lock").innerHTML)return _nl.call(this,n,...a);
  let raw="";try{const r=await NP("DueNative","getLaunch");raw=(r&&r.data)||""}catch(e){}
  try{const o=raw?JSON.parse(raw):{},k=String(o.add||"");if(k=="ahead"){tab="home";render();setTimeout(()=>ACT.v52Fc(),200);return}if(k=="nudges"){tab="home";render();setTimeout(()=>ACT.nuList(),200);return}}catch(e){}
  const C=window.Capacitor,np=C.nativePromise;let used=false;C.nativePromise=function(p,m,...r){if(!used&&p=="DueNative"&&m=="getLaunch"){used=true;return Promise.resolve({data:raw})}return np.call(this,p,m,...r)};
  try{return await _nl.call(this,n,...a)}finally{C.nativePromise=np}}}

/* ---------- 3. which loan to clear first ---------- */
/* months and interest left on a loan paying the EMI plus an extra amount each month */
function v54run(bal,rate,emi,extra){const r=(+rate||0)/1200;let b=bal,m=0,int=0;while(b>0.5){if(m>=600)return {m:Infinity,int:Infinity};const i=b*r;int+=i;b=b+i-(emi+extra);m++;if(emi+extra<=i&&m>1)return {m:Infinity,int:Infinity}}return {m,int}}
function v54loans(extra){const L=S.loans.filter(loanLeft).map(l=>({l,o:loanOut(l),r:+l.rate||0,emi:+l.emi||0})).filter(x=>x.o>0&&x.emi>0);if(L.length<1)return null;
  const order=[...L].sort((a,b)=>b.r-a.r||a.o-b.o),top=order[0],base=v54run(top.o,top.r,top.emi,0),fast=v54run(top.o,top.r,top.emi,cv(extra||0,V(),top.l.cur));return {order,top,base,fast}}
function v54loanCard(){const P=v54loans(0);if(!P)return "";const ex=S.cfg.v54ex!=null?cv(+S.cfg.v54ex||0,S.cfg.v54exC||V(),V()):iv(5000,"INR");
  return `<h2>Which loan to clear first</h2><div class="card v54loan"><p class="note" style="margin-top:0">Put any extra money on the loan with the highest interest — it saves the most. ${P.order.length>1?"Your order:":""}</p>
    ${P.order.map((x,i)=>`<div class="hbl"><span>${i+1}. <b>${esc(x.l.name)}</b>${x.r?` · ${x.r}% a year`:" · rate not set"}</span><b>${fmx(Math.round(x.o),x.l.cur)}</b></div>`).join("")}
    ${P.order.some(x=>!x.r)?`<p class="note">Add the interest rate to each loan (tap it under Loans) for a better order.</p>`:""}
    <label for="v54ex">If I pay this much extra each month on ${esc(P.top.l.name)}</label><input id="v54ex" type="number" inputmode="decimal" value="${Math.round(ex)}"><div id="v54lo" class="v54lo">${v54loanOut(ex)}</div></div>`}
function v54loanOut(ex){const P=v54loans(ex);if(!P)return "";const {base,fast,top}=P;if(!isFinite(base.m))return `<p class="note">The EMI doesn’t cover the interest on ${esc(top.l.name)} — check its EMI and rate.</p>`;if(!isFinite(fast.m))return `<p class="note">At this amount ${esc(top.l.name)} would take over 50 years — check its EMI and rate.</p>`;
  const sm=base.m-fast.m,si=base.int-fast.int;return `<p><b>${sm>0?sm+" months sooner":"About the same time"}</b> · about <b class="v51amt">${fmx(Math.max(0,Math.round(si)),top.l.cur)}</b> less interest</p><small class="note">Paid off in ${fast.m} months instead of ${base.m}${top.r?"":" (no interest rate set, so only the time changes)"}.</small>`}
document.addEventListener("input",e=>{if(e.target&&e.target.id=="v54ex"){const x=Math.max(0,+e.target.value||0);S.cfg.v54ex=x;S.cfg.v54exC=V();const o=$("#v54lo");if(o)o.innerHTML=v54loanOut(x)}});
document.addEventListener("change",e=>{if(e.target&&e.target.id=="v54ex")save()});
{const _vw=vWealth;vWealth=function(...a){const h=_vw.apply(this,a);try{if(typeof h=="string"&&S.loans.some(loanLeft)){const c=v54loanCard();if(!c)return h;const i=h.indexOf("<h2>Loans</h2>");if(i<0)return h+c;
  const j=h.indexOf("<h2>",i+5);return j<0?h+c:h.slice(0,j)+c+h.slice(j)}}catch(e){console.warn("v54 loans",e)}return h}}

/* ---------- 4. split a payment with the family or friends ---------- */
function v54people(){const s=new Set();(S.fam||[]).forEach(f=>f&&f.name&&s.add(String(f.name).trim()));Object.values(S.cfg.mnames||{}).forEach(n=>n&&n.toLowerCase()!="you"&&s.add(n));(S.lend||[]).slice(-30).forEach(x=>x.person&&s.add(x.person));return [...s].slice(0,12)}
function v54splitSheet(id){const t=S.tx.find(x=>x.id==id);if(!t)return;const P=v54people();window.__v54s=id;
  sheet(`<h2>Split this payment</h2><p class="sub">${fmx(+t.amt,t.cur||ac(t.acc).cur)} · ${esc(t.payee||t.cat||"")} · ${fmt(t.date)}. Your share stays as spending; each other share is recorded as money they owe you (under Lent and borrowed).</p>
    <label>Who shares it with you</label><div class="nuchips" id="v54who">${P.map(n=>`<button class="nuchip" data-act="v54Who" data-id="${esc(n)}">${esc(n)}</button>`).join("")}</div>
    ${F("v54add","Someone else (name)","","text",'placeholder="Type a name and tap Add"')}<div class="acts" style="margin-top:4px"><button class="btn sm ghost" data-act="v54AddWho">Add</button></div>
    <div id="v54sh" class="v54sh"></div>
    <div class="acts"><button class="btn" data-act="v54Split">Split</button><button class="btn ghost" data-act="closeX">Cancel</button></div>`);v54shares()}
function v54shares(){const t=S.tx.find(x=>x.id==window.__v54s),o=$("#v54sh");if(!t||!o)return;const W=$$("#v54who .nuchip.on").map(b=>b.dataset.id),n=W.length+1,each=Math.round(+t.amt/n*100)/100,cur=t.cur||ac(t.acc).cur;
  o.innerHTML=W.length?`<p class="note">Equal shares: ${fmx(each,cur)} each — you and ${W.map(esc).join(", ")}. Change any amount:</p>${W.map((w,i)=>`<div class="hbl"><span>${esc(w)}</span><input type="number" inputmode="decimal" class="v54amt" data-who="${esc(w)}" value="${each}" style="max-width:120px"></div>`).join("")}`:`<p class="note">Choose who shares it.</p>`}
Object.assign(ACT,{
  mnoOpen(){mnSheet()},
  mnoSave(){S.cfg.mnOn=!!($("#mn_on")||{}).checked;S.cfg.mnTime=v("mn_t")||"08:00";save();done();mnSchedule();toast(mnOn()?"Morning note at "+mnTime():"Morning note off")},
  v54SplitOpen(id){v54splitSheet(id)},
  v54Who(n){const b=$$("#v54who .nuchip").find(x=>x.dataset.id==n);if(b)b.classList.toggle("on");v54shares()},
  v54AddWho(){const n=(v("v54add")||"").trim();if(!n)return;const w=$("#v54who");if(w&&!$$("#v54who .nuchip").some(x=>x.dataset.id==n)){w.insertAdjacentHTML("beforeend",`<button class="nuchip on" data-act="v54Who" data-id="${esc(n)}">${esc(n)}</button>`)}$("#v54add").value="";v54shares()},
  v54Split(){const t=S.tx.find(x=>x.id==window.__v54s);if(!t)return done();const I=$$("#v54sh .v54amt").map(i=>({who:i.dataset.who,a:Math.round((+i.value||0)*100)/100})).filter(x=>x.a>0);
    const tot=I.reduce((s,x)=>s+x.a,0);if(!I.length)return toast("Choose who shares it");if(tot>=+t.amt)return toast("The other shares are more than the payment");if(!ac(t.acc).id)return toast("Choose the account for this payment first");
    const cur=t.cur||ac(t.acc).cur;I.forEach(x=>{const o=stamp({id:uid(),dir:"lent",person:x.who,phone:"",amt:x.a,cur,date:t.date,due:"",note:"Share of "+(t.payee||t.cat||"a payment")+" on "+fmt(t.date),pays:[],acc:t.acc,split:t.id});o.tx=lendTx(o,x.a,t.date,t.acc,"start");o.closed=false;put("lend",o)});
    t.amt0=t.amt0||+t.amt;t.amt=Math.round((+t.amt-tot)*100)/100;t.note=[t.note,"Split: my share of "+fmx(Math.round((+t.amt+tot)*100)/100,cur)].filter(Boolean).join(" · ");t.ut=Date.now();save();done();toast(`Split — ${I.length} ${I.length==1?"person owes":"people owe"} you ${fmx(tot,cur)}`)}
});
/* a later message about a split payment's full amount is the same payment, not a new one */
const v54splitDup=p=>p&&S.tx.some(x=>x.amt0&&x.kind==p.kind&&Math.abs(x.amt0-p.amt)<.005&&Math.abs(dl(x.date)-dl(p.date))<=1);
{const _dq=dedupeQ;dedupeQ=function(...a){try{const q=S.cfg.smsq||[],k=q.filter(m=>!(m&&v54splitDup(m.p)));if(k.length<q.length)S.cfg.smsq=k}catch(e){}return _dq.apply(this,a)}}
{const _tf=tForm;tForm=function(x,...a){const r=_tf.call(this,x,...a);try{const t=x&&typeof x=="object"?x:S.tx.find(q=>q.id==x),o=$("#over"),host=o&&o.querySelector(".acts");
  if(t&&t.id&&t.kind=="out"&&+t.amt>0&&host&&!o.querySelector("[data-act=v54SplitOpen]"))host.insertAdjacentHTML("beforebegin",`<button class="btn ghost nuask" data-act="v54SplitOpen" data-id="${esc(t.id)}">${v51svg("fam",18)} Split this payment</button>`)}catch(e){}return r}}

/* ---------- 5. bills found in messages become dues ---------- */
const V54BILLN=[[/ooredoo/i,"Ooredoo"],[/vodafone/i,"Vodafone"],[/kahramaa/i,"Kahramaa"],[/credit\s*card|card\s+(?:statement|bill)/i,"Credit card bill"],[/jio/i,"Jio"],[/airtel/i,"Airtel"],[/electricity|tneb|tangedco/i,"Electricity bill"],[/water/i,"Water bill"],[/internet|broadband|fiber|fibre/i,"Internet bill"],[/insurance|premium|lic\b/i,"Insurance premium"],[/emi\b|loan/i,"Loan EMI"]];
const V54MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
/* the due date after "due", "pay by" or "last date": 21-12-2026, 21/12, 21st Dec 2026, Dec 21, 2026, 2026-12-21 (day first, as in India and Qatar) */
function v54billDate(t){const ok=(y,mo,d,hasY)=>{if(!(mo>=1&&mo<=12&&d>=1&&d<=31))return "";if(y<100)y+=2000;let s=`${y}-${String(mo).padStart(2,"0")}-${String(d).padStart(2,"0")}`;if(isNaN(D(s).getTime())||+s.slice(8)!=d)return "";if(!hasY&&s<addDays(today(),-20))s=`${y+1}${s.slice(4)}`;return s};
  const K=/\b(?:due(?:\s+date)?|pay\s+by|payable\s+by|last\s+date(?:\s+(?:to|for)\s+pay(?:ment)?)?)\b(?:\s*(?:is|on|by|of|:|-))*\s*/gi;let m;
  while((m=K.exec(t))){const r=t.slice(m.index+m[0].length,m.index+m[0].length+24);let x,y0=+today().slice(0,4);
    if((x=r.match(/^(\d{4})-(\d{1,2})-(\d{1,2})\b/))){const s=ok(+x[1],+x[2],+x[3],1);if(s)return s;continue}
    if((x=r.match(/^(\d{1,2})(?:st|nd|rd|th)?[-\/. ]+(\d{1,2}|[a-z]{3,9})\.?(?:[-\/. ,]+(\d{4}|\d{2}(?!\d)))?(?![\d.]*\s*(?:INR|QAR|QR|USD|AED|Rs)\b)/i))&&!(/^\d{1,2}\.\d{1,2}(?!\.)/.test(r)&&!x[3])){const mo=isNaN(+x[2])?V54MON[x[2].toLowerCase().slice(0,3)]:+x[2],s=mo&&ok(x[3]?+x[3]:y0,mo,+x[1],!!x[3]);if(s)return s;continue}
    if((x=r.match(/^([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/i))){const mo=V54MON[x[1].toLowerCase().slice(0,3)],s=mo&&ok(x[3]?+x[3]:y0,mo,+x[2],!!x[3]);if(s)return s}}
  return ""}
/* a bill reminder's name, amount and due date (null when it isn't one) */
function v54bill(body,from){const t=String(body||"").replace(/\s+/g," ");if(!/\b(?:due|pay\s+by|payable\s+by|last\s+date|bill\s+(?:of|amount|for|is\s+generated|generated))\b/i.test(t))return null;
  const am=t.match(/(?:(\bINR|\bRs\.?|₹|\bQAR|\bQR|\bUSD|\bAED)\s*([\d,]+(?:\.\d{1,2})?))|(?:\b([\d,]+(?:\.\d{1,2})?)\s*(INR|QAR|QR)\b)/i);if(!am)return null;
  const cu=String(am[1]||am[4]||"INR").toUpperCase().replace(/^RS\.?$|₹/,"INR").replace(/^QR$/,"QAR"),amt=+String(am[2]||am[3]).replace(/,/g,"");if(!(amt>0))return null;
  const date=v54billDate(t);
  const s=t+" "+(from||"");const nm=(V54BILLN.find(([re])=>re.test(s))||[0,String(from||"Bill").replace(/^(SMS|Email)\s*·\s*/i,"").slice(0,30)])[1];
  return {name:nm,amt,cur:cu,date}}
const v54billOk=b=>b&&CURS.some(c=>c[0]==b.cur);
const v54billsFound=()=>(S.cfg.v51not||[]).filter(x=>/Bill or reminder/.test(x.why)&&!x.v54done).map(x=>({x,b:v54bill(x.body,x.from)})).filter(o=>v54billOk(o.b)&&o.b.date&&o.b.date>=today()&&!S.dates.some(d=>d.date==o.b.date&&Math.abs((+d.amt||0)-o.b.amt)<1));
function v54addDue(id){const x=(S.cfg.v51not||[]).find(q=>String(q.id)==String(id));if(!x)return;const b=v54bill(x.body,x.from)||{name:"Bill",amt:0,cur:"",date:""};window.__v54b=x.id;
  dForm(null);setTimeout(()=>{const set=(k,val)=>{const e=$("#"+k);if(e&&val!=null&&val!==""){e.value=val;e.dispatchEvent(new Event("change",{bubbles:true}))}};set("f_name",b.name);if(b.date)set("f_date",b.date);if(b.amt)set("f_amt",b.amt);if(CURS.some(c=>c[0]==b.cur))set("f_cur",b.cur);set("f_type",TYPES.bill?"bill":"renewal")},60)}
Object.assign(ACT,{v54AddDue(id){done();setTimeout(()=>v54addDue(id),50)},v54Bills(){const L=v54billsFound();if(L.length==1)return v54addDue(L[0].x.id);
  sheet(`<h2>Bills found in your messages</h2><p class="sub">Add them as dues so they show in Upcoming payments and remind you on time.</p>${L.map(({x,b})=>`<div class="v52opt"><span class="v51ci h5">${v51svg("bill",18)}</span><span><b>${esc(b.name)} · ${fmx(b.amt,b.cur)}</b><small>Due ${fmt(b.date)} · ${esc(String(x.body).slice(0,90))}</small></span><button class="btn sm" data-act="v54AddDue" data-id="${esc(x.id)}">Add</button></div>`).join("")}<div class="acts"><button class="btn ghost" data-act="closeX">Close</button></div>`)}});
/* the bill counts as handled only once the due is saved */
{const _sd=ACT.saveDate;ACT.saveDate=function(...a){const n=S.dates.length,id=window.__v54b,r=_sd.apply(this,a);try{if(id&&S.dates.length>n){const x=(S.cfg.v51not||[]).find(q=>String(q.id)==String(id));if(x){x.v54done=1;save()}window.__v54b=null}}catch(e){}return r}}
/* "Not payments" offers it on each bill; Home shows when there are new ones */
{const _ns=v51notSheet;v51notSheet=function(...a){const r=_ns.apply(this,a);try{$$("#over .v51nrow").forEach(row=>{const b=row.querySelector("[data-act=v51Back]");if(!b)return;const x=(S.cfg.v51not||[]).find(q=>String(q.id)==String(b.dataset.id));
  if(x&&/Bill or reminder/.test(x.why)&&v54billOk(v54bill(x.body,x.from)))b.insertAdjacentHTML("beforebegin",`<button class="btn sm" data-act="v54AddDue" data-id="${esc(x.id)}">Add as a due</button>`)})}catch(e){}return r}}
{const _vh=vHome;vHome=function(...a){const h=_vh.apply(this,a);try{const L=v54billsFound();if(!L.length||typeof h!="string")return h;
  return h.replace('<div class="v51q"',`<button class="v51rev v54billrev" data-act="v54Bills"><span class="v51ci h5">${v51svg("bill",18)}</span><span><b>${L.length==1?esc(L[0].b.name)+" "+fmx(L[0].b.amt,L[0].b.cur)+" due "+fmt(L[0].b.date):L.length+" bills found in your messages"}</b><small>Tap to add ${L.length==1?"it":"them"} as ${L.length==1?"a due":"dues"}</small></span>${v51svg("r",18)}</button><div class="v51q"`)}catch(e){return h}}}

/* ---------- 6. last month's report, ready to share ---------- */
{const _ms=typeof monthSum=="function"?monthSum:null;if(_ms)monthSum=function(...a){const r=_ms.apply(this,a);try{const b=$('#over [data-act="shareWa"]');if(b&&!$('#over [data-act="v54Pdf"]'))b.insertAdjacentHTML("afterend",`<button class="btn ghost" data-act="v54Pdf" data-id="${esc(b.dataset.id||"")}">Share the full report (PDF)</button>`)}catch(e){}return r}}
Object.assign(ACT,{v54Pdf(m){const keep=mon;try{mon=m||addMon(today().slice(0,7),-1);return ACT.pdfMonth()}finally{mon=keep}}});

/* More gets the morning note settings */
V49MORE.splice(3,0,["mnoOpen","","Morning note",v51svg("bell",22)]);
{const T={"Morning note":"காலைக் குறிப்பு","Split this payment":"இந்தச் செலவைப் பகிர்"};for(const k in T)if(TA[k]==null)TA[k]=T[k]}
NEW27.unshift("☀️ Morning note: each morning, what’s safe to spend, what’s due that day and family messages (More › Morning note)",
  "📲 Money ahead widget: your balance in 60 days, the lowest point and family messages, on the home screen",
  "🏦 Which loan to clear first, and what an extra payment each month saves (More › Investments › Loans)",
  "➗ Split a payment with family or friends: your share stays spending, theirs is recorded as money owed to you",
  "🧾 Bills found in your messages (Ooredoo, Kahramaa, card bills…) can be added as dues in one tap");
