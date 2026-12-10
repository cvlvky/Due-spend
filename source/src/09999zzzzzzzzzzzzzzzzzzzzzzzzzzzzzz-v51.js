/* ===== Version 51: the premium look — a new Home dashboard and Transactions list.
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
  <div class="v51mon"><button class="v51ib sm" data-act="v51Mon" data-id="-1" aria-label="Previous month">${v51svg("l",18)}</button><div><b>${v51mlong(v51m())}</b><small>${sub||""}</small></div><button class="v51ib sm" data-act="v51Mon" data-id="1" aria-label="Next month"${v51m()>=today().slice(0,7)?" disabled":""}>${v51svg("r",18)}</button></div>`}
function v51hero(){const t=today(),inAcc=S.acc.reduce((s,k)=>s+iv(bal(k),k.cur),0),nw=nwv(V()),U=upcoming(t,plus(30),true).filter(u=>u.t=="due"||u.t=="emi"),due=U.reduce((s,u)=>s+iv(u.a,u.c),0),late=U.filter(u=>u.d<t).length;
  let sf=null;try{sf=safeSpend().safe}catch(e){}
  const A=[...S.acc].sort((a,b)=>Math.abs(iv(bal(b),b.cur))-Math.abs(iv(bal(a),a.cur))).slice(0,3);
  return `<section class="v51hero"><svg class="v51deco" viewBox="0 0 400 220" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><circle cx="360" cy="10" r="120"/><circle cx="360" cy="10" r="80"/><circle cx="360" cy="10" r="40"/><path d="M0 190 C90 150 160 200 250 160 S370 120 400 130"/></svg>
    <div class="v51hl"><span>Total balance</span><span class="v51cur">${V()}</span></div>
    <div class="v51big v51amt" data-act="explain" data-id="nw">${fm(Math.round(inAcc))}</div>
    <div class="v51hs"><button data-act="explain" data-id="nw"><small>Net worth</small><b class="v51amt">${fm(Math.round(nw))}</b></button><button data-act="explain" data-id="due30"><small>Due in 30 days</small><b class="v51amt">${fm(Math.round(due))}</b>${late?`<em>${late} overdue</em>`:""}</button>${sf==null?"":`<button data-act="explain" data-id="safe"><small>Safe to spend</small><b class="v51amt">${sf<0?"−"+fm(Math.round(-sf)).replace("−",""):fm(Math.round(sf))}</b></button>`}</div>
    ${A.length?`<div class="v51accs">${A.map(k=>`<button data-act="stmt" data-id="${k.id}"><span>${esc(k.name)}</span><b class="v51amt">${fmx(Math.round(bal(k)),k.cur)}</b></button>`).join("")}<button class="all" data-act="tab" data-id="acc">All ${S.acc.length} ${v51svg("arrow",14)}</button></div>`:""}</section>`}
function v51quick(){const w=(S.cfg.smsq||[]).length,b=(a,id,ic,l)=>`<button data-act="${a}"${id?` data-id="${id}"`:""}><span class="v51qi">${v51svg(ic)}</span><span>${l}</span></button>`;
  return `<div class="v51q" role="group" aria-label="Quick actions">${b("qaAdd","out","exp","Expense")}${b("qaAdd","in","inc","Income")}${b("qaTr","","tr","Transfer")}${b("v51Bills","","bill","Pay bill")}${b("v51Go","rep","rep","Reports")}</div>
  ${w?`<button class="v51rev" data-act="qaReview"><span class="v51ci h5">${v51svg("bill",18)}</span><span><b>${w} ${w==1?"payment":"payments"} to review</b><small>Found in your SMS, email and bank apps</small></span>${v51svg("r",18)}</button>`:""}`}
function v51sum(score){const m=v51m(),i=mSum(m,"in"),o=mSum(m,"out"),s=mSum(m,"save");
  const c=(k,l,v,d,cl)=>`<button class="v51s ${cl}" data-act="explain" data-id="m:${k}:${m}"><span class="v51sl"><i></i>${l}</span><b class="v51amt">${v51k(v)}</b>${d}</button>`;
  return `<section class="v51sec o7"><div class="v51st"><h2>${v51mshort(m)} at a glance</h2>${score||""}</div><div class="v51sum">${c("in","Income",i,v51delta(i,v51prev(m,"in"),"up"),"inc")}${c("out","Expenses",o,v51delta(o,v51prev(m,"out"),"down"),"exp")}${c("save","Savings",s,v51delta(s,v51prev(m,"save"),"up"),"sav")}</div></section>`}
function v51ana(){const m=v51m(),i=mSum(m,"in"),o=mSum(m,"out"),n=i-o,t=v51trend(m);
  return `<section class="v51sec v51ana o8"><div class="v51st"><h2>Analytics</h2><button class="v51lk" data-act="v51Go" data-id="rep">Reports ${v51svg("arrow",14)}</button></div>
    <div class="v51card v51flow"><div class="v51ch"><div><small>Cash flow · 6 months</small><b class="v51amt ${n<0?"neg":""}">${n<0?"−":"+"}${v51k(Math.abs(n)).replace("−","")}</b><span class="note">net in ${v51mshort(m)}</span></div><div class="v51leg"><span><i class="li"></i>Income</span><span><i class="lo"></i>Expenses</span><span><i class="ln"></i>Net</span></div></div>${v51flow(m)}</div>
    <div class="v51two"><div class="v51card"><div class="v51ch"><small>Spending by category</small></div>${v51donut(m)}</div>
    <div class="v51card v51sav"><div class="v51ch"><small>Savings trend</small><b>${t.rate==null?"—":t.rate+"%"}</b><span class="note">${t.rate==null?"no income yet":"of income kept in "+v51mshort(m)}</span></div>${t.svg}</div></div></section>`}
function v51up(){const t=today(),U=upcoming(t,plus(35),true).filter(u=>+u.a&&u.t!="recin").sort((a,b)=>a.d<b.d?-1:1).slice(0,8);if(!U.length)return "";
  const act=u=>u.t=="emi"?`data-act="editLoan" data-id="${u.id}"`:u.t=="due"||u.t=="fd"?`data-act="editDate" data-id="${u.id}"`:`data-act="v51Go" data-id="dates"`;
  return `<section class="v51sec o9"><div class="v51st"><h2>Upcoming payments</h2><button class="v51lk" data-act="v51Go" data-id="dates">All bills ${v51svg("arrow",14)}</button></div><div class="v51ups">${U.map(u=>{const n=dl(u.d),d=new Date(u.d+"T00:00");
    return `<button class="v51upc ${n<0?"late":n<=3?"soon":""}" ${act(u)}><span class="v51cal"><small>${d.toLocaleDateString("en-GB",{month:"short"})}</small><b>${d.getDate()}</b></span><span class="v51upn">${esc(u.n)}</span><b class="v51amt">${fmx(Math.round(u.a),u.c)}</b><small class="v51when">${n<0?Math.abs(n)+" days overdue":n==0?"Today":n==1?"Tomorrow":"In "+n+" days"}</small></button>`}).join("")}</div></section>`}
function v51bud(pace){let B=[];try{B=budUse(v51m())}catch(e){}if(!B.length&&!pace)return "";B=[...B].sort((a,b)=>b.p-a.p).slice(0,4);
  return `<section class="v51sec o10"><div class="v51st"><h2>Budgets</h2><button class="v51lk" data-act="v49Bud">All ${v51svg("arrow",14)}</button></div><div class="v51card v51buds">${pace?`<div class="v51pace">${pace.outerHTML}</div>`:""}${B.map(({b,s,p})=>`<button class="v51b" data-act="editBud" data-id="${b.id}">${v51ico({cat:b.cat,kind:"out"},18)}<span class="v51bn"><b>${esc(b.cat)}</b><small>${fmx(Math.round(s),b.cur)} of ${fmx(Math.round(b.lim),b.cur)}</small><span class="v51bar ${p>=100?"late":p>=80?"soon":""}"><i style="width:${Math.min(100,p)}%"></i></span></span><b class="v51bp ${p>=100?"late":p>=80?"soon":""}">${Math.round(p)}%</b></button>`).join("")}</div></section>`}
function v51txRow(x){const out=x.kind=="out",tr=x.kind=="tr",a=ac(x.acc)||{},nm=x.payee||x.cat||(tr?"Transfer":x.kind=="save"?"Saved":out?"Uncategorised":"Income");
  return `<button class="v51tx" data-act="editTx" data-id="${x.id}">${v51ico(x)}<span class="v51tn"><b>${esc(nm)}</b><small>${esc([x.payee&&x.cat?x.cat:"",new Date(x.date+"T00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"}),a.name||""].filter(Boolean).join(" · "))}</small></span><b class="v51ta v51amt ${out?"out":tr?"tr":x.kind=="save"?"sav":"in"}">${out?"−":tr?"":"+"}${fmx(Math.round(+x.amt||0),x.cur||a.cur).replace("−","")}</b></button>`}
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
    let verdict=null;const hm=take(h2("This month"));if(hm)verdict=take(e=>e.dataset&&e.dataset.act=="verdict");
    const ci=K.findIndex(h2("Coming up"));if(ci>=0)K.splice(ci,2);
    const ai=K.findIndex(h2("Accounts"));if(ai>=0&&K[ai+1]&&K[ai+1].classList.contains("strip"))K.splice(ai,2);
    const ii=K.findIndex(h2("Insights")),ins=ii>=0?K.splice(ii,2):[];
    const foot=take(e=>e.tagName=="P"&&e.classList.contains("note")),fab=take(e=>e.classList.contains("fab2"));
    const keep=e=>e.textContent.trim()||e.querySelector("button,input,svg,img,canvas");
    const pace=verdict?verdict.querySelector(".pace"):null;
    let score="";if(verdict){const s=((verdict.textContent||"").match(/(\d+)\/100/)||[])[1];const w=((verdict.textContent||"").match(/so far:\s*([^0-9]+?)\s*\d+\/100/)||[])[1]||"";if(s)score=`<button class="v51score" data-act="verdict" title="How this month is going">${w?`<span>${esc(w)}</span>`:""}${s}<small>/100</small></button>`}
    let chips="";if(qa){qa.querySelectorAll("button").forEach(b=>{const a=b.dataset.act;if(a=="qaAdd"||a=="qaTr"||a=="qaReview")b.remove();else{const q=b.querySelector(".qai");if(q)q.remove()}});if(qa.querySelector("button")){qa.classList.add("v51chips");chips=html(qa)}}
    [todo,...ins,...K].forEach(e=>{if(e)v51emo(e)});const rest=K.filter(keep).map(html).join(""),bell=todo?+((((todo.firstElementChild||todo).textContent||"").match(/\d+/)||[0])[0])||todo.querySelectorAll(".row").length:0;
    return `<div class="v51 v51home">${v51head(sub,bell)}<div class="v51g"><div class="v51a">${v51hero()}${v51quick()}${chips}${v51sum(score)}${v51ana()}${v51act()}</div>
      <div class="v51b2">${html(search)}${html(todo)}${rest}${html(pay)}${v51up()}${v51bud(pace)}${ins.length?`<section class="v51sec v51ins o13"><div class="v51st"><h2>Insights</h2></div>${html(ins[1])}</section>`:""}</div></div>${html(foot)}</div>${html(fab)}`}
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
      if(e.dataset.act=="editTx"){const x=S.tx.find(t=>t.id==e.dataset.id);if(x){const conv=(e.textContent.match(/≈\s*[^\s]+/)||[""])[0];
        const r=document.createElement("div");r.innerHTML=v51txRow(x);const b=r.firstElementChild;if(conv)b.querySelector(".v51ta").insertAdjacentHTML("beforeend",`<small class="v51cv">${esc(conv)}</small>`);
        const sub=(e.querySelector("small")||{}).textContent;if(sub)b.querySelector(".v51tn small").textContent=sub.replace(/^\d{1,2} \w{3} \d{4} · /,"");
        if(!day)day=`<div class="v51day"><div class="v51card v51list">`;day+=b.outerHTML;return}}
      flush();more+=html(e)});flush();
    const m=mon,i=mSum(m,"in"),o=mSum(m,"out"),sv=mSum(m,"save"),pv=v51prev(m,"out"),dd=m==today().slice(0,7)?+today().slice(8):new Date(+m.slice(0,4),+m.slice(5,7),0).getDate(),rate=i?Math.round((i-o)/i*100):null;
    const head=`<header class="v51ph"><h1>Transactions</h1><div class="v51mon v51mon2"><button class="v51ib sm" data-act="mon" data-id="-1" aria-label="Previous month">${v51svg("l",18)}</button><div><b>${v51mlong(m)}</b></div><button class="v51ib sm" data-act="mon" data-id="1" aria-label="Next month">${v51svg("r",18)}</button></div></header>`;
    const sum=`<section class="v51tsum"><button class="v51tsm" data-act="explain" data-id="m:out:${m}"><small>Spent in ${v51mlong(m).split(" ")[0]}</small><b class="v51amt">${fm(Math.round(o))}</b>${v51delta(o,pv,"down").replace(v51mshort(addMon(v51m(),-1)),v51mshort(addMon(m,-1)))}</button>
      <div class="v51tg"><button data-act="explain" data-id="m:in:${m}"><small><i class="li"></i>Income</small><b class="v51amt">${v51k(i)}</b></button><button data-act="explain" data-id="m:save:${m}"><small><i class="ls"></i>Saved</small><b class="v51amt">${v51k(sv)}</b></button><div><small>Per day</small><b class="v51amt">${v51k(dd?o/dd:0)}</b></div><div><small>Kept</small><b>${rate==null?"—":rate+"%"}</b></div></div></section>`;
    const filt=`<section class="v51filt"><div class="v51srch">${v51svg("search",19)}${q}</div>${chips}${set?(()=>{const sel=set.querySelector("#f_fa"),lab=set.querySelector('label[for="f_fa"]');let acc="";if(sel){if(lab)lab.remove();sel.removeAttribute("style");acc=`<label class="v51accf">${v51svg("card",18)}<span>Account</span>${sel.outerHTML}</label>`;sel.remove()}
      const vb=set.querySelector('[data-act="view"]'),vs=vb?vb.parentElement:null;let seg="";if(vs&&vs!==set){vs.classList.add("v51seg");seg=vs.outerHTML;vs.remove()}
      return `<div class="v51fr">${acc}${seg}</div><details class="v51more"><summary>Exchange rate</summary>${set.innerHTML}</details>`})():""}</section>`;
    return `<div class="v51 v51spend">${head}<div class="v51g2"><div class="v51l">${sum}${html(nocat)}${filt}<div class="v51st v51eh"><h2>Entries</h2><span>${selH}</span></div>${list||`<div class="empty">No entries for ${v51mlong(m)}${q?" that match":""}.</div>`}${more}</div>
      <div class="v51r">${K.map(html).join("")}</div></div></div>${html(fab)}`}
  catch(e){console.warn("v51 spend",e);return h}}}
