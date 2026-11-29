/* ===== Version 42: one payment shows once, bigger widgets with a calendar and notes widget, notes and checklists, tools ===== */

/* ---------- Payment review: one row per payment, with every message that told about it ---------- */
const PRW=/^(the|and|doh|doha|qatar|llc|wll|ltd|pvt|card|bank|payment|purchase|from|with|your)$/;
const prWords=s=>new Set(String(s||"").toLowerCase().split(/[^a-z]+/).filter(w=>w.length>=3&&!PRW.test(w)));
function prShopOK(a,b){const A=prWords(a),B=prWords(b);if(!A.size||!B.size)return true;for(const w of A)if(B.has(w))return true;return false}
/* "Already saved" messages go under the payment they match: the same entry, the message they were merged into,
   or the nearest approved payment of the same amount and shop */
function prFold(L){const prim=L.filter(x=>/^(add|auto|transfer)$/.test(x.act)),al=S.cfg.qAlias||{},kids=new Map(),hide=new Set(),lead=new Map();
  const root=id=>{let k=String(id),n=0;while(al[k]!=null&&String(al[k])!=k&&n++<8)k=String(al[k]);return k};
  const near=x=>prim.filter(y=>Math.abs((+y.amt||0)-(+x.amt||0))<0.005&&(y.kind||"out")==(x.kind||"out")&&(!y.cur||!x.cur||y.cur==x.cur)&&Math.abs((+y.t||0)-(+x.t||0))<36*36e5&&prShopOK(y.payee,x.payee))
    .sort((a,b)=>Math.abs(a.t-x.t)-Math.abs(b.t-x.t))[0]||null;
  L.forEach(x=>{if(x.act!="same")return;let p=x.tx?prim.find(y=>y.tx==x.tx)||null:null;const r=root(x.id);
    if(!p&&r!=String(x.id))p=prim.find(y=>String(y.id)==r)||null;
    if(!p&&!x.tx)p=near(x);
    if(!p){const k=x.tx?"tx:"+x.tx:r!=String(x.id)?"q:"+r:"";if(!k)return;if(!lead.has(k)){lead.set(k,x);return}p=lead.get(k)}
    if(!kids.has(p))kids.set(p,[]);kids.get(p).push(x);hide.add(x)});
  return {kids,hide}}
let PRF=null;
prList=function(tab){const ok=tab!="no",L0=(S.cfg.payLog||[]).slice().reverse().filter(x=>ok?PROK.test(x.act):x.act=="skip").slice(0,150);
  let F={kids:new Map(),hide:new Set()};if(ok)try{F=prFold(L0)}catch(e){console.warn("same payments",e)}
  const L=L0.filter(x=>!F.hide.has(x)),G=[];L.forEach(x=>{const d=iso(new Date(x.t));let g=G.find(y=>y.d==d);if(!g)G.push(g={d,L:[]});g.L.push(x)});
  const lr=LR(),nl=Object.keys(lr.acc).length+Object.keys(lr.tr).length+Object.values(lr.skip).filter(r=>r.n>=AUTO_N).length;
  let rows="";PRF=F;try{rows=G.map(g=>`<h3>${g.d==today()?"Today":g.d==plus(-1)?"Yesterday":fmt(g.d)}</h3><div class="card">${g.L.map(x=>prRow(x)).join("")}</div>`).join("")}finally{PRF=null}
  sheet(`<h2 id="rev_sheet">Payment review</h2><p class="sub">Payments found in your SMS, bank apps, wallets and email, and what you decided.</p>${prTabs(ok?"ok":"no")}
  <p class="note" style="margin:0 0 8px">${ok?"Wrong account? Change it here, or tap Transfer if the money went to your own account. The app learns from it. A payment told by several messages shows once.":"Skipped payments. Tap Add it to put one in your entries."}</p>
  ${rows||`<div class="empty">${ok?"Nothing approved yet. Payments you add from Waiting, or tap Add on the phone, show here.":"Nothing ignored yet. Payments you skip show here."}</div>`}
  <div class="card prlearn" data-act="learnSheet" role="button"><div class="hbl"><b>🧠 What the app has learned</b><span class="chip">${nl}</span></div><small style="color:var(--mute)">${learnAutoOn()?"Saves for you after the same choice 3 times":"Learning is on; saving for you is off"}</small></div>`)};
{const _pr=prRow;prRow=function(x,...a){const h=_pr.call(this,x,...a),K=PRF&&PRF.kids.get(x);if(!K||!K.length)return h;
  const names=[...new Set(K.map(k=>String(k.from||"").trim()||"another message"))].filter(n=>n!=x.from),open=K.filter(k=>!k.re&&k.p);
  const blk=`<div class="pralso"><small>📨 ${names.length?"Also told by "+names.map(esc).join(", "):"Told again by "+esc(x.from||"the same app")} · one payment, saved once</small>${open.length?`<details><summary>Not the same payment?</summary>${open.map(k=>`<div class="hbl"><small>${esc(k.from||"Message")} · ${fmx(k.amt,k.cur||"INR")}${k.payee?" · "+esc(k.payee):""}</small><button class="btn sm ghost" data-act="revSameAdd" data-id="${esc(k.id)}">Add it</button></div>`).join("")}</details>`:""}</div>`;
  const i=h.lastIndexOf("</div></div>");return i<0?h+blk:h.slice(0,i)+blk+h.slice(i)}}

