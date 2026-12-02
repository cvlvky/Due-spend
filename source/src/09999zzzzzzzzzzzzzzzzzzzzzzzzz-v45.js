/* ===== Version 45: a simpler entry form, categories from the message, pop-ups that stay with their own tone, who added what ===== */

/* ---------- entry form: no Saved tab, no Paid to / from, no Tags (values kept, just not asked) ---------- */
{const _mf=moreFields;moreFields=function(x,...a){let h=_mf.call(this,x,...a);x=x||{};try{
  h=h.replace(/<div><label for="f_payee">[\s\S]*?<\/div>/,"").replace(/<label for="f_tags">[\s\S]*?<input id="f_tags"[^>]*>/,`<input type="hidden" id="f_tags" value="${esc((x.tags||[]).join(", "))}">`);
  if(!/id="f_payee"/.test(h))h+=`<input type="hidden" id="f_payee" value="${esc(x.payee||"")}">`;
  /* "Add to goal" was only for Saved entries */
  if(x.kind!="save")h=h.replace(/<label for="f_goal">[\s\S]*?<\/select>/,`<input type="hidden" id="f_goal" value="${esc(x.link&&x.link.t=="goal"?x.link.id:"")}">`)}catch(e){}return h}}

/* ---------- category from the message: shops, bills, transfers to people ---------- */
const KEYCAT2=[
  [/al ?zaman|al ?dar exchange|lulu exchange|city exchange|al fardan|western union|remit|wise\.com|xpress money|money transfer/i,["Remittance","Family"]],
  [/lulu|carrefour|al meera|almeera|monoprix|\bspar\b|\bsafari\b|family food|megamart|\bansar\b|grand mall|dmart|big ?basket|blinkit|zepto|instamart|reliance fresh|nesto|grocer|supermarket|hypermarket|baqala/i,["Groceries"]],
  [/talabat|snoonu|deliveroo|swiggy|zomato|restaurant|cafe|karak|bakery|kfc|mcdonald|burger|pizza|shawarma|biryani|tea ?shop/i,["Food","Eating out"]],
  [/woqod|petrol|fuel|diesel|uber|careem|karwa|metro|taxi|parking|toll|fastag|\bola\b|rapido|irctc|redbus|qatar airways|indigo|air india|flydubai|airasia|makemytrip|cleartrip/i,["Transport","Travel"]],
  [/ooredoo|vodafone|kahramaa|airtel|\bjio\b|bsnl|electricity|water bill|gas bill|recharge|postpaid|broadband|tneb|tangedco|\bdth\b|tata play/i,["Bills"]]];
const famNames=()=>(S.fam||[]).map(f=>String(f.name||"").toLowerCase().split(/\s+/)).flat().filter(w=>w.length>=3);
/* after the usual rules: more shops and bills, and money to one of your family is Family */
{const _cg=catGuess;catGuess=function(t,...a){const g=_cg.call(this,t,...a);if(g)return g;try{const s=String(t||""),low=s.toLowerCase(),own=[...S.tx.map(x=>x.cat),...S.bud.map(b=>b.cat)].filter(Boolean);
  for(const [re,L] of KEYCAT2)if(re.test(s)){for(const c of L){const o=own.find(x=>x.toLowerCase()==c.toLowerCase());if(o)return o}return L[0]}
  if(/upi\/p2[ap]\b|\bp2p\b|\bimps\b|\bneft\b|\brtgs\b|transferred to|sent to/i.test(s)&&!/credited|received|deposited/i.test(s)&&famNames().some(w=>low.includes(w)))return own.find(c=>/^family/i.test(c))||"Family"}catch(e){}return ""}}
/* an entry made from a message gets a category when it has none (new entries and edits) */
function fillCat(x){try{const c=$("#f_cat");if(!c||c.value)return;x=x||{};const body=[x.msg&&x.msg.body||"",x.raw||"",x.body||"",x.note||""].join(" ").trim(),pay=v("f_payee");if(!body&&!pay)return;
  const g=typeof pdCat=="function"&&body?pdCat({payee:pay,kind:v("f_k")||x.kind||"out",p2:/p2a\b|p2p\b/i.test(body)?"a":/p2m\b/i.test(body)?"m":""},body):catFor(pay)||catGuess(pay+" "+body);if(g)c.value=g}catch(e){}}
{const _qf=qForm;qForm=function(...a){const r=_qf.apply(this,a);fillCat(a[1]);return r}}
{const _tf=tForm;tForm=function(x,...a){const r=_tf.call(this,x,...a);fillCat(x);return r}}

