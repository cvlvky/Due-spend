/* ===== Version 51: payments to review show only real payments; a payment can go into a savings scheme, deposit or goal ===== */

/* ---------- 1. what is not a payment. Same rule as DuePay.notPay on the phone (keep the two in step). ---------- */
const V51NOISE=/\b(?:(?:your\s+)?(?:request|application|complaint|query)\s+(?:has\s+been\s+|is\s+)?(?:received|registered|accepted)|we\s+have\s+received\s+your\s+(?:request|application|query)|successfully\s+(?:registered|activated|linked|updated|logged|verified|subscribed|enrolled)|password\s+(?:changed|reset)|payment\s+reminder|if\s+you\s+have\s+(?:already\s+)?paid|please\s+ignore\s+if\s+(?:already\s+)?paid)\b/gi,
  V51LATER=/\b(?:will|shall|would|to|can|may|might|could)\s+(?:not\s+|also\s+|then\s+|only\s+|soon\s+)?(?:be|get)\s+(?:auto[- ]?)?(?:debited|credited|deducted|charged|paid|presented|transferred|spent|withdrawn|used)\b/gi,
  V51DONE=/\b(?:debited|credited|spent|spends|paid|sent|received|withdrawn|withdrawal|wdl|transferred|deposited|deducted|charged|refunded|reversed|was\s+used|has\s+been\s+used|used\s+(?:for|at)|purchased?\s+(?:of|at|for|transaction|inr|qar|rs|₹)|txn\s+(?:of|at|for|inr|qar|rs|amt|amount)|transaction\s+of|(?:debit|credit)\s+(?:of|by|for|inr|rs\.?|qar|qr|₹)|(?:dr|cr)\.?\s+(?:to|from|in|on|a\/c)|payment\s+(?:of|to|for|successful|received|made|done|completed)|successful(?:ly)?|(?:is|was|has\s+been)\s+approved|thank\s+you\s+for\s+using|using\s+your\s+(?:\w+\s+)?(?:card|a\/c|account)|with\s+(?:visa|mastercard|master\s+card|amex|rupay|debit\s+card|credit\s+card)\b)\b|شراء|خصم|سحب|إيداع|ايداع|تحويل|استخدام|مدين|حوالة|تم\s+الدفع/i,
  V51FUT=/\b(?:is\s+due|due\s+(?:on|by|date)|payment\s+due|(?:minimum|total)\s+(?:amount\s+)?due|bill\s+(?:is\s+|has\s+been\s+)?generated|statement\s+(?:is|has\s+been)\s+(?:generated|ready)|scheduled\s+(?:for|on)|upcoming\s+(?:payment|debit|emi)|auto[- ]?debit\s+(?:on|scheduled|due)|(?:e-?)?mandate\s+(?:has\s+been\s+|is\s+)?(?:registered|created|set\s+up|approved)|standing\s+instruction|request\s+to\s+pay|collect\s+request|has\s+requested|requested\s+(?:money|inr|rs|qar|₹))/i,
  V51FAIL=/\b(?:failed|declined|unsuccessful|could\s+not\s+be\s+(?:processed|completed)|was\s+not\s+(?:processed|successful|completed)|rejected|insufficient\s+(?:funds|balance))\b/i,
  V51BACK=/\b(?:has|have)\s+been\s+(?:refunded|reversed|credited)\b|\b(?:was|is)\s+(?:refunded|reversed)\b|\brefund(?:ed)?\s+(?:of|for)\b(?:[^.]|\.\d){0,60}\b(?:credited|processed)\b|\bcredited\s+back\b/i,
  V51PROMO=/\b(?:offers?|cashback\s+(?:of\s+)?up\s?to|up\s?to\s+\d+\s?%|pre-?approved|you\s+are\s+eligible|eligible\s+for|apply\s+now|avail\s+(?:now|a|an|the|this)|limited\s+(?:period|time)|hurry|congratulations|exclusive|discount|\d+\s?%\s+off|flat\s+\d+|coupon|voucher|t&c|tnc|unsubscribe|terms\s+(?:and|&)\s+conditions\s+apply|win\s+(?:a|up)|lucky\s+draw|reward\s+points?\s+(?:worth|expir)|upgrade\s+(?:your|now)|instant\s+loan|personal\s+loan\s+of|credit\s+limit\s+(?:increase|enhance))\b/i,
  V51REF=/\b(?:a\/c|acct|account|card|ac)\b(?:[^.]|\.\s){0,24}?(?:no\.?\s*|ending\s+(?:with|in)\s*|ending\s*)?(?:x+|\*+)?\d{3,6}\b|\b(?:upi|imps|neft|rtgs|utr|ref(?:erence)?\s*(?:no|number|#)|txn\s*id|transaction\s+id)\b/i,
  V51INFO=/\b(?:(?:available|avl\.?|avail\.?|ledger|closing|current)\s+bal(?:ance)?|balance\s+(?:in|of|is|enquiry)|login|logged\s+in|sign[- ]?in|password|kyc|e-?statement|account\s+statement|statement\s+for|card\s+(?:has\s+been\s+|is\s+)?(?:activated|blocked|dispatched|delivered|unblocked)|cheque\s+book|service\s+request|nominee|mobile\s+number\s+(?:updated|changed|registered))\b/i;
const v51sender=f=>String(f||"").replace(/^(Email|SMS)\s*·\s*/i,"").trim().toLowerCase().slice(0,60);
/* why a message is not a payment ("" when it is one) */
function v51why(t,from){const raw=String(t||""),s=raw.replace(/\s+/g," ").trim();if(!s)return "Empty message";
  if(typeof isOtpMsg=="function"&&isOtpMsg(raw))return "One-time code";
  const f=v51sender(from);if(f&&(S.cfg.v51blk||[]).some(b=>b&&f==String(b).toLowerCase()))return "Sender you blocked";
  const c=s.replace(V51NOISE," "),done=V51DONE.test(c.replace(V51LATER," "));
  if(V51FAIL.test(c)&&!V51BACK.test(c))return "Failed or declined — no money moved";
  if(!done){if(V51FUT.test(c))return "Bill or reminder — nothing paid yet";if(V51PROMO.test(c))return "Offer or advert";if(V51INFO.test(c))return "Account notice";return "No payment in the message"}
  if(V51PROMO.test(c)&&!V51REF.test(c))return "Offer or advert";
  return ""}
/* every way a message reaches the review list ends in dedupeQ: unrelated ones move to "Not payments", where they can be added back */
{const _dq=dedupeQ;dedupeQ=function(...a){try{const q=S.cfg.smsq||[],keep=[],out=[];
    q.forEach(m=>{const w=m&&!m.yes&&!m.v51ok?v51why(m.body,m.from):"";if(w)out.push({id:m.id,from:m.from||"",body:String(m.body||"").slice(0,400),p:m.p||null,src:m.src||"",why:w,t:Date.now()});else keep.push(m)});
    if(out.length){S.cfg.smsq=keep;const have=new Set(out.map(x=>String(x.id)));S.cfg.v51not=[...out,...(S.cfg.v51not||[]).filter(x=>!have.has(String(x.id)))].slice(0,80);
      if(typeof payClear=="function")try{payClear(out.map(x=>x.id))}catch(e){}}}catch(e){console.warn("v51 filter",e)}
  return _dq.apply(this,a)}}
/* the list is cleaned once after the update too */
{const _s51=start;start=function(...a){const r=_s51.apply(this,a);try{if(!S.cfg.v51clean&&(S.cfg.smsq||[]).length){S.cfg.v51clean=1;dedupeQ();save()}else S.cfg.v51clean=1}catch(e){console.warn("v51 clean",e)}return r}}

function v51notSheet(){const L=S.cfg.v51not||[];sheet(`<h2>Not payments</h2><p class="sub">Messages the app read but kept out of your review list: offers, bills that are only reminders, one-time codes, failed payments and account notices. If one was a real payment, add it back.</p>
  ${L.length?L.map(x=>`<div class="card v51nrow"><div class="v51nw">${esc(x.why)}</div><div class="v51nf">${esc(String(x.from||"Message").replace(/^(Email|SMS)\s*·\s*/i,""))}${x.p&&x.p.amt?` · ${fmx(x.p.amt,x.p.cur||"INR")}`:""}</div><p class="note">${esc(String(x.body||"").slice(0,220))}</p>
    <div class="v51r2"><button class="btn sm" data-act="v51Back" data-id="${esc(x.id)}">It was a payment — add back</button>${x.from?`<button class="btn sm ghost" data-act="v51Blk" data-id="${esc(x.id)}">Never from this sender</button>`:""}</div></div>`).join(""):`<p class="note">Nothing here. Messages that aren’t payments will show up here instead of in your review list.</p>`}
  ${(S.cfg.v51blk||[]).length?`<h3>Blocked senders</h3>${S.cfg.v51blk.map(b=>`<div class="v51r2"><span>${esc(b)}</span><button class="btn sm ghost" data-act="v51Unblk" data-id="${esc(b)}">Unblock</button></div>`).join("")}`:""}
  <div class="acts"><button class="btn ghost" data-act="closeX">Close</button></div>`)}

/* ---------- 2. into a savings scheme, deposit or goal ---------- */
function v51targets(){const L=[];(S.sacc||[]).filter(x=>!x.closed).forEach(x=>L.push({k:"sch:"+x.id,n:(SAS[x.type]||"Scheme")+" · "+x.name}));
  (S.inv||[]).filter(x=>!x.closed&&!x.sold).forEach(x=>L.push({k:"inv:"+x.id,n:(x.type?String(x.type).toUpperCase()+" · ":"")+x.name}));
  (S.goals||[]).filter(x=>!x.done).forEach(x=>L.push({k:"goal:"+x.id,n:"Goal · "+x.name}));return L}
const V51SCHW=/\b(?:ssy|sukanya|selvamagal|ppf|ponmagan|post\s*office|india\s*post|ippb|dop\b|recurring\s+deposit|\brd\b|fixed\s+deposit|\bfd\b|chit(?:\s+fund)?\b|\bsip\b|mutual\s+fund|\bnps\b|\blic\b|gold\s+(?:scheme|savings)|savings?\s+scheme)/i;
const v51key=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().slice(0,40);
/* the scheme to suggest: one you used before for this payee, else one named in the message */
function v51guess(p,body){const T=v51targets();if(!T.length)return "";const k=v51key(p&&p.payee),m=S.cfg.v51sch||{};if(k&&m[k]&&T.some(t=>t.k==m[k]))return m[k];
  if(V51SCHW.test(String(body||"")+" "+((p&&p.payee)||""))){const b=String(body||"").toLowerCase();const hit=T.find(t=>t.n.toLowerCase().split(/[ ·]+/).some(w=>w.length>2&&b.includes(w)));return hit?hit.k:""}return ""}
/* record money going into the target: a scheme deposit, an investment top-up or a goal saving */
function v51saveTo(key,accId,amt,cur,date,note){const [t,id]=String(key).split(":"),A=ac(accId);if(!A.id||!(amt>0))return null;
  if(t=="sch"){const x=(S.sacc||[]).find(q=>q.id==id);if(!x)return null;return saDeposit(id,Math.round(cv(amt,cur||A.cur,"INR")*100)/100,date||today(),A.id)}
  if(t=="inv"){const n=(S.inv||[]).find(q=>q.id==id);if(!n)return null;const a=cv(amt,cur||A.cur,A.cur);return addTx(stamp({kind:"save",acc:A.id,amt:a,cur:A.cur,cat:"Investment",note:note||n.name,date:date||today(),link:{t:"inv",id},iv:cv(a,A.cur,n.cur)}))}
  if(t=="goal"){const g=(S.goals||[]).find(q=>q.id==id);if(!g)return null;const a=cv(amt,cur||A.cur,A.cur);return addTx(stamp({kind:"save",acc:A.id,amt:a,cur:A.cur,cat:"Goal",note:note||g.name,date:date||today(),link:{t:"goal",id},gv:cv(a,A.cur,g.cur)}))}
  return null}
const v51opts=(sel)=>v51targets().map(t=>`<option value="${esc(t.k)}"${t.k==sel?" selected":""}>${esc(t.n)}</option>`).join("");

/* the review card: a third choice next to "It went to my own account" */
{const _rs=rvShow;rvShow=function(...a){const r=_rs.apply(this,a);try{const m=rvItem(),card=$("#rvcard"),tr=card&&card.querySelector("label.rvtr");
    if(m&&card&&tr&&(m.p||{}).kind!="in"&&v51targets().length){const g=v51guess(m.p,m.body),on=!!g;
      tr.insertAdjacentHTML("afterend",`<label class="rvtr"><input type="checkbox" id="rv_sv"${on?" checked":""}> It went into a savings scheme, deposit or goal</label><div id="rv_svbox"${on?"":" hidden"}><label for="rv_sv_to">Into</label><select id="rv_sv_to"><option value="">Choose…</option>${v51opts(g)}</select></div>`);
      if(on){const c=$("#rv_catbox"),t=$("#rv_tr");if(c)c.hidden=true;if(t)t.checked=false;const b=$("#rv_tobox");if(b)b.hidden=true}}
    if(card&&!card.querySelector(".v51why")&&(S.cfg.v51not||[]).length){const w=$("#rv_sheet .rvhint");if(w)w.insertAdjacentHTML("afterend",`<p class="note v51nlink"><button data-act="v51Not">${S.cfg.v51not.length} kept out as not payments ›</button></p>`)}}catch(e){console.warn("v51 review",e)}return r}}
document.addEventListener("change",e=>{const t=e.target;if(!t)return;if(t.id=="rv_sv"){const on=t.checked,b=$("#rv_svbox"),c=$("#rv_catbox"),tr=$("#rv_tr"),tb=$("#rv_tobox");if(b)b.hidden=!on;if(on&&tr&&tr.checked){tr.checked=false;if(tb)tb.hidden=true}if(c)c.hidden=on||!!(tr&&tr.checked)}
  if(t.id=="rv_tr"&&t.checked){const s=$("#rv_sv"),b=$("#rv_svbox");if(s)s.checked=false;if(b)b.hidden=true}});
{const _ok=ACT.rvOk;ACT.rvOk=function(...a){const sv=$("#rv_sv");if(!sv||!sv.checked)return _ok.apply(this,a);
  const m=rvItem();if(!m)return rvDoneSheet();const key=($("#rv_sv_to")||{}).value,p=m.p||{},accId=($("#rv_acc")||{}).value||p.acc;if(!key)return toast("Choose where the money went");if(!ac(accId).id)return toast("Choose the account");
  const keep=JSON.parse(JSON.stringify(m)),tx=v51saveTo(key,accId,+p.amt,p.cur,p.date||today(),p.payee||"");if(!tx)return toast("Couldn’t add it — check the scheme");
  const k=v51key(p.payee);if(k)S.cfg.v51sch={...(S.cfg.v51sch||{}),[k]:key};
  S.cfg.smsq=(S.cfg.smsq||[]).filter(x=>x!==m&&String(x.id)!=String(m.id));try{revLog(m,"add","app",tx)}catch(e){}try{payClear([m.id])}catch(e){}
  save();RV.ok++;RV.last={type:"ok",m:keep,tx:tx.id};toast("Added to "+(v51targets().find(t=>t.k==key)||{n:"savings"}).n,()=>rvUndo());rvNext()}}

/* an entry already saved as spending or a transfer can be moved into a scheme, deposit or goal */
{const _tf=tForm;tForm=function(x,...a){const r=_tf.call(this,x,...a);try{const t=x&&typeof x=="object"?x:S.tx.find(q=>q.id==x);
    if(t&&(t.kind=="out"||t.kind=="tr")&&!t.link&&v51targets().length){const o=$("#over");const host=o&&(o.querySelector(".acts")||o.querySelector("button[data-act=saveTx]"));
      if(host&&!o.querySelector("[data-act=v51ToSav]"))host.insertAdjacentHTML("beforebegin",`<button class="btn ghost v51tosav" data-act="v51ToSav" data-id="${esc(t.id)}">Move into a savings scheme, deposit or goal</button>`)}}catch(e){console.warn("v51 form",e)}return r}}

/* ---------- 3. actions ---------- */
Object.assign(ACT,{
  v51Not(){v51notSheet()},
  v51Back(id){const L=S.cfg.v51not||[],x=L.find(q=>String(q.id)==String(id));if(!x)return;S.cfg.v51not=L.filter(q=>q!==x);
    let p=x.p;if(!p||!p.amt)p=parseSms(x.body);if(!p){toast("No amount in that message — add it by hand");save();return v51notSheet()}
    S.cfg.smsq=[...(S.cfg.smsq||[]),{id:x.id,from:x.from,body:x.body,p,src:x.src,v51ok:1}];save();toast("Added back to your review list");v51notSheet()},
  v51Blk(id){const x=(S.cfg.v51not||[]).find(q=>String(q.id)==String(id)),s=x&&v51sender(x.from);if(!s)return;S.cfg.v51blk=[...new Set([...(S.cfg.v51blk||[]),s])].slice(-60);
    const mv=(S.cfg.smsq||[]).filter(m=>!m.yes&&v51sender(m.from)==s);if(mv.length){const ids=new Set(mv.map(m=>m.id));S.cfg.smsq=S.cfg.smsq.filter(m=>!ids.has(m.id));S.cfg.v51not=[...mv.map(m=>({id:m.id,from:m.from||"",body:String(m.body||"").slice(0,400),p:m.p||null,src:m.src||"",why:"Sender you blocked",t:Date.now()})),...(S.cfg.v51not||[])].slice(0,80)}save();toast("Messages from "+s+" won’t be shown");v51notSheet()},
  v51Unblk(s){S.cfg.v51blk=(S.cfg.v51blk||[]).filter(b=>b!=s);save();v51notSheet()},
  v51ToSav(id){const t=S.tx.find(q=>q.id==id);if(!t)return;sheet(`<h2>Move into savings</h2><p class="sub">${fmx(t.amt,t.cur)} on ${fmt(t.date)} from ${esc(ac(t.acc).name||"your account")}. It stops counting as spending and is added to the scheme, deposit or goal you choose.</p>
    <label for="f_svt">Into</label><select id="f_svt"><option value="">Choose…</option>${v51opts(v51guess({payee:t.payee||t.note},t.note||""))}</select>
    <div class="acts"><button class="btn" data-act="v51ToSavDo" data-id="${esc(t.id)}">Move</button><button class="btn ghost" data-act="closeX">Cancel</button></div>`)},
  v51ToSavDo(id){const t=S.tx.find(q=>q.id==id),key=v("f_svt");if(!t)return;if(!key)return toast("Choose where the money went");
    const nt=v51saveTo(key,t.acc,+t.amt,t.cur,t.date,t.payee||t.note||"");if(!nt)return toast("Couldn’t move it");removeTx(t.id);
    const k=v51key(t.payee||t.note);if(k)S.cfg.v51sch={...(S.cfg.v51sch||{}),[k]:key};save();done();toast("Moved into "+(v51targets().find(q=>q.k==key)||{n:"savings"}).n)}
});
NEW27.unshift("🧹 Payments to review now show only real payments: offers, bill reminders, one-time codes, failed payments and account notices are kept aside under “Not payments”, where you can add one back or block a sender",
  "🏦 A transfer or payment can go straight into a savings scheme (SSY, PPF, RD), a deposit or a goal — from the review card, or later with “Move into savings” on the entry");
/* the "all done" card also leads to the messages kept aside */
{const _rd=rvDoneSheet;rvDoneSheet=function(...a){const r=_rd.apply(this,a);try{const n=(S.cfg.v51not||[]).length,w=$("#over .rvdone");if(n&&w)w.insertAdjacentHTML("afterend",`<p class="note v51nlink"><button data-act="v51Not">${n} kept out as not payments ›</button></p>`)}catch(e){}return r}}
