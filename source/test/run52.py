"""Version 42: one payment shows once in Payment review; notes and checklists; notes in the calendar, search, Home and
the widgets; the calendar widget's data; the tools; the sync race (all made-up data)."""
import json,sys,time
sys.path.insert(0,'test')
from h import H
h=H();ok=h.ok
try:
  c,pg=h.page(native=True);E=pg.evaluate
  E('S.acc.push({id:"qb",name:"Test QNB",type:"bank",cur:"QAR",open:1000,l4:"0005"},{id:"qc",name:"Test Card",type:"card",cur:"QAR",open:0,l4:"0808",lim:3000});save()')
  # ---------- Payment review: a payment told by three messages is one row ----------
  E('''(()=>{const now=Date.now();S.tx.push({id:"pt1",kind:"out",acc:"qc",amt:30,cur:"QAR",date:today(),payee:"Test Barber",cat:"Personal care",ct:now,ut:now});
    S.cfg.payLog=[{id:"com.test.wallet:aa1",t:now-60000,act:"add",via:"app",amt:30,cur:"QAR",kind:"out",payee:"Test Barber",from:"Test Wallet",date:today(),tx:"pt1"},
      {id:"com.test.bank:bb2",t:now-50000,act:"same",via:"auto",amt:30,cur:"QAR",kind:"out",payee:"TEST BARBER DOHA",from:"Test Bank App",date:today(),tx:"",also:"Test Wallet",p:{amt:30,cur:"QAR",kind:"out",payee:"TEST BARBER DOHA",date:today()}},
      {id:"m:cc3",t:now-40000,act:"same",via:"auto",amt:30,cur:"QAR",kind:"out",payee:"Test Barber",from:"alerts@testbank.example",date:today(),tx:"pt1",p:{amt:30,cur:"QAR",kind:"out",payee:"Test Barber",date:today()}},
      {id:"com.test.bank:dd4",t:now-30000,act:"add",via:"app",amt:5,cur:"QAR",kind:"out",payee:"Test Tea Shop",from:"Test Bank App",date:today(),tx:""},
      {id:"com.test.wallet:ee5",t:now-20000,act:"same",via:"auto",amt:5,cur:"QAR",kind:"out",payee:"TEST TEA SHOP",from:"Test Wallet",date:today(),tx:"",p:{amt:5,cur:"QAR",kind:"out",payee:"TEST TEA SHOP",date:today()}},
      {id:"com.test.other:ff6",t:now-10000,act:"same",via:"auto",amt:77,cur:"QAR",kind:"out",payee:"Test Elsewhere",from:"Test Other",date:today(),tx:"",p:{amt:77,cur:"QAR",kind:"out",payee:"Test Elsewhere",date:today()}}];
    S.cfg.qAlias={"com.test.bank:bb2":"com.test.wallet:aa1"};save()})()''')
  E('prList("ok")');pg.wait_for_timeout(300)
  rows=pg.locator('#over .prrow').count();t=pg.inner_text('#over')
  ok('a payment told by three messages is one row; the tea is one row; an unmatched one stays',rows==3,[rows,t[:600]])
  ok('the row says who else told it',"Also told by alerts@testbank.example, Test Bank App" in t or "Also told by Test Bank App, alerts@testbank.example" in t,t[:600].replace(chr(10),' | '))
  ok('…and the tea row names the wallet',"Also told by Test Wallet" in t)
  ok('no separate "Already saved" rows for the folded ones',t.count("Already saved")==1,t.count("Already saved"))
  pg.locator('#over .pralso:has([data-id="m:cc3"]) summary').click();pg.click('#over .pralso [data-act="revSameAdd"][data-id="m:cc3"]');pg.wait_for_timeout(300)
  ok('"Not the same payment?" still lets you add one',pg.locator('#f_amt').count()==1 and pg.input_value('#f_amt')=='30')
  E('sheet("")')
  ok('the payment log itself is unchanged by showing it',E('S.cfg.payLog.length')==6)
  # ---------- notes ----------
  E('ACT.gNotes()');pg.wait_for_timeout(200)
  ok('Notes is a view on the Dues tab',E('tab')=="dates" and 'Notes' in pg.inner_text('#app') and pg.locator('.seg5 button').count()==5)
  pg.click('[data-act="ntNew"][data-id="list"]');pg.wait_for_timeout(200)
  pg.fill('#nt_t','Test shopping');pg.fill('#nt_items [data-ntt="0"]','Test milk')
  pg.click('[data-act="ntItAdd"]');pg.wait_for_timeout(100);pg.fill('#nt_items [data-ntt="1"]','Test bread')
  ok('adding a list item keeps what was typed',pg.input_value('#nt_t')=='Test shopping' and pg.input_value('#nt_items [data-ntt="0"]')=='Test milk')
  pg.click('[data-act="ntCol"][data-id="g"]');pg.check('#nt_pin');pg.fill('#nt_d',E('today()'))
  pg.click('[data-act="ntSave"]');pg.wait_for_timeout(300)
  n=E('S.memos[0]');ok('the checklist is saved with colour, pin and day',n and n['title']=='Test shopping' and len(n['items'])==2 and n['col']=='g' and n['pin']==1 and n['date']==E('today()'),n)
  ok('it shows as a card',pg.locator('.ntc').count()==1 and 'Test milk' in pg.inner_text('.ntc'))
  pg.click('.ntc');pg.wait_for_timeout(200);pg.check('#nt_items [data-nti="0"]');pg.wait_for_timeout(200)
  ok('ticking an item on a saved note keeps it at once',E('S.memos[0].items[0].d')==1)
  E('sheet("")')
  E('ACT.ntNew("");');pg.fill('#nt_x','Test idea line one\nTest second line');pg.click('[data-act="ntSave"]');pg.wait_for_timeout(200)
  ok('a note without a title uses its first line',E('ntTitle(S.memos.find(n=>!n.title))')=='Test idea line one')
  E('ACT.ntNew("")');pg.click('[data-act="ntSave"]');pg.wait_for_timeout(200);ok('an empty note is not kept',E('S.memos.length')==2)
  # calendar, day, search, home
  ev=E('tcEvents(today(),today()).filter(e=>e.k=="note").map(e=>e.n)');ok('a note with a day is on the calendar',ev==['Test shopping'],ev)
  E('tab="dates";ACT.dview("dues")');pg.wait_for_timeout(200);ok('the month shows a note dot',pg.locator('.tcal .tdots i.n').count()==1)
  E('tcDay(today())');pg.wait_for_timeout(200)
  ok('the day lists the note and opens it',pg.locator('#over .tcr.k-note[data-act="ntOpen"]').count()==1 and pg.locator('#over [data-act="ntNew"]').count()==1)
  pg.click('#over .tcr.k-note');pg.wait_for_timeout(200);ok('…tapping it opens the note',pg.input_value('#nt_t')=='Test shopping')
  E('sheet("");searchAll("bread")');pg.wait_for_timeout(200);ok('search finds a note by a list item','Test shopping' in pg.inner_text('#over'))
  E('sheet("");tab="home";render()');pg.wait_for_timeout(200)
  ok('Home shows the pinned note and the second row of shortcuts',pg.locator('.nthome .ntrow').count()==1 and pg.locator('.v51q button').count()==5 and pg.locator('.qa button').count()>=5)
  ok('the widget plan has the note for today',any('Test shopping' in x['x'] for x in E('wItems(today())')))
  # archive and delete
  nid=E('S.memos[0].id');E('ACT.ntOpen(S.memos[0].id)');pg.click('[data-act="ntArch"]');pg.wait_for_timeout(200)
  ok('archiving takes it off Home and the calendar',E('(n=>n.arch==1&&n.pin==0)(S.memos.find(x=>x.id=="'+nid+'"))') and E('tcEvents(today(),today()).filter(e=>e.k=="note").length')==0)
  E('ACT.ntOpen("'+nid+'")');pg.click('[data-act="ntDel"]');pg.wait_for_timeout(200)
  ok('deleting goes to the bin and syncs as a delete',E('!S.memos.some(x=>x.id=="'+nid+'")&&S.del.some(d=>d.id=="'+nid+'")&&S.bin.some(b=>b.c=="memos")'))
  ok('notes are a synced collection',E('COLLS.includes("memos")&&CLPARTS.includes("memos")'))
  # ---------- widgets ----------
  E('ACT.ntNew("");');pg.fill('#nt_t','Test pinned');pg.check('#nt_pin');pg.click('[data-act="ntSave"]');pg.wait_for_timeout(200)
  E('S.rems=[{id:"w2",kind:"rem",title:"Test call",date:plus(2),time:"09:00",before:[0],ct:1,ut:1}];save()')
  E('window.__calls=[];nativeWidget()');pg.wait_for_timeout(300)
  w=E('__calls.filter(c=>c[1]=="setWidget").pop()[2]');P=json.loads(w['plan']);d=P['days'][E('today()')]
  ok('the main widget gets a coming-up list with day labels',any('Test call' in u['x'] for u in d['up']) and d['up'][0]['w']!='',d.get('up'))
  C=json.loads(w['cal']);ok('the calendar widget gets the weekday heads, months and today’s line',len(C['wk'])==7 and E('today()') in C['ft'] and C['ft'][E('today()')]['a']!='',list(C.keys()))
  k=E('plus(2)');ok('…with a reminder dot on the right day',k in C['d'] and 'r' in C['d'][k][1],C['d'].get(k))
  N=json.loads(w['notes']);ok('the notes widget gets the pinned note',N['list'] and N['list'][0]['x']=='Test pinned' and N['title'].startswith('📌'),N)
  t0=time.time();E('nativeWidget()');ok('the widgets are worked out quickly the second time',time.time()-t0<1.5)
  # widget taps
  E('window.__n.launch=JSON.stringify({add:"note:new"});nativeLaunch()');pg.wait_for_timeout(400);ok('“+ Note” on the widget opens a new note',pg.locator('#nt_t').count()==1)
  E('sheet("");window.__n.launch=JSON.stringify({add:"day:"+plus(2)});nativeLaunch()');pg.wait_for_timeout(400);ok('a day on the calendar widget opens that day','Test call' in pg.inner_text('#over'))
  E('sheet("");window.__n.launch=JSON.stringify({add:"note:"+S.memos.find(n=>n.title=="Test pinned").id});nativeLaunch()');pg.wait_for_timeout(400);ok('a note on the notes widget opens it',pg.locator('#nt_t').count()==1 and pg.input_value('#nt_t')=='Test pinned')
  E('sheet("")')
  # ---------- tools ----------
  E('S.cfg.rate=26.1;toolOpen("fx")');pg.fill('#t_a','1000');pg.wait_for_timeout(100);ok('1000 QAR at ₹26.1 is ₹26,100','26,100' in pg.inner_text('#tool_out'),pg.inner_text('#tool_out'))
  pg.fill('#t_r','26.5');pg.wait_for_timeout(100);pg.click('[data-act="toolRate"]');ok('the rate can be used in the app',E('S.cfg.rate')==26.5)
  E('toolOpen("emi")');pg.fill('#t_p','100000');pg.fill('#t_i','12');pg.fill('#t_n','12');pg.wait_for_timeout(100)
  ok('EMI of ₹1,00,000 at 12% for 12 months is ₹8,885','8,885' in pg.inner_text('#tool_out'),pg.inner_text('#tool_out'))
  pg.fill('#t_x','2000');pg.wait_for_timeout(100);ok('paying extra shows how much sooner','sooner' in pg.inner_text('#tool_out'))
  E('toolOpen("grat")');pg.fill('#t_b','6000');pg.fill('#t_s','2020-01-01');pg.fill('#t_e','2024-12-31');pg.wait_for_timeout(100)
  g=pg.inner_text('#tool_out');ok('gratuity: 5 years on QAR 6,000 basic is about QAR 21,000 (6000/30 × 21 × 5)','21,0' in g and '5 years' in g,g)
  pg.fill('#t_s','2024-06-01');pg.wait_for_timeout(100);ok('…and under a year is not due yet','Not due yet' in pg.inner_text('#tool_out'))
  E('toolOpen("fd")');pg.fill('#t_a','100000');pg.fill('#t_i','8');pg.fill('#t_n','12');pg.wait_for_timeout(100)
  ok('FD ₹1,00,000 at 8% for a year, quarterly, is ₹1,08,243','1,08,243' in pg.inner_text('#tool_out'),pg.inner_text('#tool_out'))
  pg.select_option('#t_k','rd');pg.fill('#t_a','1000');pg.wait_for_timeout(100);ok('RD ₹1,000 a month for 12 months at 8% gives about ₹12,5xx','12,5' in pg.inner_text('#tool_out'),pg.inner_text('#tool_out'))
  E('toolOpen("split")');pg.fill('#t_a','100');pg.fill('#t_n','3');pg.select_option('#t_r','5');pg.wait_for_timeout(100)
  ok('a 100 bill for 3 rounded up to 5 is 35 each','35 each' in pg.inner_text('#tool_out'),pg.inner_text('#tool_out'))
  pg.click('[data-act="toolSplitAdd"]');pg.wait_for_timeout(200);ok('my share opens as an expense',pg.input_value('#f_amt')=='35')
  E('toolOpen("land")');pg.fill('#t_a','1');pg.wait_for_timeout(100);ok('1 cent is 435.6 sq ft','435.6 sq ft' in pg.inner_text('#tool_out'))
  E('toolOpen("date")');pg.fill('#t_1','2026-01-01');pg.fill('#t_2','2026-12-31');pg.wait_for_timeout(100);ok('days between two dates','364 days' in pg.inner_text('#tool_out'),pg.inner_text('#tool_out'))
  E('toolOpen("gold")');pg.fill('#t_w','1');pg.select_option('#t_u','8');pg.fill('#t_r','500');pg.wait_for_timeout(100);ok('one pavan at 500 a gram is 4,000','4,000' in pg.inner_text('#tool_out'),pg.inner_text('#tool_out'))
  E('toolOpen("goal")');pg.fill('#t_g','12000');pg.fill('#t_s','0');pg.fill('#t_m','1000');pg.wait_for_timeout(100);ok('saving 1,000 a month reaches 12,000 in a year','1 year' in pg.inner_text('#tool_out'),pg.inner_text('#tool_out'))
  E('toolOpen("clock")');pg.wait_for_timeout(100);t=pg.inner_text('#tool_out');ok('the world clock shows Doha and India (+2:30)','Doha' in t and 'India' in t and '+2:30 h' in t,t)
  E('sheet("");tab="home";render()');pg.click('.qa [data-act="tools"]');pg.wait_for_timeout(200);ok('Tools opens from Home',pg.locator('#over .tool').count()>=10)
  E('sheet("")')
  # ---------- the share button falls back to copying outside the phone ----------
  c.close()
finally:
  h.done()
