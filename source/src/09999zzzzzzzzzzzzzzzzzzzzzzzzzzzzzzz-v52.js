/* ===== Version 52: the premium look — a new Home dashboard and Transactions list.
   Everything the old screens did is still here: the old Home blocks are kept and moved, not dropped. ===== */

/* ---------- icons: one line set, 24px, drawn here so they work offline ---------- */
const V51I={
  exp:'<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',inc:'<path d="M17 7 7 17"/><path d="M16 17H7V8"/>',
  tr:'<path d="M4 8h14"/><path d="m15 5 3 3-3 3"/><path d="M20 16H6"/><path d="m9 13-3 3 3 3"/>',
  bill:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  rep:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  bell:'<path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10.4 21a1.7 1.7 0 0 0 3.2 0"/>',
  eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff:'<path d="M3 3l18 18"/><path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6A17.4 17.4 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  l:'<path d="m15 18-6-6 6-6"/>',r:'<path d="m9 18 6-6-6-6"/>',
  food:'<path d="M5 3v8a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V3M7 13v8"/><path d="M17 21V3c-2 1.5-3 4-3 7v4h3"/>',
  groc:'<path d="M4 9h16l-1.6 9.2a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.8z"/><path d="m9 9 3-5 3 5"/>',
  car:'<path d="M5 17h14v-4.5L17 7H7l-2 5.5z"/><circle cx="8" cy="17" r="1.6"/><circle cx="16" cy="17" r="1.6"/><path d="M5 12.5h14"/>',
  fuel:'<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10"/><path d="M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
  bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  bag:'<path d="M5 7h14l-1 14H6z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
  health:'<path d="M20.8 8.6a5 5 0 0 0-8.8-3.2 5 5 0 0 0-8.8 3.2c0 5.4 8.8 11.4 8.8 11.4s8.8-6 8.8-11.4z"/><path d="M8 12h2l1.5-2.5 2 4L15 12h1.5"/>',
  edu:'<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>',
  fun:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m10 9 5 3-5 3z"/>',
  plane:'<path d="M2 16l20-8-4-2-6 2.4L6 4 4 5l4 5-4 1.6-2-1.6-1 .8z"/>',
  fam:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 4.5a3.2 3.2 0 0 1 0 6.3M21 20a6 6 0 0 0-4-5.6"/>',
  send:'<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
  work:'<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  save:'<path d="M19 9c1 .4 2 1.6 2 3v2h-2l-1 3h-3v-2h-4v2H8l-1.3-3.2A6 6 0 0 1 9 5h4a6 6 0 0 1 5 2.7z"/><path d="M15.5 10.5h.01M3 9.5c0 1.4.8 2.5 2 2.5"/>',
  card:'<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h4"/>',
  shield:'<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  wifi:'<path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a15 15 0 0 1 20 0"/><path d="M12 19.5h.01"/>',
  gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8S10.5 3 8 4.2 9 8 12 8zm0 0s1.5-5 4-3.8S15 8 12 8z"/>',
  cash:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 12h.01M18 12h.01"/>',
  dots:'<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>',
  cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',copy:'<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M16 8V5.5A2.5 2.5 0 0 0 13.5 3h-8A2.5 2.5 0 0 0 3 5.5v8A2.5 2.5 0 0 0 5.5 16H8"/>',
  disk:'<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',trend:'<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',leaf:'<path d="M5 21c1-7 5-12 15-15-1 9-5 14-13 14"/><path d="M5 21 13 12"/>',
  spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',doc:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',alert:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  arrow:'<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'};
const v51svg=(k,s)=>`<svg viewBox="0 0 24 24" width="${s||22}" height="${s||22}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${V51I[k]||V51I.dots}</svg>`;

/* a category's icon and colour (8 soft hues, the same everywhere) */
const V51CAT=[[/food|eat|restaurant|dining|cafe|coffee|swiggy|zomato|talabat|snoonu/i,"food",1],[/grocer|supermarket|hyper|lulu|meera|carrefour|monoprix|vegetable|milk/i,"groc",2],
  [/fuel|petrol|woqod|diesel/i,"fuel",3],[/transport|taxi|uber|careem|karwa|metro|bus|ola|car|parking|travel local/i,"car",3],[/travel|flight|air|hotel|trip|holiday|visa/i,"plane",4],
  [/bill|electric|water|kahramaa|utility|gas\b/i,"bolt",5],[/mobile|phone|internet|ooredoo|vodafone|jio|airtel|recharge|dth|wifi/i,"wifi",5],[/rent|home|house|maint/i,"home",6],
  [/emi|loan/i,"card",7],[/insur|lic\b|premium|policy/i,"shield",4],[/health|medic|doctor|pharma|hospital|clinic/i,"health",8],[/school|educat|tuition|fees|book|course/i,"edu",2],
  [/movie|netflix|prime|spotify|fun|entertain|game|subscription|youtube/i,"fun",8],[/shop|cloth|amazon|flipkart|noon|fashion|electronics/i,"bag",1],[/gift|donat|temple|charity|festival/i,"gift",8],
  [/remit|exchange|money sent|family|parent|amma|appa/i,"fam",6],[/cash|atm|withdraw/i,"cash",7],[/salary|income|bonus|pay ?roll|wage/i,"work",5],[/sav|invest|fd\b|rd\b|sip|mutual|gold|ppf|ssy/i,"save",2]];
function v51cat(x){const s=[x.cat,x.payee,x.note].filter(Boolean).join(" ");if(x.kind=="tr")return {i:"tr",h:7};if(x.kind=="save")return {i:"save",h:2};
  for(const [re,i,h] of V51CAT)if(re.test(s))return {i,h};return {i:x.kind=="in"?"inc":"dots",h:x.kind=="in"?5:0}}
const v51ico=(x,s)=>{const c=v51cat(x);return `<span class="v51ci h${c.h}">${v51svg(c.i,s||20)}</span>`};

/* emoji used as icons in older blocks become line icons */
const V51EMO={"⏰":["bell",6],"🔔":["bell",6],"📊":["rep",3],"📅":["cal",5],"🗓️":["cal",5],"🗓":["cal",5],"🧹":["copy",7],"💾":["disk",7],"👪":["fam",6],"👨‍👩‍👧":["fam",6],"📈":["trend",2],
  "🍽️":["food",1],"🍽":["food",1],"🌿":["leaf",2],"📄":["doc",3],"🧾":["bill",3],"💳":["card",7],"🎂":["gift",8],"🎁":["gift",8],"🛡️":["shield",4],"⚠️":["alert",1],"💰":["cash",2],"🏠":["home",6],"🚗":["car",3],"📱":["wifi",5],"🔥":["trend",1],"✅":["leaf",2],"💡":["spark",8],"📉":["trend",4]};
function v51emo(root){root.querySelectorAll(".ci,.insi,.short3 button>span:first-child").forEach(e=>{const t=e.textContent.trim(),m=V51EMO[t];if(t&&!/^\w/.test(t)){const [k,h]=m||["spark",0];e.innerHTML=v51svg(k,19);e.classList.add("v51ci","h"+h)}})}