/* ---------- the category picked on the pop-up goes on the entry ---------- */
{const _pa=payApply;payApply=function(a,...r){const res=_pa.call(this,a,...r);try{if(a&&a.act=="add"&&a.cat){const T=S.cfg.payTx||{},t=S.tx.find(x=>x.id==T[a.id]);
  if(t&&t.cat!=a.cat){const i=S.tx.indexOf(t);S.tx[i]=stamp({...t,cat:a.cat},t)}else if(!t){const q=(S.cfg.smsq||[]).find(m=>String(m.id)==String(a.id));if(q&&q.p)q.p.cat=a.cat}}}catch(e){}return res}}
/* the pop-up's chips: the categories you use most, your shops and the word rules */
let popCatsJ="";
function popCatsSync(){if(!isApp())return;try{const top=k=>{const n={};S.tx.slice(-400).filter(x=>x.kind==k&&x.cat).forEach(x=>n[x.cat]=(n[x.cat]||0)+1);return Object.keys(n).sort((a,b)=>n[b]-n[a]).slice(0,10)};
  const own=[...new Set([...S.tx.map(x=>x.cat),...S.bud.map(b=>b.cat)].filter(Boolean))],pick=L=>own.find(o=>L.some(c=>c.toLowerCase()==o.toLowerCase()))||L[L.length-1];
  const payees={};S.tx.slice(-500).forEach(x=>{const p=String(x.payee||"").toLowerCase().trim();if(x.cat&&p.length>=3)payees[p]=x.cat});
  const rules=[...KEYCAT,...KEYCAT2].map(([re,L])=>[re.source,pick(L)]);const F=famNames();if(F.length)rules.push(["(upi/p2[ap]|imps|neft|transferred to).*("+F.map(w=>w.replace(/[^a-z]/g,"")).filter(Boolean).join("|")+")",own.find(c=>/^family/i.test(c))||"Family","out"]);
  const o={out:top("out"),in:top("in"),payees:Object.fromEntries(Object.entries(payees).slice(-200)),rules},j=JSON.stringify(o);if(j==popCatsJ)return;popCatsJ=j;NP("DueNative","popCats",o).catch(()=>{})}catch(e){console.warn("pop-up categories",e)}}
{const _s45=start;start=function(...a){const r=_s45.apply(this,a);setTimeout(()=>{popCatsSync();if(isApp())NP("DueNative","popResume").catch(()=>{})},4000);return r}}
{const _sv45=save;let t45=null;save=function(...a){const r=_sv45.apply(this,a);clearTimeout(t45);t45=setTimeout(popCatsSync,20000);return r}}

/* ---------- pop-ups: what pops up, the tone, ringing on silent ---------- */
const POPK=[["k_pay","💳 Payments found (SMS, bank apps, wallets, email)"],["k_due","💳 Dues, bills and subscription renewals"],["k_rem","⏰ Reminders and appointments"],["k_doc","🪪 Documents expiring"],["k_bd","🎂 Birthdays and special days"],["k_fest","🪔 Festivals and holidays"],["k_budget","📊 Budget warnings"]];
async function popToneSheet(){let s={};if(isApp())try{s=await NP("DueNative","popPrefs",{})||{}}catch(e){}
  const tone=s.tone||"chime",chk=(k,l,on)=>`<label class="tcchk"><input type="checkbox" data-pp="${k}"${on?" checked":""}${isApp()?"":" disabled"}> ${l}</label>`;
  sheet(`<h2>🔔 Pop-ups and tone</h2><p class="sub">Pop-ups show over any app and stay until you answer them: Add (with a category), Skip, Done, or Later, which brings them back in 15 minutes.</p>${isApp()?"":`<p class="note">Works in the Android app.</p>`}
  ${s.ovl===false?`<div class="card" style="margin-bottom:10px"><b>Allow pop-ups over other apps</b><p class="note">Android needs your OK once.</p><div class="acts"><button class="btn sm" data-act="ovlOpen">Allow</button></div></div>`:""}
  <h3>What pops up</h3>${POPK.map(([k,l])=>chk(k,l,s[k]!==false&&!(k=="k_budget"&&s[k]==null))).join("")}
  <h3>Tone</h3><label for="pp_tone">Sound</label><select id="pp_tone"${isApp()?"":" disabled"}><option value="chime"${tone=="chime"?" selected":""}>Personal Diary chime</option><option value="system"${tone=="system"?" selected":""}>The phone's notification sound</option>${/^content:/.test(tone)?`<option value="${esc(tone)}" selected>${esc(s.name||"Picked tone")}</option>`:""}<option value="off"${tone=="off"?" selected":""}>No sound (vibrate only)</option></select>
  <div class="acts" style="margin-top:6px"><button class="btn sm ghost" data-act="ppPick">🎵 Pick another tone</button><button class="btn sm ghost" data-act="ppTest">▶ Test a pop-up</button></div>
  ${chk("rep","Ring again every minute (up to 5 times) until answered",s.rep!==false)}${chk("vib","Vibrate",s.vib!==false)}${chk("alarm","Reminders ring even when the phone is on silent, like an alarm",!!s.alarm)}`)}