/* ---------- Notes: lists, ideas and things to remember; synced like everything else ---------- */
COLLS.push("memos");try{CLPARTS.push("memos")}catch(e){}
const NTC={n:["","Plain"],y:["#f2c94c","Yellow"],g:["#6fcf97","Green"],b:["#56ccf2","Blue"],p:["#bb6bd9","Purple"],o:["#f2994a","Orange"],r:["#eb5757","Red"]};
let ntV=false,ntDraft=null,ntQ="";
const ntFind=id=>(S.memos||[]).find(n=>n.id==id);
const ntItems=n=>(n.items||[]).filter(i=>String(i.t||"").trim());
function ntProg(n){const I=ntItems(n);return I.length?{d:I.filter(i=>i.d).length,n:I.length}:null}
function ntTitle(n){const t=String(n.title||"").trim();if(t)return t;const l=String(n.text||"").trim().split("\n")[0].trim();if(l)return l.slice(0,70);const I=ntItems(n);return I.length?I[0].t:"Note"}
function ntBody(n){const t=String(n.title||"").trim(),x=String(n.text||"").trim();return t?x:x.split("\n").slice(1).join("\n").trim()}
function ntLine(n){const I=ntItems(n),open=I.filter(i=>!i.d);if(I.length)return (open.length?open.slice(0,2).map(i=>"☐ "+i.t).join("  "):"All ticked ✓")+` (${I.length-open.length}/${I.length})`;return ntBody(n).replace(/\s+/g," ").slice(0,90)}
const ntList=arch=>(S.memos||[]).filter(n=>!!n.arch==!!arch).sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)||(b.ut||0)-(a.ut||0));
const ntCol=n=>(NTC[n.col]||NTC.n)[0];
function ntText(n){return [String(n.title||"").trim(),String(n.text||"").trim(),...ntItems(n).map(i=>(i.d?"☑ ":"☐ ")+i.t)].filter(Boolean).join("\n")}
function ntCard(n){const c=ntCol(n),I=ntItems(n),p=ntProg(n),body=ntBody(n),s=[n.title,n.text,...I.map(i=>i.t)].join(" ").toLowerCase();
  return `<div class="ntc${c?"":" plain"}" style="${c?"--nc:"+c:""}" data-act="ntOpen" data-id="${esc(n.id)}" data-s="${esc(s)}" role="button" tabindex="0">
    <b>${n.pin?"📌 ":""}${esc(ntTitle(n))}</b>${body?`<p>${esc(body.slice(0,200))}${body.length>200?"…":""}</p>`:""}
    ${I.length?`<ul>${I.slice(0,6).map(i=>`<li${i.d?' class="d"':""}>${i.d?"☑":"☐"} ${esc(i.t)}</li>`).join("")}${I.length>6?`<li class="more">+${I.length-6} more</li>`:""}</ul>`:""}
    ${n.date||p?`<small>${[n.date?"📅 "+tcDayLab(n.date):"",p?p.d+"/"+p.n+" done":""].filter(Boolean).map(esc).join(" · ")}</small>`:""}</div>`}
function ntFilter(){const q=String(ntQ||"").trim().toLowerCase();document.querySelectorAll(".ntc").forEach(c=>{c.style.display=!q||(c.dataset.s||"").includes(q)?"":"none"})}
function ntPage(){const L=ntList(false),A=ntList(true);
  return `<h1>${tcN("Notes","குறிப்புகள்")}</h1><p class="sub">${tcN("Lists, ideas and things to remember. Pinned notes show on Home and on the Notes widget; a note with a day shows in the calendar.","பட்டியல்கள், யோசனைகள், நினைவில் வைக்க வேண்டியவை.")}</p>${tcSeg("notes")}
  <div class="acts" style="margin:0 0 10px"><button class="btn" data-act="ntNew">+ ${tcN("Note","குறிப்பு")}</button><button class="btn ghost" data-act="ntNew" data-id="list">☑ ${tcN("Checklist","பட்டியல்")}</button></div>
  ${L.length+A.length>3?`<input id="nt_q" type="search" placeholder="Search notes" value="${esc(ntQ)}" aria-label="Search notes" style="margin:0 0 10px">`:""}
  ${L.length?`<div class="ntgrid">${L.map(ntCard).join("")}</div>`:`<div class="empty">${tcN("No notes yet. Tap + Note to write one, or ☑ Checklist for a shopping or to-do list.","இன்னும் குறிப்புகள் இல்லை.")}</div>`}
  ${A.length?`<details style="margin-top:14px"><summary>${tcN("Archived","காப்பகம்")} (${A.length})</summary><div class="ntgrid" style="margin-top:8px">${A.map(ntCard).join("")}</div></details>`:""}`}
const ntItRow=(it,i)=>`<div class="ntit"><input type="checkbox" data-nti="${i}"${it.d?" checked":""} aria-label="Done"><input type="text" data-ntt="${i}" value="${esc(it.t||"")}" placeholder="List item" aria-label="List item ${i+1}"><button class="btn sm ghost" data-act="ntItDel" data-id="${i}" aria-label="Remove item">✕</button></div>`;
function ntForm(n){ntDraft={...n,items:(n.items||[]).map(i=>({...i}))};const d=ntDraft,saved=!!(d.id&&ntFind(d.id)),col=d.col||"n";
  sheet(`<h2>${saved?tcN("Note","குறிப்பு"):tcN("New note","புதிய குறிப்பு")}</h2>
  <input id="nt_t" class="ntt" placeholder="Title" value="${esc(d.title||"")}" aria-label="Title" maxlength="120">
  <textarea id="nt_x" rows="${d.items.length?3:6}" placeholder="Write here…" aria-label="Note">${esc(d.text||"")}</textarea>
  <div id="nt_items">${d.items.map(ntItRow).join("")}</div>
  <div class="acts" style="margin-top:6px"><button class="btn sm ghost" data-act="ntItAdd">+ ${tcN("List item","பட்டியல் உருப்படி")}</button>${d.items.some(i=>i.d)?`<button class="btn sm ghost" data-act="ntItClr">Remove ticked</button>`:""}</div>
  <label>Colour</label><div class="ntcols" role="group" aria-label="Colour">${Object.entries(NTC).map(([k,[c,l]])=>`<button class="ntcol${col==k?" on":""}" data-act="ntCol" data-id="${k}" style="${c?"--nc:"+c:""}" aria-label="${l}" aria-pressed="${col==k}"></button>`).join("")}</div>
  <label class="tcchk"><input type="checkbox" id="nt_pin"${d.pin?" checked":""}> 📌 Pin to Home and the Notes widget</label>
  ${F("nt_d","For a day (shows in the calendar and on the widget)",d.date||"","date")}
  <div class="acts"><button class="btn" data-act="ntSave">Save</button>${saved?`<button class="btn ghost" data-act="ntShare">Share</button>`:""}</div>
  ${saved?`<div class="acts" style="margin-top:0"><button class="btn sm ghost" data-act="ntArch">${d.arch?"Unarchive":"Archive"}</button><button class="btn sm del" data-act="ntDel">Delete</button></div>${stampNote(ntFind(d.id))}`:""}`)}
function ntRead(){const d=ntDraft||{items:[]};if(!$("#nt_t"))return d;d.title=v("nt_t").trim();d.text=$("#nt_x").value;d.pin=$("#nt_pin").checked?1:0;d.date=v("nt_d")||"";
  d.items=[...document.querySelectorAll("#nt_items .ntit")].map(r=>({t:r.querySelector("[data-ntt]").value,d:r.querySelector("[data-nti]").checked?1:0}));return d}
