"""Version 40: the calendar with Tamil dates, holidays and festivals; tithi, star and Rahu kalam; reminders and appointments;
birthdays and dates imported from contacts, calendar files and lists (all made-up data)."""
import json,sys,time
sys.path.insert(0,'test')
from h import H
h=H();ok=h.ok
try:
  c,pg=h.page(native=True,clock='2026-11-29T10:00:00');E=pg.evaluate
  # ---------- the Tamil calendar ----------
  T=lambda d:E('d=>{const t=TC.tamil(d);return TC.MON[t.m][0]+" "+t.d}',d)
  ok('Tamil dates as in the Tamil Nadu calendars',[T("2026-11-29"),T("2026-01-15"),T("2026-01-14"),T("2026-08-27"),T("2026-09-26"),T("2027-04-14")]==["Karthigai 13","Thai 1","Margazhi 30","Avani 10","Purattasi 9","Chithirai 1"],[T("2026-11-29"),T("2026-01-15"),T("2026-01-14"),T("2026-08-27"),T("2026-09-26"),T("2027-04-14")])
  ok('Tamil year: Parabhava, then Plavanga from Chithirai 1',E('[TC.YRS[TC.tamil("2026-11-29").y][0],TC.YRS[TC.tamil("2027-04-13").y][0],TC.YRS[TC.tamil("2027-04-14").y][0]]')==["Parabhava","Parabhava","Plavanga"])
  F=lambda y,n:E('([y,n])=>TC.fest(y).filter(x=>x.n==n).map(x=>x.d).join(",")',[y,n])
  exp=[(2027,"Thai Pongal","2027-01-15"),(2027,"Thai Poosam","2027-01-22"),(2026,"Deepavali","2026-11-08"),(2026,"Karthigai Deepam","2026-11-24"),(2027,"Vinayagar Chathurthi","2027-09-04"),(2026,"Masi Magam","2026-03-02"),
       (2027,"Krishna Jayanthi","2027-08-25"),(2027,"Saraswathi Pooja · Ayudha Pooja","2027-10-08"),(2027,"Vijayadasami","2027-10-09"),(2027,"Deepavali","2027-10-28"),(2026,"Aadi Perukku","2026-08-03"),(2026,"Vaikunta Ekadasi","2026-12-20"),(2027,"Vaikasi Visakam","2027-05-20")]
  got=[(y,n,F(y,n)) for y,n,_ in exp];ok('Tamil festivals on the days Tamil Nadu keeps',all(g[2]==e[2] for g,e in zip(got,exp)),[g for g,e in zip(got,exp) if g[2]!=e[2]])
  pou=E('TC.fasts(2027).filter(x=>x.f=="pournami").map(x=>x.d)');ok('full moons 2027',pou==["2027-01-22","2027-02-20","2027-03-22","2027-04-20","2027-05-20","2027-06-18","2027-07-18","2027-08-16","2027-09-15","2027-10-15","2027-11-13","2027-12-13"],pou)
  ama=E('TC.fasts(2027).filter(x=>x.f=="amavasai").map(x=>x.d)');ok('new moons 2027',ama[:4]==["2027-01-07","2027-02-06","2027-03-08","2027-04-06"] and len(ama)==13,ama)
  ok('every fasting kind is there',set(E('[...new Set(TC.fasts(2027).map(x=>x.f))]'))=={"pournami","amavasai","ekadasi","pradosham","sashti","sankatahara","shivaratri","karthigai","purattasi","aadi"})
  P=E('(()=>{const p=TC.panch("2026-11-29","doha"),f=m=>tcClock(m,p.tz);return [f(p.sr),f(p.ss),f(p.rahu[0]),f(p.rahu[1]),TC.tithiName(p.t),TC.STAR[p.n][0]]})()')
  ok('a Sunday in Doha: sunrise, sunset, Rahu kalam (8th part of the day), tithi and star',P[0].startswith("6:0") and P[1].startswith("4:4") and P[3]==P[1] and P[4]=="Theipirai Sashti" and P[5]=="Poosam",P)
  ok('holidays: Qatar National Day, Tamil Nadu Pongal, India Republic Day; Eid expected',E('(()=>{const h=holidays(2027);return [h.some(x=>x.d=="2027-12-18"&&x.h=="qa"),h.some(x=>x.d=="2027-01-15"&&x.h=="tn"&&x.n=="Pongal"),h.some(x=>x.d=="2027-01-26"&&x.h=="in"),h.some(x=>x.d=="2027-03-10"&&x.h=="qa"&&/expected/.test(x.n))]})()')==[True,True,True,True])
  ok('later years are worked out (Sports Day, Easter, Eid)',E('(()=>{const h=holidays(2028);return [h.some(x=>x.n=="National Sports Day"&&x.d=="2028-02-08"),h.some(x=>x.n=="Good Friday"&&x.d=="2028-04-14"),h.some(x=>/Eid al-Fitr/.test(x.n))]})()')==[True,True,True])
  # ---------- the calendar on Dues ----------
  E('S.rems=[];S.pdays=S.pdays||[];S.pdays.push({id:"pd1",person:"Test Friend",kind:"birthday",md:"11-30",year:1990,remind:7});save();dmon="2026-11";tab="dates";render()');pg.wait_for_timeout(400)
  t=pg.inner_text('#app');ok('the Dues calendar shows the Tamil month span and year',"Aippasi 15 – Karthigai 14" in t and "Parabhava year" in t,t[:300])
  ok('each day has its Tamil date; Karthigai 1 is marked',E('document.querySelector(\'.tcd[data-id="2026-11-17"] small\').textContent')=="Kart 1" and E('document.querySelector(\'.tcd[data-id="2026-11-18"] small\').textContent')=="2")
  ok('Deepavali in red (a Tamil Nadu holiday), the birthday has a dot',E('document.querySelector(\'.tcd[data-id="2026-11-08"]\').classList.contains("hol")') and E('!!document.querySelector(\'.tcd[data-id="2026-11-30"] .tdots .b\')'))
  ok('the full moon is marked',"○" in E('document.querySelector(\'.tcd[data-id="2026-11-24"] small\').textContent'))
  ok('five tabs: Dues, Reminders, Notes, Subscriptions, Documents',E('[...document.querySelectorAll(".seg5 [data-act=dview]")].map(b=>b.dataset.id).join(",")')=="dues,rem,notes,subs,docs")
  pg.click('.tcd[data-id="2026-11-24"]');pg.wait_for_timeout(300);t=pg.inner_text('#over')
  ok('tap a day: Tamil date, festival, tithi, star and Rahu kalam',"Karthigai 8" in t and "Karthigai Deepam" in t and "Rahu kalam" in t and "Pournami" in t and "Times for Doha" in t,t[:500])
  pg.click('#over .x')
  # ---------- reminders and appointments ----------
  E('ACT.rmNew("appt|2026-12-02")');pg.wait_for_timeout(200)
  pg.fill('#rm_t','Dental check-up');pg.fill('#rm_tm','16:30');pg.fill('#rm_pl','Test Clinic');pg.fill('#rm_w','Dr. Test')
  pg.click('#over [data-act="rmSave"]');pg.wait_for_timeout(200)
  r=E('S.rems.find(x=>x.title=="Dental check-up")')
  ok('an appointment is saved with its place, time and two reminders',r and r['kind']=="appt" and r['time']=="16:30" and r['place']=="Test Clinic" and r['before']==[1440,60] and r['date']=="2026-12-02",r)
  E('ACT.rmNew("rem|2026-11-29")');pg.wait_for_timeout(200);pg.fill('#rm_t','Temple visit');pg.select_option('#rm_rp','f:pradosham');pg.click('#over [data-act="rmSave"]');pg.wait_for_timeout(200)
  occ=E('rmOcc(S.rems.find(x=>x.title=="Temple visit"),"2027-01-01","2027-03-31")')
  ok('“Every Pradosham” falls on the Pradosham days',occ==["2027-01-05","2027-01-20","2027-02-03","2027-02-18","2027-03-05","2027-03-20"],occ)
  E('ACT.rmNew("rem|2026-11-29")');pg.wait_for_timeout(200);pg.fill('#rm_t','Star birthday');pg.select_option('#rm_rp','ts');pg.wait_for_timeout(150)
  ok('by Tamil month and star: month and star picked from the date',E('[v("rm_mo"),v("rm_nk")]')==["7","7"])
  pg.click('#over [data-act="rmSave"]');pg.wait_for_timeout(200)
  sd=E('rmOcc(S.rems.find(x=>x.title=="Star birthday"),"2027-01-01","2028-12-31")');ok('…and repeats every year in Karthigai on Poosam',len(sd)==2 and all(E('d=>TC.tamil(d).m',d)==7 and E('d=>TC.dayOf(d).n("sr")',d) in (6,7) for d in sd),sd)
  E('ACT.rmNew("rem|2026-11-29")');pg.wait_for_timeout(200);pg.fill('#rm_t','Pay school fee');pg.fill('#rm_tm','09:00');pg.select_option('#rm_rp','m');pg.check('#rm_me');pg.click('#over [data-act="rmSave"]');pg.wait_for_timeout(200)
  ok('“only on this phone” keeps this phone’s id',E('S.rems.find(x=>x.title=="Pay school fee").dev')==E('S.cfg.dev') and E('!!S.cfg.dev'))
  ok('monthly on the same date',E('rmOcc(S.rems.find(x=>x.title=="Pay school fee"),"2027-01-01","2027-03-31")')==["2027-01-29","2027-02-28","2027-03-29"])
  # the Reminders tab
  E('ACT.dview("rem")');pg.wait_for_timeout(300);t=pg.inner_text('#app')
  ok('the Reminders tab: today, next 30 days, your reminders',"Today · "+E('tcTd(today())') in t and "Next 30 days" in t and "Dental check-up" in t and "Every Pradosham" in t and "Qatar National Day" in t,t[:600])
  E('ACT.dview("dues")');pg.wait_for_timeout(200);ok('back to Dues',"Due dates" in pg.inner_text('#app'))
  # ---------- alerts ----------
  E('window.__calls=[];nativeNotify()');pg.wait_for_timeout(800)
  N=[n for cl in E('window.__calls.filter(c=>c[0]=="LocalNotifications"&&c[1]=="schedule").map(c=>c[2].notifications)') for n in cl]
  R_=[n for n in N if 20000<=n['id']<21000];C_=[n for n in N if 21000<=n['id']<22000]
  ok('reminders are scheduled on time with Done and Snooze',any('Dental check-up' in n['title'] and n.get('actionTypeId')=="REM" and n['extra']['rem'] for n in R_) and any('Temple visit' in n['title'] for n in R_),[n['title'] for n in R_][:6])
  dent=[n for n in R_ if 'Dental' in n['title']];ok('…a day before and an hour before',len(dent)==2 and any('tomorrow' in n['title'] for n in dent) and any('1 hour' in n['title'] for n in dent),[n['title'] for n in dent])
  ok('festival and holiday mornings (Qatar National Day at 7 AM)',any('Qatar National Day' in n['title'] and n['extra'].get('cal')=="2026-12-18" for n in C_),[n['title'] for n in C_][:6])
  ok('every alert goes to the pop-up channel',all(n.get('channelId')=="pd_alerts" for n in R_+C_))
  B_=[n for n in N if 22000<=n['id']<23000];ok('birthdays: a morning alert on the day',any('Test Friend’s birthday' in n['title'] and '36 years old' in n['body'] for n in B_),[n['title'] for n in B_])
  E('S.rems.find(x=>x.title=="Pay school fee").dev="other-phone";window.__calls=[];nativeNotify()');pg.wait_for_timeout(800)
  N2=[n for cl in E('window.__calls.filter(c=>c[0]=="LocalNotifications"&&c[1]=="schedule").map(c=>c[2].notifications)') for n in cl];ok('a reminder kept to another phone isn’t scheduled here',not any('Pay school fee' in n['title'] for n in N2))
  ok('the action buttons are registered',E('window.__calls.some(c=>c[1]=="registerActionTypes"&&JSON.stringify(c[2]).includes("remSnooze"))') or E('tcActs'))
  # Done and Snooze from the notification
  rid=E('S.rems.find(x=>x.title=="Dental check-up").id')
  E('id=>window.__lnTap({actionId:"remSnooze",notification:{title:"📅 Dental check-up",body:"Test Clinic",extra:{rem:id,occ:"2026-12-02"}}})',rid);pg.wait_for_timeout(200)
  ok('Snooze: 10 minutes later',E('(S.cfg.snz||[]).some(z=>z.occ=="2026-12-02"&&z.at>Date.now()+8*6e4)'))
  E('id=>window.__lnTap({actionId:"remDone",notification:{extra:{rem:id,occ:"2026-12-02"}}})',rid);pg.wait_for_timeout(200)
  ok('Done: marked done, snooze cleared',E('id=>S.rems.find(x=>x.id==id).st',rid)=="done" and not E('(S.cfg.snz||[]).some(z=>z.occ=="2026-12-02")'))
  tp=E('S.rems.find(x=>x.title=="Temple visit").id');occ1=E('id=>rmNext(S.rems.find(x=>x.id==id))',tp)
  E('id=>window.__lnTap({actionId:"remDone",notification:{extra:{rem:id,occ:rmNext(S.rems.find(x=>x.id==id))}}})',tp);pg.wait_for_timeout(200)
  ok('a repeating one: only that day is done, the next one comes',E('id=>S.rems.find(x=>x.id==id).doneOn',tp)==[occ1] and E('id=>rmNext(S.rems.find(x=>x.id==id))',tp)>occ1)
  E('id=>window.__lnTap({actionId:"tap",notification:{extra:{rem:id}}})',rid);pg.wait_for_timeout(700);ok('tapping the alert opens it',"Edit appointment" in pg.inner_text('#over'))
  pg.click('#over [data-act="rmFollow"]');pg.wait_for_timeout(200);ok('next visit: a new appointment with the same details',E('v("rm_t")')=="Dental check-up" and E('v("rm_pl")')=="Test Clinic" and E('!document.querySelector(\'#over [data-act="rmSave"]\').dataset.id'))
  pg.click('#over .x')
  # ---------- import ----------
  L=E('tcFromList("Name, Date, Kind\\nAmma, 12-03-1965, birthday\\nOur wedding day, 05/06/2015, anniversary\\nHouse warming; 21-08; yearly\\nTest Friend, 30-11-1990, birthday\\nbad line")')
  ok('a list: birthdays, anniversaries and yearly days, with or without the year',[(x['person'],x['kind'],x['md'],x['year']) for x in L]==[("Amma","birthday","03-12",1965),("Our wedding day","anniv","06-05",2015),("House warming","other","08-21",0),("Test Friend","birthday","11-30",1990)],L)
  E('tcPreview(tcFromList("Amma, 12-03-1965, birthday\\nTest Friend, 30-11-1990, birthday"),"From your list")');pg.wait_for_timeout(200)
  ok('the preview ticks the new ones and leaves the ones already there',E('[...document.querySelectorAll("#over [data-tci]")].map(x=>x.checked)')==[True,False] and "already in the app" in pg.inner_text('#over'))
  pg.click('#over [data-act="tcImpAdd"]');pg.wait_for_timeout(200);ok('…and adds them',E('S.pdays.filter(p=>p.person=="Amma"&&p.md=="03-12"&&p.year==1965).length')==1 and E('S.pdays.filter(p=>p.person=="Test Friend").length')==1)
  ics="BEGIN:VCALENDAR\\r\\nVERSION:2.0\\r\\nBEGIN:VEVENT\\r\\nSUMMARY:Ravi's birthday\\r\\nDTSTART;VALUE=DATE:19880704\\r\\nRRULE:FREQ=YEARLY\\r\\nEND:VEVENT\\r\\nBEGIN:VEVENT\\r\\nSUMMARY:Visa renewal at the\\r\\n  office\\r\\nDTSTART:20991215T060000Z\\r\\nDTEND:20991215T070000Z\\r\\nLOCATION:Test Centre\\r\\nEND:VEVENT\\r\\nBEGIN:VEVENT\\r\\nSUMMARY:Old event\\r\\nDTSTART;VALUE=DATE:20200101\\r\\nEND:VEVENT\\r\\nBEGIN:VEVENT\\r\\nSUMMARY:Gym\\r\\nDTSTART;VALUE=DATE:20260105\\r\\nRRULE:FREQ=WEEKLY\\r\\nEND:VEVENT\\r\\nEND:VCALENDAR"
  I=E('t=>tcFromIcs(t)',ics.replace('\\r\\n','\r\n'))
  ok('a calendar file: yearly birthday, timed appointment (UTC → phone time), weekly reminder; old one-off skipped',len(I)==3 and I[0]['k']=="day" and I[0]['person']=="Ravi" and I[0]['md']=="07-04" and I[0]['year']==1988 and I[1]['k']=="appt" and I[1]['title']=="Visa renewal at the office" and I[1]['place']=="Test Centre" and I[1]['date']=="2099-12-15" and I[2]['rep']=="w" and I[2]['date']>=E('today()'),I)
  E('window.__n.contacts=[{name:"Test Cousin",date:"1995-02-10",type:3},{name:"Test Couple",date:"--06-15",type:1},{name:"No Date",date:"",type:3},{name:"Test Uncle",date:"19700920",type:0,label:"Retirement"}]')
  E('ACT.tcImpContacts()');pg.wait_for_timeout(300);t=pg.inner_text('#over')
  ok('contacts: birthdays, anniversaries and custom dates',"Found 3" in t and "Test Cousin" in t and "Wedding anniversary · 15 June" in t and "Test Uncle" in t,t[:400])
  E('window.__n.noContacts=1;ACT.tcImpContacts()');pg.wait_for_timeout(300);ok('no permission: says what to allow',"Allow Contacts" in pg.inner_text('body'))
  # ---------- the calendar file export, settings, Home ----------
  x=E('ics()');ok('the calendar file has reminders, appointments and birthdays',"SUMMARY:⏰ Pay school fee" in x and "RRULE:FREQ=MONTHLY" in x and "Test Friend" in x and "RRULE:FREQ=YEARLY" in x,x[-600:])
  ok('reminders sync and back up like the rest',E('COLLS.includes("rems")') and E('"rems" in bkObj()') and E('CLPARTS.includes("rems")'))
  E('tcSet()');pg.wait_for_timeout(200);pg.uncheck('#tc_qa');pg.select_option('#tc_place','chennai');pg.click('#over [data-act="tcSetSave"]');pg.wait_for_timeout(200)
  ok('settings: Qatar holidays off, times for Chennai',not any(e['n']=="Qatar National Day" for e in E('tcEvents("2026-12-18","2026-12-18")')) and E('TC.panch("2026-11-29",tcc().place).place')=="Chennai")
  E('tab="home";render()');pg.wait_for_timeout(300);t=pg.inner_text('#app');ok('Home shows the Tamil date',E('tcTd(today())') in t,t[:200])
  E('S.rems.push({id:"rt",kind:"rem",title:"Call the bank",date:today(),time:"11:00",before:[0],ct:1,ut:1});tab="home";render()');pg.wait_for_timeout(300);ok('…and today’s reminders',"Call the bank" in pg.inner_text('#app'))
  c.close()
finally:
  h.done()
