/* ===== Version 43: arrange and hide (drag and drop), Google Calendar sync, countdowns, habits, panchangam and quick-add widgets ===== */

/* ---------- arranging: order and hidden things, per phone ---------- */
const UI=()=>S.cfg.ui=S.cfg.ui||{};
function uiOrder(list,key,hideKey){const u=UI(),ord=u[key]||[],hid=new Set(u[hideKey]||[]),pos=x=>{const i=ord.indexOf(x.k);return i<0?1000+list.indexOf(x):i};
  return list.slice().sort((a,b)=>pos(a)-pos(b)).map(x=>({...x,on:!!x.lock||!hid.has(x.k)}))}
let QA_ALL=[];
const qaParse=h=>{const m=String(h).match(/^([\s\S]*?<div class="qa"[^>]*>)([\s\S]*)(<\/div>)\s*$/);if(!m)return null;const B=[];
  (m[2].match(/<button\b[\s\S]*?<\/button>/g)||[]).forEach(b=>{const a=(b.match(/data-act="([^"]*)"/)||[])[1]||"",i=(b.match(/data-id="([^"]*)"/)||[])[1]||"";
    B.push({k:a+(i?":"+i:""),h:b,ic:(b.match(/<span class="qai"[^>]*>([\s\S]*?)<\/span>/)||[])[1]||"",l:b.replace(/<i class="qab">[\s\S]*?<\/i>/,"").replace(/<span class="qai"[^>]*>[\s\S]*?<\/span>/,"").replace(/<[^>]+>/g,"").trim()})});return {pre:m[1],B,post:m[3]}};
{const _qa=qaRow;qaRow=function(...a){const h=_qa.apply(this,a);try{const P=qaParse(h);if(!P)return h;QA_ALL=P.B;return P.pre+uiOrder(P.B,"qa","qaHide").filter(x=>x.on).map(x=>x.h).join("")+P.post}catch(e){return h}}}
const SEGS=[["dues","Dues"],["rem","Reminders"],["notes","Notes"],["subs","Subscriptions"],["docs","Documents"]];
tcSeg=function(active){const L=uiOrder(SEGS.map(([k,l])=>({k,l,lock:k=="dues"})),"seg","segHide").filter(x=>x.on||x.k==active);
  return `<div class="seg ${L.length==5?"seg5":L.length==4?"seg4":"segn"}" style="margin:0 0 12px">${L.map(x=>`<button class="btn sm ${active==x.k?"":"ghost"}" data-act="dview" data-id="${x.k}">${x.l}</button>`).join("")}</div>`};
function uiNav(){const n=$("#nav");if(!n)return;const u=UI(),ord=u.nav||[],hid=new Set(u.navHide||[]);
  n.querySelectorAll('button[data-act="tab"]').forEach(b=>{const k=b.dataset.id,i=ord.indexOf(k);b.style.order=String(i<0?50+TABS.findIndex(t=>t[0]==k):i);b.hidden=k!="home"&&hid.has(k)})}
{const _rd=render;render=function(...a){try{const h=UI().navHide||[];if(tab!="home"&&h.includes(tab))tab="home"}catch(e){}const r=_rd.apply(this,a);try{uiNav()}catch(e){}return r}}
const HOMEC=[["tchome","📅 Today on Home"],["nthome","📌 Pinned notes"],["cdhome","⏳ Countdowns"],["hbhome","✅ Habits"]];
{const _vh=vHome;vHome=function(...a){let h=_vh.apply(this,a);if(typeof h!="string")return h;try{const parts={};
  HOMEC.forEach(([k])=>{const q=h.indexOf('<div class="card '+k);if(q<0)return;const e=blockEnd(h,q);if(e<0)return;parts[k]=h.slice(q,e);h=h.slice(0,q)+"\u0001"+h.slice(e)});
  const cd=cdCard(),hb=hbCard();if(cd)parts.cdhome=cd;if(hb)parts.hbhome=hb;
  const L=uiOrder(HOMEC.map(([k,l])=>({k,l})),"home","homeHide").filter(x=>x.on&&parts[x.k]).map(x=>parts[x.k]).join("");
  let i=h.indexOf("\u0001");if(i<0){i=blockEnd(h,h.indexOf('<div class="qa"'));if(i<0)i=h.indexOf("<h2>");if(i<0)i=h.length}
  h=(h.slice(0,i)+L+h.slice(i)).replace(/\u0001/g,"")}catch(e){console.warn("home cards",e)}return h}}
{const _ts=toolsSheet;toolsSheet=function(){const L=uiOrder(GADGETS.map(g=>({k:g[0],g})),"tools","toolsHide").filter(x=>x.on);
  sheet(`<h2>🧰 ${tcN("Tools","கருவிகள்")}</h2><p class="sub">Quick calculators and trackers. Nothing here changes your entries unless you tap a button to add one.</p><div class="tools">${L.map(({g:[k,i,n,s]})=>`<button class="tool" data-act="toolOpen" data-id="${k}"><span aria-hidden="true">${i}</span><b>${esc(n)}</b><small>${esc(s)}</small></button>`).join("")}</div><div class="acts"><button class="btn sm ghost" data-act="uiOpen" data-id="tools">✏️ Arrange or hide tools</button></div>`)}}