function ntStore(d){const items=d.items.filter(i=>String(i.t||"").trim());if(!String(d.title||"").trim()&&!String(d.text||"").trim()&&!items.length)return null;
  const old=d.id?ntFind(d.id):null,o=stamp({...(old&&old.by?{by:old.by}:{}),id:d.id||uid(),title:String(d.title||"").trim(),text:String(d.text||"").replace(/\s+$/,""),items:items.map(i=>({t:String(i.t).trim(),d:i.d?1:0})),col:d.col||"n",pin:d.pin?1:0,date:d.date||"",arch:d.arch?1:0},old);
  put("memos",o);d.id=o.id;return o}
async function ntShareText(title,text){if(isApp()){try{await NP("DueNative","shareText",{title,text});return}catch(e){}}
  try{if(navigator.share){await navigator.share({title,text});return}}catch(e){if(e&&e.name=="AbortError")return}
  try{await navigator.clipboard.writeText(text);toast("Copied. Paste it in WhatsApp or anywhere")}catch(e){toast("Couldn’t share from here")}}
/* ticking a list item on a saved note keeps it at once */
document.addEventListener("change",e=>{const t=e.target;if(!t||!t.dataset||t.dataset.nti==null||!ntDraft||!ntFind(ntDraft.id))return;try{ntStore(ntRead());save()}catch(er){console.warn("note",er)}});
document.addEventListener("input",e=>{if(e.target&&e.target.id=="nt_q"){ntQ=e.target.value;ntFilter()}});
Object.assign(ACT,{
  ntNew(k){const [kind,day]=String(k||"").split("|");ntForm({id:"",title:"",text:"",items:kind=="list"?[{t:"",d:0}]:[],col:"n",pin:0,date:/^\d{4}-\d{2}-\d{2}$/.test(day||"")?day:""});
    setTimeout(()=>{const f=kind=="list"?$("#nt_items [data-ntt]"):$("#nt_t");if(f)f.focus()},60)},
  ntOpen(id){const n=ntFind(id);if(n)ntForm(n);else toast("That note was deleted")},
  ntItAdd(){const d=ntRead();d.items.push({t:"",d:0});ntForm(d);setTimeout(()=>{const L=document.querySelectorAll("#nt_items [data-ntt]");if(L.length)L[L.length-1].focus()},40)},
  ntItDel(i){const d=ntRead();d.items.splice(+i,1);ntForm(d)},
  ntItClr(){const d=ntRead();d.items=d.items.filter(i=>!i.d);ntForm(d)},
  ntCol(k){const d=ntRead();d.col=NTC[k]?k:"n";ntForm(d)},
  ntSave(){const d=ntRead(),had=!!(d.id&&ntFind(d.id)),o=ntStore(d);sheet("");if(!o)return toast("Empty note not kept");save();render();toast(had?"Note saved":"Note added")},
  ntShare(){const d=ntRead();ntShareText(ntTitle(d),ntText(d))},
  ntArch(){const d=ntRead(),old=ntFind(d.id);if(!old)return;ntStore(d);const n=ntFind(d.id);put("memos",stamp({...n,arch:old.arch?0:1,pin:old.arch?n.pin:0},n));save();sheet("");render();toast(old.arch?"Back in your notes":"Archived")},
  ntDel(){const d=ntDraft;if(!d||!ntFind(d.id))return;trash("memos",d.id);save();sheet("");render();undoDel(d.id,"Note deleted")},
  gNotes(){ntV=true;tcRv=false;tab="dates";sheet("");render();scrollTo(0,0)},
  gCal(){tab="dates";sheet("");ACT.dview("dues");setTimeout(()=>{const c=$(".tccard");if(c)c.scrollIntoView({block:"start"})},60)},
  gRem(){ACT.rmNew("rem|")},
  gDiary(){diarySheet()},
  tools(){toolsSheet()},
  toolOpen(k){toolOpen(k)},
  toolRate(){const r=Math.round(tN("t_r")*100)/100;if(!(r>0))return;S.cfg.rate=r;S.cfg.rateAt=today();save();toast("The app now uses ₹"+r+" for 1 QAR");toolCalc("fx")},
  toolSplitAdd(){const s=+($("#tool_out")&&$("#tool_out").dataset.share)||0;if(!(s>0))return;qForm("out",{amt:s,cat:"Food",note:"My share of a split bill"})}
});
/* the Notes view sits with Dues, Reminders, Subscriptions and Documents */
tcSeg=function(active){return `<div class="seg seg5" style="margin:0 0 12px">${[["dues","Dues"],["rem","Reminders"],["notes","Notes"],["subs","Subscriptions"],["docs","Documents"]].map(([k,l])=>`<button class="btn sm ${active==k?"":"ghost"}" data-act="dview" data-id="${k}">${l}</button>`).join("")}</div>`};
{const _vD=vDates;vDates=function(...a){if(ntV){try{const h=ntPage();if(ntQ)setTimeout(ntFilter,0);return h}catch(e){console.warn("notes",e);ntV=false}}return _vD.apply(this,a)}}
{const _dv=ACT.dview;ACT.dview=(id,...r)=>{if(id=="notes"){ntV=true;tcRv=false;render();scrollTo(0,0);return}ntV=false;return _dv(id,...r)};
 ["showSubs","showDocs","showRems"].forEach(k=>{const f=ACT[k];if(f)ACT[k]=(...a)=>{ntV=false;return f(...a)}})}
/* a note with a day is on the calendar, the day, the reminders list and the widget */
{const _te=tcEvents;tcEvents=function(from,to,all,...r){const L=_te.call(this,from,to,all,...r);if(all)return L;try{const N=(S.memos||[]).filter(n=>!n.arch&&n.date&&n.date>=from&&n.date<=to);if(N.length){
  N.forEach(n=>{const p=ntProg(n);L.push({d:n.date,k:"note",n:ntTitle(n),ico:"📝",sub:tcN("Note","குறிப்பு")+(p?" · "+p.d+"/"+p.n+" done":""),id:n.id,done:p&&p.d==p.n&&!String(n.text||"").trim()?1:0})});
  const ord={hol:0,fest:1,appt:2,rem:3,note:3.5,bd:4,fast:5};L.sort((a,b)=>a.d.localeCompare(b.d)||(ord[a.k]??9)-(ord[b.k]??9)||String(a.time||"").localeCompare(String(b.time||"")))}}catch(e){console.warn("notes in calendar",e)}return L}}
{const _td=tcDay;tcDay=function(day,...r){const res=_td.call(this,day,...r);try{const d=day||today(),o=$("#over");if(o){const N=(S.memos||[]).filter(n=>!n.arch&&n.date==d);
  o.querySelectorAll(".tcr.k-note").forEach((el,i)=>{if(N[i]){el.setAttribute("data-act","ntOpen");el.setAttribute("data-id",N[i].id)}});
  const b=o.querySelector('[data-act="tcBday"]');if(b&&!o.querySelector('[data-act="ntNew"]'))b.insertAdjacentHTML("beforebegin",`<button class="btn sm ghost" data-act="ntNew" data-id="note|${d}">📝 ${tcN("Note","குறிப்பு")}</button>`)}}catch(e){}return res}}
{const _dc=dueCal;dueCal=function(...a){let h=_dc.apply(this,a);try{if(typeof h!="string"||!h)return h;const mon=dmon||today().slice(0,7),D=[...new Set((S.memos||[]).filter(n=>!n.arch&&n.date&&n.date.startsWith(mon)).map(n=>n.date))];
  D.forEach(d=>{h=h.replace(new RegExp('(data-id="'+d+'"[^>]*>(?:(?!</button>)[\\s\\S])*?<span class="tdots">)'),'$1<i class="n"></i>')});
  if(D.length)h=h.replace(/(<div class="tcleg">[\s\S]*?)(<\/div>)/,(m,x,y)=>x+`<span><i class="ln"></i>${tcN("Note","குறிப்பு")}</span>`+y)}catch(e){}return h}}
