/* ===== Version 44: the admin chooses what is shared besides spending ===== */
const SHG=[["memos","📝","Notes and checklists",["memos"]],["diary","📔","Diary",["notes"]],["rems","⏰","Reminders and appointments",["rems"]],["pdays","🎂","Birthdays, special days and gift ideas",["pdays","gideas"]],
  ["dates","💳","Dues, bills and renewals",["dates"]],["subs","🔁","Subscriptions",["subs"]],["docs","🪪","Documents (passport, visa, QID…)",["docs"]],["wealth","📈","Investments, savings schemes and goals",["inv","sacc","goals","chal"]],
  ["loans","🏦","Loans, hand loans and cheques",["loans","lend","chq"]],["shop","🛒","Shopping list and price watch",["shop","prices"]],["trips","✈️","Trips and events",["trips","evts"]],["moi","🎁","Moi (gifts given and received)",["moi"]],
  ["cdowns","⏳","Countdowns",["cdowns"]],["habits","✅","Habits",["habits"]]];
PREFX.push("shareOff","shareAdm");
function shareOffC(){const off=new Set(S.cfg.shareOff||[]),C=[];SHG.forEach(([k,,,cs])=>{if(off.has(k))C.push(...cs)});return C}
/* what isn't shared is neither sent nor taken: each phone keeps its own */
function shareStrip(R){try{const C=shareOffC();if(!C.length||!R||typeof R!="object")return R;const o={...R};C.forEach(c=>delete o[c]);return o}catch(e){return R}}
const meMail=()=>String((me&&me.email)||SY.email||"").toLowerCase();
const shAdm=()=>String(S.cfg.shareAdm||"").toLowerCase();
function shareSheet(){const adm=shAdm(),mine=!!adm&&adm==meMail(),off=new Set(S.cfg.shareOff||[]),mem=(SY.members||[]).map(e=>String(e).toLowerCase()).filter(e=>e&&e!=adm);
  sheet(`<h2>👥 ${tcN("What to share","எதைப் பகிர வேண்டும்")}</h2><p class="sub">Accounts, spending, budgets and family are always shared. Choose what else the people in this shared space see. Turning something off stops sharing it from now on; each phone keeps what it already has.</p>
  <div class="card" style="margin-bottom:10px"><div class="hbl"><span>👑 Admin</span><b>${adm?esc(adm)+(mine?" (you)":""):"Nobody yet"}</b></div>${!adm&&meMail()?`<div class="acts"><button class="btn sm" data-act="shareClaim">Make me the admin</button></div>`:""}${!meMail()?`<p class="note">Sign in to Google sync first.</p>`:""}${adm&&!mine?`<p class="note">Only the admin can change this. It applies to everyone in the space.</p>`:""}</div>
  ${SHG.map(([k,ic,l])=>`<label class="tcchk"><input type="checkbox" data-share="${k}"${off.has(k)?"":" checked"}${mine?"":" disabled"}> ${ic} ${l}</label>`).join("")}
  ${mine&&mem.length?`<label for="sh_to">Hand the admin role to</label><select id="sh_to">${mem.map(e=>`<option>${esc(e)}</option>`).join("")}</select><div class="acts"><button class="btn sm ghost" data-act="shareGive">Hand over</button></div>`:""}
  <p class="note">Update the app on every phone so all of them follow these choices.</p>`)}
document.addEventListener("change",e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.share)return;if(!shAdm()||shAdm()!=meMail()){t.checked=!t.checked;return toast("Only the admin can change this")}
  const off=new Set(S.cfg.shareOff||[]);if(t.checked)off.delete(t.dataset.share);else off.add(t.dataset.share);S.cfg.shareOff=[...off];save();toast(t.checked?"Shared from now on":"Not shared from now on")});
Object.assign(ACT,{
  shareOpen(){shareSheet()},
  shareClaim(){const m=meMail();if(!m)return toast("Sign in to Google sync first");if(!shAdm()){S.cfg.shareAdm=m;save();toast("You are the admin of sharing")}shareSheet()},
  shareGive(){const to=String(v("sh_to")||"").toLowerCase(),old=S.cfg.shareAdm;if(!to||shAdm()!=meMail())return;S.cfg.shareAdm=to;save();shareSheet();toast("Admin role handed to "+to,()=>{S.cfg.shareAdm=old;save();shareSheet()})}
});
{const _sf=syncForm;syncForm=function(...a){const r=_sf.apply(this,a);try{const o=$("#over"),b=o&&o.querySelector('[data-act="syncNow"]');if(b&&!o.querySelector('[data-act="shareOpen"]'))b.insertAdjacentHTML("afterend",`<button class="btn ghost" data-act="shareOpen">👥 What to share</button>`)}catch(e){}return r}}
{const _st=settings;settings=function(...a){const r=_st.apply(this,a);try{const o=$("#over"),b=o&&o.querySelector('[data-act="gcOpen"]');if(SY.on&&b&&!o.querySelector('[data-act="shareOpen"]'))b.insertAdjacentHTML("afterend",`<button class="btn ghost" data-act="shareOpen">👥 What to share</button>`)}catch(e){}return r}}
NEW27.splice(0,NEW27.length,"👥 What to share: the admin of the shared space chooses what else is shared besides spending: notes, diary, reminders, birthdays, dues, documents, wealth, loans, shopping, trips, moi, countdowns and habits (Google sync → What to share)",...NEW27.slice(0,3));