/* the arrange screen: drag ⋮⋮ (or ↑ ↓) to move, untick to hide */
const UIK={qa:["qa","qaHide","Home buttons"],home:["home","homeHide","Home cards"],nav:["nav","navHide","Bottom tabs (Home always stays)"],seg:["seg","segHide","Dues tab views (Dues always stays)"],tools:["tools","toolsHide","Tools"]};
function uiItems(k){if(k=="qa"){try{qaRow()}catch(e){}return uiOrder(QA_ALL,"qa","qaHide")}
  if(k=="nav")return uiOrder(TABS.map(([x,l])=>({k:x,l,lock:x=="home"})),"nav","navHide");if(k=="seg")return uiOrder(SEGS.map(([x,l])=>({k:x,l,lock:x=="dues"})),"seg","segHide");
  if(k=="home")return uiOrder(HOMEC.map(([x,l])=>({k:x,l})),"home","homeHide");return uiOrder(GADGETS.map(g=>({k:g[0],l:g[2],ic:g[1]})),"tools","toolsHide")}
const dndList=(id,L)=>`<div class="dnd" data-dnd="${id}">${L.map(x=>`<div class="dndi${x.on?"":" off"}" data-k="${esc(x.k)}"><span class="dndh" aria-hidden="true">⋮⋮</span><span class="dndl">${x.ic?x.ic+" ":""}${esc(x.l)}</span>${x.lock?`<small class="note">always</small>`:`<input type="checkbox" data-dndon="${id}"${x.on?" checked":""} aria-label="Show ${esc(x.l)}">`}<button class="btn sm ghost" data-act="dndMove" data-id="${id}|-1" aria-label="Move ${esc(x.l)} up">↑</button><button class="btn sm ghost" data-act="dndMove" data-id="${id}|1" aria-label="Move ${esc(x.l)} down">↓</button></div>`).join("")}</div>`;
function uiOpen(only){sheet(`<h2>🧩 ${tcN("Arrange the app","செயலியை ஒழுங்கமை")}</h2><p class="sub">Put what you use first and hide what you don’t. Drag ⋮⋮ to move (or use ↑ ↓) and untick to hide. Hidden things are only hidden, never deleted.</p>
  ${Object.entries(UIK).filter(([k])=>!only||k==only).map(([k,[,,t]])=>`<h3>${t}</h3>${dndList(k,uiItems(k))}`).join("")}
  <div class="acts"><button class="btn ghost" data-act="uiReset" data-id="${only||""}">Back to the usual layout</button>${only?`<button class="btn ghost" data-act="uiOpen">Arrange everything</button>`:""}</div>`)}
function dndSave(id){const w=$(`[data-dnd="${id}"]`);if(!w||!UIK[id])return;const [ok,hk]=UIK[id],u=UI(),R=[...w.querySelectorAll(".dndi")];u[ok]=R.map(r=>r.dataset.k);
  u[hk]=R.filter(r=>{const c=r.querySelector("input[type=checkbox]");return c&&!c.checked}).map(r=>r.dataset.k);R.forEach(r=>{const c=r.querySelector("input[type=checkbox]");r.classList.toggle("off",!!c&&!c.checked)});save();render()}
