/* ===== Version 40b: the calendar with Tamil dates, holidays and festivals; reminders and appointments;
   birthdays and dates imported from contacts, calendar files or a list ===== */
COLLS.push("rems");try{CLPARTS.push("rems")}catch(e){}
const TCD={qa:1,tn:1,in:1,fest:1,fast:1,bd:1,td:1,place:"doha",al:1,alEve:0,alFast:0};
const tcc=()=>({...TCD,...((S.cfg&&S.cfg.tc)||{})});
const tcTa=()=>typeof taOn=="function"&&taOn();
const tcN=(en,ta)=>tcTa()&&ta?ta:en;
const tcDev=()=>{if(!S.cfg.dev){S.cfg.dev=uid();save()}return S.cfg.dev};
const tcMS=m=>{const n=TC.MON[m];return tcTa()?n[1]:n[0]};
const tcTd=iso=>{const t=TC.tamil(iso);return t?tcMS(t.m)+" "+t.d:""};
const tcYr=iso=>{const t=TC.tamil(iso);if(!t)return "";const y=TC.YRS[t.y];return tcTa()?y[1]+" ஆண்டு":y[0]+" year"};
const tcClock=(ms,tz)=>{const d=new Date(ms+tz*36e5);let h=d.getUTCHours(),m=d.getUTCMinutes();const ap=h<12?"AM":"PM";h=h%12||12;return h+":"+String(m).padStart(2,"0")+" "+ap};
const hm12=t=>{if(!t)return "";const [h,m]=t.split(":").map(Number);return (h%12||12)+":"+String(m).padStart(2,"0")+" "+(h<12?"AM":"PM")};
const tcWd=iso=>{const w=new Date(iso+"T12:00:00").getDay();return tcTa()?TC.WD[w][1]:TC.WD[w][0]};
const tcDayLab=iso=>{const n=dl(iso);return n==0?tcN("Today","இன்று"):n==1?tcN("Tomorrow","நாளை"):new Date(iso+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"})};

/* ---------- reminders and appointments ---------- */
const APPTC=[["doctor","🩺","Doctor"],["hospital","🏥","Hospital"],["dentist","🦷","Dentist"],["lab","🧪","Lab test or scan"],["embassy","🛂","Embassy or consulate"],["govt","🏛️","Visa, QID or government office"],["bank","🏦","Bank"],["school","🏫","School"],["work","💼","Work or meeting"],["function","💐","Function or wedding"],["temple","🛕","Temple or pooja"],["travel","✈️","Travel"],["car","🚗","Car service"],["other","📌","Other"]];
const REMC=[["personal","📝","Personal"],["family","👪","Family"],["medicine","💊","Medicine"],["bills","💳","Bills"],["temple","🪔","Temple or fasting"],["work","💼","Work"],["other","⏰","Other"]];
const REPS=[["","Does not repeat"],["d","Every day"],["w","Every week"],["m","Every month"],["y","Every year"],["f:pournami","Every Pournami"],["f:amavasai","Every Amavasai"],["f:ekadasi","Every Ekadasi"],["f:pradosham","Every Pradosham"],["f:sashti","Every Sashti"],["f:sankatahara","Every Sankatahara Chathurthi"],["f:shivaratri","Every Masa Shivaratri"],["f:karthigai","Every Karthigai star day"],["ts","Every year, by Tamil month and star"],["tt","Every year, by Tamil month and tithi"]];
const BEF=[["0","At the time"],["10","10 minutes before"],["30","30 minutes before"],["60","1 hour before"],["120","2 hours before"],["1440","1 day before"],["2880","2 days before"],["10080","1 week before"]];
const rmIco=r=>((r.kind=="appt"?APPTC:REMC).find(c=>c[0]==r.cat)||[0,r.kind=="appt"?"📅":"⏰"])[1];
const rmRep=r=>{if(r.rep=="ts")return `Every year: ${tcMS(+r.rtm)} month, ${tcN(...TC.STAR[+r.rnak]||["",""])} star`;if(r.rep=="tt")return `Every year: ${tcMS(+r.rtm)} month, ${TC.tithiName(+r.rti,tcTa())}`;const o=REPS.find(x=>x[0]==(r.rep||""));return o&&r.rep?o[1]:""};
const rmIsDone=(r,d)=>r.rep?(r.doneOn||[]).includes(d):r.st=="done";
/* the days a reminder falls on between two dates */
function rmOcc(r,from,to){const out=[],st=r.date;if(!st||r.st=="cancel")return out;const end=r.until&&r.until<to?r.until:to,rep=r.rep||"";if(from<st)from=st;if(from>end)return out;
  if(!rep){if(st>=from&&st<=end)out.push(st);return out}
  if(rep=="d"){let d=from;for(let k=0;d<=end&&k<400;k++,d=isoAdd(d,1))out.push(d);return out}
  if(rep=="w"){let d=isoAdd(st,Math.max(0,Math.floor((Date.parse(from)-Date.parse(st))/(7*864e5)))*7);for(let k=0;d<=end&&k<300;k++,d=isoAdd(d,7))if(d>=from)out.push(d);return out}
  if(rep=="m"){const dd=+st.slice(8);let y=+from.slice(0,4),m=+from.slice(5,7)-1;for(let k=0;k<80;k++){const last=new Date(Date.UTC(y,m+1,0)).getUTCDate(),d=y+"-"+p2(m+1)+"-"+p2(Math.min(dd,last));if(d>end)break;if(d>=from)out.push(d);m++;if(m>11){m=0;y++}}return out}
  if(rep=="y"){const md=st.slice(5);for(let y=+from.slice(0,4);y<=+end.slice(0,4);y++){let d=y+"-"+md;if(md=="02-29"&&!(y%4==0&&(y%100!=0||y%400==0)))d=y+"-02-28";if(d>=from&&d<=end)out.push(d)}return out}
  if(rep.startsWith("f:")){const f=rep.slice(2);for(let y=+from.slice(0,4);y<=+end.slice(0,4);y++)TC.fasts(y).forEach(x=>{if(x.f==f&&x.d>=from&&x.d<=end)out.push(x.d)});return out}
  if(rep=="ts"||rep=="tt"){for(let y=+from.slice(0,4)-1;y<=+end.slice(0,4);y++){const d=rep=="ts"?TC.starDay(y,+r.rtm,+r.rnak):TC.tithiDay(y,+r.rtm,+r.rti);if(d&&d>=from&&d<=end&&!out.includes(d))out.push(d)}return out.sort()}
  return out}
const rmNext=r=>{if(!r.rep)return r.st=="done"||r.st=="cancel"?"":r.date;return rmOcc(r,today(),plus(800)).find(d=>!rmIsDone(r,d))||""};
const rmAt=(r,d)=>{const [y,m,dd]=d.split("-").map(Number),[h,mi]=(r.time||"08:00").split(":").map(Number);return new Date(y,m-1,dd,h,mi,0,0).getTime()};

/* ---------- everything on the calendar between two dates ---------- */
const tcTok=s=>String(s||"").toLowerCase().replace(/[^a-z ]/g," ").split(/\s+/).filter(w=>w.length>=5);
function tcEvents(from,to,all){const c=all?{...TCD,fast:1}:tcc(),L=[];
  for(let Y=+from.slice(0,4);Y<=+to.slice(0,4);Y++){
    const H=holidays(Y).filter(h=>h.d>=from&&h.d<=to&&(h.h[0]=="q"?c.qa:h.h[0]=="t"?c.tn:c.in)).map(h=>({d:h.d,k:"hol",h:h.h,n:h.n,ico:h.h[0]=="q"?"🇶🇦":h.h=="in"?"🇮🇳":"🏛️",sub:tcN(...HOLK[h.h])}));
    L.push(...H);
    if(c.fest)TC.fest(Y).forEach(f=>{if(f.d<from||f.d>to)return;const tk=tcTok(f.n),dup=H.find(h=>h.d==f.d&&tcTok(h.n).some(w=>tk.includes(w)));if(dup){dup.n2=tcN(f.n,f.ta);return}L.push({d:f.d,k:"fest",n:tcN(f.n,f.ta),ico:"🪔",sub:tcN("Tamil festival","தமிழ்ப் பண்டிகை")})});
    if(c.fast)TC.fasts(Y).forEach(f=>{if(f.d>=from&&f.d<=to)L.push({d:f.d,k:"fast",f:f.f,n:tcN(f.n,f.ta),ico:TC.FAST[f.f][2],sub:tcN("Fasting and temple day","விரத நாள்")})});
    if(c.bd)(S.pdays||[]).forEach(p=>{if(!p.md)return;let d=Y+"-"+p.md;if(p.md=="02-29"&&!(Y%4==0&&(Y%100!=0||Y%400==0)))d=Y+"-02-28";if(d<from||d>to)return;const k=PDK.find(x=>x[0]==p.kind)||PDK[2];
      L.push({d,k:"bd",n:p.person+(p.kind=="other"&&p.note?": "+p.note:""),ico:k[2],sub:k[1]+(p.year&&Y>p.year?" · "+(Y-p.year)+(p.kind=="anniv"?" years":p.kind=="birthday"?" years old":" years"):""),id:p.id})})}
  (S.rems||[]).forEach(r=>rmOcc(r,from,to).forEach(d=>L.push({d,k:r.kind,n:r.title,time:r.time,ico:rmIco(r),sub:[r.time?hm12(r.time):"",r.kind=="appt"?r.place:"",rmRep(r)].filter(Boolean).join(" · "),id:r.id,done:rmIsDone(r,d)})));
  const ord={hol:0,fest:1,appt:2,rem:3,bd:4,fast:5};return L.sort((a,b)=>a.d.localeCompare(b.d)||ord[a.k]-ord[b.k]||String(a.time||"").localeCompare(String(b.time||"")))}

/* ---------- the month calendar on the Dues page ---------- */
function tcDues(mon){const t=today(),by={};upcoming(mon+"-01",mEnd(mon),false).filter(u=>u.t!="rec"&&u.t!="recin").forEach(u=>{(by[u.d]=by[u.d]||[]).push(u)});
  S.docs.forEach(d=>{if(d.exp&&d.exp.startsWith(mon))(by[d.exp]=by[d.exp]||[]).push({d:d.exp,n:d.name+" expires",a:0,c:"INR",t:"doc",id:d.id,late:d.exp<t})});
  activeDues().forEach(i=>{if(i.date<t&&i.date.startsWith(mon)&&!(by[i.date]||[]).some(u=>u.id==i.id))(by[i.date]=by[i.date]||[]).push({d:i.date,n:i.name,a:+i.amt||0,c:i.cur,t:"due",id:i.id,late:1})});return by}
function tcCal(){if(!dmon)dmon=today().slice(0,7);const t=today(),c=tcc(),by=tcDues(dmon),E=tcEvents(dmon+"-01",mEnd(dmon)),ev={};E.forEach(e=>(ev[e.d]=ev[e.d]||[]).push(e));
  const off=(new Date(+dmon.slice(0,4),+dmon.slice(5)-1,1).getDay()+6)%7,tot=Object.values(by).flat().filter(u=>u.t!="fd").reduce((s,u)=>s+iv(u.a,u.c),0),n=dim(dmon),f=dmon+"-01",l=dmon+"-"+p2(n);
  const cells=Array.from({length:n},(_,k)=>{const d=k+1,iso_=dmon+"-"+p2(d),U=by[iso_],X=ev[iso_]||[],tm=c.td?TC.tamil(iso_):null,hol=X.some(e=>e.k=="hol"),
      dots=[X.some(e=>e.k=="fest")?"f":"",X.some(e=>(e.k=="rem"||e.k=="appt")&&!e.done)?"r":"",X.some(e=>e.k=="bd")?"b":""].filter(Boolean).map(k=>`<i class="${k}"></i>`).join(""),
      moon=X.find(e=>e.k=="fast"&&(e.f=="pournami"||e.f=="amavasai")),lab=[fmt(iso_),tm?tcMS(tm.m)+" "+tm.d:"",...X.map(e=>e.n),...(U||[]).map(u=>u.n)].filter(Boolean).join(", ");
    return `<button class="tcd${hol?" hol":""}${iso_==t?" tod":""}${U?(U.some(u=>u.late||u.d<t)?" dlate":" ddue"):""}" data-act="tcDay" data-id="${iso_}" aria-label="${esc(lab)}"><b>${d}</b>${tm?`<small>${tm.d==1?esc(tcMS(tm.m).slice(0,tcTa()?3:4))+" 1":tm.d}${moon?(moon.f=="pournami"?" ○":" ●"):""}</small>`:""}<span class="tdots">${dots}</span></button>`}).join("");
  const span=c.td?`<p class="note tcspan">${esc(tcTd(f))} – ${esc(tcTd(l))} · ${esc(tcYr(l))}</p>`:"";
  return `<div class="card tccard" style="margin-bottom:12px"><div class="mon" style="margin:0 0 4px"><button class="btn ghost sm" data-act="dmon" data-id="-1" aria-label="Previous month">‹</button><b>${mlong(dmon)} · ${fmr(tot)}</b><button class="btn ghost sm" data-act="dmon" data-id="1" aria-label="Next month">›</button></div>${span}
    <div class="tcal">${(tcTa()?["தி","செ","பு","வி","வெ","ச","ஞா"]:"MTWTFSS".split("")).map(x=>`<i class="cdh">${x}</i>`).join("")}${Array(off).fill("<i></i>").join("")}${cells}</div>
    <div class="tcleg"><span><i class="ld"></i>${tcN("Due","கட்டணம்")}</span><span><i class="lh"></i>${tcN("Holiday","விடுமுறை")}</span><span><i class="lf"></i>${tcN("Festival","பண்டிகை")}</span><span><i class="lr"></i>${tcN("Reminder","நினைவூட்டல்")}</span><span><i class="lb"></i>${tcN("Birthday","பிறந்தநாள்")}</span></div>
    <div class="acts" style="margin-top:8px"><button class="btn sm ghost" data-act="tcDay" data-id="${t}">${tcN("Today","இன்று")}</button><button class="btn sm ghost" data-act="tcImport">⬇️ ${tcN("Import dates","தேதிகள் இறக்குமதி")}</button><button class="btn sm ghost" data-act="tcSet">⚙️ ${tcN("Calendar","நாட்காட்டி")}</button></div></div>${tcSoon()}`}
dueCal=function(){try{return tcCal()}catch(e){console.warn("calendar",e);return ""}};
/* what's coming in the next two weeks, under the calendar */
function tcSoon(days){const L=tcEvents(today(),plus(days||14)).filter(e=>e.k!="fast"&&!e.done).slice(0,7);if(!L.length)return "";
  return `<h2>${tcN("Coming up","வரவிருப்பவை")}</h2>${L.map(tcRow).join("")}`}
const tcAct=e=>e.k=="rem"||e.k=="appt"?`data-act="rmOpen" data-id="${esc(e.id)}"`:e.k=="bd"?`data-act="pdEdit" data-id="${esc(e.id)}"`:`data-act="tcDay" data-id="${e.d}"`;
const tcRow=(e,noDay)=>`<div class="row tcr k-${e.k}${e.done?" done":""}" ${tcAct(e)}><div><b>${e.ico||""} ${esc(e.n)}${e.n2?` <span class="note">· ${esc(e.n2)}</span>`:""}</b><small>${[noDay?"":tcDayLab(e.d),e.sub].filter(Boolean).map(esc).join(" · ")}</small></div>${e.done?`<span class="chip">✓</span>`:""}</div>`;

/* ---------- one day: Tamil date, tithi and star, Rahu kalam, and what is on ---------- */
function tcDay(iso){if(!iso)iso=today();const c=tcc(),E=tcEvents(iso,iso),U=tcDues(iso.slice(0,7))[iso]||[],P=TC.panch(iso,c.place),tz=P.tz,T=TC.tamil(iso),ta=tcTa(),tl=ms=>tcClock(ms,tz);
  const kv=(k,v)=>`<div class="kv"><span>${k}</span><b>${v}</b></div>`,nt=(ms,from)=>ms-from>86400000?"":(dl(isoFrom(ms,tz))>dl(iso)?" "+tcN("(next day)","(மறுநாள்)"):"");
  const isoFrom=(ms,z)=>new Date(ms+z*36e5).toISOString().slice(0,10);
  const dueRows=U.map(u=>`<div class="row tcr k-due" data-act="${u.t=="emi"?"editLoan":u.t=="doc"?"editDoc":u.src=="sub"?"editSub":"editDate"}" data-id="${esc(u.id)}"><div><b>💳 ${esc(u.n)}</b><small>${u.a?fmx(u.a,u.c)+" · ":""}${u.late||iso<today()?tcN("Overdue","தவறிய கட்டணம்"):tcN("Due","கட்டணம்")}</small></div></div>`).join("");
  sheet(`<h2>${new Date(iso+"T12:00:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</h2>
    <p class="sub">${T?`<b>${esc(tcMS(T.m))} ${T.d}</b> · ${esc(tcYr(iso))} · ${esc(TC.WD[T.wd][1])}`:""}</p>
    ${E.length||U.length?E.map(e=>tcRow(e,true)).join("")+dueRows:`<p class="note">${tcN("Nothing on this day yet.","இந்த நாளில் எதுவும் இல்லை.")}</p>`}
    <div class="card tcp" style="margin-top:10px">${kv(tcN("Tithi","திதி"),`${esc(TC.tithiName(P.t,ta))} ${ta?tl(P.te)+nt(P.te,P.sr)+" வரை":"till "+tl(P.te)+nt(P.te,P.sr)}, ${tcN("then","பின்")} ${esc(TC.tithiName(P.t2,ta))}`)}
      ${kv(tcN("Star","நட்சத்திரம்"),`${esc(TC.STAR[P.n][ta?1:0])} ${ta?tl(P.ne)+nt(P.ne,P.sr)+" வரை":"till "+tl(P.ne)+nt(P.ne,P.sr)}, ${tcN("then","பின்")} ${esc(TC.STAR[P.n2][ta?1:0])}`)}
      ${kv(tcN("Sunrise · sunset","சூரிய உதயம் · அஸ்தமனம்"),tl(P.sr)+" · "+tl(P.ss))}${kv(tcN("Rahu kalam","ராகு காலம்"),tl(P.rahu[0])+" – "+tl(P.rahu[1]))}${kv(tcN("Yamagandam","எமகண்டம்"),tl(P.yama[0])+" – "+tl(P.yama[1]))}${kv(tcN("Kuligai","குளிகை"),tl(P.kuli[0])+" – "+tl(P.kuli[1]))}
      <p class="note" style="margin:6px 0 0">${tcN(`Times for ${P.place}. Tamil dates as in the Tamil Nadu calendars; tithi and star by the sun and the moon.`,`${P.place} நேரம். தமிழ்நாடு நாட்காட்டி தேதிகள்.`)} <a href="#" data-act="tcSet">${tcN("Change place","இடம் மாற்று")}</a></p></div>
    <div class="acts"><button class="btn" data-act="rmNew" data-id="rem|${iso}">+ ${tcN("Reminder","நினைவூட்டல்")}</button><button class="btn ghost" data-act="rmNew" data-id="appt|${iso}">+ ${tcN("Appointment","சந்திப்பு")}</button></div>
    <div class="acts" style="margin-top:0"><button class="btn sm ghost" data-act="tcBday" data-id="${iso}">🎂 ${tcN("Birthday","பிறந்தநாள்")}</button><button class="btn sm ghost" data-act="tcDay" data-id="${isoAdd(iso,-1)}">‹ ${tcN("Day before","முந்தைய நாள்")}</button><button class="btn sm ghost" data-act="tcDay" data-id="${isoAdd(iso,1)}">${tcN("Next day","அடுத்த நாள்")} ›</button></div>`);
  if(ta)try{taNode($("#over"))}catch(e){}}

/* ---------- the reminder and appointment form ---------- */
let rmDraft=null;
function rmForm(r,kind,date){r=r||{};kind=kind||r.kind||"rem";const appt=kind=="appt",g=k=>r[k]==null?"":r[k],C=appt?APPTC:REMC,b=r.before||(appt?[1440,60]:[0]);
  sheet(`<h2>${r.id?(appt?"Edit appointment":"Edit reminder"):(appt?"New appointment":"New reminder")}</h2>
  <div class="seg" style="margin:0 0 6px"><button class="btn sm ${appt?"ghost":""}" data-act="rmKind" data-id="rem">⏰ Reminder</button><button class="btn sm ${appt?"":"ghost"}" data-act="rmKind" data-id="appt">📅 Appointment</button></div>
  ${F("rm_t",appt?"What (doctor, embassy, school meeting…)":"Remind me to",g("title"),"text",`maxlength="80" placeholder="${appt?"Dental check-up":"Pay school fee"}"`)}
  <div class="two"><div>${F("rm_d","Date",g("date")||date||today(),"date")}</div><div>${F("rm_tm",appt?"Time":"Time (optional)",g("time"),"time")}</div></div>
  ${appt?`<div class="two"><div>${F("rm_e","Ends (optional)",g("end"),"time")}</div><div>${SEL("rm_c","Type",C.map(c=>[c[0],c[1]+" "+c[2]]),g("cat")||"doctor")}</div></div>${F("rm_pl","Place",g("place"),"text",'maxlength="80" placeholder="Clinic, hospital, office"')}
    <div class="two"><div>${F("rm_w","With (doctor or person)",g("with"),"text",'maxlength="60"')}</div><div>${F("rm_ph","Phone (optional)",g("phone"),"tel")}</div></div>`:SEL("rm_c","Type",C.map(c=>[c[0],c[1]+" "+c[2]]),g("cat")||"personal")}
  ${SEL("rm_rp","Repeat",REPS,g("rep"))}<div id="rm_rpx">${rmRepX(r.rep,r,g("date")||date)}</div>
  <div class="two"><div>${SEL("rm_b1","Remind me",BEF,String(b[0]??0))}</div><div>${SEL("rm_b2","Also remind me",[["","No"],...BEF],b[1]!=null?String(b[1]):"")}</div></div>
  ${(S.fam||[]).length?SEL("rm_o","For",[["","Me or the family"],...S.fam.map(m=>[m.id,m.name])],g("own")):""}
  <label class="tcchk"><input type="checkbox" id="rm_me" ${r.dev?"checked":""}> Remind only on this phone</label>
  ${F("rm_n","Note (optional)",g("note"),"text",'maxlength="200"')}${r.id?stampNote(r):""}
  <div class="acts"><button class="btn" data-act="rmSave" data-id="${esc(r.id||"")}">Save</button>${r.id?`<button class="btn ghost" data-act="rmDoneT" data-id="${esc(r.id)}">${r.rep?"Done for "+esc(tcDayLab(rmNext(r)||r.date)):r.st=="done"?"Not done yet":appt?"Mark done":"Done"}</button>`:""}</div>
  ${r.id?`<div class="acts" style="margin-top:0">${appt?`<button class="btn sm ghost" data-act="rmFollow" data-id="${esc(r.id)}">+ Next visit</button>`:""}${r.phone?`<a class="btn sm ghost" href="tel:${esc(r.phone)}">📞 Call</a>`:""}${appt&&r.st!="cancel"?`<button class="btn sm ghost" data-act="rmCancel" data-id="${esc(r.id)}">Cancelled</button>`:""}<button class="btn sm del" data-act="rmDel" data-id="${esc(r.id)}">Delete</button></div>`:""}`)}
function rmRepX(rep,r,date){if(rep!="ts"&&rep!="tt")return "";r=r||{};const o=TC.dayOf(date||today());const tm=r.rtm!=null&&r.rtm!==""?r.rtm:o?o.tm:0;
  return `<div class="two"><div>${SEL("rm_mo","Tamil month",TC.MON.map((m,i)=>[i,m[0]+" · "+m[1]]),tm)}</div><div>${rep=="ts"?SEL("rm_nk","Star",TC.STAR.map((s,i)=>[i,s[0]+" · "+s[1]]),r.rnak!=null&&r.rnak!==""?r.rnak:o?o.n("sr"):0):SEL("rm_ti","Tithi",Array.from({length:30},(_,i)=>[i,TC.tithiName(i)]),r.rti!=null&&r.rti!==""?r.rti:o?o.t("apa"):0)}</div></div>
    <p class="note">${rep=="ts"?"For star birthdays: the day that star is on in that Tamil month (the second one if it comes twice).":"For a thithi: the day that tithi is on in the afternoon in that Tamil month (the second one if it comes twice)."}</p>`}
document.addEventListener("change",e=>{const t=e.target;if(!t||t.id!="rm_rp")return;const x=$("#rm_rpx");if(x)x.innerHTML=rmRepX(t.value,{},v("rm_d"))});
const rmRead=()=>({title:v("rm_t").trim(),date:v("rm_d"),time:v("rm_tm"),end:$("#rm_e")?v("rm_e"):"",place:$("#rm_pl")?v("rm_pl").trim():"",with:$("#rm_w")?v("rm_w").trim():"",phone:$("#rm_ph")?v("rm_ph").trim():"",cat:v("rm_c"),rep:v("rm_rp"),
  rtm:$("#rm_mo")?+v("rm_mo"):"",rnak:$("#rm_nk")?+v("rm_nk"):"",rti:$("#rm_ti")?+v("rm_ti"):"",before:[v("rm_b1"),v("rm_b2")].filter(x=>x!=="").map(Number),own:$("#rm_o")?v("rm_o"):"",mine:$("#rm_me")&&$("#rm_me").checked,note:v("rm_n").trim()});
function rmFind(id){return (S.rems||[]).find(x=>x.id==id)}
function rmMarkDone(id,occ,quiet){const r=rmFind(id);if(!r)return;const o={...r};if(r.rep){const d=occ||rmNext(r);if(!d)return;o.doneOn=[...new Set([...(r.doneOn||[]),d])].slice(-40)}else{o.st=r.st=="done"?"":"done";o.doneAt=Date.now()}
  put("rems",stamp(o,r));S.cfg.snz=(S.cfg.snz||[]).filter(z=>!(z.rem==id&&(!occ||z.occ==occ)));save();if(!quiet)sheet("");render();toast(o.st=="done"||r.rep?(r.kind=="appt"?"Appointment done":"Done"):"Marked not done")}
function rmSnooze(id,occ,n){const r=rmFind(id);if(!r)return;const at=Date.now()+10*6e4;S.cfg.snz=[...(S.cfg.snz||[]).filter(z=>z.at>Date.now()&&!(z.rem==id&&z.occ==occ)),{rem:id,occ:occ||"",at,title:(n&&n.title)||rmIco(r)+" "+r.title,body:(n&&n.body)||"Snoozed"}].slice(-20);save();toast("Snoozed for 10 minutes")}
Object.assign(ACT,{
  rmNew(id){const [k,d]=String(id||"rem|").split("|");rmDraft=null;rmForm(null,k||"rem",d||today())},
  rmOpen(id){const r=rmFind(id);if(r)rmForm(r)},
  rmKind(k){const cur=$("#rm_t")?{...rmRead(),id:"",before:null}:{};const id=$("#over [data-act=rmSave]")&&$("#over [data-act=rmSave]").dataset.id;const r=id?{...rmFind(id),...cur,id}:cur;rmForm({...r,kind:k,cat:""},k)},
  rmSave(id){const x=rmRead();if(!x.title)return toast("Add what to remind you about");if(!x.date)return toast("Add a date");if(x.end&&x.time&&x.end<x.time)return toast("The end time is before the start");
    const old=id?rmFind(id):null,kind=$("#over [data-act=rmKind][data-id=appt]")&&!$("#over [data-act=rmKind][data-id=appt]").classList.contains("ghost")?"appt":"rem";
    const o={...(old||{}),...x,id:id||uid(),kind,dev:x.mine?tcDev():""};delete o.mine;if(old&&(old.date!=o.date||old.rep!=o.rep))o.doneOn=[];
    put("rems",stamp(o,old));save();sheet("");render();const n=rmNext(o);toast(n?(kind=="appt"?"Appointment saved":"Reminder saved")+" · "+tcDayLab(n)+(o.time?" "+hm12(o.time):""):"Saved")},
  rmDel(id){trash("rems",id);save();sheet("");render();undoDel(id,"Deleted")},
  rmDoneT(id){const r=rmFind(id);if(!r)return;rmMarkDone(id,r.rep?rmNext(r):"")},
  rmCancel(id){const r=rmFind(id);if(!r)return;put("rems",stamp({...r,st:"cancel"},r));save();sheet("");render();toast("Marked cancelled")},
  rmFollow(id){const r=rmFind(id);if(!r)return;rmForm({...r,id:"",date:isoAdd(today(),30),st:"",doneOn:[],ct:0,ut:0,note:""},"appt")},
  tcDay(id){tcDay(id)},
  tcBday(id){const md=id?String(id).slice(5):"";pdForm(md?{md,kind:"birthday"}:null)}
});

/* ---------- the Reminders page (fourth tab on Dues) ---------- */
let tcRv=false;
function tcSeg(active){return `<div class="seg seg4" style="margin:0 0 12px">${[["dues","Dues"],["rem","Reminders"],["subs","Subscriptions"],["docs","Documents"]].map(([k,l])=>`<button class="btn sm ${active==k?"":"ghost"}" data-act="dview" data-id="${k}">${l}</button>`).join("")}</div>`}
function remPage(){const t=today(),c=tcc(),P=TC.panch(t,c.place),R=(S.rems||[]).filter(r=>r.st!="cancel"),act=R.filter(r=>rmNext(r)),old=R.filter(r=>!rmNext(r)).concat((S.rems||[]).filter(r=>r.st=="cancel"));
  const nx=r=>rmNext(r)||r.date,rowR=r=>{const n=rmNext(r);return `<div class="row tcr k-${r.kind}${n?"":" done"}" data-act="rmOpen" data-id="${esc(r.id)}"><div><b>${rmIco(r)} ${esc(r.title)}</b><small>${n?esc(tcDayLab(n)):esc(fmt(r.date))}${r.time?" · "+hm12(r.time):""}${r.kind=="appt"&&r.place?" · "+esc(r.place):""}${rmRep(r)?" · "+esc(rmRep(r)):""}${r.own&&typeof famName=="function"?" · "+esc(famName(r.own)):""}${r.st=="cancel"?" · cancelled":""}</small></div>${n?`<span class="chip">${esc(when(dl(n)))}</span>`:r.st=="done"?`<span class="chip">✓</span>`:""}</div>`};
  const Td=tcEvents(t,t),N30=tcEvents(t,plus(30)).filter(e=>e.k!="fast"),grp={};N30.forEach(e=>(grp[e.d]=grp[e.d]||[]).push(e));
  return `<h1>${tcN("Reminders","நினைவூட்டல்கள்")}</h1><p class="sub">${tcN("Reminders, appointments, birthdays, holidays and Tamil festivals.","நினைவூட்டல்கள், சந்திப்புகள், பிறந்தநாள்கள், விடுமுறைகள் மற்றும் பண்டிகைகள்.")}</p>${tcSeg("rem")}
  <div class="acts" style="margin:0 0 8px"><button class="btn" data-act="rmNew" data-id="rem|">+ ${tcN("Reminder","நினைவூட்டல்")}</button><button class="btn ghost" data-act="rmNew" data-id="appt|">+ ${tcN("Appointment","சந்திப்பு")}</button></div>
  <div class="acts" style="margin:0 0 12px"><button class="btn sm ghost" data-act="tcBday" data-id="">🎂 ${tcN("Birthday or day","பிறந்தநாள்")}</button><button class="btn sm ghost" data-act="tcImport">⬇️ ${tcN("Import","இறக்குமதி")}</button><button class="btn sm ghost" data-act="tcHols" data-id="${t.slice(0,4)}">🗓️ ${tcN("Holidays & festivals","விடுமுறைகள் & பண்டிகைகள்")}</button><button class="btn sm ghost" data-act="tcSet">⚙️</button></div>
  <div class="card tctoday" data-act="tcDay" data-id="${t}" style="cursor:pointer;margin-bottom:12px"><div class="hbl"><b>${tcN("Today","இன்று")} · ${esc(tcTd(t))}</b><span class="note">${esc(tcYr(t))}</span></div>
    <small style="color:var(--mute)">${esc(TC.tithiName(P.t,tcTa()))} · ${esc(TC.STAR[P.n][tcTa()?1:0])} · ${tcN("Rahu kalam","ராகு காலம்")} ${tcClock(P.rahu[0],P.tz)}–${tcClock(P.rahu[1],P.tz)}</small>
    ${Td.length?`<div style="margin-top:6px">${Td.map(e=>`<div class="note" style="color:var(--ink)">${e.ico} ${esc(e.n)}${e.time?" · "+hm12(e.time):""}${e.done?" ✓":""}</div>`).join("")}</div>`:""}</div>
  <h2>${tcN("Next 30 days","அடுத்த 30 நாட்கள்")}</h2>${Object.keys(grp).length?Object.entries(grp).map(([d,L])=>`<p class="tcgh">${esc(tcDayLab(d))} <span class="note">· ${esc(tcTd(d))}</span></p>${L.map(e=>tcRow(e,true)).join("")}`).join(""):`<div class="empty">${tcN("Nothing in the next 30 days.","அடுத்த 30 நாட்களில் எதுவும் இல்லை.")}</div>`}
  <h2>${tcN("Your reminders and appointments","உங்கள் நினைவூட்டல்கள்")}</h2>${act.length?act.sort((a,b)=>nx(a).localeCompare(nx(b))).map(rowR).join(""):`<div class="empty">${tcN("None yet. Tap + Reminder or + Appointment.","இன்னும் இல்லை.")}</div>`}
  ${old.length?`<details><summary>${tcN("Done and past","முடிந்தவை")} (${old.length})</summary>${old.sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,60).map(rowR).join("")}</details>`:""}`}
{const _vD=vDates;vDates=function(...a){if(tcRv)return remPage();let h=_vD(...a);try{h=h.replace(/<div class="seg" style="margin:0 0 12px">((?:<button class="btn sm[^"]*" data-act="dview" data-id="\w+">[^<]*<\/button>)+)<\/div>/,(m,b)=>{const act=(b.match(/<button class="btn sm " data-act="dview" data-id="(\w+)"/)||[])[1]||"dues";return tcSeg(act)})}catch(e){}return h}}
{const _dv=ACT.dview;ACT.dview=id=>{if(id=="rem"){tcRv=true;render();scrollTo(0,0);return}tcRv=false;_dv(id)};
 const _ss=ACT.showSubs,_sd=ACT.showDocs;ACT.showSubs=(...a)=>{tcRv=false;return _ss(...a)};ACT.showDocs=(...a)=>{tcRv=false;return _sd(...a)};ACT.showRems=()=>{tcRv=true;tab="dates";render();scrollTo(0,0)}}

/* ---------- holidays and festivals of a year ---------- */
let tcHf="all";
function tcHols(Y){Y=+Y||+today().slice(0,4);const L=tcEvents(Y+"-01-01",Y+"-12-31",true).filter(e=>e.k=="hol"||e.k=="fest"||e.k=="fast").filter(e=>tcHf=="all"?e.k!="fast":tcHf=="qa"?e.k=="hol"&&e.h[0]=="q":tcHf=="tn"?e.k=="hol"&&e.h[0]=="t":tcHf=="in"?e.k=="hol"&&e.h=="in":tcHf=="fest"?e.k=="fest":e.k=="fast");
  const by={};L.forEach(e=>(by[e.d.slice(0,7)]=by[e.d.slice(0,7)]||[]).push(e));
  sheet(`<h2>${tcN("Holidays & festivals","விடுமுறைகள் & பண்டிகைகள்")}</h2><div class="mon" style="margin:0 0 8px"><button class="btn ghost sm" data-act="tcHols" data-id="${Y-1}" aria-label="Previous year">‹</button><b>${Y}</b><button class="btn ghost sm" data-act="tcHols" data-id="${Y+1}" aria-label="Next year">›</button></div>
    <div class="chips">${[["all","All"],["qa","🇶🇦 Qatar"],["tn","🏛️ Tamil Nadu"],["in","🇮🇳 India"],["fest","🪔 Festivals"],["fast","🙏 Fasting days"]].map(([k,l])=>`<button class="${tcHf==k?"on":""}" data-act="tcHf" data-id="${k}|${Y}">${l}</button>`).join("")}</div>
    ${Object.entries(by).map(([m,E])=>`<h3>${mlong(m)}</h3>${E.map(e=>`<div class="row tcr k-${e.k}" data-act="tcDay" data-id="${e.d}"><div><b>${e.ico} ${esc(e.n)}${e.n2?` <span class="note">· ${esc(e.n2)}</span>`:""}</b><small>${new Date(e.d+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"})} · ${esc(tcTd(e.d))} · ${esc(e.sub||"")}</small></div></div>`).join("")}`).join("")||`<p class="note">Nothing to show.</p>`}
    <p class="note">${Y>2027?"Holidays after 2027 are worked out ahead: Islamic holidays can move by a day or two, and the Tamil Nadu and Qatar governments confirm each year’s list later.":"Tamil Nadu: the government list. Qatar: Eid days depend on the moon sighting and are confirmed by the Amiri Diwan."} ${tcN("Tamil festivals and fasting days are worked out for Tamil Nadu.","")}</p>`)}
Object.assign(ACT,{tcHols(y){tcHols(y)},tcHf(id){const [k,y]=String(id).split("|");tcHf=k;tcHols(y)}});

/* ---------- calendar settings ---------- */
function tcSet(){const c=tcc(),ck=(k,l)=>`<label class="tcchk"><input type="checkbox" id="tc_${k}" ${c[k]?"checked":""}> ${l}</label>`;
  sheet(`<h2>${tcN("Calendar settings","நாட்காட்டி அமைப்புகள்")}</h2><h3>Show on the calendar</h3>${ck("td","Tamil date in each day")}${ck("qa","🇶🇦 Qatar holidays")}${ck("tn","🏛️ Tamil Nadu government holidays")}${ck("in","🇮🇳 India national holidays")}${ck("fest","🪔 Tamil festivals")}${ck("fast","🙏 Fasting days (Pournami, Amavasai, Ekadasi, Pradosham, Sashti, Chathurthi…)")}${ck("bd","🎂 Birthdays and yearly days")}
  ${SEL("tc_place","Sunrise and Rahu kalam for",Object.entries(TC.PLACES).map(([k,p])=>[k,p[0]]),c.place)}
  <h3>Alerts</h3>${ck("al","Festivals and holidays, 7 AM on the day")}${ck("alEve","…and 8 PM the evening before")}${ck("alFast","Fasting days, 6 AM on the day")}
  <div class="acts"><button class="btn" data-act="tcSetSave">Save</button></div><p class="note">Tamil dates follow the Tamil Nadu (Vakya) calendars; tithi and star are worked out from the sun and the moon, so a temple’s panchangam can be a day apart now and then.</p>`)}
Object.assign(ACT,{tcSet(){tcSet()},tcSetSave(){const o={};["td","qa","tn","in","fest","fast","bd","al","alEve","alFast"].forEach(k=>{const e=$("#tc_"+k);o[k]=e&&e.checked?1:0});o.place=v("tc_place")||"doha";S.cfg.tc=o;save();sheet("");render();toast("Calendar settings saved")}});

/* ---------- import birthdays and dates: contacts, calendar files, a list ---------- */
let tcPend=[];
function tcImport(){sheet(`<h2>${tcN("Import birthdays and dates","பிறந்தநாள் & தேதிகள் இறக்குமதி")}</h2><p class="sub">Add birthdays, anniversaries and other important dates in one go. You see the list and choose before anything is added.</p>
  ${isApp()?`<div class="card" style="margin-bottom:8px"><b>📇 From your phone’s contacts</b><p class="note" style="margin:2px 0 6px">Birthdays and anniversaries saved with your contacts (Google, Samsung, OnePlus).</p><button class="btn sm" data-act="tcImpContacts">Read contacts</button></div>`:""}
  <div class="card" style="margin-bottom:8px"><b>📅 From a calendar file (.ics)</b><p class="note" style="margin:2px 0 6px">Export from Google Calendar (Settings → Import & export → Export), Outlook or any calendar app, then choose the file. Yearly events become birthdays and yearly days; the rest become reminders and appointments.</p><input type="file" accept=".ics,text/calendar,text/plain" data-tcics="1" aria-label="Calendar file"></div>
  <div class="card"><b>📝 From a list</b><p class="note" style="margin:2px 0 6px">One per line: name, date, kind. For example:<br>Amma, 12-03-1965, birthday<br>Our wedding day, 05-06-2015, anniversary<br>House warming, 21-08, yearly</p><textarea id="tc_list" rows="5" aria-label="List of dates" placeholder="Name, DD-MM-YYYY, birthday"></textarea><div class="acts"><button class="btn sm" data-act="tcImpList">Read the list</button></div><label for="tc_csv">Or a CSV or text file</label><input id="tc_csv" type="file" accept=".csv,.txt,text/csv,text/plain" data-tccsv="1"></div>`)}
const tcKind=s=>/birth|bday|b'day|பிறந்த/i.test(s)?"birthday":/anniv|wedding|marriage|திருமண/i.test(s)?"anniv":"other";
const tcPerson=s=>String(s||"").replace(/[’']s\s+(birthday|bday|wedding anniversary|anniversary)$/i,"").replace(/^(birthday|bday|anniversary)\s*(of|:|-)?\s*/i,"").replace(/\s*(birthday|bday|wedding anniversary|anniversary)$/i,"").replace(/\s*பிறந்த\s*நாள்$/,"").trim().slice(0,60)||String(s||"").trim().slice(0,60);
/* a date as people write it: 12-03-1965, 12/03, 1965-03-12, 12 Mar 1965, March 12 */
function tcParseDate(s){s=String(s||"").trim();let m;const MO="jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
  if((m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)))return {y:+m[1],m:+m[2],d:+m[3]};
  if((m=s.match(/^--(\d{2})-?(\d{2})/)))return {y:0,m:+m[1],d:+m[2]};
  if((m=s.match(/^(\d{4})(\d{2})(\d{2})$/)))return {y:+m[1],m:+m[2],d:+m[3]};
  if((m=s.match(/^(\d{1,2})[-\/.](\d{1,2})(?:[-\/.](\d{2,4}))?$/))){let y=m[3]?+m[3]:0;if(y&&y<100)y+=y>30?1900:2000;return {y,m:+m[2],d:+m[1]}}
  if((m=s.match(/^(\d{1,2})\s+([a-z]{3})[a-z]*\.?,?\s*(\d{4})?$/i))&&MO.includes(m[2].toLowerCase()))return {y:m[3]?+m[3]:0,m:MO.indexOf(m[2].toLowerCase())+1,d:+m[1]};
  if((m=s.match(/^([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s*(\d{4})?$/i))&&MO.includes(m[1].toLowerCase()))return {y:m[3]?+m[3]:0,m:MO.indexOf(m[1].toLowerCase())+1,d:+m[2]};
  return null}
const tcOkD=p=>p&&p.m>=1&&p.m<=12&&p.d>=1&&p.d<=31;
const tcHave=x=>x.k=="day"?(S.pdays||[]).some(p=>p.md==x.md&&gkey(p.person)==gkey(x.person)&&p.kind==x.kind):(S.rems||[]).some(r=>r.date==x.date&&String(r.title).toLowerCase()==String(x.title).toLowerCase());
function tcPreview(L,from){L=L.filter(Boolean).slice(0,600);const seen=new Set();tcPend=L.filter(x=>{const k=x.k=="day"?x.kind+x.md+gkey(x.person):x.date+x.title;if(seen.has(k))return false;seen.add(k);return true}).map(x=>({...x,have:tcHave(x)}));
  const nNew=tcPend.filter(x=>!x.have).length;
  sheet(`<h2>${tcPend.length?`Found ${tcPend.length}`:"Nothing found"}</h2><p class="sub">${esc(from)}. ${nNew} new${tcPend.length-nNew?`, ${tcPend.length-nNew} already in the app`:""}. Untick any you don’t want.</p>
    ${tcPend.map((x,i)=>`<label class="row tcimp"><input type="checkbox" data-tci="${i}" ${x.have?"":"checked"}><div style="flex:1;min-width:0"><b>${x.k=="day"?(PDK.find(p=>p[0]==x.kind)||PDK[2])[2]+" "+esc(x.person):(x.k=="appt"?"📅 ":"⏰ ")+esc(x.title)}</b><small>${x.k=="day"?esc((PDK.find(p=>p[0]==x.kind)||PDK[2])[1])+" · "+esc(new Date("2000-"+x.md+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"long"}))+(x.year?" "+x.year:""):esc(fmt(x.date))+(x.time?" · "+hm12(x.time):"")+(x.rep?" · "+esc(rmRep(x)):"")}${x.have?" · already in the app":""}</small></div></label>`).join("")}
    ${tcPend.length?`<div class="acts"><button class="btn" data-act="tcImpAdd">Add the ticked ones</button></div>`:`<p class="note">Check the file or the list and try again.</p>`}`)}
function tcFromList(text){const L=[];String(text||"").split(/\r?\n/).forEach(line=>{const p=line.split(/\s*[,;\t]\s*/).map(s=>s.replace(/^"|"$/g,"").trim()).filter(x=>x!=="");if(p.length<2)return;if(/^name$/i.test(p[0])&&/date/i.test(p[1]))return;
    let di=p.findIndex(s=>tcOkD(tcParseDate(s)));if(di<0)return;const dt=tcParseDate(p[di]),rest=p.filter((_,i)=>i!=di),name=rest[0]||"",kd=rest.slice(1).join(" ");if(!name)return;
    const kind=kd?tcKind(kd):tcKind(name);L.push({k:"day",person:kind=="other"?name:tcPerson(name),kind,md:p2(dt.m)+"-"+p2(dt.d),year:dt.y>1900&&dt.y<=+today().slice(0,4)?dt.y:0,note:kind=="other"?"":""})});return L}
/* calendar files: one event per VEVENT; yearly ones become yearly days */
function tcFromIcs(text){const raw=String(text||"").replace(/\r?\n[ \t]/g,""),L=[],un=s=>String(s||"").replace(/\\n/gi," ").replace(/\\([,;\\])/g,"$1").trim();
  raw.split(/BEGIN:VEVENT/).slice(1).forEach(b=>{const get=k=>{const m=b.match(new RegExp("^"+k+"(;[^:\\r\\n]*)?:(.*)$","mi"));return m?{p:m[1]||"",v:m[2].trim()}:null};
    const s=get("SUMMARY"),st=get("DTSTART");if(!s||!st)return;const title=un(s.v).slice(0,80),rr=(get("RRULE")||{}).v||"",fq=(rr.match(/FREQ=(\w+)/i)||[])[1]||"",allDay=/VALUE=DATE/i.test(st.p)||/^\d{8}$/.test(st.v);
    let m=st.v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/);if(!m)return;let dt=new Date(+m[1],+m[2]-1,+m[3],+(m[4]||0),+(m[5]||0));
    if(m[7])dt=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+(m[4]||0),+(m[5]||0)));const date=iso(dt),time=allDay?"":p2(dt.getHours())+":"+p2(dt.getMinutes());
    if(/YEARLY/i.test(fq)&&allDay){const kind=tcKind(title);L.push({k:"day",person:tcPerson(title),kind,md:date.slice(5),year:kind!="other"&&+m[1]>1900&&+m[1]<=+today().slice(0,4)&&/birth|anniv/i.test(title)?+m[1]:0,note:""});return}
    const rep=/DAILY/i.test(fq)?"d":/WEEKLY/i.test(fq)?"w":/MONTHLY/i.test(fq)?"m":/YEARLY/i.test(fq)?"y":"";if(!rep&&date<plus(-1))return;
    const loc=un((get("LOCATION")||{}).v||"").slice(0,80),desc=un((get("DESCRIPTION")||{}).v||"").slice(0,200),en=get("DTEND");let end="";if(en&&!allDay){const e=en.v.match(/T(\d{2})(\d{2})/);if(e){let d2=new Date(+m[1],+m[2]-1,+m[3],+e[1],+e[2]);if(/Z$/.test(en.v)){const q=en.v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/);d2=new Date(Date.UTC(+q[1],+q[2]-1,+q[3],+q[4],+q[5]))}end=p2(d2.getHours())+":"+p2(d2.getMinutes())}}
    L.push({k:time?"appt":"rem",title,date:rep?(date<today()?rmFirstAfter({date,rep},today()):date):date,time,end,place:loc,note:desc,rep})});return L}
const rmFirstAfter=(r,from)=>rmOcc(r,from,isoAdd(from,800))[0]||r.date;
/* contacts: TYPE 3 birthday, 1 anniversary, 2 other, 0 custom with a label */
function tcFromContacts(items){return (items||[]).map(c=>{const p=tcParseDate(c.date);if(!c.name||!tcOkD(p))return null;const kind=c.type==3?"birthday":c.type==1?"anniv":"other";
  return {k:"day",person:String(c.name).slice(0,60),kind,md:p2(p.m)+"-"+p2(p.d),year:p.y>1900&&p.y<=+today().slice(0,4)?p.y:0,note:kind=="other"?String(c.label||"").slice(0,40):""}})}
document.addEventListener("change",async e=>{const t=e.target;if(!t||!t.dataset||!(t.dataset.tcics||t.dataset.tccsv)||!t.files||!t.files[0])return;const f=t.files[0];let text="";try{text=await f.text()}catch(x){return toast("Couldn’t read that file")}
  if(t.dataset.tcics||/BEGIN:VCALENDAR/.test(text))tcPreview(tcFromIcs(text),"From "+f.name);else tcPreview(tcFromList(text),"From "+f.name)});
Object.assign(ACT,{tcImport(){tcImport()},
  tcImpList(){tcPreview(tcFromList(v("tc_list")),"From your list")},
  async tcImpContacts(){try{const r=await NP("DueNative","contactDates");tcPreview(tcFromContacts(r&&r.items),"From your contacts")}catch(e){toast(/permission/i.test(String(e&&e.message||e))?"Allow Contacts for Personal Diary to read birthdays":"Update the app to read contacts")}},
  tcImpAdd(){const on=new Set([...$$("#over [data-tci]")].filter(x=>x.checked).map(x=>+x.dataset.tci));let n=0,m=0;
    tcPend.forEach((x,i)=>{if(!on.has(i))return;if(x.k=="day"){put("pdays",stamp({id:uid(),person:x.person,kind:x.kind,md:x.md,year:x.year||0,remind:7,note:x.note||""}));n++}
      else{put("rems",stamp({id:uid(),kind:x.k,title:x.title,date:x.date,time:x.time||"",end:x.end||"",place:x.place||"",note:x.note||"",rep:x.rep||"",cat:x.k=="appt"?"other":"other",before:x.k=="appt"?[1440,60]:[0]}));m++}});
    tcPend=[];save();sheet("");render();toast(n||m?`Added ${n?n+(n==1?" birthday or day":" birthdays and days"):""}${n&&m?" and ":""}${m?m+(m==1?" reminder":" reminders and appointments"):""}`:"Nothing was ticked")}});

/* ---------- the phone's calendar file has reminders, appointments and birthdays too ---------- */
{const _ics=ics;ics=function(...a){let s=_ics.apply(this,a);try{const L=[],d8=x=>x.replace(/-/g,""),t6=t=>t.replace(":","")+"00",clean=x=>String(x||"").replace(/[,;\r\n]/g," ");
  (S.rems||[]).forEach(r=>{if(r.st=="cancel"||(!r.rep&&r.st=="done"))return;const rr=r.rep=="d"?"FREQ=DAILY":r.rep=="w"?"FREQ=WEEKLY":r.rep=="m"?"FREQ=MONTHLY":r.rep=="y"?"FREQ=YEARLY":"";
    const days=r.rep&&!rr?rmOcc(r,today(),plus(400)).slice(0,30):[rr?r.date:r.date];days.forEach((d,j)=>{if(!rr&&!r.rep&&d<today())return;L.push("BEGIN:VEVENT","UID:"+r.id+(j?"-"+j:"")+"@duespend","DTSTAMP:"+d8(today())+"T000000Z",
      ...(r.time?["DTSTART:"+d8(d)+"T"+t6(r.time),"DTEND:"+d8(d)+"T"+t6(r.end||r.time)]:["DTSTART;VALUE=DATE:"+d8(d),"DTEND;VALUE=DATE:"+d8(isoAdd(d,1))]),"SUMMARY:"+clean((r.kind=="appt"?"":"⏰ ")+r.title));
      if(rr&&!j)L.push("RRULE:"+rr);if(r.place)L.push("LOCATION:"+clean(r.place));if(r.note)L.push("DESCRIPTION:"+clean(r.note));const b=(r.before||[0])[0]||0;L.push("BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Reminder","TRIGGER:-PT"+b+"M","END:VALARM","END:VEVENT")})});
  (S.pdays||[]).forEach(p=>{if(!p.md)return;const k=PDK.find(x=>x[0]==p.kind)||PDK[2],d=(p.year||2000)+"-"+p.md;L.push("BEGIN:VEVENT","UID:pd-"+p.id+"@duespend","DTSTAMP:"+d8(today())+"T000000Z","DTSTART;VALUE=DATE:"+d8(d),"DTEND;VALUE=DATE:"+d8(isoAdd(d,1)),"SUMMARY:"+clean(k[2]+" "+p.person+" · "+k[1]),"RRULE:FREQ=YEARLY","END:VEVENT")});
  if(L.length)s=s.replace("END:VCALENDAR",L.join("\r\n")+"\r\nEND:VCALENDAR")}catch(e){}return s}}
{const _ca=ACT.calAll;ACT.calAll=function(...a){const r=_ca.apply(this,a);try{const p=$("#over .sub");if(p)p.textContent="Makes one calendar file with your dues, EMIs and maturities, and your reminders, appointments, birthdays and yearly days. Open it and choose Google Calendar to add them all. Send the same file to your wife on WhatsApp so her calendar has them too."}catch(e){}return r}}

/* ---------- alerts: reminders and appointments on time, festival and holiday mornings ---------- */
const rmBefL=b=>b==0?"":b<60?b+" min":b<1440?(b/60)+(b==60?" hour":" hours"):b==1440?"tomorrow":(b/1440)+" days";
function rmNotes(){const N=[],now=Date.now(),dev=S.cfg.dev||"";(S.rems||[]).forEach(r=>{if(r.st=="cancel"||(r.dev&&r.dev!=dev))return;
    rmOcc(r,today(),plus(45)).forEach(d=>{if(rmIsDone(r,d))return;const at0=rmAt(r,d);[...new Set(r.before&&r.before.length?r.before:[0])].forEach(b=>{const at=at0-b*6e4;if(at<=now)return;
      const t=r.kind=="appt"?`📅 ${r.title}${r.time?" · "+hm12(r.time):""}${b?" · "+rmBefL(b):""}`:`${rmIco(r)} ${r.title}${b?" · "+rmBefL(b):""}`;
      N.push({at,title:t,body:[b>=1440?fmt(d):"",r.kind=="appt"?r.place:"",r.with,r.note].filter(Boolean).join(" · ")||(r.kind=="appt"?"Appointment":"Reminder"),schedule:{at:new Date(at).toISOString(),allowWhileIdle:true},actionTypeId:"REM",extra:{rem:r.id,occ:d}})})})});
  (S.cfg.snz||[]).filter(z=>z.at>now).forEach(z=>N.push({at:z.at,title:z.title,body:z.body,schedule:{at:new Date(z.at).toISOString(),allowWhileIdle:true},actionTypeId:"REM",extra:{rem:z.rem,occ:z.occ}}));
  return N.sort((a,b)=>a.at-b.at).slice(0,64).map((n,i)=>{const o={...n,id:20000+i};delete o.at;return o})}
function tcNotes(){const c=tcc();if(!c.al&&!c.alFast)return [];const N=[],now=Date.now(),by={};
  tcEvents(today(),plus(30)).forEach(e=>{if((e.k=="hol"||e.k=="fest")&&c.al||e.k=="fast"&&c.alFast)(by[e.d]=by[e.d]||[]).push(e)});
  Object.entries(by).forEach(([d,L])=>{const main=L.filter(e=>e.k!="fast"),fa=L.filter(e=>e.k=="fast");
    if(main.length){const at=D(d);at.setHours(7,0,0,0);const title=main[0].ico+" "+tcN("Today","இன்று")+": "+main.map(e=>e.n).join(", ");
      if(at.getTime()>now)N.push({title,body:[...new Set(main.map(e=>e.sub))].join(" · ")+" · "+tcTd(d),schedule:{at:at.toISOString(),allowWhileIdle:true},extra:{cal:d}});
      if(c.alEve){const ev=D(d);ev.setDate(ev.getDate()-1);ev.setHours(20,0,0,0);if(ev.getTime()>now)N.push({title:tcN("Tomorrow","நாளை")+": "+main.map(e=>e.n).join(", "),body:[...new Set(main.map(e=>e.sub))].join(" · "),schedule:{at:ev.toISOString(),allowWhileIdle:true},extra:{cal:d}})}}
    if(fa.length&&c.alFast){const at=D(d);at.setHours(6,0,0,0);if(at.getTime()>now)N.push({title:fa[0].ico+" "+fa.map(e=>e.n).join(", "),body:tcTd(d),schedule:{at:at.toISOString(),allowWhileIdle:true},extra:{cal:d}})}});
  return N.slice(0,40).map((n,i)=>({...n,id:21000+i}))}
/* birthdays and yearly days: a morning alert on the day, and the early reminder for ones past the first 40 */
function bdNotes(){const N=[],now=Date.now(),P=S.pdays||[];P.forEach((p,i)=>{if(!p.md)return;const n=pdNextSafe(p);if(dl(n)>45)return;const k=(PDK.find(x=>x[0]==p.kind)||PDK[2]),age=p.year&&+n.slice(0,4)>p.year?+n.slice(0,4)-p.year:0;
    const at=D(n);at.setHours(8,0,0,0);if(at.getTime()>now)N.push({at:at.getTime(),title:`${k[2]} ${tcN("Today","இன்று")}: ${p.person}${p.kind=="birthday"?"’s birthday":p.kind=="anniv"?"’s wedding anniversary":p.note?": "+p.note:""}`,body:age?(p.kind=="anniv"?age+" years":age+" years old")+" · "+tcTd(n):tcTd(n),extra:{cal:n}});
    if(i>=40){const b=D(n);b.setDate(b.getDate()-(+p.remind||7));b.setHours(9,15,0,0);if(b.getTime()>now)N.push({at:b.getTime(),title:`${p.person}: ${k[1].toLowerCase()} ${(+p.remind||7)==1?"tomorrow":"in "+(+p.remind||7)+" days"}`,body:fmt(n),extra:{cal:n}})}});
  return N.sort((a,b)=>a.at-b.at).slice(0,40).map((n,i)=>{const o={...n,id:22000+i,schedule:{at:new Date(n.at).toISOString(),allowWhileIdle:true}};delete o.at;return o})}
let tcActs=false;
{const _nn=nativeNotify;nativeNotify=async function(...a){const r=await _nn.apply(this,a);try{if(!isApp())return r;
  if(!tcActs){tcActs=true;await NP("LocalNotifications","registerActionTypes",{types:[{id:"DUE",actions:[{id:"paid",title:"Mark paid"}]},{id:"REM",actions:[{id:"remDone",title:"Done"},{id:"remSnooze",title:"Snooze 10 min"}]}]}).catch(()=>{})}
  const N=[...rmNotes(),...tcNotes(),...bdNotes()];if(N.length)await NP("LocalNotifications","schedule",{notifications:N})}catch(e){console.warn("calendar alerts",e)}return r}}
/* one listener for notification taps, so the first one after a cold start reaches every part of the app */
(function(){const C=window.Capacitor;if(!C||typeof C.addListener!="function")return;const orig=C.addListener.bind(C),H=[];let real=null;
  C.addListener=function(pl,ev,fn){if(pl=="LocalNotifications"&&ev=="localNotificationActionPerformed"&&typeof fn=="function"){H.push(fn);if(!real)real=orig(pl,ev,e=>H.slice().forEach(h=>{try{h(e)}catch(x){console.warn(x)}}));return real}return orig(pl,ev,fn)};
  window.__lnTap=e=>H.slice().forEach(h=>{try{h(e)}catch(x){console.warn(x)}});
  C.addListener("LocalNotifications","localNotificationActionPerformed",ev=>{const x=(ev&&ev.notification&&ev.notification.extra)||{},locked=()=>{const l=$("#lock");return l&&l.innerHTML};
    if(x.rem){if(ev.actionId=="remDone")rmMarkDone(x.rem,x.occ,true);else if(ev.actionId=="remSnooze")rmSnooze(x.rem,x.occ,ev.notification);else setTimeout(()=>{if(!locked()){const r=rmFind(x.rem);if(r)rmForm(r)}},500)}
    else if(x.cal)setTimeout(()=>{if(!locked())tcDay(x.cal)},500)})})();

/* ---------- Home: the Tamil date, and today's reminders and festivals ---------- */
{const _vh=vHome;vHome=function(...a){let h=_vh(...a);try{const d=new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"}),t=today(),c=tcc();
  if(c.td){const td=tcTd(t);if(td)h=h.replace(d,d+" · "+td)}
  const L=tcEvents(t,plus(1)).filter(e=>e.k!="fast"&&!e.done&&(e.d==t||e.k=="appt"||e.k=="hol"||e.k=="fest"));if(L.length&&typeof h=="string"){
    const card=`<div class="card tchome" data-act="tcDay" data-id="${t}" style="margin:0 0 12px;cursor:pointer">${L.slice(0,4).map(e=>`<div class="hbl"><span>${e.ico} ${esc(e.n)}</span><small style="color:var(--mute)">${e.d==t?tcN("Today","இன்று"):tcN("Tomorrow","நாளை")}${e.time?" "+hm12(e.time):""}</small></div>`).join("")}</div>`;
    const q=h.indexOf('<div class="qa"');let i=-1;if(q>=0){let dpt=0;const re=/<div\b|<\/div>/g;re.lastIndex=q;let mt;while((mt=re.exec(h))){dpt+=mt[0]=="</div>"?-1:1;if(dpt==0){i=mt.index+6;break}}}
    if(i<0)i=h.indexOf("<h2>");h=i>=0?h.slice(0,i)+card+h.slice(i):card+h}}catch(e){}return h}}
/* work out this year's calendar while the phone is idle */
{const _s40=start;start=function(...a){const r=_s40.apply(this,a);try{setTimeout(()=>{try{const y=+today().slice(0,4);TC.fest(y);TC.fasts(y);holidays(y)}catch(e){}},2500)}catch(e){}return r}}

{const T40={"Reminders":"நினைவூட்டல்கள்","Dues":"கட்டணங்கள்","Subscriptions":"சந்தாக்கள்","Documents":"ஆவணங்கள்","New reminder":"புதிய நினைவூட்டல்","New appointment":"புதிய சந்திப்பு","Edit reminder":"நினைவூட்டலைத் திருத்து","Edit appointment":"சந்திப்பைத் திருத்து",
  "Remind me to":"எனக்கு நினைவூட்டு","Date":"தேதி","Time":"நேரம்","Time (optional)":"நேரம் (விருப்பம்)","Place":"இடம்","Repeat":"மீண்டும்","Remind me":"நினைவூட்டு","Also remind me":"மேலும் நினைவூட்டு","Note (optional)":"குறிப்பு (விருப்பம்)","Save":"சேமி","Delete":"நீக்கு",
  "Calendar settings":"நாட்காட்டி அமைப்புகள்","Show on the calendar":"நாட்காட்டியில் காட்டு","Alerts":"அறிவிப்புகள்","Holidays & festivals":"விடுமுறைகள் & பண்டிகைகள்","Import birthdays and dates":"பிறந்தநாள் & தேதிகள் இறக்குமதி","Does not repeat":"மீண்டும் இல்லை","Every day":"தினமும்","Every week":"வாரந்தோறும்","Every month":"மாதந்தோறும்","Every year":"ஆண்டுதோறும்"};for(const k in T40)if(TA[k]==null)TA[k]=T40[k]}
NEW27.splice(0,NEW27.length,"📅 The Dues calendar shows the Tamil date on every day, with Tamil Nadu, Qatar and India holidays and the Tamil festivals","🙏 Tap a day: tithi, star, Rahu kalam, Yamagandam and Kuligai for Doha (or your town), with Pournami, Amavasai, Ekadasi, Pradosham and other fasting days","⏰ Reminders and appointments: on time, with Done and Snooze, repeating daily to yearly or by the Tamil calendar (every Pradosham, star birthdays, thithi)","⬇️ Import birthdays and important dates from your contacts, a calendar file or a simple list","🔔 Festival and holiday alerts in the morning, and the pop-up card now has Done, Snooze and Mark paid");
