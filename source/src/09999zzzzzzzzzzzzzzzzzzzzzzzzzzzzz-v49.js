/* ===== Version 49: the new look — greeting on Home, five bottom tabs with a More sheet ===== */
const V49I={bud:'<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M14 2.3A9.7 9.7 0 0 1 21.7 10H14z"/>',more:'<circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/>',
  bell:'<path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10.4 21a1.7 1.7 0 0 0 3.2 0"/>'};
const v49svg=p=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
{const T49={"Transactions":"பரிவர்த்தனைகள்","Budgets":"பட்ஜெட்","More":"மேலும்","Analytics":"பகுப்பாய்வு","Bills & reminders":"பில்கள் மற்றும் நினைவூட்டல்கள்","Investments":"முதலீடுகள்","Diary":"டைரி","Notes":"குறிப்புகள்","Calendar":"நாட்காட்டி","Reminders":"நினைவூட்டல்கள்","Sync and sharing":"ஒத்திசைவு","Recently deleted":"சமீபத்தில் நீக்கப்பட்டவை"};
for(const k in T49)if(TA[k]==null)TA[k]=T49[k]}

/* Home, Transactions, Budgets, Accounts, More */
function v49nav(){const n=$("#nav");if(!n)return;
  const u=(typeof UI=="function"?UI():(S.cfg.ui=S.cfg.ui||{})),ord=u.nav||[],hid=new Set(u.navHide||[]);
  const seq=["home","spend","bud","acc","more"];
  const pos=k=>{const i=ord.indexOf(k);return i<0?50+seq.indexOf(k):i};
  const it=(k,l,ic,on)=>`<button class="${on?"on":""}"${hid.has(k)&&k!="home"?" hidden":""} style="order:${pos(k)}" data-act="tab" data-id="${k}">${v49svg(ic)}<span>${l}</span></button>`;
  const h=it("home",taStr("Home"),NAVI.home,tab=="home")
  +it("spend",taStr("Transactions"),NAVI.spend,tab=="spend"&&!window.__v49bud)
  +`<button class="${window.__v49bud?"on":""}" style="order:${pos("bud")}" data-act="v49Bud">${v49svg(V49I.bud)}<span>${taStr("Budgets")}</span></button>`
  +it("acc",taStr("Accounts"),NAVI.acc,tab=="acc")
  +`<button style="order:${pos("more")}" data-act="v49More">${v49svg(V49I.more)}<span>${taStr("More")}</span></button>`;
  if(n.__v49!==h){n.innerHTML=h;n.__v49=h}}
{const _rd=render;render=function(...a){const r=_rd.apply(this,a);try{v49nav()}catch(e){}return r}}
/* tapping any other tab leaves the Budgets highlight behind */
{const _t=ACT.tab;ACT.tab=function(...a){window.__v49bud=false;return _t.apply(this,a)}}

const V49MORE=[["v49Go","rep","Analytics","📊"],["v49Go","dates","Bills & reminders","🗓️"],["v49Go","invest","Investments","📈"],["gDiary","","Diary","📔"],
  ["gNotes","","Notes","📝"],["gCal","","Calendar","📅"],["gRem","","Reminders","🔔"],["tools","","Tools","🧰"],["syncOpen","","Sync and sharing","☁️"],["bin","","Recently deleted","🗑️"]];
Object.assign(ACT,{
  v49Bud(){window.__v49bud=true;tab="spend";render();setTimeout(()=>{const e=$("#budgets");if(e)e.scrollIntoView({behavior:"smooth",block:"start"})},80)},
  v49Go(id){window.__v49bud=false;try{ACT.closeX()}catch(e){}tab=id;render()},
  v49More(){sheet(`<h2>More</h2><p class="sub">Everything else, one tap away.</p><div class="v49more">${V49MORE.map(([a,i,l,e])=>`<button data-act="${a}"${i?` data-id="${i}"`:""}><span aria-hidden="true">${e}</span><b>${taStr(l)}</b></button>`).join("")}</div><div class="acts"><button class="btn ghost" data-act="uiOpen">Arrange the app</button><button class="btn ghost" data-act="settings">Settings</button></div>`)}
});
/* the budgets section gets an anchor, so the Budgets tab can jump to it */
{const _b=budHtml;budHtml=function(...a){const h=_b.apply(this,a);return typeof h=="string"?h.replace("<h2>Budgets</h2>",'<h2 id="budgets">Budgets</h2>'):h}}

/* greeting above the Home title, and a reminders bell beside the other icons */
function v49hi(){const h=new Date().getHours(),g=h<12?"Good morning":h<17?"Good afternoon":"Good evening";
  const em=String((typeof meMail=="function"&&meMail())||""),nm=(S.cfg.mnames||{})[em]||em.split("@")[0]||"";
  return {g,nm}}
{const _vh=vHome;vHome=function(...a){const h=_vh.apply(this,a);if(typeof h!=="string")return h;
  try{const {g,nm}=v49hi();
    return h.replace(/<div class="top"><div><h1[^>]*>Personal Diary<\/h1>/,'<div class="top"><div><small class="v49greet">'+g+'</small><h1 style="margin:0">'+(nm?esc(nm):"Due &amp; Spend")+'</h1>')
      .replace('<div class="icons">','<div class="icons"><button class="ib" data-act="gRem" aria-label="Reminders" title="Reminders">'+v49svg(V49I.bell)+'</button>')}catch(e){return h}}}
NEW27.unshift("🎨 A calmer, more premium look: emerald balance card, soft cards, clearer numbers, roomier spacing","🧭 Five tabs that match how you use the app — Home, Transactions, Budgets, Accounts, More — with a More sheet for everything else");