/* ---------- the month the Home and Transactions summaries show ---------- */
const v51m=()=>window.__v51m||today().slice(0,7);
const v51mlong=m=>new Date(+m.slice(0,4),+m.slice(5,7)-1,1).toLocaleDateString("en-GB",{month:"long",year:"numeric"});
const v51mshort=m=>new Date(+m.slice(0,4),+m.slice(5,7)-1,1).toLocaleDateString("en-GB",{month:"short"});
/* the same days of last month, so a month that is half over is compared fairly */
function v51prev(m,k){const pm=addMon(m,-1),cur=m==today().slice(0,7),d=+today().slice(8);return sumV(mTx(pm,k).filter(x=>!cur||+x.date.slice(8)<=d))}
function v51delta(now,was,good){if(!was)return `<span class="v51d">${now?"New this month":"—"}</span>`;const p=Math.round((now-was)/Math.abs(was)*100),up=p>=0,ok=good=="up"?up:!up;
  return `<span class="v51d ${p==0?"":ok?"good":"bad"}">${p==0?"Same as":(up?"▲ ":"▼ ")+Math.abs(p)+"% vs"} ${v51mshort(addMon(v51m(),-1))}</span>`}
const v51k=n=>{const a=Math.abs(n),c=V()=="QAR"?"":"₹";return (n<0?"−":"")+c+(a>=1e7?(a/1e7).toFixed(1)+"Cr":a>=1e5?(a/1e5).toFixed(1)+"L":a>=1e3?(a/1e3).toFixed(a>=1e4?0:1)+"k":Math.round(a))};

/* ---------- charts: plain SVG that scales to the card ---------- */
function v51flow(m){const M=[...Array(6)].map((_,i)=>addMon(m,i-5)),D=M.map(x=>({m:x,i:mSum(x,"in"),o:mSum(x,"out")}));
  const mx=Math.max(1,...D.map(d=>Math.max(d.i,d.o))),W=320,H=150,b=18,top=10,hh=H-b-top,gw=W/6,bw=Math.min(14,gw/4);
  const y=v=>top+hh-hh*v/mx,net=D.map((d,i)=>[gw*i+gw/2,top+hh-hh*Math.max(0,d.i-d.o)/mx]);
  let s=`<svg class="v51chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Income and expenses, last 6 months">`;
  [0,.5,1].forEach(f=>s+=`<line x1="0" x2="${W}" y1="${top+hh*f}" y2="${top+hh*f}" class="v51grid"/>`);
  D.forEach((d,i)=>{const cx=gw*i+gw/2,on=d.m==m?" on":"";
    s+=`<rect class="v51bi${on}" x="${cx-bw-2}" y="${y(d.i)}" width="${bw}" height="${Math.max(0,top+hh-y(d.i))}" rx="${bw/2.4}"/><rect class="v51bo${on}" x="${cx+2}" y="${y(d.o)}" width="${bw}" height="${Math.max(0,top+hh-y(d.o))}" rx="${bw/2.4}"/>`});
  s+=`<polyline class="v51net" points="${net.map(p=>p.join(",")).join(" ")}"/>`+net.map(p=>`<circle class="v51netd" cx="${p[0]}" cy="${p[1]}" r="2.6"/>`).join("")+`</svg>`;
  return s+`<div class="v51ax">${D.map(d=>`<span class="${d.m==m?"on":""}">${v51mshort(d.m)}</span>`).join("")}</div>`}
function v51cats(m){const by={};mTx(m,"out").forEach(x=>{const k=x.cat||"Other";by[k]=(by[k]||0)+ca(x)});
  const e=Object.entries(by).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),top=e.slice(0,5),rest=e.slice(5).reduce((s,x)=>s+x[1],0);if(rest)top.push(["Everything else",rest]);return top}
const V51COL=["var(--c1)","var(--c2)","var(--c3)","var(--c4)","var(--c5)","var(--c6)"];
function v51donut(m){const C=v51cats(m),tot=C.reduce((s,x)=>s+x[1],0);if(!tot)return `<p class="note">No spending recorded for ${v51mlong(m)} yet.</p>`;
  const r=42,L=2*Math.PI*r;let off=0,arcs="";C.forEach(([k,v],i)=>{const len=L*v/tot,gap=C.length>1?2:0;arcs+=`<circle r="${r}" cx="60" cy="60" fill="none" stroke="${V51COL[i]}" stroke-width="13" stroke-dasharray="${Math.max(0,len-gap)} ${L}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"/>`;off+=len});
  return `<div class="v51don"><svg viewBox="0 0 120 120" role="img" aria-label="Spending by category"><circle r="${r}" cx="60" cy="60" fill="none" class="v51trk" stroke-width="13"/>${arcs}<text x="60" y="56" class="v51dt">Spent</text><text x="60" y="73" class="v51dv">${v51k(tot)}</text></svg>
    <ul>${C.map(([k,v],i)=>`<li><i style="background:${V51COL[i]}"></i><span>${esc(k)}</span><b>${Math.round(v/tot*100)}%</b></li>`).join("")}</ul></div>`}
function v51trend(m){const M=[...Array(6)].map((_,i)=>addMon(m,i-5)),D=M.map(x=>{const a=mSum(x,"in"),o=mSum(x,"out");return a?Math.round((a-o)/a*100):null});
  const r=D[5],mx=Math.max(20,...D.map(v=>Math.abs(v||0)));
  return {rate:r,svg:`<div class="v51sb">${D.map((v,i)=>`<span class="${i==5?"on":""} ${v<0?"neg":""}" title="${v51mshort(M[i])}: ${v==null?"no income":v+"%"}"><i style="height:${v==null?3:Math.max(4,Math.abs(v)/mx*100)}%"></i><small>${v51mshort(M[i])[0]}</small></span>`).join("")}</div>`}}
