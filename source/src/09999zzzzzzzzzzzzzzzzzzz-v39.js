/* ===== Version 39: every entry keeps the message it came from, with its reference; a category from the message; a pop-up card on the screen ===== */

/* ---------- reading the message ---------- */
/* the reference in a bank message: UPI/IMPS ref, RRN, UTR, transaction id, auth code, or the bank's own reference (281126K11855) */
function pdRefOf(t){const s=String(t||"");let m=s.match(/\b(?:UPI\s*)?(?:Ref(?:erence)?\.?\s*(?:No\.?|Number|#|Id)?|Refno|RRN|UTR(?:\s*No\.?)?|Txn\.?\s*(?:ID|No\.?|#)|Transaction\s*(?:ID|No\.?|#|Ref(?:erence)?))\s*[:.\-#]?\s*([A-Z0-9]{6,22})\b/i);if(m&&/\d{4}/.test(m[1]))return m[1];
  m=s.match(/\bUPI\/P2[AM]\/(\d{9,14})\b/i)||s.match(/\bUPI[:\-\s]+(\d{9,14})\b/i)||s.match(/\bAUTH(?:ORI[SZ]ATION)?\s*(?:NO\.?|CODE|#)?\s*[:\-]?\s*([A-Z0-9]{4,10})\b/i)||s.match(/\b(\d{6}[A-Z]\d{5})\b/);return m&&/\d{3}/.test(m[1])?m[1]:""}
const pdName=s=>String(s||"").replace(/\s+/g," ").replace(/[.,;:\-\/*]+$/,"").trim();
const pdVpa=u=>{const w=String(u||"").replace(/\d+/g," ").replace(/[._\-]+/g," ").replace(/\b(paytmqr|bharatpe|q\d*|mab|yespay|gpay|phonepe|okaxis|okhdfcbank|oksbi|okicici|ybl|ibl|axl)\b/gi," ").replace(/\s+/g," ").trim();return w.length>=3?w.replace(/\b\w/g,c=>c.toUpperCase()):""};
/* a shop or a person: "MEGHNA STORES" is a shop, "ANITHA R" a person */
const PDBIZ=/\b(stores?|mart|traders?|trading|enterprises?|services?|shop|shoppe|hotel|restaurant|cafe|bakery|bakers|sweets|medicals?|pharma|pharmacy|agency|agencies|ltd|limited|pvt|llp|co|company|corporation|centre|center|bazaar|super|foods?|kitchen|motors|automobiles|electronics|electricals|mobiles|fashion|textiles|tailors|jewell?ers?|jewellery|hospital|clinic|labs?|diagnostics|petrol|fuels?|filling|station|general|provisions?|kirana|dairy|milk|fruits?|vegetables?|chicken|mutton|meat|fish|bar|grill|garden|world|hub|point|plaza|mall|online|digital|tech|solutions|industries|works|cinemas?|theatre|salon|parlour|spa|gym|fitness|academy|school|college|travels|tours|cabs?|logistics|couriers?|systems|retail|wholesale|depot|outlet|express)\b/i;
const pdBizLike=n=>PDBIZ.test(String(n||""));
const pdPersonLike=n=>{const w=String(n||"").trim().split(/\s+/);return w.length>=1&&w.length<=4&&w.every(x=>/^[A-Za-z]{1,20}\.?$/.test(x))&&!pdBizLike(n)};
/* who was paid, from the ways Indian and Qatari banks write UPI and transfers */
function pdPayee(t){const s=String(t||"").replace(/\s+/g," ");let m;
  if((m=s.match(/\bUPI\/(P2[AM])\/\d{6,}\/([^\/]{2,40}?)(?=\/|\s+Not you|\s+(?:Ref|UPI|Avl|Bal|Info)\b|[.;]|$)/i)))return {payee:pdName(m[2]),p2:m[1].toUpperCase()=="P2A"?"a":"m"};
  if((m=s.match(/\bInfo[:\-\s]+(?:UPI|IMPS|NEFT|RTGS)[\/\-](?:P2[AM][\/\-]\d+[\/\-])?([A-Za-z0-9&.' ]{2,40}?)[\/\-]/i)))return {payee:pdName(m[1])};
  if((m=s.match(/\b(?:trf|transfer(?:red)?|sent|paid)\s+to\s+(?!VPA\b|your\b|a\/c\b|ac\b|account\b)([A-Za-z0-9&.' ]{2,40}?)(?=\s+(?:Ref|Refno|on|UPI|via|from|A\/c|using|for)\b|[.,;(]|$)/i))){const n=pdName(m[1]);return {payee:n,p2:pdBizLike(n)?"m":pdPersonLike(n)?"a":""}}
  if((m=s.match(/\bto\s+VPA\s+([\w.\-]+)@[\w.\-]+/i)))return {payee:pdVpa(m[1])};
  if((m=s.match(/;\s*([A-Za-z0-9&.' ]{2,40}?)\s+credited\b/i)))return {payee:pdName(m[1])};
  if((m=s.match(/\b([\w.\-]{3,})@(?:ok\w+|ybl|ibl|axl|paytm|upi|apl|icici|hdfcbank|sbi|axisbank|kotak|yesbank|idfcbank|rbl|federal|pnb|fbl|naviaxis|jupiteraxis|waaxis|wahdfcbank|wasbi|waicici|freecharge|airtel)\b/i)))return {payee:pdVpa(m[1])};
  return null}
const catNamed=n=>{const all=[...S.tx.map(x=>x.cat),...S.bud.map(b=>b.cat),...CATS].filter(Boolean);return all.find(a=>a.toLowerCase()==String(n).toLowerCase())||n};
/* a category from the message: your own past choice for that payee first, then the shop and the words, then what kind of payment it is */
function pdCat(p,s){const L=String(s||"").toLowerCase(),c=catFor(p.payee)||catGuess((p.payee||"")+" "+s);if(c)return c;
  if(p.kind=="in"){if(/salary|payroll|wages/.test(L))return catNamed("Salary");if(/refund|reversal|reversed/.test(L))return catNamed("Refund");if(/cash ?back/.test(L))return catNamed("Cashback");if(/\binterest\b/.test(L))return catNamed("Interest");
    if(p.p2=="a"||/\b(imps|neft|rtgs|upi)\b|received from|credited by/.test(L))return catNamed("Money received");return catNamed("Other income")}
  if(/\batm\b|cash withdrawal|withdrawn (?:at|from)/.test(L))return catNamed("Cash withdrawal");
  if(p.p2=="m")return catNamed("Shopping");if(p.p2=="a")return catNamed("Money sent");
  if(/\b(imps|neft|rtgs)\b|\bp2a\b|transfer(?:red)? to|sent to/.test(L))return catNamed(pdBizLike(p.payee)?"Shopping":"Money sent");
  if(/\bp2m\b|\bpos\b|purchase|spent|used (?:at|for)|\bcard\b|merchant|paid at|\bat\s+[a-z]/.test(L))return catNamed("Shopping");
  return catNamed("Other")}
{const _ps=parseSms;parseSms=function(text,...a){let p=_ps.call(this,text,...a);try{
  /* "debited by 120.0" with no currency (SBI UPI): read as rupees */
  if(!p){const t0=String(text||""),m=t0.match(/\b(debited|credited|sent|paid|spent|withdrawn|received)\s+(?:by|for|with|of)?\s*(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d{1,2})?)\b/i);
    if(m&&num(m[2])>0&&!/\b(QAR|QR|AED|SAR|USD)\b/i.test(t0))p=_ps.call(this,t0.replace(m[0],m[1]+" Rs."+Number(num(m[2])).toFixed(2)),...a)}
  if(!p)return p;const s=String(text||"");
  /* "MEGHNA STORES Refno 4321…": the name only */
  if(p.payee)p.payee=p.payee.replace(/\s+(?:Ref(?:no|\.?\s*no\.?)?|RRN|UPI|Avl|Bal|Info|Not you)\b.*$/i,"").replace(/\s+\d{5,}.*$/,"").trim();
  if(!p.payee||/^(vpa|upi|a\/c|ac|your|card|bank|imps|neft)\b/i.test(p.payee)){const r=pdPayee(s);if(r&&r.payee){p.payee=r.payee.slice(0,40);if(r.p2)p.p2=r.p2}}
  else{const r=pdPayee(s);if(r&&r.p2)p.p2=r.p2}
  if(!p.ref)p.ref=pdRefOf(s);if(!p.cat&&!p.cc)p.cat=pdCat(p,s)}catch(e){}return p}}

/* ---------- every entry keeps its message ---------- */
const pdVia=m=>{const s=(m&&m.src)||"",id=String((m&&m.id)||"");return s=="m"||/^m:/.test(id)?"Email":s=="n"||/^[a-z][\w]*(?:\.[\w]+)+:/i.test(id)?"App notification":s=="c"?"Copied text":"SMS"};
function pdMsg(m){return {t:+m.t||Date.now(),from:String(m.from||"").replace(/^(Email|SMS)\s*·\s*/i,"").slice(0,60),via:pdVia(m),body:String(m.body||"").slice(0,800),id:String(m.id||"")}}
function pdAttach(m,txId){const x=S.tx.find(t=>t.id==txId);if(!x||!m||!m.body)return false;const o={...x},msg=pdMsg(m);let ch=false;
  if(!o.msg){o.msg=msg;ch=true}else if(String(o.msg.id)!=msg.id&&!(o.also||[]).some(a=>a.id==msg.id)){o.also=[...(o.also||[]),{t:msg.t,from:msg.from,via:msg.via,id:msg.id}].slice(-4);ch=true}
  if(!o.ref){const r=(m.p&&m.p.ref)||pdRefOf(m.body);if(r){o.ref=r;ch=true}}
  if(ch)put("tx",stamp(o,x));return ch}
{const _rl=revLog;revLog=function(m,act,via,tx,...r){const out=_rl.call(this,m,act,via,tx,...r);try{if(tx&&tx.id&&/^(add|auto|transfer)$/.test(act))pdAttach(m,tx.id)}catch(e){}return out}}
/* "Already saved": the entry gets this message too (a statement entry gets the SMS that told you about it) */
{const _sm=pdSame;pdSame=function(m,x,...a){const r=_sm.call(this,m,x,...a);try{if(x&&x.id)pdAttach(m,x.id)}catch(e){}return r}}
/* a message with no account digits only guesses the account: the entry already saved may be on another account in that currency */
{const _ts=pdTxSame;pdTxSame=function(m,x,...a){if(_ts.call(this,m,x,...a))return true;try{const p=m&&m.p;if(!p||p.l4||!p.acc||p.cc||!x||x.kind=="tr")return false;return _ts.call(this,{...m,p:{...p,acc:""}},x,...a)}catch(e){return false}}}
/* a repeating entry (Netflix on the 28th) is put on its planned day; the bank often takes it a day or two later */
{const _tf=pdTxFind;pdTxFind=function(m,taken,...a){const r=_tf.call(this,m,taken,...a);if(r)return r;try{const p=m&&m.p;if(!p||!(+p.amt>0)||!p.date)return null;const d0=dl(p.date);
  return S.tx.filter(x=>x.rec&&!(taken&&taken.has(x.id))&&Math.abs(dl(x.date)-d0)<=3&&!pdTxKey(x)&&pdTxSame(m,x)).sort((a,b)=>Math.abs(dl(a.date)-d0)-Math.abs(dl(b.date)-d0))[0]||null}catch(e){return null}}}
/* statement lines find the entry by the reference in its message too */
{const _sl=stLike;stLike=function(x,k,r,A){const ref=stRef(r.desc);if(ref&&(String(x.ref||"")==ref||String((x.msg&&x.msg.body)||"").includes(ref)))return true;return _sl(x,k,r,A)}}
{const _kc=stKindCost;stKindCost=function(x,k,r,A){let c=_kc(x,k,r,A);const ref=stRef(r.desc);if(ref&&!String(x.raw||"").includes(ref)&&(String(x.ref||"")==ref||String((x.msg&&x.msg.body)||"").includes(ref)))c-=0.2;return c}}

/* the best category for an entry, from everything it has */
function pdGuessCat(x){if(!x||x.kind=="tr"||x.kind=="adj")return "";const b=(x.msg&&x.msg.body)||"",t=[x.payee,x.note,b,x.raw].filter(Boolean).join(" ");let c=catFor(x.payee)||catGuess(t);if(c)return c;
  if(b){const p=parseSms(b);if(p&&p.cat)return p.cat}if(x.raw){try{const k=stmtClean(x.raw),s=stCat(k,{dir:x.kind=="in"?"in":"out",amt:+x.amt||0},ac(x.acc));if(s)return s}catch(e){}}
  return catNamed(x.kind=="in"?"Other income":"Other")}
const pdHM=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
function pdSrcHtml(x){if(!x)return "";const P=[];
  if(x.msg){const g=x.msg;P.push(`<div class="srcbox"><div class="srchd"><b>${g.via=="Email"?"📧":g.via=="SMS"?"💬":"🔔"} ${esc(g.via)}${g.from?" · "+esc(g.from):""}</b><small>${fmt(iso(new Date(g.t)))} ${pdHM(g.t)}</small></div><p class="srctx">${esc(g.body)}</p>${(x.also||[]).length?`<small class="srcal">Also told by ${esc(x.also.map(a=>a.from||a.via).join(", "))}</small>`:""}<div class="acts"><button class="btn sm ghost" data-act="srcCopy" data-id="${x.id}">Copy the message</button></div></div>`)}
  if(x.raw)P.push(`<div class="srcbox"><div class="srchd"><b>📄 Bank statement</b></div><p class="srctx">${esc(x.raw)}</p></div>`);
  if(!P.length&&!x.ref)return "";return `<div class="srcwrap"><h3>From the bank</h3>${x.ref?`<p class="note" style="margin:0 0 6px">Reference: <b>${esc(x.ref)}</b></p>`:""}${P.join("")}</div>`}
/* the entry screen shows the message it came from, and suggests a category when it has none */
const srcForm=x=>{try{const n=$("#over .sheet");if(!n||!x)return;const h=pdSrcHtml(x);if(h){const st=[...n.querySelectorAll("p.note")].find(p=>/^Added /.test(p.textContent.trim()));if(st)st.insertAdjacentHTML("afterend",h);else n.insertAdjacentHTML("beforeend",h)}
  const ci=$("#over #f_cat");if(ci&&!ci.value&&x.kind!="tr"&&x.kind!="adj"){const g=pdGuessCat(x);if(g){ci.value=g;ci.insertAdjacentHTML("afterend",`<small class="note" style="display:block;margin-top:4px">Category suggested from ${x.msg?"the message":"the entry"}. Change it if it’s wrong.</small>`)}}}catch(e){console.warn(e)}};
{const _tf=tForm;tForm=function(x,...a){const r=_tf.call(this,x,...a);srcForm(x);return r}}
{const _trf=trForm;trForm=function(t,...a){const r=_trf.call(this,t,...a);if(t&&t.id)srcForm(t);return r}}
Object.assign(ACT,{
  async srcCopy(id){const x=S.tx.find(t=>t.id==id);if(!x||!x.msg)return;try{await navigator.clipboard.writeText(x.msg.body);toast("Message copied")}catch(e){toast("Couldn’t copy")}}
});
/* lists and statements: a small mark on entries that came with a message, and the reference */
{const _dc=decorate;decorate=function(root,...a){const r=_dc.call(this,root,...a);try{(root||document).querySelectorAll('.row[data-act="editTx"]:not([data-src])').forEach(el=>{el.dataset.src="1";const x=S.tx.find(t=>t.id==el.dataset.id);if(!x||(!x.msg&&!x.raw&&!x.ref))return;
  const sm=el.querySelector("small");if(!sm)return;sm.insertAdjacentHTML("beforeend",`<span class="srcmk"> · ${x.msg?(x.msg.via=="Email"?"📧":x.msg.via=="SMS"?"💬":"🔔"):"📄"}${x.ref?" "+esc(String(x.ref).slice(-8)):""}</span>`)})}catch(e){}return r}}

/* ---------- entries without a category: filled in from their messages ---------- */
/* entries saved from an SMS before this version get their message back from the phone's inbox */
async function pdBackfill(){let n=0;try{n=await pdBackSms()}catch(e){}
  /* what Payment review kept of the messages about entries already saved */
  try{(S.cfg.payLog||[]).forEach(e=>{if(!e.tx||!e.body||!/^(add|auto|transfer|same)$/.test(e.act))return;const x=S.tx.find(t=>t.id==e.tx);if(!x||x.msg&&String(x.msg.id)==String(e.id))return;
    const id=String(e.id),src=/^m:/.test(id)?"m":/^[a-z][\w]*(?:\.[\w]+)+:/i.test(id)?"n":"s";if(pdAttach({id,from:e.from||"",body:e.body,src,t:+e.t||Date.now(),p:e.p},x.id))n++});if(n)save()}catch(e){}return n}
async function pdBackSms(){if(!isApp()||!S.cfg.smsAuto)return 0;let n=0;try{const r=await NP("DueNative","readSms",{since:String(Date.now()-90*864e5),max:800}),L=(r&&r.messages)||[];if(!L.length)return 0;
  const by=new Map(L.map(m=>[String(m.id),m])),q=m=>({id:m.id,from:m.address||"",body:String(m.body||"").slice(0,900),src:"s",t:+m.date||Date.now(),p:parseSms(m.body)}),used=new Set(S.tx.filter(x=>x.msg).map(x=>String(x.msg.id)));
  (S.cfg.payLog||[]).forEach(e=>{if(!/^(add|auto|transfer|same)$/.test(e.act)||!e.tx)return;const m=by.get(String(e.id));if(!m)return;const x=S.tx.find(t=>t.id==e.tx);if(!x||x.msg)return;if(pdAttach(q(m),x.id)){used.add(String(m.id));n++}});
  /* older entries: the one message of the same amount, direction and account within a day */
  const P=L.map(m=>({m,p:parseSms(m.body)})).filter(o=>o.p&&+o.p.amt>0&&!used.has(String(o.m.id)));
  S.tx.filter(x=>!x.msg&&!x.imp&&(x.kind=="out"||x.kind=="in")&&x.date>=plus(-90)).forEach(x=>{const C=P.filter(o=>!used.has(String(o.m.id))&&Math.abs(o.p.amt-(+x.amt||0))<0.005&&o.p.kind==x.kind&&Math.abs(dl(o.p.date)-dl(x.date))<=1&&(!o.p.l4||!ac(x.acc).l4||String(ac(x.acc).l4).slice(-4)==String(o.p.l4).slice(-4))&&(!o.p.cur||o.p.cur==ac(x.acc).cur));
    if(C.length==1&&pdAttach(q(C[0].m),x.id)){used.add(String(C[0].m.id));n++}});
  if(n)save()}catch(e){}return n}
function pdNoCat(){const from=plus(-180);return S.tx.filter(x=>(x.kind=="out"||x.kind=="in")&&!x.cat&&!x.link&&x.date>=from)}
Object.assign(ACT,{
  async catFill(){await pdBackfill();const L=pdNoCat(),undo=[];let n=0;L.forEach(x=>{const y=S.tx.find(t=>t.id==x.id);if(!y)return;const o={...y};let ch=false;
      if(!o.payee&&o.msg){const p=parseSms(o.msg.body);if(p&&p.payee){o.payee=p.payee;ch=true}}const c=pdGuessCat(o);if(c){o.cat=c;ch=true}if(ch){undo.push(JSON.parse(JSON.stringify(y)));put("tx",stamp(o,y));n++}});
    save();render();toast(n?`${n} ${n==1?"entry has":"entries have"} a category now`:"Nothing to fill in",n?()=>{undo.forEach(u=>{const y=S.tx.find(t=>t.id==u.id);put("tx",stamp({...u},y||u))});save();render()}:null)}
});
{const _vs=vSpend;vSpend=function(...a){let h=_vs(...a);try{const n=pdNoCat().length;if(n&&typeof h=="string"){const c=`<div class="card" style="margin:0 0 12px"><b>🏷️ ${n} ${n==1?"entry has":"entries have"} no category</b><p class="note" style="margin:4px 0 0">The app can fill them in from the bank’s messages and names. You can change any of them after.</p><div class="acts"><button class="btn sm" data-act="catFill">Fill them in</button></div></div>`;
  const j=h.indexOf("</h1>"),i=j>=0?j+5:h.search(/<h2>/);h=i>=0?h.slice(0,i)+c+h.slice(i):c+h}}catch(e){}return h}}
{const _s39=start;start=function(...a){const r=_s39.apply(this,a);try{if(isApp()&&!S.cfg.bf39)setTimeout(()=>pdBackfill().then(()=>{S.cfg.bf39=1;save()}).catch(()=>{}),7000)}catch(e){}return r}}

/* the exports carry the reference and the bank's own words */
{const _cv=csv;csv=function(...a){try{const r=[["Date","Type","Account","To account","Currency","Amount","Category","Sub-category","Paid to/from","Tags","Note","Linked to","Reference","From the bank"]];
  [...S.tx].sort((a,b)=>a.date.localeCompare(b.date)).forEach(x=>r.push([x.date,KIND[x.kind]||x.kind,an(x.acc),x.kind=="tr"?an(x.to):"",x.cur||"INR",x.amt,x.cat||"",x.sub||"",x.payee||"",(x.tags||[]).join(" "),x.note||"",x.link?x.link.t:"",x.ref||"",
    (x.msg?`${x.msg.via}${x.msg.from?" · "+x.msg.from:""}: ${x.msg.body}`:"")+(x.raw?(x.msg?" | ":"")+"Statement: "+x.raw:"")]));
  return r.map(a=>a.map(c=>'"'+String(c).replace(/"/g,'""').replace(/\s*\n\s*/g," ")+'"').join(",")).join("\n")}catch(e){return _cv.apply(this,a)}}}
{const _tc=txCsv;txCsv=function(...a){const h=_tc.apply(this,a);try{const L=h.split("\n"),q=s=>{s=String(s==null?"":s);return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
  const T=[...S.tx].sort((a,b)=>b.date.localeCompare(a.date));if(L.length!=T.length+1)return h;return [L[0]+",Reference",...T.map((x,i)=>L[i+1]+","+q(x.ref||""))].join("\n")}catch(e){return h}}}

/* ---------- pop-ups: a card on top of the screen ---------- */
{const _pst=popState;popState=async function(){const s=await _pst();if(!s)return s;s.ovl=!!(s.raw&&s.raw.ovl);s.ovlOn=!(s.raw&&s.raw.ovlOn===false);s.card=s.ovl&&s.ovlOn;return s}}
/* phones that keep banners off (OnePlus too) still show the card, so that is what counts */
popCheck=async function(){const s=await popState();if(!s)return;const bad=!s.on||!s.card;if(!!S.cfg.popBad!=bad){S.cfg.popBad=bad;save();if(tab=="home")render()}};
popSheet=async function(){const s=await popState(),app=isApp();let rd=null;try{rd=app?await NP("DueNative","notifStatus"):null}catch(e){}
  const row=(ok,t,sub,btns)=>`<div class="trow"><span class="tdot ${ok===true?"good":ok===false?"bad":"na"}" aria-hidden="true"></span><div class="tmain"><b>${t}</b><small>${sub}</small></div>${btns||""}</div>`,st=k=>!s?null:!s.on?false:s[k];
  sheet(`<h2>Pop-up notifications</h2><p class="sub">Each payment found and each due alert shows as a card on top of the screen, whatever app is open, with Add, Skip and Open on it.</p>
  ${app?`<div class="card">${row(s?s.card:null,"Card on top of the screen",!s?"Update the app to check this":s.card?"On":!s.ovl?"Not allowed yet: tap Allow, then turn on “Allow display over other apps”":"Off",
      !s?"":s.card?`<button class="btn sm ghost" data-act="ovlOff">Turn off</button>`:!s.ovl?`<button class="btn sm" data-act="ovlAllow">Allow</button>`:`<button class="btn sm" data-act="ovlOn">Turn on</button>`)}
  ${row(s?s.on:null,"Notifications from Personal Diary",!s?"":s.on?"On":"Off: nothing can show",s&&!s.on?`<button class="btn sm" data-act="popOpen" data-id="">Turn on</button>`:"")}
  ${row(rd?!!rd.enabled:null,"Reading notifications",rd&&rd.enabled?"On: due alerts show as the card too":"Needed so due alerts show as the card (payments read from apps need it too)",rd&&rd.enabled?"":`<button class="btn sm" data-act="ntfAllow">Turn on</button>`)}
  ${row(st("pay"),"Banner: payment confirmations",!s?"":st("pay")?"Can show as a banner as well":"Only in the notification list",`<button class="btn sm ghost" data-act="popOpen" data-id="pd_pay2">Settings</button>`)}
  ${row(st("alert"),"Banner: dues and alerts",!s?"":st("alert")?"Can show as a banner as well":"Only in the notification list",`<button class="btn sm ghost" data-act="popOpen" data-id="pd_alerts">Settings</button>`)}</div>
  <div class="acts"><button class="btn" data-act="popTestPay">Test a payment pop-up</button><button class="btn ghost" data-act="popTestDue">Test a due alert</button></div>
  <p class="note">Allow opens Android’s “Display over other apps” for Personal Diary: turn it on and come back. Banners are the phone’s own pop-ups; on OnePlus they’re under the app’s notification settings, and the card works without them.</p>`
  :`<p class="note">Pop-ups work in the phone app.</p>`}`)};
Object.assign(ACT,{
  async ovlAllow(){try{await NP("DueNative","ovlSettings");S.cfg.ovlAsked=Date.now();save()}catch(e){toast("Open Settings → Apps → Personal Diary → Display over other apps")}},
  async ovlOn(){try{await NP("DueNative","ovlSet",{on:true})}catch(e){}await popCheck();popSheet()},
  async ovlOff(){try{await NP("DueNative","ovlSet",{on:false})}catch(e){}await popCheck();popSheet()},
  async ntfAllow(){try{await NP("DueNative","openNotifSettings")}catch(e){}}
});
/* back from the phone's settings: check again and show where it stands */
document.addEventListener("visibilitychange",()=>{try{if(document.visibilityState=="visible"&&isApp()){popCheck().then(()=>{if(S.cfg.ovlAsked&&Date.now()-S.cfg.ovlAsked<10*60000&&$("#over h2")&&/Pop-up notifications/.test($("#over h2").textContent)){S.cfg.ovlAsked=0;popSheet()}}).catch(()=>{})}}catch(e){}});
/* Home: the card on top is what makes payments and dues seen */
/* asked again for this version even if "Later" was tapped before: the card is new */
{const _vh=vHome;vHome=function(...a){const k0=S.cfg.popAsked,k1=S.cfg.pop38;let h;S.cfg.popAsked=1;S.cfg.pop38=1;
  try{h=_vh(...a)}finally{if(k0===undefined)delete S.cfg.popAsked;else S.cfg.popAsked=k0;if(k1===undefined)delete S.cfg.pop38;else S.cfg.pop38=k1}
  try{const later=+S.cfg.pop39Later||0;if(isApp()&&S.cfg.popBad&&(!later||Date.now()-later>7*864e5)&&typeof h=="string"){
    const c=`<div class="card" style="margin:0 0 12px;border-color:var(--soon)"><b>🔔 Pop-ups aren’t on yet</b><p class="note" style="margin:4px 0 0">Let payments and dues show as a card on top of the screen, so you don’t miss them. It’s one switch in Android’s settings.</p><div class="acts"><button class="btn sm" data-act="popSheet">Turn on</button><button class="btn sm ghost" data-act="pop39Later">Later</button></div></div>`;
    /* right under the quick actions, where it's seen */
    const q=h.indexOf('<div class="qa"');let i=-1;if(q>=0){let dpt=0;const re=/<div\b|<\/div>/g;re.lastIndex=q;let mt;while((mt=re.exec(h))){dpt+=mt[0]=="</div>"?-1:1;if(dpt==0){i=mt.index+6;break}}}
    if(i<0)i=h.indexOf("<h2>");h=i>=0?h.slice(0,i)+c+h.slice(i):c+h}}catch(e){}return h}}
ACT.pop39Later=()=>{S.cfg.pop39Later=Date.now();save();render()};

NEW27.splice(0,NEW27.length,"💬 Every entry keeps the SMS, email or app notification it came from, with its reference number, and the bank statement line when there is one","🏷️ A category for every entry from the message: your past choices, the shop, the words, else the kind of payment (Shopping, Money sent, Cash withdrawal…)","🔗 UPI payments read the payee from Axis, HDFC, ICICI, SBI and Kotak style messages","🔔 A card on top of the screen for each payment found and each due alert, with Add, Skip and Open, even on phones that keep banners off","🧹 Spend: one tap fills in categories for entries that have none, with Undo");