/* search finds notes too */
{const _sa=searchAll;searchAll=function(q,...r){const res=_sa.call(this,q,...r);try{const s=String(q||"").trim().toLowerCase();if(s.length<2)return res;
  const N=(S.memos||[]).filter(n=>[n.title,n.text,...(n.items||[]).map(i=>i.t)].join(" ").toLowerCase().includes(s)),o=$("#over");if(!N.length||!o)return res;
  const h2=o.querySelector("h2");if(h2)h2.insertAdjacentHTML("afterend",N.slice(0,20).map(n=>`<div class="row" data-act="ntOpen" data-id="${esc(n.id)}"><div><b>📝 ${esc(ntTitle(n))}</b><small>Note${n.arch?" · archived":""}</small></div></div>`).join(""));
  o.querySelectorAll(".empty").forEach(e=>{if(/Nothing matches/.test(e.textContent))e.remove()})}catch(e){}return res}}

/* ---------- Home: a second row of shortcuts, and pinned notes ---------- */
{const _qa=qaRow;qaRow=function(...a){const h=_qa.apply(this,a),i=h.lastIndexOf("</div>");if(i<0)return h;
  const B=[["gNotes","📝","Notes"],["tools","🧰","Tools"],["gCal","📅","Calendar"],["gRem","⏰","Remind"],["gDiary","📔","Diary"]];
  return h.slice(0,i)+B.map(([a,ic,l])=>`<button data-act="${a}"><span class="qai" aria-hidden="true">${ic}</span>${l}</button>`).join("")+h.slice(i)}}
function blockEnd(h,q){if(q<0)return -1;let dpt=0;const re=/<div\b|<\/div>/g;re.lastIndex=q;let m;while((m=re.exec(h))){dpt+=m[0]=="</div>"?-1:1;if(dpt==0)return m.index+6}return -1}
{const _vh=vHome;vHome=function(...a){let h=_vh.apply(this,a);try{const P=ntList(false).filter(n=>n.pin).slice(0,3);if(P.length&&typeof h=="string"){
  const card=`<div class="card nthome" style="margin:0 0 12px"><div class="hbl"><b>📌 ${tcN("Pinned notes","குறிப்புகள்")}</b><button class="btn sm ghost" data-act="gNotes">${tcN("All notes","அனைத்தும்")} ›</button></div>${P.map(n=>{const c=ntCol(n);return `<div class="ntrow" data-act="ntOpen" data-id="${esc(n.id)}" role="button" style="${c?"--nc:"+c:""}"><b>${esc(ntTitle(n))}</b>${ntLine(n)?`<small>${esc(ntLine(n))}</small>`:""}</div>`}).join("")}</div>`;
  let i=blockEnd(h,h.indexOf('<div class="card tchome"'));if(i<0)i=blockEnd(h,h.indexOf('<div class="qa"'));if(i<0)i=h.indexOf("<h2>");h=i>=0?h.slice(0,i)+card+h.slice(i):card+h}}catch(e){}return h}}

/* ---------- Tools: small calculators ---------- */
const GADGETS=[["fx","💱","Money converter","QAR ⇄ INR at your rate, with the transfer fee"],["emi","🏦","EMI calculator","Monthly EMI, total interest, and what paying extra saves"],
  ["grat","🧾","Gratuity (Qatar)","End-of-service pay: 3 weeks’ basic pay a year"],["gold","🪙","Gold value","By grams, pavan or tola, with making charges"],
  ["split","🍽️","Split a bill","Each person’s share, with tip or service"],["goal","🎯","Savings goal","How much a month, or by when"],
  ["date","📅","Date calculator","Days between dates, add days, age"],["fd","📈","FD / RD maturity","Indian bank deposits, compounded quarterly"],
  ["land","📐","Land & area","Cent, ground, acre, sq ft and sq m"],["clock","🕒","World clock","Doha, India and other cities now"]];
const tN=id=>{const x=parseFloat(String(v(id)).replace(/,/g,""));return isFinite(x)?x:0};
const tCur=(id,c)=>`<label for="${id}">Currency</label><select id="${id}">${["QAR","INR"].map(k=>`<option${k==(c||V())?" selected":""}>${k}</option>`).join("")}</select>`;
const kv2=(k,x)=>`<div class="kv"><span>${k}</span><b>${x}</b></div>`;
const tBig=(x,s)=>`<div class="tbig">${x}</div>${s?`<p class="note" style="margin:2px 0 8px">${s}</p>`:""}`;
const yM=m=>{m=Math.round(m);const y=Math.floor(m/12),r=m%12;return [y?y+(y==1?" year":" years"):"",r?r+(r==1?" month":" months"):""].filter(Boolean).join(" ")||"0 months"};
const isoD=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||"")?s:"";
function monthsTo(a,b){const A=new Date(a+"T12:00:00"),B=new Date(b+"T12:00:00");return (B.getFullYear()-A.getFullYear())*12+(B.getMonth()-A.getMonth())-(B.getDate()<A.getDate()?1:0)}
function ymd(a,b){const A=new Date(a+"T12:00:00"),B=new Date(b+"T12:00:00");let y=B.getFullYear()-A.getFullYear(),m=B.getMonth()-A.getMonth(),d=B.getDate()-A.getDate();
  if(d<0){m--;d+=new Date(B.getFullYear(),B.getMonth(),0).getDate()}if(m<0){y--;m+=12}return {y,m,d}}