let DND=null;
document.addEventListener("pointerdown",e=>{const h=e.target.closest&&e.target.closest(".dndh");if(!h)return;const row=h.closest(".dndi");if(!row)return;DND={row,list:row.parentNode,pid:e.pointerId};row.classList.add("drag");try{h.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()});
document.addEventListener("pointermove",e=>{if(!DND||e.pointerId!==DND.pid)return;e.preventDefault();const el=document.elementFromPoint(e.clientX,e.clientY),o=el&&el.closest&&el.closest(".dndi");if(!o||o===DND.row||o.parentNode!==DND.list)return;
  const r=o.getBoundingClientRect();DND.list.insertBefore(DND.row,e.clientY<r.top+r.height/2?o:o.nextSibling)},{passive:false});
const dndEnd=()=>{if(!DND)return;const d=DND;DND=null;d.row.classList.remove("drag");dndSave(d.list.dataset.dnd)};
document.addEventListener("pointerup",dndEnd);document.addEventListener("pointercancel",dndEnd);
document.addEventListener("change",e=>{const t=e.target;if(t&&t.dataset&&t.dataset.dndon)dndSave(t.dataset.dndon)});
/* hold a Home button to arrange them */
let lpT=null,lpDone=false;
document.addEventListener("pointerdown",e=>{const b=e.target.closest&&e.target.closest("#app .qa button");if(!b)return;clearTimeout(lpT);lpT=setTimeout(()=>{lpT=null;lpDone=true;uiOpen("qa")},650)});
["pointerup","pointercancel","scroll"].forEach(t=>document.addEventListener(t,()=>{clearTimeout(lpT);lpT=null},true));
document.addEventListener("click",e=>{if(lpDone){lpDone=false;if(e.target.closest&&e.target.closest("#app .qa")){e.stopPropagation();e.preventDefault()}}},true);
{const _st=settings;settings=function(...a){const r=_st.apply(this,a);try{const o=$("#over"),h=o&&o.querySelector("h2");if(h&&!o.querySelector('[data-act="uiOpen"]'))h.insertAdjacentHTML("afterend",`<div class="acts"><button class="btn ghost" data-act="uiOpen">🧩 Arrange the app: move and hide</button><button class="btn ghost" data-act="gcOpen">📆 Google Calendar</button></div>`)}catch(e){}return r}}

/* ---------- countdowns and habits (synced) ---------- */
COLLS.push("cdowns","habits");try{CLPARTS.push("cdowns","habits")}catch(e){}
const CDI=["🛫","🏠","🎂","💍","🎓","🎉","🪔","🏖️","💼","🏥","⭐","📅"],HBI=["🚶","💧","🙏","📖","🏃","🧘","🥗","💊","😴","🚭","💰","✅"];
let pickIco="";
const cdNext=c=>{if(!c.yearly)return c.date;const t=today();let d=t.slice(0,4)+c.date.slice(4);if(d<t)d=(+t.slice(0,4)+1)+c.date.slice(4);return d};
const cdLeft=c=>dl(cdNext(c))-dl(today());
const cdList=()=>(S.cdowns||[]).filter(c=>c.date&&(c.yearly||c.date>=today())).sort((a,b)=>cdLeft(a)-cdLeft(b));
function cdCard(){const L=cdList().slice(0,4);if(!L.length)return "";
  return `<div class="card cdhome" style="margin:0 0 12px"><div class="hbl"><b>⏳ ${tcN("Countdowns","நாள் எண்ணிக்கை")}</b><button class="btn sm ghost" data-act="cdOpen">${tcN("All","அனைத்தும்")} ›</button></div><div class="cdrow">${L.map(c=>{const n=cdLeft(c);
    return `<div class="cdc" data-act="cdEdit" data-id="${esc(c.id)}" role="button"><span aria-hidden="true">${esc(c.ico||"⏳")}</span><b>${n==0?tcN("Today","இன்று"):n}</b><small>${n==0?"":n==1?"day":"days"}</small><em>${esc(c.name)}</em></div>`}).join("")}</div></div>`}
const icoPick=(L,cur)=>`<div class="icos">${L.map(i=>`<button class="ico${cur==i?" on":""}" data-act="icoPick" data-id="${i}" aria-pressed="${cur==i}">${i}</button>`).join("")}</div>`;
function cdOpen(){const L=cdList(),P=(S.cdowns||[]).filter(c=>!L.includes(c)),row=c=>`<div class="row" data-act="cdEdit" data-id="${esc(c.id)}"><div><b>${esc(c.ico||"⏳")} ${esc(c.name)}</b><small>${fmt(cdNext(c))}${c.yearly?" · every year":""}</small></div><span class="chip">${L.includes(c)?cdLeft(c)+" days":"past"}</span></div>`;
  sheet(`<h2>⏳ ${tcN("Countdowns","நாள் எண்ணிக்கை")}</h2><p class="sub">Days left to a trip home, an exam, a wedding or any big day. The nearest ones show on Home.</p>${L.map(row).join("")||`<div class="empty">None yet.</div>`}
  <div class="acts"><button class="btn" data-act="cdEdit">+ Countdown</button></div>${P.length?`<details><summary>Past (${P.length})</summary>${P.map(row).join("")}</details>`:""}`)}
function cdForm(c){c=c||{};pickIco=c.ico||"🛫";sheet(`<h2>${c.id?"Countdown":"New countdown"}</h2>${F("cd_n","What is it?",c.name||"","text",'placeholder="e.g. Trip home"')}<label>Picture</label>${icoPick(CDI,pickIco)}
  ${F("cd_d","Date",c.date||isoAdd(today(),30),"date")}<label class="tcchk"><input type="checkbox" id="cd_y"${c.yearly?" checked":""}> Every year (birthday, anniversary)</label>
  <div class="acts"><button class="btn" data-act="cdSave" data-id="${esc(c.id||"")}">Save</button>${c.id?`<button class="btn del" data-act="cdDel" data-id="${esc(c.id)}">Delete</button>`:""}</div>`)}
const hbOn=(h,d)=>!!(h.days||{})[d];
function hbStreak(h){let n=0,d=today();if(!hbOn(h,d))d=plus(-1);while(hbOn(h,d)&&n<3660){n++;d=isoAdd(d,-1)}return n}
function hbCard(){const L=(S.habits||[]);if(!L.length)return "";const t=today();
  return `<div class="card hbhome" style="margin:0 0 12px"><div class="hbl"><b>✅ ${tcN("Habits today","இன்றைய பழக்கங்கள்")}</b><button class="btn sm ghost" data-act="hbOpen">${tcN("All","அனைத்தும்")} ›</button></div><div class="hbrow">${L.map(h=>{const on=hbOn(h,t),s=hbStreak(h);
    return `<button class="hbc${on?" on":""}" data-act="hbTick" data-id="${esc(h.id)}" aria-pressed="${on}"><span aria-hidden="true">${on?"✓":esc(h.ico||"✅")}</span>${esc(h.name)}${s>1?`<small>🔥${s}</small>`:""}</button>`}).join("")}</div></div>`}
function hbOpen(){const L=S.habits||[],D=Array.from({length:7},(_,i)=>plus(i-6));pickIco=pickIco&&HBI.includes(pickIco)?pickIco:"🚶";
  sheet(`<h2>✅ ${tcN("Habits","பழக்கங்கள்")}</h2><p class="sub">Small daily things: a walk, water, prayer, reading, no eating out. Tick them on Home; 🔥 counts the days in a row. Tap a box below to fix a past day.</p>
  ${L.length?`<div class="hbgrid"><span></span>${D.map(d=>`<small>${new Date(d+"T12:00:00").toLocaleDateString("en-GB",{weekday:"narrow"})}</small>`).join("")}<span></span>${L.map(h=>`<b>${esc(h.ico||"✅")} ${esc(h.name)}${hbStreak(h)>1?` <small>🔥${hbStreak(h)}</small>`:""}</b>${D.map(d=>`<button class="hbd${hbOn(h,d)?" on":""}" data-act="hbDay" data-id="${esc(h.id)}|${d}" aria-label="${esc(h.name)} ${fmt(d)}">${hbOn(h,d)?"✓":""}</button>`).join("")}<button class="btn sm ghost" data-act="hbDel" data-id="${esc(h.id)}" aria-label="Delete ${esc(h.name)}">✕</button>`).join("")}</div>`:`<div class="empty">No habits yet.</div>`}
  <h3>Add a habit</h3>${F("hb_n","Habit","","text",'placeholder="e.g. 30-minute walk" maxlength="40"')}${icoPick(HBI,pickIco)}<div class="acts"><button class="btn" data-act="hbAdd">Add</button></div>`)}
function hbSet(id,d,on){const h=(S.habits||[]).find(x=>x.id==id);if(!h)return null;const D={...(h.days||{})},lim=plus(-400);if(on)D[d]=1;else delete D[d];Object.keys(D).forEach(k=>{if(k<lim)delete D[k]});const n=stamp({...h,days:D},h);put("habits",n);save();return n}

/* ---------- Google Calendar: the app's dates in a calendar of a Google account on this phone ---------- */
const GCD={cal:"",rem:1,bd:1,due:1,note:1,fest:0,hol:0,fast:0,amt:1,auto:1,show:0};
const gcc=()=>({...GCD,...(S.cfg.gc||{})});
let gcCals=null,gcBusy=false,gcT=null,GCE=[],gcJ="";
const mNext=m=>{const d=new Date(+m.slice(0,4),+m.slice(5),1);return d.getFullYear()+"-"+p2(d.getMonth()+1)};
function gcBuild(){const c=gcc(),tc=tcc(),t=today(),from=isoAdd(t,-7),to=isoAdd(t,365),L=[],per={},seen=new Set();
  const push=(k,ti,d,o)=>{if(seen.has(k))return;seen.add(k);o=o||{};L.push({k,t:ti,d,tm:o.tm||"",dur:o.dur||30,all:!o.tm,loc:o.loc||"",desc:[o.desc||"","From Personal Diary"].filter(Boolean).join("\n")})};
  tcEvents(from,to,true).forEach(e=>{const kind=e.k=="appt"?"rem":e.k;if(!c[kind])return;if(e.k=="hol"&&!(e.h[0]=="q"?tc.qa:e.h[0]=="t"?tc.tn:tc.in))return;
    const g=e.k+":"+(e.id||e.n);if((per[g]=(per[g]||0)+1)>60)return;const r=(e.k=="rem"||e.k=="appt")&&e.id?rmFind(e.id):null;
    push(g+":"+e.d,(e.ico?e.ico+" ":"")+e.n+(e.n2?" · "+e.n2:""),e.d,{tm:r&&/^\d\d:\d\d$/.test(e.time||"")?e.time:"",dur:e.k=="appt"?60:15,loc:e.k=="appt"&&r?r.place||"":"",desc:e.sub||""})});
  if(c.note)(S.memos||[]).filter(n=>!n.arch&&n.date&&n.date>=from&&n.date<=to).forEach(n=>push("note:"+n.id,"📝 "+ntTitle(n),n.date,{desc:ntText(n).slice(0,900)}));
  if(c.due)for(let m=from.slice(0,7),i=0;i<14;i++,m=mNext(m))Object.values(tcDues(m)).flat().forEach(u=>{if(!u||u.d<from||u.d>to||u.t=="rec"||u.t=="recin")return;
    push("due:"+(u.id||u.n)+":"+u.d,(u.t=="fd"?"🏦 ":u.t=="doc"?"🪪 ":"💳 ")+u.n+(c.amt&&+u.a&&!S.cfg.hide?" · "+fmx(u.a,u.c):""),u.d,{desc:u.late?"Overdue":""})});
  return L}
async function gcSync(manual){if(!isApp()){if(manual)toast("Google Calendar works in the Android app");return}const c=gcc();if(!c.cal){if(manual)gcSheet();return}if(gcBusy)return;gcBusy=true;
  try{const ev=gcBuild(),h=c.cal+"|"+hash(JSON.stringify(ev));if(!manual&&h==S.cfg.gcH)return;if(manual)toast("Putting your dates in Google Calendar…");
    const r=await NP("DueNative","calSync",{cal:+c.cal,events:ev})||{};S.cfg.gcH=h;S.cfg.gcAt=Date.now();S.cfg.gcN=r.total!=null?r.total:ev.length;persist();
    if(manual){toast(`Google Calendar: ${r.added||0} added, ${r.changed||0} changed, ${r.removed||0} taken out`);if($("#gc_cal"))gcSheet()}}
  catch(e){if(manual)toast("Couldn’t reach the calendar: "+(e&&e.message||e))}finally{gcBusy=false}}
async function gcRead(){if(!isApp()||!gcc().show)return;try{const t=today(),f=new Date(isoAdd(t,-40)+"T00:00:00").getTime(),to=new Date(isoAdd(t,200)+"T00:00:00").getTime();
  const r=await NP("DueNative","calRead",{from:f,to,only:[]}),L=((r&&r.items)||[]).map(x=>{const b=new Date(+x.b);return {d:x.all?b.toISOString().slice(0,10):iso(b),tm:x.all?"":p2(b.getHours())+":"+p2(b.getMinutes()),n:String(x.t||"(no title)"),loc:String(x.loc||"")}}),j=JSON.stringify(L);
  if(j!=gcJ){gcJ=j;GCE=L;render()}}catch(e){console.warn("phone calendar",e)}}
function gcSheet(){const c=gcc(),C=(gcCals||[]).filter(x=>x.write);
  sheet(`<h2>📆 Google Calendar</h2><p class="sub">Puts your reminders, appointments, birthdays, dues and dated notes in a calendar of a Google account on this phone. Google Calendar then shows them on every device you sign in to. Events you make yourself are never changed.</p>${isApp()?"":`<p class="note">Works in the Android app.</p>`}
  <label for="gc_cal">Calendar to use</label><select id="gc_cal"><option value="">${gcCals?(C.length?"Choose a calendar":"No calendar you can write to"):"Tap Find calendars first"}</option>${C.map(x=>`<option value="${x.id}"${String(x.id)==String(c.cal)?" selected":""}>${esc(x.account)} · ${esc(x.name)}${/google/i.test(x.type)?"":" (this phone only)"}</option>`).join("")}${c.cal&&!C.some(x=>String(x.id)==String(c.cal))?`<option value="${esc(c.cal)}" selected>The calendar chosen before</option>`:""}</select>
  <div class="acts" style="margin-top:6px"><button class="btn sm ghost" data-act="gcFind">🔎 Find calendars</button></div><p class="note" style="margin-top:0">Pick the calendar of the Google account you want; the app never picks one for you.</p>
  <label>What goes in</label>${[["rem","Reminders and appointments"],["bd","Birthdays and special days"],["due","Dues, bills and renewals"],["note","Notes with a day"],["fest","Tamil festivals"],["hol","Holidays"],["fast","Fasting and temple days"],["amt","Amounts on dues"]].map(([k,l])=>`<label class="tcchk"><input type="checkbox" data-gc="${k}"${c[k]?" checked":""}> ${l}</label>`).join("")}
  <label class="tcchk"><input type="checkbox" data-gc="auto"${c.auto?" checked":""}> Keep it up to date by itself</label><label class="tcchk"><input type="checkbox" data-gc="show"${c.show?" checked":""}> Also show my phone calendar’s events in this app</label>
  <div class="acts"><button class="btn" data-act="gcNow">Sync now</button></div>${c.cal?`<div class="acts" style="margin-top:0"><button class="btn sm del" data-act="gcRemove">Take the app’s events out of that calendar</button></div>`:""}
  <p class="note">${S.cfg.gcAt?"Last synced "+new Date(S.cfg.gcAt).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})+" · "+(S.cfg.gcN||0)+" events from the app":"Not synced yet"}.</p>`)}
document.addEventListener("change",e=>{const t=e.target;if(!t)return;if(t.id=="gc_cal"){S.cfg.gc={...gcc(),cal:t.value};S.cfg.gcH="";persist();return}
  if(t.dataset&&t.dataset.gc){S.cfg.gc={...gcc(),[t.dataset.gc]:t.checked?1:0};S.cfg.gcH="";persist();if(t.dataset.gc=="show"){if(t.checked)gcRead();else{GCE=[];gcJ="";render()}}}});
{const _sv=save;save=function(...a){const r=_sv.apply(this,a);try{const c=gcc();if(c.cal&&c.auto&&isApp()){clearTimeout(gcT);gcT=setTimeout(()=>gcSync(false),15000)}}catch(e){}return r}}
{const _s43=start;start=function(...a){const r=_s43.apply(this,a);try{setTimeout(()=>{gcRead();const c=gcc();if(c.cal&&c.auto)gcSync(false)},6000)}catch(e){}return r}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState=="visible"&&isApp())setTimeout(()=>{try{gcRead()}catch(e){}},1500)});
/* the phone calendar's events in the app: calendar, day, Home, widgets */
{const _te=tcEvents;tcEvents=function(from,to,all,...r){const L=_te.call(this,from,to,all,...r);if(all||!GCE.length||!gcc().show)return L;try{let n=0;
  GCE.forEach(x=>{if(x.d>=from&&x.d<=to){n++;L.push({d:x.d,k:"gcal",n:x.n,ico:"📆",time:x.tm,sub:[x.tm?hm12(x.tm):"",x.loc,tcN("Phone calendar","தொலைபேசி நாட்காட்டி")].filter(Boolean).join(" · ")})}});
  if(n){const o={hol:0,fest:1,appt:2,gcal:2.5,rem:3,note:3.5,bd:4,fast:5};L.sort((a,b)=>a.d.localeCompare(b.d)||(o[a.k]??9)-(o[b.k]??9)||String(a.time||"").localeCompare(String(b.time||"")))}}catch(e){}return L}}
{const _dc=dueCal;dueCal=function(...a){let h=_dc.apply(this,a);try{if(typeof h!="string"||!h)return h;h=h.replace('<button class="btn sm ghost" data-act="tcSet">','<button class="btn sm ghost" data-act="gcOpen">📆 Google</button><button class="btn sm ghost" data-act="tcSet">');
  if(gcc().show&&GCE.length){const mon=dmon||today().slice(0,7);[...new Set(GCE.filter(x=>x.d.startsWith(mon)).map(x=>x.d))].forEach(d=>{h=h.replace(new RegExp('(data-id="'+d+'"[^>]*>(?:(?!</button>)[\\s\\S])*?<span class="tdots">)'),'$1<i class="g"></i>')})}}catch(e){}return h}}
{const _rp=remPage;remPage=function(...a){const h=_rp.apply(this,a);try{return h.replace('<button class="btn sm ghost" data-act="tcSet">⚙️</button>','<button class="btn sm ghost" data-act="gcOpen">📆 Google Calendar</button><button class="btn sm ghost" data-act="tcSet">⚙️</button>')}catch(e){return h}}}
{const _wc=wCal;wCal=function(...a){const o=_wc.apply(this,a);try{if(gcc().show)GCE.forEach(x=>{if(!o.d[x.d])o.d[x.d]=["",""];if(!o.d[x.d][1].includes("r"))o.d[x.d][1]+="r"})}catch(e){}return o}}

