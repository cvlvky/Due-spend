"""Version 43: arrange and hide (drag and drop), Google Calendar sync, phone calendar events, countdowns, habits,
panchangam widget data, speaking a note (all made-up data)."""
import json,sys,time
sys.path.insert(0,'test')
from h import H
h=H();ok=h.ok
try:
  c,pg=h.page(native=True);E=pg.evaluate
  E('''(()=>{const np=Capacitor.nativePromise;Capacitor.nativePromise=async(p,m,o)=>{
    if(m=="calList")return {items:[{id:7,name:"Test Personal",account:"test.user@gmail.example",type:"com.google",write:true},{id:9,name:"Holidays",account:"test.user@gmail.example",type:"com.google",write:false},{id:3,name:"My calendar",account:"Phone",type:"LOCAL",write:true}]};
    if(m=="calSync"){window.__cs=o;return {added:(o.events||[]).length,changed:0,removed:0,total:(o.events||[]).length}}
    if(m=="calRead"){const b=new Date(plus(3)+"T10:30:00").getTime();return {items:[{id:501,t:"Test team meeting",b,e:b+36e5,all:false,cal:7,loc:"Test office"}]}}
    if(m=="listen")return {text:"Test spoken words"};return np(p,m,o)}})()''')
  # ---------- arrange: Home buttons ----------
  E('uiOpen("qa")');pg.wait_for_timeout(200)
  first=E('[...document.querySelectorAll("[data-dnd=qa] .dndi")].map(r=>r.dataset.k)')
  ok('the arrange screen lists the 10 Home buttons',len(first)==10 and first[0]=='qaAdd:out',first)
  pg.locator('[data-dnd=qa] .dndi').nth(5).locator('[data-act="dndMove"][data-id="qa|-1"]').click();pg.wait_for_timeout(100)
  ok('↑ moves a button up and is kept',E('S.cfg.ui.qa[4]')==first[5],E('S.cfg.ui.qa'))
  pg.locator('[data-dnd=qa] .dndi').nth(9).locator('input[type=checkbox]').uncheck();pg.wait_for_timeout(100)
  ok('unticking hides it',E('S.cfg.ui.qaHide')==[first[9]],E('S.cfg.ui.qaHide'))
  pg.set_viewport_size({'width':360,'height':1400});pg.wait_for_timeout(100)
  # drag with the finger: move the last visible row to the top
  hdl=pg.locator('[data-dnd=qa] .dndi').nth(8).locator('.dndh');top=pg.locator('[data-dnd=qa] .dndi').nth(0)
  b1=hdl.bounding_box();b2=top.bounding_box()
  pg.mouse.move(b1['x']+b1['width']/2,b1['y']+b1['height']/2);pg.mouse.down();pg.mouse.move(b2['x']+20,b2['y']+b2['height']*0.6,steps=4);pg.mouse.move(b2['x']+20,b2['y']+3,steps=6);pg.mouse.up();pg.wait_for_timeout(150)
  ok('dragging ⋮⋮ moves a button to the top',E('S.cfg.ui.qa[0]')==first[8],E('S.cfg.ui.qa'))
  E('sheet("");tab="home";render()');pg.wait_for_timeout(200)
  ks=E('[...document.querySelectorAll("#app .qa button")].map(b=>b.dataset.act+(b.dataset.id?":"+b.dataset.id:""))')
  prim={'qaAdd:out','qaAdd:in','qaTr','qaReview'};want=[k for k in E('S.cfg.ui.qa') if k not in prim and k not in E('S.cfg.ui.qaHide||[]')]
  ok('Home shows the new order without the hidden one (Expense, Income, Transfer and Review have fixed places)',ks==want and first[9] not in ks,(ks,want))
  # ---------- bottom tabs, Dues views, Home cards, tools ----------
  E('S.cfg.ui.navHide=["spend"];S.cfg.ui.nav=["home","acc","spend"];save();render()');pg.wait_for_timeout(150)
  ok('a hidden tab is gone and the order follows',E('document.querySelector("#nav [data-id=spend]").hidden') and E('+document.querySelector("#nav [data-id=acc]").style.order')==1)
  E('tab="spend";render()');ok('a hidden tab opens Home instead',E('tab')=="home")
  E('S.cfg.ui.segHide=["subs","docs"];save();tab="dates";ACT.dview("dues")');pg.wait_for_timeout(150)
  ok('hidden Dues views are gone',E('[...document.querySelectorAll("[data-act=dview]")].map(b=>b.dataset.id).join(",")')=="dues,rem,notes")
  E('S.cdowns=[{id:"c1",name:"Test trip",date:plus(10),ico:"🛫"}];S.habits=[{id:"h1",name:"Test walk",ico:"🚶",days:{}}];S.cfg.ui.home=["hbhome","cdhome"];save();tab="home";render()');pg.wait_for_timeout(150)
  pos=E('(()=>{const h=document.querySelector("#app").innerHTML;return [h.indexOf("hbhome"),h.indexOf("cdhome")]})()')
  ok('Home cards follow the chosen order',pos[0]>0 and pos[1]>pos[0],pos)
  E('S.cfg.ui.homeHide=["cdhome"];save();render()');ok('a hidden Home card is gone',pg.locator('#app .cdhome').count()==0 and pg.locator('#app .hbhome').count()==1)
  E('S.cfg.ui.toolsHide=["clock"];save();toolsSheet()');ok('a hidden tool is not in Tools',pg.locator('#over [data-act=toolOpen][data-id=clock]').count()==0 and pg.locator('#over [data-act=toolOpen][data-id=cd]').count()==1)
  E('ACT.uiReset("")');ok('reset brings the usual layout back',E('!S.cfg.ui.qa&&!S.cfg.ui.navHide&&!S.cfg.ui.homeHide'))
  E('settings()');pg.wait_for_timeout(150);ok('Settings opens Arrange and Google Calendar',pg.locator('#over [data-act=uiOpen]').count()==1 and pg.locator('#over [data-act=gcOpen]').count()==1)
  E('sheet("")')
  # ---------- countdowns and habits ----------
  E('tab="home";render()');pg.wait_for_timeout(100);ok('the countdown shows days left on Home','10' in pg.inner_text('#app .cdhome') and 'Test trip' in pg.inner_text('#app .cdhome'))
  E('ACT.cdEdit()');pg.fill('#cd_n','Test birthday');pg.fill('#cd_d',E('(+today().slice(0,4)-3)+plus(-5).slice(4)'));pg.check('#cd_y');pg.click('[data-act=icoPick][data-id="🎂"]');pg.click('[data-act=cdSave]');pg.wait_for_timeout(150)
  b=E('S.cdowns.find(c=>c.name=="Test birthday")');ok('a yearly countdown goes to next year’s date',b and b['ico']=='🎂' and E('cdLeft(S.cdowns.find(c=>c.name=="Test birthday"))')>=360)
  E('sheet("")');pg.click('#app .hbc');pg.wait_for_timeout(150);ok('tapping a habit ticks today',E('hbOn(S.habits[0],today())'))
  E('hbSet("h1",plus(-1),1);hbSet("h1",plus(-2),1)');ok('the streak counts days in a row',E('hbStreak(S.habits[0])')==3)
  E('hbOpen()');pg.click('[data-act=hbDay][data-id="h1|'+E('plus(-1)')+'"]');pg.wait_for_timeout(100);ok('a past day can be unticked; the streak follows',E('hbStreak(S.habits[0])')==1)
  ok('habits and countdowns sync',E('COLLS.includes("habits")&&COLLS.includes("cdowns")&&CLPARTS.includes("habits")'))
  E('sheet("")')
  # ---------- Google Calendar ----------
  E('S.rems=[{id:"g1",kind:"appt",title:"Test dentist",date:plus(2),time:"17:50",place:"Test Clinic",before:[60],ct:1,ut:1},{id:"g2",kind:"rem",title:"Test daily pill",date:today(),time:"08:00",rep:"d",before:[0],ct:1,ut:1}];S.memos=[{id:"m1",title:"Test plan",date:plus(4),ct:1,ut:1}];save()')
  E('gcSheet()');pg.click('[data-act=gcFind]');pg.wait_for_timeout(300)
  opts=E('[...document.querySelectorAll("#gc_cal option")].map(o=>o.textContent)')
  ok('only calendars you can write to are listed, phone-only ones marked; nothing is picked for you',len(opts)==3 and 'Choose' in opts[0] and 'this phone only' in opts[2] and E('gcc().cal')=="",opts)
  pg.select_option('#gc_cal','7');pg.click('[data-act=gcNow]');pg.wait_for_timeout(500)
  cs=E('window.__cs');ev=cs['events'];ok('sync goes to the chosen calendar',cs['cal']==7)
  den=[e for e in ev if 'Test dentist' in e['t']]
  ok('an appointment goes in at its time with the place',den and den[0]['tm']=='17:50' and den[0]['loc']=='Test Clinic' and not den[0]['all'],den)
  ok('a daily reminder is not sent for a whole year at once',0<len([e for e in ev if 'Test daily pill' in e['t']])<=60)
  ok('dated notes go in',any('Test plan' in e['t'] for e in ev))
  ok('each event has its own key',len(set(e['k'] for e in ev))==len(ev))
  E('window.__cs=null;gcSync(false)');pg.wait_for_timeout(300);ok('nothing changed: no second sync',E('window.__cs')==None)
  E('S.rems[0].title="Test dentist moved";save();gcSync(false)');pg.wait_for_timeout(300);ok('a change syncs again',E('window.__cs')!=None)
  pg.check('[data-gc=show]') if pg.locator('#over [data-gc=show]').count() else E('S.cfg.gc={...gcc(),show:1};gcRead()')
  pg.wait_for_timeout(400)
  ok('the phone calendar’s events show in the app',any(x['n']=='Test team meeting' for x in E('tcEvents(plus(3),plus(3))')))
  ok('…and on the widget plan',any('Test team meeting' in x['x'] for x in E('wItems(plus(3))')))
  ok('…but are never sent back',not any('Test team meeting' in e['t'] for e in E('gcBuild()')))
  E('sheet("");ACT.gcRemove()');pg.wait_for_timeout(300);ok('taking the events out clears the calendar choice',E('window.__cs.cal')==-1 and E('gcc().cal')=="")
  # ---------- widgets and notes ----------
  E('window.__calls=[];nativeWidget()');pg.wait_for_timeout(300)
  w=E('__calls.filter(c=>c[1]=="setWidget").pop()[2]');P=json.loads(w['panch'])['d'][E('today()')]
  ok('the panchangam widget gets today’s tithi, star and Rahu kalam',P['t'].startswith('Tithi') and P['s'].startswith('Star') and 'Rahu' in P['r'],P)
  E('ACT.ntNew("")');pg.wait_for_timeout(150);pg.click('[data-act=ntDict]');pg.wait_for_timeout(200);ok('speaking fills the note',pg.input_value('#nt_x')=='Test spoken words')
  E('sheet("")')
  c.close()
finally:
  h.done()