const ymdT=o=>[o.y?o.y+(o.y==1?" year":" years"):"",o.m?o.m+(o.m==1?" month":" months"):"",o.d?o.d+(o.d==1?" day":" days"):""].filter(Boolean).join(", ")||"0 days";
const TZS=[["Doha","Asia/Qatar"],["India","Asia/Kolkata"],["Dubai","Asia/Dubai"],["Singapore","Asia/Singapore"],["London","Europe/London"],["New York","America/New_York"]];
function tzOff(tz,d){try{const P={};new Intl.DateTimeFormat("en-US",{timeZone:tz,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"}).formatToParts(d).forEach(x=>P[x.type]=x.value);
  return Math.round((Date.UTC(+P.year,+P.month-1,+P.day,+P.hour%24,+P.minute)-Math.floor(d.getTime()/6e4)*6e4)/6e4)}catch(e){return 0}}
const LAND=[["sqft","sq ft",1],["sqm","sq m",10.7639104],["sqyd","sq yard",9],["cent","cent",435.6],["ground","ground (Chennai)",2400],["acre","acre",43560],["ha","hectare",107639.104]];
const TF={
  fx:()=>`${F("t_a","Amount",1000,"number")}<label for="t_c">Convert</label><select id="t_c"><option value="QAR">QAR → INR</option><option value="INR">INR → QAR</option></select>${F("t_r","Rate: ₹ for 1 QAR",fx(),"number")}${F("t_f","Transfer fee in QAR (if any)","","number",'placeholder="0"')}`,
  emi:()=>`${F("t_p","Loan amount",500000,"number")}${F("t_i","Interest rate a year (%)",9,"number")}${F("t_n","Months",60,"number")}${F("t_x","Extra paid each month (optional)","","number",'placeholder="0"')}${tCur("t_c","INR")}`,
  grat:()=>`${F("t_b","Last basic salary a month (QAR)","","number",'placeholder="e.g. 6000"')}${F("t_s","Joining date","","date")}${F("t_e","Last working day",today(),"date")}`,
  gold:()=>{const c=V();return `${F("t_w","Weight",8,"number")}<label for="t_u">Unit</label><select id="t_u"><option value="1">grams</option><option value="8">pavan / sovereign (8 g)</option><option value="11.6638">tola (11.66 g)</option></select>
    <label for="t_k">Purity</label><select id="t_k"><option value="22">22 carat (916)</option><option value="24">24 carat</option><option value="18">18 carat</option></select>${tCur("t_c",c)}
    ${F("t_r","Rate for 1 gram at that purity",Math.round(goldGram(c,22)||0)||"","number",'data-auto="1" placeholder="Today’s rate"')}${F("t_m","Making charges (%)","","number",'placeholder="0"')}<label class="tcchk"><input type="checkbox" id="t_g"> Add 3% GST (India)</label>`},
  split:()=>`${F("t_a","Bill total","","number",'placeholder="e.g. 240"')}${F("t_n","People",2,"number")}${F("t_t","Tip or service (%)","","number",'placeholder="0"')}<label for="t_r">Round each share up to</label><select id="t_r"><option value="0">no rounding</option><option value="1">1</option><option value="5">5</option><option value="10">10</option></select>${tCur("t_c")}`,
  goal:()=>`${F("t_g","Goal amount","","number",'placeholder="e.g. 50000"')}${F("t_s","Saved so far","","number",'placeholder="0"')}${F("t_d","Reach it by",isoAdd(today(),365),"date")}${F("t_m","Or: I can save each month","","number",'placeholder="optional"')}${tCur("t_c")}`,
  date:()=>`${F("t_1","From",today(),"date")}${F("t_2","To",isoAdd(today(),30),"date")}${F("t_n","Add or take away days from the first date","","number",'placeholder="e.g. 90 or -15"')}${F("t_b","Birth date (for age)","","date")}`,
  fd:()=>`<label for="t_k">Deposit</label><select id="t_k"><option value="fd">Fixed deposit (one amount)</option><option value="rd">Recurring deposit (every month)</option></select>${F("t_a","Amount (₹)",100000,"number")}${F("t_i","Interest rate a year (%)",7,"number")}${F("t_n","Months",12,"number")}`,
  land:()=>`${F("t_a","Area",1,"number")}<label for="t_u">Unit</label><select id="t_u">${LAND.map(([k,l])=>`<option value="${k}"${k=="cent"?" selected":""}>${l}</option>`).join("")}</select>`,
  clock:()=>`<div id="clk"></div>`};
const TCALC={
  fx(){const a=tN("t_a"),r=tN("t_r")||fx(),f=tN("t_f"),q=v("t_c")=="QAR";if(!(a>0))return `<p class="note">Enter an amount.</p>`;
    const out=q?a*r:a/r,pay=q?a+f:a/r+f,eff=q?out/(a+f):a/pay;
    return tBig(q?fmx(out,"INR"):fmx(out,"QAR"),`${q?fmx(a,"QAR"):fmx(a,"INR")} at ₹${r} a riyal`)+(f>0?kv2("You pay in all",fmx(pay,"QAR"))+kv2("Real rate after the fee","₹"+eff.toFixed(2)+" a riyal"):"")+
      kv2("Rate in the app","₹"+fx()+(S.cfg.rateAt?" · set "+fmt(S.cfg.rateAt):""))+(Math.abs(r-fx())>0.004?`<div class="acts"><button class="btn sm ghost" data-act="toolRate">Use ₹${r} in the app</button></div>`:"")},
  emi(){const P=tN("t_p"),i=tN("t_i"),n=Math.round(tN("t_n")),x=tN("t_x"),c=v("t_c")||"INR";if(!(P>0&&n>0))return `<p class="note">Enter the loan amount and months.</p>`;
    const r=i/1200,e=r?P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):P/n,tot=e*n;let h=tBig(fmx(Math.round(e),c)+" a month",`for ${yM(n)}`)+kv2("Total interest",fmx(Math.round(tot-P),c))+kv2("Total paid",fmx(Math.round(tot),c));
    if(x>0){let b=P,m=0,it=0;while(b>0.005&&m<1200){const k=b*r;it+=k;b=b+k-e-x;m++}
      h+=`<p class="note" style="margin:8px 0 0">Paying ${fmx(x,c)} more each month: done in ${yM(m)}, ${n-m>0?yM(n-m)+" sooner":"about the same time"}, and ${fmx(Math.max(0,Math.round(tot-P-it)),c)} less interest.</p>`}
    return h},
  grat(){const b=tN("t_b"),s=isoD(v("t_s")),e=isoD(v("t_e"))||today();if(!(b>0)||!s)return `<p class="note">Enter your basic salary and joining date.</p>`;if(e<s)return `<p class="note">The last day is before the joining date.</p>`;
    const days=dl(e)-dl(s)+1,yrs=days/365,o=ymd(s,isoAdd(e,1)),per=b/30*21;
    if(yrs<1)return tBig("Not due yet",`Gratuity starts after one full year of service: from ${fmt(isoAdd(s,365))}.`)+kv2("Service so far",ymdT(o));
    return tBig(fmx(Math.round(per*yrs),"QAR"),`for ${ymdT(o)} of service`)+kv2("Per year (21 days’ basic)",fmx(Math.round(per),"QAR"))+kv2("Daily basic pay (basic ÷ 30)",fmx(Math.round(b/30*100)/100,"QAR"))+
      `<p class="note" style="margin:8px 0 0">Qatar Labour Law, Article 54: at least three weeks of the last basic wage for each year, after one year; part years count in proportion. Your contract may give more; unpaid leave may not count.</p>`},
  gold(){const g=tN("t_w")*(+v("t_u")||1),k=+v("t_k")||22,c=v("t_c")||"INR",r=tN("t_r"),mk=tN("t_m");if(!(g>0))return `<p class="note">Enter the weight.</p>`;
    if(!(r>0))return `<p class="note">Enter today’s rate for 1 gram${S.mk&&S.mk.g?"":" (the app fills it in once it has fetched gold prices on the Invest tab)"}.</p>`;
    const val=g*r,m=val*mk/100,gst=$("#t_g")&&$("#t_g").checked?(val+m)*0.03:0;
    return tBig(fmx(Math.round(val+m+gst),c),`${(Math.round(g*1000)/1000)} g of ${k} carat${g>=8?" · "+(Math.round(g/8*100)/100)+" pavan":""}`)+kv2("Gold",fmx(Math.round(val),c))+(m?kv2("Making charges",fmx(Math.round(m),c)):"")+(gst?kv2("GST 3%",fmx(Math.round(gst),c)):"")+
      (S.mk&&S.mk.g?`<p class="note" style="margin:8px 0 0">Shop rate worked out from the live gold price of ${fmt(S.mk.date||today())}. Change it to your jeweller’s rate if it differs.</p>`:"")},
  split(){const a=tN("t_a"),n=Math.max(1,Math.round(tN("t_n"))),t=tN("t_t"),rd=+v("t_r")||0,c=v("t_c")||V();if(!(a>0))return `<p class="note">Enter the bill total.</p>`;
    const tot=a*(1+t/100);let s=tot/n;if(rd)s=Math.ceil(s/rd)*rd;else s=Math.round(s*100)/100;const o=$("#tool_out");if(o)o.dataset.share=s;
    return tBig(fmx(s,c)+" each",`${n} people · total ${fmx(Math.round(tot*100)/100,c)}${t?" with "+t+"%":""}`)+(rd&&s*n>tot+0.004?kv2("Extra collected",fmx(Math.round((s*n-tot)*100)/100,c)):"")+`<div class="acts"><button class="btn sm ghost" data-act="toolSplitAdd">Add my share as an expense</button></div>`},
  goal(){const g=tN("t_g"),sv=tN("t_s"),d=isoD(v("t_d")),m=tN("t_m"),c=v("t_c")||V(),left=g-sv;if(!(g>0))return `<p class="note">Enter the goal amount.</p>`;if(left<=0)return tBig("Done 🎉","You already have the whole amount.");
    let h="";if(d&&d>today()){const n=Math.max(1,monthsTo(today(),d));h+=tBig(fmx(Math.ceil(left/n),c)+" a month",`for ${yM(n)}, to have ${fmx(g,c)} by ${fmt(d)}`)}
    if(m>0){const n=Math.ceil(left/m),end=new Date();end.setMonth(end.getMonth()+n);h+=kv2(`Saving ${fmx(m,c)} a month`,`${yM(n)} · ${end.toLocaleDateString("en-GB",{month:"long",year:"numeric"})}`)}
    return (h||`<p class="note">Pick a date, or how much you can save each month.</p>`)+kv2("Still to save",fmx(Math.round(left),c))},
  date(){const a=isoD(v("t_1")),b=isoD(v("t_2")),n=Math.round(tN("t_n")),bd=isoD(v("t_b"));let h="";
    if(a&&b){const lo=a<b?a:b,hi=a<b?b:a,days=dl(hi)-dl(lo);let wq=0,wi=0;for(let i=0,d=lo;i<days&&i<40000;i++,d=isoAdd(d,1)){const w=new Date(d+"T12:00:00").getDay();if(w<=4)wq++;if(w>=1&&w<=5)wi++}
      h+=tBig(days+(days==1?" day":" days"),`${Math.floor(days/7)} weeks ${days%7} days · ${ymdT(ymd(lo,hi))}`)+kv2("Working days, Sun–Thu (Qatar)",wq)+kv2("Working days, Mon–Fri (India)",wi)}
    if(a&&n){const r=isoAdd(a,n);h+=kv2(`${fmt(a)} ${n>0?"+":"−"} ${Math.abs(n)} days`,new Date(r+"T12:00:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"}))}
    if(bd&&bd<=today()){const o=ymd(bd,today()),nx=new Date(bd+"T12:00:00");nx.setFullYear(new Date().getFullYear());if(iso(nx)<today())nx.setFullYear(nx.getFullYear()+1);
      h+=kv2("Age",ymdT(o))+kv2("Next birthday",fmt(iso(nx))+" · in "+(dl(iso(nx))-dl(today()))+" days")}
    return h||`<p class="note">Pick two dates.</p>`},
  fd(){const rd=v("t_k")=="rd",a=tN("t_a"),i=tN("t_i"),n=Math.round(tN("t_n"));if(!(a>0&&n>0))return `<p class="note">Enter the amount and months.</p>`;
    const q=1+i/400;let M=0,dep=0;if(rd){for(let k=1;k<=n;k++)M+=a*Math.pow(q,k/3);dep=a*n}else{M=a*Math.pow(q,n/3);dep=a}
    return tBig(fmx(Math.round(M),"INR"),`after ${yM(n)} at ${i}% a year`)+kv2(rd?"You put in":"Deposit",fmx(Math.round(dep),"INR"))+kv2("Interest earned",fmx(Math.round(M-dep),"INR"))+
      `<p class="note" style="margin:8px 0 0">Interest added every quarter, as Indian banks do. Tax (TDS) is not taken off; NRE deposits are tax-free in India.</p>`},
  land(){const a=tN("t_a"),u=LAND.find(x=>x[0]==v("t_u"))||LAND[0];if(!(a>0))return `<p class="note">Enter the area.</p>`;const ft=a*u[2];
    return tBig(nf(Math.round(ft*100)/100)+" sq ft",`${a} ${u[1]}`)+LAND.filter(x=>x[0]!=u[0]&&x[0]!="sqft").map(([k,l,f])=>kv2(l,nf(Math.round(ft/f*10000)/10000))).join("")+`<p class="note" style="margin:8px 0 0">1 cent = 435.6 sq ft · 1 ground = 2,400 sq ft · 1 acre = 100 cents</p>`},
  clock(){const d=new Date(),base=tzOff("Asia/Qatar",d);
    return TZS.map(([n,tz])=>{const t=d.toLocaleTimeString("en-US",{timeZone:tz,hour:"numeric",minute:"2-digit"}),day=d.toLocaleDateString("en-GB",{timeZone:tz,weekday:"short",day:"numeric",month:"short"}),df=tzOff(tz,d)-base;
      return `<div class="kv clk"><span>${n}<small>${day}</small></span><b>${t}<small>${df?(df>0?"+":"−")+Math.floor(Math.abs(df)/60)+(Math.abs(df)%60?":"+p2(Math.abs(df)%60):"")+" h":"Doha time"}</small></b></div>`}).join("")}};