/* ---------- Home blocks ---------- */
function v51head(sub,n){const {g,nm}=v49hi(),ini=(nm||"PD").split(/[\s._-]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase();
  return `<header class="v51h"><button class="v51av" data-act="settings" aria-label="Settings and profile">${esc(ini||"PD")}</button>
    <div class="v51hi"><small>${g}</small><b>${nm?esc(nm[0].toUpperCase()+nm.slice(1)):"Due &amp; Spend"}</b></div>
    <button class="v51ib" data-act="quick" aria-label="Quick add">${v51svg("bolt")}</button>
    <button class="v51ib" data-act="hide" aria-label="${S.cfg.hide?"Show amounts":"Hide amounts"}">${v51svg(S.cfg.hide?"eyeoff":"eye")}</button>
    <button class="v51ib" data-act="v51Bell" aria-label="Notifications">${v51svg("bell")}${n?`<i class="v51dot">${n>9?"9+":n}</i>`:""}</button></header>
  <div class="v51mon"><button class="v51ib sm" data-act="v51Mon" data-id="-1" aria-label="Previous month">${v51svg("l",18)}</button><div><b>${v51mlong(v51m())}</b><small>${esc(sub||"")}</small></div><button class="v51ib sm" data-act="v51Mon" data-id="1" aria-label="Next month"${v51m()>=today().slice(0,7)?" disabled":""}>${v51svg("r",18)}</button></div>`}
function v51hero(){const t=today(),inAcc=S.acc.reduce((s,k)=>s+iv(bal(k),k.cur),0),nw=nwv(V()),U=upcoming(t,plus(30),true).filter(u=>u.t=="due"||u.t=="emi"),due=U.reduce((s,u)=>s+iv(u.a,u.c),0),late=U.filter(u=>u.d<t).length;
  let sf=null;try{sf=safeSpend().safe}catch(e){}
  const A=[...S.acc].sort((a,b)=>Math.abs(iv(bal(b),b.cur))-Math.abs(iv(bal(a),a.cur))).slice(0,3);
  return `<section class="v51hero"><svg class="v51deco" viewBox="0 0 400 220" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><circle cx="360" cy="10" r="120"/><circle cx="360" cy="10" r="80"/><circle cx="360" cy="10" r="40"/><path d="M0 190 C90 150 160 200 250 160 S370 120 400 130"/></svg>
    <div class="v51hl"><span>Total balance</span><span class="v51cur">${V()}</span></div>
    <div class="v51big v51amt" data-act="explain" data-id="nw">${fm(Math.round(inAcc))}</div>
    <div class="v51hs"><button data-act="explain" data-id="nw"><small>Net worth</small><b class="v51amt">${fm(Math.round(nw))}</b></button><button data-act="explain" data-id="due30"><small>Due in 30 days</small><b class="v51amt">${fm(Math.round(due))}</b>${late?`<em>${late} overdue</em>`:""}</button>${sf==null?"":`<button data-act="explain" data-id="safe"><small>Safe to spend</small><b class="v51amt">${sf<0?"−"+fm(Math.round(-sf)).replace("−",""):fm(Math.round(sf))}</b></button>`}</div>
    ${A.length&&!homeOff("acc")?`<div class="v51accs">${A.map(k=>`<button data-act="stmt" data-id="${k.id}"><span>${esc(k.name)}</span><b class="v51amt">${fmx(Math.round(bal(k)),k.cur)}</b></button>`).join("")}<button class="all" data-act="tab" data-id="acc">All ${S.acc.length} ${v51svg("arrow",14)}</button></div>`:""}</section>`}
function v51quick(){const w=(S.cfg.smsq||[]).length,b=(a,id,ic,l)=>`<button data-act="${a}"${id?` data-id="${id}"`:""}><span class="v51qi">${v51svg(ic)}</span><span>${l}</span></button>`;
  return `<div class="v51q" role="group" aria-label="Quick actions">${b("qaAdd","out","exp","Expense")}${b("qaAdd","in","inc","Income")}${b("qaTr","","tr","Transfer")}${b("v51Bills","","bill","Pay bill")}${b("v51Go","rep","rep","Reports")}</div>
  ${w?`<button class="v51rev" data-act="qaReview"><span class="v51ci h5">${v51svg("bill",18)}</span><span><b>${w} ${w==1?"payment":"payments"} to review</b><small>Found in your SMS, email and bank apps</small></span>${v51svg("r",18)}</button>`:""}`}
function v51sum(score){if(homeOff("month"))return "";const m=v51m(),i=mSum(m,"in"),o=mSum(m,"out"),s=mSum(m,"save");
  const c=(k,l,v,d,cl)=>`<button class="v51s ${cl}" data-act="explain" data-id="m:${k}:${m}"><span class="v51sl"><i></i>${l}</span><b class="v51amt">${v51k(v)}</b>${d}</button>`;
  return `<section class="v51sec o7"><div class="v51st"><h2>${v51mshort(m)} at a glance</h2>${score||""}</div><div class="v51sum">${c("in","Income",i,v51delta(i,v51prev(m,"in"),"up"),"inc")}${c("out","Expenses",o,v51delta(o,v51prev(m,"out"),"down"),"exp")}${c("save","Savings",s,v51delta(s,v51prev(m,"save"),"up"),"sav")}</div></section>`}
function v51ana(){if(homeOff("month"))return "";const m=v51m(),i=mSum(m,"in"),o=mSum(m,"out"),n=i-o,t=v51trend(m);
  return `<section class="v51sec v51ana o8"><div class="v51st"><h2>Analytics</h2><button class="v51lk" data-act="v51Go" data-id="rep">Reports ${v51svg("arrow",14)}</button></div>
    <div class="v51card v51flow"><div class="v51ch"><div><small>Cash flow · 6 months</small><b class="v51amt ${n<0?"neg":""}">${n<0?"−":"+"}${v51k(Math.abs(n)).replace("−","")}</b><span class="note">net in ${v51mshort(m)}</span></div><div class="v51leg"><span><i class="li"></i>Income</span><span><i class="lo"></i>Expenses</span><span><i class="ln"></i>Net</span></div></div>${v51flow(m)}</div>
    <div class="v51two"><div class="v51card"><div class="v51ch"><small>Spending by category</small></div>${v51donut(m)}</div>
    <div class="v51card v51sav"><div class="v51ch"><small>Savings trend</small><b>${t.rate==null?"—":t.rate+"%"}</b><span class="note">${t.rate==null?"no income yet":"of income kept in "+v51mshort(m)}</span></div>${t.svg}</div></div></section>`}
function v51up(){if(homeOff("coming"))return "";const t=today(),U=upcoming(t,plus(35),true).filter(u=>+u.a&&u.t!="recin").sort((a,b)=>a.d<b.d?-1:1).slice(0,8);if(!U.length)return "";
  const act=u=>u.src=="sch"?`data-act="saInfo" data-id="${u.id}"`:u.src=="sub"||u.t=="fd"&&!S.dates.some(d=>d.id==u.id)?`data-act="v51Go" data-id="dates"`:u.t=="emi"?`data-act="v51Go" data-id="invest"`:u.t=="lend"?`data-act="lendView" data-id="${u.id}"`:S.dates.some(d=>d.id==u.id)?`data-act="editDate" data-id="${u.id}"`:`data-act="v51Go" data-id="dates"`;
  return `<section class="v51sec o9"><div class="v51st"><h2>Upcoming payments</h2><button class="v51lk" data-act="v51Go" data-id="dates">All bills ${v51svg("arrow",14)}</button></div><div class="v51ups">${U.map(u=>{const n=dl(u.d),d=new Date(u.d+"T00:00");
    return `<button class="v51upc ${n<0?"late":n<=3?"soon":""}" ${act(u)}><span class="v51cal"><small>${d.toLocaleDateString("en-GB",{month:"short"})}</small><b>${d.getDate()}</b></span><span class="v51upn">${esc(u.n)}</span><b class="v51amt">${fmx(Math.round(u.a),u.c)}</b><small class="v51when">${n<0?Math.abs(n)+" days overdue":n==0?"Today":n==1?"Tomorrow":"In "+n+" days"}</small></button>`}).join("")}</div></section>`}
function v51bud(pace){let B=[];try{B=budUse(v51m())}catch(e){}if(!B.length&&!pace)return "";B=[...B].sort((a,b)=>b.p-a.p).slice(0,4);
  return `<section class="v51sec o10"><div class="v51st"><h2>Budgets</h2><button class="v51lk" data-act="v49Bud">All ${v51svg("arrow",14)}</button></div><div class="v51card v51buds">${pace?`<div class="v51pace">${pace.outerHTML}</div>`:""}${B.map(({b,s,p})=>`<button class="v51b" data-act="editBud" data-id="${b.id}">${v51ico({cat:b.cat,kind:"out"},18)}<span class="v51bn"><b>${esc(b.cat)}</b><small>${fmx(Math.round(s),b.cur)} of ${fmx(Math.round(b.lim),b.cur)}</small><span class="v51bar ${p>=100?"late":p>=80?"soon":""}"><i style="width:${Math.min(100,p)}%"></i></span></span><b class="v51bp ${p>=100?"late":p>=80?"soon":""}">${Math.round(p)}%</b></button>`).join("")}</div></section>`}
function v51txRow(x,noDate){const out=x.kind=="out",tr=x.kind=="tr",a=ac(x.acc)||{},cs=(x.cat||"")+(x.sub?" › "+x.sub:""),nm=x.payee||cs||(tr?"Transfer":x.kind=="save"?"Saved":out?"Uncategorised":"Income");
  const sub=[x.payee?cs:"",noDate?"":new Date(x.date+"T00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"}),a.name||"",...(x.tags||[]).map(t=>"#"+t),x.note||"",(typeof byTag=="function"?byTag(x):"").replace(/^ · /,"").replace(/&amp;/g,"&")].filter(Boolean).join(" · ");
  return `<button class="v51tx" data-act="editTx" data-id="${x.id}">${v51ico(x)}<span class="v51tn"><b>${esc(nm)}</b><small>${esc(sub)}</small></span><b class="v51ta v51amt ${out?"out":tr?"tr":x.kind=="save"?"sav":"in"}">${out?"−":tr?"":"+"}${fmx(Math.round(+x.amt||0),x.cur||a.cur).replace("−","")}</b></button>`}