/* ---------- panchangam widget: today's Tamil date, tithi, star and Rahu kalam, two weeks ahead ---------- */
let WPC={k:"",v:null};
function wPanch(){const c=tcc(),ta=tcTa(),t=today(),key=[t,c.place||"",ta?1:0].join("|");if(WPC.k==key&&WPC.v)return WPC.v;const d={};
  for(let i=0;i<14;i++){const x=isoAdd(t,i);try{const P=TC.panch(x,c.place),T=TC.tamil(x),tl=ms=>tcClock(ms,P.tz),dt=new Date(x+"T12:00:00"),
      E=tcEvents(x,x,true).filter(e=>e.k=="fest"||(e.k=="hol"&&(e.h[0]=="t"?c.tn:e.h[0]=="q"?c.qa:c.in))||(e.k=="fast"&&W_FAST.has(e.f)));
    d[x]={a:(T?tcMS(T.m)+" "+T.d+" · ":"")+dt.toLocaleDateString("en-GB",{weekday:"long"}),g:dt.toLocaleDateString("en-GB",{day:"numeric",month:"long"})+" · "+tcYr(x),
      t:tcN("Tithi","திதி")+": "+TC.tithiName(P.t,ta)+(ta?" "+tl(P.te)+" வரை":" till "+tl(P.te)),s:tcN("Star","நட்சத்திரம்")+": "+TC.STAR[P.n][ta?1:0]+(ta?" "+tl(P.ne)+" வரை":" till "+tl(P.ne)),
      r:tcN("Rahu kalam","ராகு காலம்")+" "+tl(P.rahu[0])+" – "+tl(P.rahu[1]),y:tcN("Yamagandam","எமகண்டம்")+" "+tl(P.yama[0])+" – "+tl(P.yama[1])+" · "+tcN("Sunrise","சூரிய உதயம்")+" "+tl(P.sr),
      e:E.slice(0,2).map(e=>e.ico+" "+e.n).join(" · ")}}catch(e){}}
  WPC={k:key,v:{v:1,d}};return WPC.v}