function toolsSheet(){sheet(`<h2>🧰 ${tcN("Tools","கருவிகள்")}</h2><p class="sub">Quick calculators. Nothing here changes your entries unless you tap a button to add one.</p><div class="tools">${GADGETS.map(([k,i,n,s])=>`<button class="tool" data-act="toolOpen" data-id="${k}"><span aria-hidden="true">${i}</span><b>${esc(n)}</b><small>${esc(s)}</small></button>`).join("")}</div>`)}
function toolOpen(k){const T=GADGETS.find(x=>x[0]==k);if(!T)return toolsSheet();
  sheet(`<h2>${T[1]} ${esc(T[2])}</h2><p class="sub">${esc(T[3])}</p><div class="toolf" data-tool="${k}">${TF[k]()}</div><div id="tool_out" class="card toolout" aria-live="polite"></div><div class="acts"><button class="btn ghost" data-act="tools">‹ All tools</button></div>`);
  toolCalc(k);if(k=="clock"){const tick=()=>{if(!$("#clk"))return;toolCalc("clock");setTimeout(tick,20000)};setTimeout(tick,20000)}}
/* the result is only redrawn when it changes, so a tap on its button right after typing isn't lost */
function toolCalc(k){const o=$("#tool_out");if(!o||!TCALC[k])return;let h;try{h=TCALC[k]()}catch(e){console.warn("tool",e);h=`<p class="note">Check the numbers.</p>`}if(o.__h!==h){o.innerHTML=h;o.__h=h}}
function toolInput(e){const t=e.target,w=t&&t.closest&&t.closest("[data-tool]");if(!w)return;const k=w.dataset.tool;
  if(k=="gold"){if(t.id=="t_r")t.dataset.auto="0";else if((t.id=="t_k"||t.id=="t_c")&&$("#t_r")&&$("#t_r").dataset.auto!="0"){const g=goldGram(v("t_c"),+v("t_k")||22);if(g)$("#t_r").value=Math.round(g)}}
  toolCalc(k)}