const v51recent=(n,m)=>S.tx.filter(x=>x.kind!="adj"&&(!m||x.date.startsWith(m))).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.ct||0)-(a.ct||0)).slice(0,n);
function v51act(){const m=v51m(),L=v51recent(5,m==today().slice(0,7)?"":m);
  return `<section class="v51sec o11"><div class="v51st"><h2>Recent transactions</h2><button class="v51lk" data-act="v51Go" data-id="spend">See all ${v51svg("arrow",14)}</button></div><div class="v51card v51list">${L.length?L.map(v51txRow).join(""):`<p class="note">No entries yet — tap + to add one.</p>`}</div></section>`}

/* the new Home: the old blocks are taken apart and the ones that stay are placed in the new layout */
{const _vh=vHome;vHome=function(...a){const h=_vh.apply(this,a);if(typeof h!=="string")return h;
  try{const T=document.createElement("div");T.innerHTML=h;const K=[...T.children],take=f=>{const i=K.findIndex(f);return i<0?null:K.splice(i,1)[0]},html=e=>e?e.outerHTML:"";
    const h2=txt=>e=>e.tagName=="H2"&&e.textContent.trim()==txt,next=e=>{if(!e)return null;const i=K.indexOf(e);return i<0?null:K[i]};
    const top=take(e=>e.classList.contains("top")),sub=top?((top.querySelector(".sub")||{}).textContent||"").trim():"";
    take(e=>e.classList.contains("hero"));
    const qa=take(e=>e.classList.contains("qa"));
    const search=take(e=>e.classList.contains("askrow")),todo=take(e=>e.classList.contains("todo")),pay=take(e=>e.classList.contains("pay"));
    const prevH2=e=>{const i=K.indexOf(e);return i>0&&K[i-1].tagName=="H2"?K[i-1]:null},drop=e=>{if(!e)return;const p=prevH2(e);K.splice(K.indexOf(e),1);if(p)K.splice(K.indexOf(p),1)};
    let verdict=K.find(e=>e.dataset&&e.dataset.act=="verdict")||null;if(verdict){const p=prevH2(verdict);if(p)K.splice(K.indexOf(p),1);K.splice(K.indexOf(verdict),1)}
    drop(K.find(e=>e.querySelector&&e.querySelector(".crow")&&!e.classList.contains("todo")));
    drop(K.find(e=>e.classList.contains("strip")));
    const insE=K.find(e=>e.classList.contains("ins")),insH=insE?prevH2(insE):null,ins=insE?[insH,insE]:[];if(insE){K.splice(K.indexOf(insE),1);if(insH)K.splice(K.indexOf(insH),1)}
    const foot=take(e=>e.tagName=="P"&&e.classList.contains("note")),fab=take(e=>e.classList.contains("fab2"));
    const keep=e=>e.textContent.trim()||e.querySelector("button,input,svg,img,canvas");
    const pace=verdict?verdict.querySelector(".pace"):null;
    let score="";if(verdict){const s=((verdict.textContent||"").match(/(\d+)\/100/)||[])[1];const w=((verdict.textContent||"").match(/so far:\s*([^0-9]+?)\s*\d+\/100/)||[])[1]||"";if(s)score=`<button class="v51score" data-act="verdict" title="How this month is going">${w?`<span>${esc(w)}</span>`:""}${s}<small>/100</small></button>`}
    let chips="";if(qa){qa.querySelectorAll("button").forEach(b=>{const a=b.dataset.act;if(a=="qaAdd"||a=="qaTr"||a=="qaReview")b.remove();else{const q=b.querySelector(".qai");if(q)q.remove()}});if(qa.querySelector("button")){qa.classList.add("v51chips");chips=html(qa)}}
    [todo,...ins,...K].forEach(e=>{if(e)v51emo(e)});const rest=K.filter(keep).map(html).join(""),bell=todo?+((((todo.firstElementChild||todo).textContent||"").match(/\d+/)||[0])[0])||todo.querySelectorAll(".row").length:0;
    return `<div class="v51 v51home" data-deep>${v51head(sub,bell)}<div class="v51g" data-deep><div class="v51a" data-deep>${v51hero()}${v51quick()}${chips}${v51sum(score)}${v51ana()}${v51act()}</div>
      <div class="v51b2" data-deep>${html(search)}${html(todo)}${rest}${html(pay)}${v51up()}${v51bud(pace)}${ins.length?`<section class="v51sec v51ins o13"><div class="v51st"><h2>${ins[0]?esc(ins[0].textContent):"Insights"}</h2></div>${html(ins[1])}</section>`:""}</div></div>${html(foot)}</div>${html(fab)}`}
  catch(e){console.warn("v51 home",e);return h}}}

Object.assign(ACT,{
  v51Mon(d){const m=addMon(v51m(),+d||0);window.__v51m=m>=today().slice(0,7)?"":m;render()},
  v51Bell(){const t=$(".todo");if(t){t.scrollIntoView({behavior:"smooth",block:"center"});t.classList.add("v51flash");setTimeout(()=>t.classList.remove("v51flash"),1400)}else if(ACT.gRem)ACT.gRem()},
  v51Bills(){window.__v49bud=false;tab="dates";render()},
  v51Go(id){if(ACT.v49Go)return ACT.v49Go(id);tab=id;render()}
});
/* leaving Home goes back to this month */
{const _t=ACT.tab;ACT.tab=function(...a){if(a[0]&&a[0]!="home"&&a[0]!="spend")window.__v51m="";return _t.apply(this,a)}}
NEW27.unshift("💎 A new Home: total balance with net worth, a quick-action bar, income, expenses and savings against last month, cash-flow and category charts, upcoming payments, budgets and recent entries");