document.addEventListener("change",e=>{const t=e.target;if(!t||!isApp())return;if(t.dataset&&t.dataset.pp){NP("DueNative","popPrefs",{[t.dataset.pp]:t.checked}).catch(()=>{});return}
  if(t.id=="pp_tone")NP("DueNative","popPrefs",{tone:t.value}).catch(()=>{})});
{const _ps=popSheet;popSheet=async function(...a){const r=await _ps.apply(this,a);try{const o=$("#over"),h=o&&o.querySelector("h2");if(h&&!o.querySelector('[data-act="ppOpen"]'))h.insertAdjacentHTML("afterend",`<div class="acts"><button class="btn" data-act="ppOpen">🔔 Pop-ups and tone</button></div>`)}catch(e){}return r}}

/* ---------- who added it: names for each person in the shared space ---------- */
PREFX.push("mnames");
const mName=e=>{const k=String(e||"").toLowerCase();if(!k)return "";if(k==String(whoAmI()||"").toLowerCase())return "you";return (S.cfg.mnames||{})[k]||k.split("@")[0]};
{const _ss=shareSheet;shareSheet=function(...a){const r=_ss.apply(this,a);try{const o=$("#over"),M=[...new Set([...(SY.members||[]),whoAmI()].map(e=>String(e||"").toLowerCase()).filter(Boolean))];
  if(o&&M.length){const N=S.cfg.mnames||{};o.insertAdjacentHTML("beforeend",`<h3>Who is who</h3><p class="note">The name shown as “added by” on entries, notes and reminders.</p>${M.map(e=>`<label for="mn_${esc(e)}">${esc(e)}</label><input id="mn_${esc(e)}" data-mname="${esc(e)}" value="${esc(N[e]||"")}" placeholder="${esc(e.split("@")[0])}" maxlength="24">`).join("")}`)}}catch(e){}return r}}
document.addEventListener("change",e=>{const t=e.target;if(!t||!t.dataset||t.dataset.mname==null)return;S.cfg.mnames={...(S.cfg.mnames||{}),[t.dataset.mname]:t.value.trim()};if(!t.value.trim())delete S.cfg.mnames[t.dataset.mname];save();toast("Saved")});
Object.assign(ACT,{
  ppOpen(){popToneSheet()},
  async ppPick(){if(!isApp())return;try{const r=await NP("DueNative","pickTone");if(r&&r.tone){toast("Tone set: "+(r.name||"picked"));popToneSheet()}}catch(e){}},
  ppTest(){if(isApp())NP("DueNative","popTest").catch(()=>toast("Allow pop-ups over other apps first"))},
  ovlOpen(){NP("DueNative","ovlSettings").catch(()=>{})}
});
NEW27.splice(0,NEW27.length,"🔔 Pop-ups stay on the screen until you answer them, with their own tone (pick any tone in Settings → Pop-ups and tone)","🏷️ Pick the category right on the payment pop-up","⏰ Reminders, appointments, dues and subscription renewals pop up and stay too","🧾 Simpler entry form: no Saved tab, no Paid to/from, no Tags","🧠 The category is worked out from the bank message, including money sent to family","👤 See who added each entry; give each person a name in What to share");