document.addEventListener("input",toolInput);document.addEventListener("change",toolInput);

/* ---------- widgets: today's plan and what's coming up; the month; pinned notes ---------- */
wItems=function(d){const c=tcc(),secret=!!META.enc||!!S.cfg.hide,t=today(),R={hol:0,fest:1,bd:2,appt:3,rem:3,note:4,due:5,fast:6},L=[];
  tcEvents(d,d).forEach(e=>{if(e.done)return;if(e.k=="fast"&&(!c.fast||!W_FAST.has(e.f)))return;const tm=e.k=="rem"||e.k=="appt"?e.time||"":"";
    L.push({r:(R[e.k]??7)+(tm?0:0.5),t:tm,x:(tm?hm12(tm)+"  ":"")+e.ico+" "+e.n+(e.k=="appt"&&e.sub&&!secret&&rmFind(e.id)&&rmFind(e.id).place?" · "+rmFind(e.id).place:"")})});
  (tcDues(d.slice(0,7))[d]||[]).filter(u=>u.t!="fd"&&u.t!="rec"&&u.t!="recin").forEach(u=>L.push({r:5,t:"",x:"💳 "+u.n+(u.a&&!secret?" · "+fmx(u.a,u.c):"")}));
  if(d==t){const od=activeDues().filter(i=>i.date<t).length;if(od)L.push({r:4.6,t:"",x:"⚠️ "+od+(od==1?" due is overdue":" dues are overdue")})}
  return L.sort((a,b)=>a.r-b.r||String(a.t).localeCompare(String(b.t))).map(({t,x})=>({t,x}))};