/* ---------- Transactions: summary on top, search and filters, entries grouped by day in cards;
   the analysis blocks (where it went, calendar, budgets, recurring, trips, tools) follow ---------- */
{const _vs=vSpend;vSpend=function(...a){const h=_vs.apply(this,a);if(typeof h!=="string")return h;
  try{const T=document.createElement("div");T.innerHTML=h;const K=[...T.children],take=f=>{const i=K.findIndex(f);return i<0?null:K.splice(i,1)[0]},html=e=>e?e.outerHTML:"";
    take(e=>e.tagName=="H1");take(e=>e.classList.contains("mon"));
    const set=take(e=>e.classList.contains("card")&&e.querySelector("#f_fa"));
    const st=K.filter(e=>e.classList.contains("stats"));st.forEach(e=>K.splice(K.indexOf(e),1));
    const hi=K.findIndex(e=>e.classList.contains("hsel")),ent=hi<0?[]:K.splice(hi),fab=ent.find(e=>e.classList.contains("fab2"));
    const nocat=take(e=>e.classList.contains("card")&&/no category/i.test(e.textContent));if(nocat){nocat.classList.add("v51ban");v51emo(nocat);const c=nocat.querySelector("span,.ci");if(c&&!/^\w/.test(c.textContent.trim())&&!c.querySelector("svg")){c.innerHTML=v51svg("spark",18);c.classList.add("v51ci","h8")}}
    /* entries: a card per day, rows in the new style */
    let list="",day="";const flush=()=>{if(day){list+=day+"</div></div>";day=""}};let q="",chips="",selH="",more="";
    ent.forEach(e=>{if(e===fab)return;if(e.classList.contains("hsel")){selH=e.innerHTML.replace(/^Entries/,"");return}
      if(e.tagName=="INPUT"&&e.dataset.q){e.removeAttribute("style");q=html(e);return}
      if(e.classList.contains("fchips")){e.querySelectorAll(".fchip").forEach(b=>{b.textContent=b.textContent.replace(/^[^\w₹(]+\s*/u,"")});chips=html(e);return}
      if(e.classList.contains("dh")){flush();const s=e.querySelectorAll("span");day=`<div class="v51day"><div class="v51dh"><b>${esc((s[0]||e).textContent)}</b><span class="v51amt">${esc(s[1]?s[1].textContent:"")}</span></div><div class="v51card v51list">`;return}
      if(e.classList.contains("row")&&e.dataset.act!="editTx"){if(!day)day=`<div class="v51day"><div class="v51card v51list">`;day+=e.outerHTML;return}
      if(e.dataset.act=="editTx"){const x=S.tx.find(t=>t.id==e.dataset.id);if(x){const conv=(e.textContent.match(/≈\s*(?:[A-Z]{3}\s*)?[₹$]?\s*[\d.,]+/)||[""])[0];
        const r=document.createElement("div");r.innerHTML=v51txRow(x,true);const b=r.firstElementChild;if(conv)b.querySelector(".v51ta").insertAdjacentHTML("beforeend",`<small class="v51cv">${esc(conv)}</small>`);
        if(!day)day=`<div class="v51day"><div class="v51card v51list">`;day+=b.outerHTML;return}}
      flush();more+=html(e)});flush();
    const m=mon,i=mSum(m,"in"),o=mSum(m,"out"),sv=mSum(m,"save"),pv=v51prev(m,"out"),dd=m==today().slice(0,7)?+today().slice(8):new Date(+m.slice(0,4),+m.slice(5,7),0).getDate(),rate=i?Math.round((i-o)/i*100):null;
    const head=`<header class="v51ph"><h1>Transactions</h1><div class="v51mon v51mon2"><button class="v51ib sm" data-act="mon" data-id="-1" aria-label="Previous month">${v51svg("l",18)}</button><div><b>${v51mlong(m)}</b></div><button class="v51ib sm" data-act="mon" data-id="1" aria-label="Next month">${v51svg("r",18)}</button></div></header>`;
    const tiles=st.flatMap(e=>[...e.querySelectorAll(".stat")]).map(t=>{const sm=t.querySelectorAll("small");return {l:(sm[0]||{}).textContent||"",v:(t.querySelector("b")||{}).innerHTML||"",s:sm[1]?sm[1].textContent:"",act:t.dataset.act||"",id:t.dataset.id||""}});
    const bi=Math.max(0,tiles.findIndex(t=>/spent|spend|செலவ/i.test(t.l))),big=tiles[bi],rest=tiles.filter((t,i)=>i!=bi),filt0=!S.cfg.fa;
    const at=t=>t.act?` data-act="${esc(t.act)}" data-id="${esc(t.id)}"`:"";
    const sum=big?`<section class="v51tsum"><button class="v51tsm"${at(big)}><small>${esc(big.l)}${filt0?"":" · this account"}</small><b class="v51amt">${big.v}</b>${filt0?v51delta(o,pv,"down").replace(v51mshort(addMon(v51m(),-1)),v51mshort(addMon(m,-1))):big.s?`<span class="v51d">${esc(big.s)}</span>`:""}</button>
      ${rest.length?`<div class="v51tg">${rest.map(t=>`<${t.act?"button":"div"}${at(t)}><small>${esc(t.l)}</small><b class="v51amt">${t.v}</b>${t.s?`<small class="v51ts">${esc(t.s)}</small>`:""}</${t.act?"button":"div"}>`).join("")}</div>`:""}</section>`:"";
    const filt=`<section class="v51filt"><div class="v51srch">${v51svg("search",19)}${q}</div>${chips}${set?(()=>{const sel=set.querySelector("#f_fa"),lab=set.querySelector('label[for="f_fa"]');let acc="";if(sel){if(lab)lab.remove();sel.removeAttribute("style");acc=`<label class="v51accf">${v51svg("card",18)}<span>Account</span>${sel.outerHTML}</label>`;sel.remove()}
      const vb=set.querySelector('[data-act="view"]'),vs=vb?vb.parentElement:null;let seg="";if(vs&&vs!==set){vs.classList.add("v51seg");vs.querySelectorAll("button").forEach(b=>{const t=b.textContent.trim(),m=t.match(/\b(INR|QAR|USD|AED)\b/);if(m){b.title=t;b.textContent=m[1]}});seg=vs.outerHTML;vs.remove()}
      return `<div class="v51fr">${acc}${seg}</div><details class="v51more"><summary>Exchange rate</summary>${set.innerHTML}</details>`})():""}</section>`;
    return `<div class="v51 v51spend" data-deep>${head}<div class="v51g2" data-deep><div class="v51l" data-deep>${sum}${html(nocat)}${filt}<div class="v51st v51eh"><h2>Entries</h2><span>${selH}</span></div>${list||`<div class="empty">No entries for ${v51mlong(m)}${q?" that match":""}.</div>`}${more}</div>
      <div class="v51r" data-deep>${K.map(html).join("")}</div></div></div>${html(fab)}`}
  catch(e){console.warn("v51 spend",e);return h}}}

/* ===================== Version 52, part 2: the same look everywhere, money tools that look ahead ===================== */
Object.assign(V51I,{bank:'<path d="M3 10 12 4l9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  wallet:'<path d="M3 7a2 2 0 0 1 2-2h12v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.3"/>',
  cloud:'<path d="M7 18a4.5 4.5 0 1 1 .9-8.9A6 6 0 0 1 19.5 11 3.5 3.5 0 0 1 18 18z"/>',trash:'<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  tool:'<path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 1.3-1.3a4 4 0 0 1-5-5L3 8.5 8.5 3z"/>',book:'<path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z"/><path d="M4 17a3 3 0 0 1 3-3h11"/>',
  note:'<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8 12h8M8 16h5"/>',spark2:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  crystal:'<circle cx="12" cy="11" r="7"/><path d="M8 21h8M9.5 8.5a3.5 3.5 0 0 1 3-1.5"/>',chip:'<rect x="5" y="7" width="14" height="10" rx="2"/><path d="M9 7v10M15 7v10M5 12h14"/>'});
Object.assign(V51EMO,{"🏦":["bank",3],"💵":["cash",2],"👛":["wallet",4],"💳":["card",7],"🧰":["tool",7],"☁️":["cloud",3],"🗑️":["trash",7],"📔":["book",1],"📝":["note",8],"🔍":["search",3],"🏷️":["spark",4],"✏️":["note",7],"🤔":["spark",8],"🧮":["rep",5],"🎯":["save",2],"🔁":["tr",5]});
/* More: line icons, plus the two new tools */
V49MORE.unshift(["v52Opt","","Money optimizer","spark2"],["v52Fc","","Future balance","crystal"]);
const V52MI={rep:"rep",dates:"cal",invest:"trend",gDiary:"book",gNotes:"note",gCal:"cal",gRem:"bell",tools:"tool",syncOpen:"cloud",bin:"trash"};
V49MORE.forEach(x=>{const k=V52MI[x[1]]||V52MI[x[0]]||x[3];if(V51I[k])x[3]=v51svg(k,22)});
{const T={"Money optimizer":"பண மேம்பாடு","Future balance":"எதிர்கால இருப்பு"};for(const k in T)if(TA[k]==null)TA[k]=T[k]}
/* emoji left in older screens become line icons too */
function v52icons(root){if(!root)return;root.querySelectorAll(".aic,.ci:not(.v51ci),.insi:not(.v51ci)").forEach(e=>{const t=e.textContent.trim(),m=V51EMO[t];if(m&&!e.querySelector("svg")){e.innerHTML=v51svg(m[0],19);e.classList.add("v51ci","h"+m[1])}})}
{const _r=render;render=function(...a){const r=_r.apply(this,a);try{v52icons($("#app"))}catch(e){}return r}}
{const _sh=sheet;sheet=function(...a){const r=_sh.apply(this,a);try{v52icons($("#over"))}catch(e){}return r}}

/* ---------- Accounts as cards ---------- */
const V52AT={bank:"Bank account",cash:"Cash",wallet:"Wallet",card:"Credit card"};
function v52card(k,sub){const b=bal(k),cc=k.type=="card",lim=+k.limit||+k.lim||0,l4=k.l4||((k.name||"").match(/\b\d{4}\b/)||[])[0]||"";
  return `<button class="arow v52bank t-${esc(k.type||"bank")}" data-act="accMenu" data-id="${k.id}"><svg class="v52bg" viewBox="0 0 300 180" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><circle cx="300" cy="190" r="120"/><circle cx="300" cy="190" r="80"/></svg>
    <span class="v52bt"><span>${esc(V52AT[k.type]||"Account")}</span>${cc?v51svg("chip",26):v51svg(k.type=="cash"?"cash":k.type=="wallet"?"wallet":"bank",22)}</span>
    <span class="v52bl">${cc?(b<0?"Amount owed":"Balance"):"Available balance"}</span><b class="v52bv v51amt">${fmx(cc?Math.abs(b):b,k.cur)}</b>
    ${cc&&lim?`<span class="v52bl">${fmx(lim+Math.min(0,b),k.cur)} available of ${fmx(lim,k.cur)}</span><span class="cbar v52cbar"><i style="width:${Math.min(100,Math.round(-Math.min(0,b)/lim*100))}%"></i></span>`:""}
    <span class="v52bf"><span>${esc(k.name)}</span><span>${l4?"•••• "+esc(l4):esc(k.cur)}</span></span>${sub?`<small class="v52bs">${esc(sub)}</small>`:""}</button>`}
{const _va=vAcc;vAcc=function(...a){const h=_va.apply(this,a);if(typeof h!=="string")return h;try{const T=document.createElement("div");T.innerHTML=h;
    T.querySelectorAll(".agrp").forEach(g=>{const c=g.querySelector(".card");if(!c)return;const rows=[...c.querySelectorAll(".arow[data-id]")];if(!rows.length)return;
      const cards=rows.map(r=>{const k=S.acc.find(x=>x.id==r.dataset.id);return k?v52card(k,((r.querySelector(".an small")||{}).textContent||"").trim()):r.outerHTML}).join("");const d=document.createElement("div");d.className="v52cards";d.innerHTML=cards;c.replaceWith(d)});
    return T.innerHTML}catch(e){console.warn("v52 acc",e);return h}}}

/* ---------- Budgets as rings, with last month beside them ---------- */
function v52ring(p,sz){const r=26,L=2*Math.PI*r,f=Math.min(100,Math.max(0,p));return `<svg class="v52ring" viewBox="0 0 64 64" width="${sz||64}" height="${sz||64}" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="trk"/><circle cx="32" cy="32" r="${r}" class="val ${p>=100?"late":p>=80?"soon":""}" stroke-dasharray="${L*f/100} ${L}" transform="rotate(-90 32 32)"/><text x="32" y="36.5">${Math.round(p)}%</text></svg>`}
const v52catSum=(m,cat,cur)=>mTx(m,"out").filter(x=>(x.cat||"").toLowerCase()==String(cat||"").toLowerCase()).reduce((s,x)=>s+cv(+x.amt||0,x.cur||ac(x.acc).cur,cur),0);
{const _vs=vSpend;vSpend=function(...a){const h=_vs.apply(this,a);if(typeof h!=="string"||!/data-act="editBud"/.test(h))return h;
  try{const T=document.createElement("div");T.innerHTML=h;const C=[...T.querySelectorAll('.card[data-act="editBud"]')];if(!C.length)return h;let U=[];try{U=budUse(mon)}catch(e){}
    const pm=addMon(mon,-1),grid=document.createElement("div");grid.className="v52buds";
    grid.innerHTML=C.map(c=>{const u=U.find(x=>x.b.id==c.dataset.id);if(!u)return c.outerHTML;const {b,s,p}=u,lp=v52catSum(pm,b.cat,b.cur),left=b.lim-s;
      return `<button class="v52bud" data-act="editBud" data-id="${b.id}">${v52ring(p)}<span class="v52bn"><b>${esc(b.cat)}</b><small class="v51amt">${fmx(Math.round(s),b.cur)} of ${fmx(Math.round(b.lim),b.cur)}</small>
        <em class="${left<0?"late":p>=80?"soon":"ok"}">${left<0?"Over by "+fmx(Math.round(-left),b.cur):fmx(Math.round(left),b.cur)+" left"}</em><small>${v51mshort(pm)}: ${lp?fmx(Math.round(lp),b.cur):"—"}</small></span></button>`}).join("");
    C[0].replaceWith(grid);C.slice(1).forEach(c=>c.remove());return T.innerHTML}catch(e){console.warn("v52 bud",e);return h}}}

/* ---------- Future balance: the next 60 days, from your dues, EMIs, salary and usual spending ---------- */
function v52fc(days){days=days||60;const to=V(),t=today(),start=S.acc.reduce((s,k)=>s+iv(bal(k),k.cur),0);
  const since=addDays(t,-90),O90=S.tx.filter(x=>x.kind=="out"&&x.date>=since&&x.date<t&&!x.rec&&!x.link),first=O90.reduce((m,x)=>x.date<m?x.date:m,t),span=Math.max(14,Math.min(90,Math.round((D(t)-D(first))/864e5))),daily=O90.reduce((s,x)=>s+ca(x),0)/span;
  const ev=upcoming(t,addDays(t,days),true).filter(u=>+u.a&&u.t!="fd").map(u=>({d:u.d<t?t:u.d,n:u.n,a:(u.t=="recin"||u.t=="lend"&&/^back from/i.test(u.n)?1:-1)*iv(+u.a,u.c||"INR"),late:u.d<t}));
  const pts=[];let b=start,min={v:start,d:t};for(let i=0;i<=days;i++){const d=addDays(t,i);if(i>0)b-=daily;ev.filter(e=>e.d==d).forEach(e=>b+=e.a);pts.push([d,b]);if(b<min.v)min={v:b,d}}
  const buf=daily*30;return {start,end:b,min,daily,pts,ev,days,risk:min.v<0?"neg":min.v<buf?"low":"ok",buf}}
function v52fcSvg(F,h){const W=320,H=h||96,vs=F.pts.map(p=>p[1]),mx=Math.max(...vs,0),mn=Math.min(...vs,0),sp=Math.max(1,mx-mn),y=v=>6+(H-12)*(1-(v-mn)/sp),x=i=>i*W/F.days;
  const line=F.pts.map((p,i)=>x(i).toFixed(1)+","+y(p[1]).toFixed(1)).join(" "),mi=F.pts.findIndex(p=>p[0]==F.min.d);
  return `<svg class="v52fc ${F.risk}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="v52g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".25"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
    ${mn<0?`<line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" class="zero"/>`:""}<polygon points="0,${H} ${line} ${W},${H}" fill="url(#v52g)"/><polyline points="${line}" fill="none" stroke="currentColor" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
    <circle cx="${x(mi)}" cy="${y(F.min.v)}" r="3.5" class="minp" vector-effect="non-scaling-stroke"/></svg>`}
function v52fcCard(){let F;try{F=v52fc(60)}catch(e){return ""}const d=new Date(F.min.d+"T00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"});
  return `<button class="v51card v52fcard ${F.risk}" data-act="v52Fc"><div class="v51ch"><div><small>${v51svg("crystal",15)} Future balance · next 60 days</small><b class="v51amt">${fm(Math.round(F.end))}</b><span class="note">expected on ${new Date(F.pts[F.days][0]+"T00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"})}</span></div>
    <span class="v52pill ${F.risk}">${F.risk=="neg"?"Runs short":F.risk=="low"?"Gets tight":"On track"}</span></div>${v52fcSvg(F)}<div class="v52fcl"><span>Lowest <b class="v51amt">${fm(Math.round(F.min.v))}</b> on ${d}</span><span>About ${v51k(F.daily)}/day usual spending</span></div></button>`}
function v52fcSheet(){const F=v52fc(60),E=[...F.ev].sort((a,b)=>a.d<b.d?-1:1);let run=F.start,last=today();
  const rows=E.map(e=>{run-=F.daily*Math.max(0,(D(e.d)-D(last))/864e5);last=e.d;run+=e.a;return `<div class="v52ev ${e.a>0?"in":"out"}"><span class="v51cal"><small>${new Date(e.d+"T00:00").toLocaleDateString("en-GB",{month:"short"})}</small><b>${+e.d.slice(8)}</b></span><span class="v52evn"><b>${esc(e.n)}</b><small>${e.late?"Overdue — counted today · ":""}balance after ≈ <span class="v51amt">${fm(Math.round(run))}</span></small></span><b class="v51amt">${e.a>0?"+":"−"}${fm(Math.round(Math.abs(e.a)))}</b></div>`}).join("");
  sheet(`<h2>Future balance</h2><p class="sub">An estimate for the next 60 days: what you have in your accounts now, the dues, EMIs and recurring entries you’ve added, your salary if it’s a recurring entry, and your usual day-to-day spending (about ${fm(Math.round(F.daily))} a day lately).</p>
    <div class="v51card v52fcard ${F.risk}" style="margin:12px 0">${v52fcSvg(F,130)}<div class="v52fcl"><span>Now <b class="v51amt">${fm(Math.round(F.start))}</b></span><span>Lowest <b class="v51amt">${fm(Math.round(F.min.v))}</b></span><span>In 60 days <b class="v51amt">${fm(Math.round(F.end))}</b></span></div></div>
    ${F.risk!="ok"?`<p class="note v52warn">${F.risk=="neg"?"Your accounts could run short around "+fmt(F.min.d)+". Move money in before then, or shift a payment.":"Your balance gets below a month of usual spending around "+fmt(F.min.d)+"."}</p>`:""}
    <h3>Coming up</h3>${rows||`<p class="note">No dues, EMIs or recurring entries in the next 60 days. Add them under Bills &amp; reminders for a sharper forecast.</p>`}
    <div class="acts"><button class="btn ghost" data-act="closeX">Close</button></div>`)}

/* ---------- Money optimizer: where money leaks, and what a small change is worth ---------- */
function v52subs(){const since=addDays(today(),-125),by={};S.tx.filter(x=>x.kind=="out"&&x.date>=since&&x.payee&&!/rent|family|remit|emi|loan|salary|school|fee|insur|money sent/i.test((x.cat||"")+" "+x.payee)).forEach(x=>{const k=v51key(x.payee);if(!k)return;(by[k]=by[k]||{n:x.payee,L:[]}).L.push(x)});
  return Object.values(by).map(o=>{const M=new Set(o.L.map(x=>x.date.slice(0,7))),A=o.L.map(ca),av=A.reduce((s,a)=>s+a,0)/A.length,sd=Math.sqrt(A.reduce((s,a)=>s+(a-av)**2,0)/A.length);
    return {n:o.n,m:M.size,cnt:o.L.length,av,cvv:av?sd/av:1,cat:o.L[0].cat||""}}).filter(o=>o.m>=3&&o.cnt<=o.m+1&&o.cvv<.15&&o.av>0).sort((a,b)=>b.av-a.av)}
function v52opps(){const O=[],m=today().slice(0,7),dd=+today().slice(8),dim=new Date(+m.slice(0,4),+m.slice(5,7),0).getDate();
  const S1=v52subs();if(S1.length){const t=S1.reduce((s,x)=>s+x.av,0);O.push({ic:"fun",h:8,t:`${S1.length} regular ${S1.length==1?"charge":"charges"} cost ${fm(Math.round(t*12))} a year`,d:S1.slice(0,5).map(x=>`${esc(x.n)} ${fm(Math.round(x.av))}/month`).join(" · ")+". Cancel the ones you don’t use.",v:t*12})}
  const cats={};mTx(m,"out").filter(x=>+x.date.slice(8)<=dd).forEach(x=>{const k=x.cat||"Other";cats[k]=(cats[k]||0)+ca(x)});
  Object.entries(cats).forEach(([k,s])=>{const avg=[1,2,3].map(i=>mTx(addMon(m,-i),"out").filter(x=>(x.cat||"Other")==k&&+x.date.slice(8)<=dd).reduce((a,x)=>a+ca(x),0)).reduce((a,b)=>a+b,0)/3;
    if(avg>0&&s>avg*1.25&&s-avg>iv(1000,"INR")){const c=v51cat({cat:k,kind:"out"});O.push({ic:c.i,h:c.h,t:`${esc(k)}: ${fm(Math.round(s))} so far this month`,d:`${Math.round((s/avg-1)*100)}% more than you usually spend by the ${dd}${[,"st","nd","rd"][dd%10>3||~~(dd%100/10)==1?0:dd%10]||"th"} (${fm(Math.round(avg))}). Easing off for the rest of the month keeps the difference.`,v:(s-avg)})}});
  try{const F=v52fc(30),out30=F.ev.filter(e=>e.a<0).reduce((s,e)=>s-e.a,0),need=out30+F.daily*30,spare=F.start-need-F.daily*30;
    if(spare>iv(20000,"INR")){const T=v51targets();O.push({ic:"save",h:2,t:`About ${fm(Math.round(spare))} is sitting idle`,d:`After the next 30 days of dues and spending, plus a month kept aside, this is spare. ${T.length?"You could add it to "+esc(T[0].n)+" or another scheme":"A recurring or fixed deposit could put it to work"} — at an example 7% a year that’s about ${fm(Math.round(spare*.07))} a year.`,v:spare*.07})}}catch(e){}
  const pm=addMon(m,-1),pi=mSum(pm,"in"),po=mSum(pm,"out");if(pi>0){const r=Math.round((pi-po)/pi*100);if(r<20)O.push({ic:"trend",h:4,t:`You kept ${r}% of your income in ${v51mlong(pm).split(" ")[0]}`,d:`Keeping 20% would mean ${fm(Math.round(pi*.2-(pi-po)))} more saved each month — ${fm(Math.round((pi*.2-(pi-po))*12))} a year.`,v:(pi*.2-(pi-po))*12})}
  try{const late=upcoming(today(),plus(3),true).filter(u=>u.t=="due"||u.t=="emi");if(late.length)O.unshift({ic:"bell",h:6,t:`${late.length} ${late.length==1?"payment is":"payments are"} due within 3 days`,d:late.slice(0,3).map(u=>`${esc(u.n)} ${fmx(Math.round(u.a),u.c)} — ${u.d<today()?"overdue":fmt(u.d)}`).join(" · ")+". Paying on time avoids late fees.",v:0})}catch(e){}
  return O}
function v52optSheet(){const O=v52opps(),tot=O.reduce((s,o)=>s+(o.v||0),0),cats={};[1,2,3].forEach(i=>mTx(addMon(today().slice(0,7),-i),"out").forEach(x=>{const k=x.cat||"Other";cats[k]=(cats[k]||0)+ca(x)/3}));
  const C=Object.entries(cats).sort((a,b)=>b[1]-a[1]).slice(0,8);window.__v52c=C;
  sheet(`<h2>Money optimizer</h2><p class="sub">Worked out on your phone from your own entries — nothing leaves the app.</p>
    ${tot>0?`<div class="v52opth"><small>Possible gain</small><b class="v51amt">${fm(Math.round(tot))}</b><span>a year, if you act on all of these</span></div>`:""}
    ${O.length?O.map(o=>`<div class="v52opt">${`<span class="v51ci h${o.h}">${v51svg(o.ic,19)}</span>`}<span><b>${o.t}</b><small>${o.d}</small></span></div>`).join(""):`<p class="note">Nothing to fix right now — your spending is steady and nothing is due soon.</p>`}
    ${C.length?`<h3>What if…</h3><div class="v51card v52wi"><label for="v52wc">I spend less on</label><select id="v52wc">${C.map(([k,v],i)=>`<option value="${i}">${esc(k)} (about ${fm(Math.round(v))}/month)</option>`).join("")}</select>
      <label for="v52wp">by <b id="v52wpv">20%</b></label><input type="range" id="v52wp" min="5" max="60" step="5" value="20"><div id="v52wo" class="v52wo"></div></div>`:""}
    <div class="acts"><button class="btn ghost" data-act="closeX">Close</button></div>`);v52wi()}
function v52wi(){const C=window.__v52c||[],i=+((($("#v52wc")||{}).value)||0),p=+((($("#v52wp")||{}).value)||20),o=$("#v52wo");if(!o||!C[i])return;$("#v52wpv").textContent=p+"%";
  const y=C[i][1]*p/100*12,g=(S.goals||[]).find(x=>!x.done&&+x.target>+(x.saved||0));let gl="";
  if(g){const need=cv(+g.target-(+g.saved||0),g.cur,V()),mo=C[i][1]*p/100;if(mo>0)gl=`<p>Put it in <b>${esc(g.name)}</b> and you’d reach it in about <b>${Math.ceil(need/mo)} months</b>.</p>`}
  o.innerHTML=`<p><b class="v51amt">${fm(Math.round(y))}</b> a year · ${fm(Math.round(y/12))} a month</p><p>In 5 years at an example 7%: <b class="v51amt">${fm(Math.round(y/12*((Math.pow(1+.07/12,60)-1)/(.07/12))))}</b></p>${gl}`}
document.addEventListener("input",e=>{if(e.target&&(e.target.id=="v52wp"||e.target.id=="v52wc"))v52wi()});document.addEventListener("change",e=>{if(e.target&&e.target.id=="v52wc")v52wi()});
Object.assign(ACT,{v52Fc(){v52fcSheet()},v52Opt(){v52optSheet()}});

/* Home: the forecast joins the analytics, and the optimizer gets a one-line teaser */
{const _vh=vHome;vHome=function(...a){const h=_vh.apply(this,a);if(typeof h!=="string"||h.indexOf("v51ana")<0)return h;
  try{const fc=v52fcCard();let opt="";try{const O=v52opps(),t=O.reduce((s,o)=>s+(o.v||0),0);if(O.length)opt=`<button class="v52oteaser" data-act="v52Opt"><span class="v51ci h2">${v51svg("spark2",20)}</span><span><b>Money optimizer</b><small>${O.length} ${O.length==1?"idea":"ideas"}${t>0?" worth up to "+fm(Math.round(t))+" a year":""}</small></span>${v51svg("r",18)}</button>`}catch(e){}
    return h.replace('<div class="v51two">',fc+'<div class="v51two">').replace('<section class="v51sec o7">',opt+'<section class="v51sec o7">')}catch(e){console.warn("v52 home",e);return h}}}

NEW27.unshift("🔮 Future balance: a 60-day forecast of your accounts from dues, EMIs, salary and usual spending, with a warning before money runs short",
  "✨ Money optimizer: regular charges you may not need, categories running above your usual, idle cash that could earn in a scheme, and a what-if slider",
  "💳 Accounts as cards, budgets as rings with last month beside them, and line icons across the app");

/* the new Home and Transactions are wrapped in layout boxes; redraw only the parts inside them that changed,
   so typed search text, focus and opened sections survive a redraw */
{const _pk=patchKids;const cls=e=>e.className.replace(/\bnofx\b/g,"").trim();
  function deep(box,nodes){const O=[...box.childNodes];if(O.length!==nodes.length)return false;
    for(let i=0;i<nodes.length;i++){const o=O[i],n=nodes[i];if(o.nodeType!==n.nodeType)return false;if(n.nodeType==1&&(n.hasAttribute("data-deep")!==o.hasAttribute("data-deep")||n.hasAttribute("data-deep")&&cls(o)!==cls(n)))return false}
    nodes.forEach((n,i)=>{const o=O[i];if(n.nodeType==1&&n.hasAttribute("data-deep")){if(!deep(o,[...n.childNodes]))_pk(o,n.innerHTML)}else{const kx=n.nodeType==1?n.outerHTML:n.textContent;if(nodeKey(o)!==kx){n.__k=kx;if(n.nodeType==1)n.classList.add("nofx");box.replaceChild(n,o)}}});return true}
  patchKids=function(box,html){try{if(typeof html=="string"&&html.indexOf("data-deep")>=0){const T=document.createElement("template");T.innerHTML=html;if(deep(box,[...T.content.childNodes]))return 0}}catch(e){console.warn("v52 patch",e)}return _pk(box,html)}}
