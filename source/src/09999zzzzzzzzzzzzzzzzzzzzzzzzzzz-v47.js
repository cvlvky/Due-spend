/* ===== Version 47: names for the people in the shared space, the same on every phone ===== */
PREFX.push("mnamesT");
/* names are merged one person at a time, the newer change wins, so one phone's edit doesn't wipe another's */
function nmMerge(L,LT,R,RT){const m={},t={};const ks=new Set([...Object.keys(L||{}),...Object.keys(R||{})]);
  ks.forEach(k=>{const a=+(LT||{})[k]||0,b=+(RT||{})[k]||0,x=String(((b>a?R:L)||{})[k]||"").trim().slice(0,24);t[k]=Math.max(a,b);if(x)m[k]=x});
  return {m,t}}
/* what is uploaded carries everyone's names, not only the ones this phone happens to know */
{const _mc=mergeCalc;mergeCalc=function(R,preferLocal){const o=_mc.call(this,R,preferLocal);
  try{const P=(R&&R.prefs)||{},n=nmMerge(S.cfg.mnames,S.cfg.mnamesT,P.mnames,P.mnamesT);o.prefs={...(o.prefs||{}),mnames:n.m,mnamesT:n.t}}catch(e){}
  return o}}
/* a name taken in is kept even when the rest of the settings on the other phone are older */
{const _pi=prefsIn;prefsIn=function(P){if(P&&P.mnames){const n=nmMerge(S.cfg.mnames,S.cfg.mnamesT,P.mnames,P.mnamesT);S.cfg.mnames=n.m;S.cfg.mnamesT=n.t;P={...P,mnames:n.m,mnamesT:n.t}}return _pi.call(this,P)}}

/* the people in the shared space: the members, the admin and this phone's own sign-in */
const mnPeople=()=>[...new Set([...(SY.members||[]),whoAmI(),S.cfg.shareAdm].map(e=>String(e||"").toLowerCase()).filter(Boolean))];
function mnHtml(){const L=mnPeople(),N=S.cfg.mnames||{},mine=meMail();
  if(!L.length)return "";
  return `<h3>Who is who</h3><p class="note">The name shown as “added by” on entries, notes and reminders. Everyone in the shared space sees the same names.</p>`+
    L.map(e=>`<label for="mn_${esc(e)}">${esc(e)}${e==mine?" (you)":""}</label><input id="mn_${esc(e)}" data-mn="${esc(e)}" value="${esc(N[e]||"")}" placeholder="${esc(e.split("@")[0])}" maxlength="24" autocomplete="off">`).join("")+
    `<div class="acts"><button class="btn" data-act="mnSave">Save names</button></div>`}
/* the list goes inside the panel, under the sharing choices */
{const _ss=shareSheet;shareSheet=function(...a){const r=_ss.apply(this,a);
  try{const o=$("#over"),s=o&&o.querySelector(".sheet");if(s){[...o.children].forEach(c=>{if(!c.classList.contains("back"))c.remove()});
    const H=mnHtml();if(H){const P=[...s.children].filter(x=>x.tagName=="P"&&x.classList.contains("note")).pop();
      if(P)P.insertAdjacentHTML("beforebegin",H);else s.insertAdjacentHTML("beforeend",H)}}}catch(e){}
  return r}}
Object.assign(ACT,{
  mnSave(){const N={...(S.cfg.mnames||{})},T={...(S.cfg.mnamesT||{})};let ch=0;
    $$("#over [data-mn]").forEach(i=>{const e=i.dataset.mn,x=i.value.trim().slice(0,24);if((N[e]||"")==x)return;
      ch++;T[e]=Date.now();if(x)N[e]=x;else delete N[e]});
    if(!ch)return toast("No change");
    S.cfg.mnames=N;S.cfg.mnamesT=T;save();shareSheet();toast("Names saved for everyone")}
});
NEW27.splice(0,NEW27.length,"👤 Who is who: give each person in the shared space a name under Google sync → What to share; both phones show the same names","📝 Names are merged one person at a time, so a change on one phone doesn't wipe the names set on another",...NEW27.slice(0,3));