const wLab=(d,n)=>n==isoAdd(d,1)?"Tomorrow":new Date(n+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});
function wUp(d,C){const L=[];for(let i=1;i<=21&&L.length<6;i++){const n=isoAdd(d,i),I=(C[n]||(C[n]=wItems(n))).filter(x=>!/^⚠️/.test(x.x));I.forEach(x=>{if(L.length<6)L.push({w:wLab(d,n),x:x.x.replace(/\s{2,}/g," ")})})}return L}
wPlan=function(){const days={},t=today(),C={};for(let i=0;i<7;i++){const d=isoAdd(t,i),L=C[d]||(C[d]=wItems(d)),up=wUp(d,C);
    days[d]={hd:new Date(d+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"})+(tcc().td?" · "+tcTd(d):""),items:L,up,
      next:up[0]?"Next · "+up[0].w+": "+up[0].x+(up.length>1?" +"+(up.length-1):""):"",none:"Nothing planned today ✨",over:"All done for today ✓"}}
  return days};
/* the month widget: a Tamil day and markers for each day from last month to four months ahead, and today's line */
let WCC={k:"",tam:{},ft:{}};
function wCal(){const c=tcc(),t=today(),ta=tcTa(),m0=t.slice(0,7),mAdd=(m,k)=>{const x=new Date(+m.slice(0,4),+m.slice(5)-1+k,1);return x.getFullYear()+"-"+p2(x.getMonth()+1)};
  const from=mAdd(m0,-1)+"-01",last=mAdd(m0,4),to=mEnd(last),key=[t,c.td?1:0,ta?1:0,c.place||""].join("|");if(WCC.k!=key)WCC={k:key,tam:{},ft:{}};
  const E=tcEvents(from,to),ev={};E.forEach(e=>(ev[e.d]=ev[e.d]||[]).push(e));const due={};for(let m=mAdd(m0,-1);m<=last;m=mAdd(m,1))Object.assign(due,tcDues(m));
  const days={},mt={};
  for(let d=from;d<=to;d=isoAdd(d,1)){const X=ev[d]||[];let tl="";
    if(c.td){if(WCC.tam[d]==null){const T=TC.tamil(d);WCC.tam[d]=T?(T.d==1?tcMS(T.m).slice(0,ta?3:4)+" 1":String(T.d)):""}tl=WCC.tam[d]}
    let f="";if(X.some(e=>e.k=="hol"))f+="h";if(X.some(e=>e.k=="fest"))f+="f";if(X.some(e=>(e.k=="rem"||e.k=="appt")&&!e.done))f+="r";if(X.some(e=>e.k=="bd"))f+="b";
    if((due[d]||[]).some(u=>u.t!="fd"))f+="d";if(X.some(e=>e.k=="note"&&!e.done))f+="n";const mo=X.find(e=>e.k=="fast"&&(e.f=="pournami"||e.f=="amavasai"));if(mo)f+=mo.f=="pournami"?"o":"a";
    if(tl||f)days[d]=[tl,f]}
  if(c.td)for(let m=mAdd(m0,-1);m<=last;m=mAdd(m,1)){try{const a=TC.tamil(m+"-01"),b=TC.tamil(mEnd(m));if(a&&b)mt[m]=tcMS(a.m)+(a.m!=b.m?" – "+tcMS(b.m):"")+" · "+tcYr(mEnd(m))}catch(e){}}
  const ft={};for(let i=0;i<14;i++){const d=isoAdd(t,i);if(!WCC.ft[d]){let a="",b="";try{const T=c.td?TC.tamil(d):null,P=TC.panch(d,c.place);
      a=new Date(d+"T12:00:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"short"})+(T?" · "+tcTd(d):"");b=tcN("Rahu kalam","ராகு காலம்")+" "+tcClock(P.rahu[0],P.tz)+" – "+tcClock(P.rahu[1],P.tz)}catch(e){}WCC.ft[d]={a,b}}
    const X=(ev[d]||[]).filter(e=>e.k!="fast"&&!e.done),o={...WCC.ft[d]};if(X.length)o.b=[X[0].ico+" "+X[0].n+(X.length>1?" +"+(X.length-1):""),o.b].filter(Boolean).join(" · ");ft[d]=o}
  return {v:1,wk:ta?["தி","செ","பு","வி","வெ","ச","ஞா"]:"MTWTFSS".split(""),mt,d:days,ft}}
function wNotes(){const L=ntList(false),P=L.filter(n=>n.pin),show=(P.length?P:L).slice(0,6),secret=!!META.enc;
  return {v:1,title:P.length?"📌 Pinned notes":"📝 Notes",empty:"Shopping lists, ideas and things to remember. Tap + Note to write one.",
    list:show.map(n=>({id:n.id,x:ntTitle(n),s:secret?"":ntLine(n),c:ntCol(n)||"#b8a24a"})),more:L.length>show.length?`+${L.length-show.length} more in the app`:""}}
nativeWidget=function(){if(!isApp())return;try{const days=wPlan(),t=today(),d=days[t],money=wMoney(),attn=wAttn();let cal="",notes="";
  try{cal=JSON.stringify(wCal())}catch(e){console.warn("calendar widget",e)}try{notes=JSON.stringify(wNotes())}catch(e){console.warn("notes widget",e)}
  NP("DueNative","setWidget",{line1:d?d.hd:"Personal Diary",line2:money,line3:d?d.items.map(x=>x.x).join("\n"):"",plan:JSON.stringify({v:2,label:"TODAY’S PLAN",up:"COMING UP",money,days}),attn,cal,notes}).catch(()=>{})}catch(e){console.warn("widget",e)}};
/* the widgets open a day, the calendar, a note, a new note or the notes */
{const _nl=nativeLaunch;nativeLaunch=async function(n,...a){if(!isApp()||$("#lock").innerHTML)return _nl.call(this,n,...a);
  let raw="";try{const r=await NP("DueNative","getLaunch");raw=(r&&r.data)||""}catch(e){}
  if(raw){try{const o=JSON.parse(raw),k=String(o.add||"");let m;if(!o.text&&!o.file&&!o.payid){
    if((m=k.match(/^day:(\d{4}-\d{2}-\d{2})$/))){tab="dates";ntV=false;tcRv=false;render();tcDay(m[1]);return}
    if(k=="cal"){ACT.gCal();scrollTo(0,0);return}if(k=="notes"){ACT.gNotes();return}if(k=="tools"){toolsSheet();return}
    if(k=="note:new"){ACT.gNotes();ACT.ntNew("");return}if((m=k.match(/^note:(.+)$/))){ACT.gNotes();ACT.ntOpen(m[1]);return}}}catch(e){}}
  const C=window.Capacitor,np=C.nativePromise;let used=false;C.nativePromise=function(p,m,...r){if(!used&&p=="DueNative"&&m=="getLaunch"){used=true;return Promise.resolve({data:raw})}return np.call(this,p,m,...r)};
  try{return await _nl.call(this,n,...a)}finally{C.nativePromise=np}}}

/* Tamil for the new words (only where missing) */
{const T42={"Calendar":"நாட்காட்டி","Remind":"நினைவூட்டு","Pinned notes":"பின் செய்த குறிப்புகள்","All notes":"அனைத்து குறிப்புகள்","Checklist":"பட்டியல்","Search notes":"குறிப்புகளில் தேடு","Payment review":"கட்டண சரிபார்ப்பு","Money converter":"பண மாற்றி","EMI calculator":"EMI கணக்கீடு","Gold value":"தங்க மதிப்பு","Split a bill":"பில் பகிர்வு","Savings goal":"சேமிப்பு இலக்கு","Date calculator":"தேதி கணக்கீடு","World clock":"உலக நேரம்","Land & area":"நிலம் & பரப்பு"};for(const k in T42)if(TA[k]==null)TA[k]=T42[k]}
NEW27.splice(0,NEW27.length,"🔔 One payment, one alert: when your bank SMS, bank app, Google Wallet and email all tell the same payment, you’re asked once","🧾 Payment review shows each payment once, with “Also told by” the other messages","🏠 Bigger, clearer widget: today’s plan, then what’s coming up in the next days","📅 New Calendar widget: the month with Tamil dates, holidays, festivals, reminders and birthdays","📝 Notes and checklists (Dues → Notes, or 📝 on Home), pinned on Home and on the new Notes widget","🧰 Tools: money converter, EMI, Qatar gratuity, gold value, split a bill, savings goal, dates, FD/RD, land area, world clock","🛡️ Sync fix: an entry made while a sync upload was running is no longer lost");