nativeWidget=function(){if(!isApp())return;try{const days=wPlan(),t=today(),d=days[t],money=wMoney(),attn=wAttn();let cal="",notes="",panch="";
  try{cal=JSON.stringify(wCal())}catch(e){console.warn("calendar widget",e)}try{notes=JSON.stringify(wNotes())}catch(e){console.warn("notes widget",e)}try{panch=JSON.stringify(wPanch())}catch(e){console.warn("panchangam widget",e)}
  NP("DueNative","setWidget",{line1:d?d.hd:"Personal Diary",line2:money,line3:d?d.items.map(x=>x.x).join("\n"):"",plan:JSON.stringify({v:2,label:"TODAY’S PLAN",up:"COMING UP",money,days}),attn,cal,notes,panch}).catch(()=>{})}catch(e){console.warn("widget",e)}};

/* ---------- notes: speak instead of typing ---------- */
{const _nf=ntForm;ntForm=function(...a){const r=_nf.apply(this,a);try{if(isApp()){const b=$('#over [data-act="ntItAdd"]');if(b)b.insertAdjacentHTML("beforebegin",`<button class="btn sm ghost" data-act="ntDict">🎤 Speak</button>`)}}catch(e){}return r}}

/* ---------- tools list: trackers and Google Calendar too ---------- */
GADGETS.push(["cd","⏳","Countdowns","Days left to trips, birthdays and big days"],["hb","✅","Habits","Tick daily habits and keep a streak"],["gc","📆","Google Calendar","Your dates in your Google Calendar"]);
{const _to=toolOpen;toolOpen=function(k,...a){if(k=="cd")return cdOpen();if(k=="hb")return hbOpen();if(k=="gc")return ACT.gcOpen();return _to.call(this,k,...a)}}

Object.assign(ACT,{
  uiOpen(k){uiOpen(UIK[k]?k:"")},
  uiReset(k){const u=UI();Object.entries(UIK).filter(([x])=>!k||x==k).forEach(([,[a,b]])=>{delete u[a];delete u[b]});save();render();uiOpen(k||"");toast("Back to the usual layout")},
  dndMove(id,el){const [list,dir]=String(id).split("|"),row=el&&el.closest(".dndi");if(!row)return;if(+dir<0&&row.previousElementSibling)row.parentNode.insertBefore(row,row.previousElementSibling);else if(+dir>0&&row.nextElementSibling)row.parentNode.insertBefore(row.nextElementSibling,row);dndSave(list)},
  icoPick(i,el){pickIco=i;const w=el&&el.closest(".icos");if(w)w.querySelectorAll(".ico").forEach(b=>{const on=b.dataset.id==i;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)})},
  cdOpen(){cdOpen()},cdEdit(id){cdForm(id?(S.cdowns||[]).find(c=>c.id==id):null)},
  cdSave(id){const n=v("cd_n").trim(),d=v("cd_d");if(!n||!/^\d{4}-\d{2}-\d{2}$/.test(d))return toast("Enter a name and a date");const old=id?(S.cdowns||[]).find(c=>c.id==id):null;
    put("cdowns",stamp({...(old||{}),id:id||uid(),name:n.slice(0,60),date:d,ico:pickIco||"⏳",yearly:$("#cd_y").checked?1:0},old));save();render();cdOpen()},
  cdDel(id){trash("cdowns",id);save();render();cdOpen();undoDel(id,"Countdown deleted")},
  hbOpen(){hbOpen()},
  hbTick(id){const h=(S.habits||[]).find(x=>x.id==id);if(!h)return;const n=hbSet(id,today(),!hbOn(h,today()));render();if(n&&hbOn(n,today())){const s=hbStreak(n);toast(s>1?`🔥 ${s} days in a row`:"Ticked for today")}},
  hbDay(k){const [id,d]=String(k).split("|"),h=(S.habits||[]).find(x=>x.id==id);if(!h||!d||d>today())return;hbSet(id,d,!hbOn(h,d));render();hbOpen()},
  hbAdd(){const n=v("hb_n").trim();if(!n)return toast("Name the habit");put("habits",stamp({id:uid(),name:n.slice(0,40),ico:pickIco||"✅",days:{}}));save();render();pickIco="";hbOpen()},
  hbDel(id){trash("habits",id);save();render();hbOpen();undoDel(id,"Habit deleted")},
  gcOpen(){gcSheet()},
  async gcFind(){if(!isApp())return toast("Works in the Android app");try{const r=await NP("DueNative","calList");gcCals=(r&&r.items)||[];gcSheet();if(!gcCals.length)toast("No calendars found. Add your Google account in the phone’s Settings, then try again")}catch(e){toast(String(e&&e.message||e))}},
  gcNow(){if(!gcc().cal)return toast("Choose a calendar first");gcSync(true)},
  async gcRemove(){try{await NP("DueNative","calSync",{cal:-1,events:[]});S.cfg.gc={...gcc(),cal:""};S.cfg.gcH="";S.cfg.gcAt=0;persist();toast("The app’s events were taken out of that calendar");gcSheet()}catch(e){toast(String(e&&e.message||e))}},
  async ntDict(){try{const r=await NP("DueNative","listen",{lang:S.cfg.vlang=="ta"?"ta-IN":"en-IN",prompt:"Speak your note"});if(r&&r.text){const x=$("#nt_x");if(x)x.value=(x.value.trim()?x.value.replace(/\s+$/,"")+"\n":"")+r.text}}catch(e){}}
});
{const T43={"Arrange the app":"செயலியை ஒழுங்கமை","Countdowns":"நாள் எண்ணிக்கை","Habits":"பழக்கங்கள்","Google Calendar":"கூகுள் நாட்காட்டி","Home buttons":"முகப்பு பொத்தான்கள்","Home cards":"முகப்பு அட்டைகள்","Tools":"கருவிகள்"};for(const k in T43)if(TA[k]==null)TA[k]=T43[k]}
NEW27.splice(0,NEW27.length,"🧩 Arrange the app: drag Home buttons, Home cards, bottom tabs, Dues views and tools into your order, and hide what you don’t use (Settings → Arrange, or hold a Home button)","📆 Google Calendar: your reminders, appointments, birthdays, dues and dated notes go into the Google account calendar you choose, and stay up to date","📆 Your phone calendar’s events can show in the app’s calendar, day view and widgets too","⏳ Countdowns to trips, birthdays and big days, on Home","✅ Habits with a daily tick and a 🔥 streak, on Home","🪔 New Panchangam widget: Tamil date, tithi, star, Rahu kalam and Yamagandam","➕ New one-tap Add expense widget","🎤 Speak a note instead of typing");
