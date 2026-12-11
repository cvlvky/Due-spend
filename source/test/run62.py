"""Version 54: morning note, Money ahead widget, loan order, split a payment, bills from messages, report to share (made-up data)."""
import sys
sys.path.insert(0,'test')
from h import H
h=H();ok=h.ok
try:
  c,pg=h.page(native=True);E=pg.evaluate
  # ---------- morning note ----------
  E('window.__calls.length=0;mnSchedule()');pg.wait_for_timeout(300)
  N=[n for c in E('window.__calls') if c[1]=='schedule' for n in c[2]['notifications'] if 9050<=n['id']<=9056]
  ok('morning notes are scheduled for the next week of mornings',len(N)>=6 and all('due today' in n['body'].lower() for n in N),N[:1])
  E('S.dates.push({id:"dmn",name:"Test rent",date:today(),amt:1234,cur:"QAR",type:"bill",paid:false});save()')
  t=E('mnText(today())');ok("today's note has safe to spend and what's due",'Safe to spend' in t and 'Due today: ' in t and 'Test rent' in t and '1,234' in t,t)
  t=E('mnText(addDays(today(),1))');ok("later notes don't repeat today's safe-to-spend",'Safe to spend' not in t,t)
  E('S.cfg.hide=true');t=E('mnText(today())');ok('hidden amounts stay hidden in the note','Test rent' in t and '1,234' not in t and 'Safe to spend' not in t,t)
  E('window.__calls.length=0;v54ahead()');pg.wait_for_timeout(200);w=[c[2] for c in E('window.__calls') if c[1]=='setAhead']
  ok('…and on the widget',len(w)==1 and w[0]['end']=='Hidden' and 'Lowest' not in w[0]['low'],w)
  E('S.cfg.hide=false;S.dates=S.dates.filter(d=>d.id!="dmn");save()')
  E('window.__calls.length=0');E('nativeNotify()');pg.wait_for_timeout(600)
  cl=E('window.__calls.map(c=>[c[1],(c[2]&&c[2].notifications||[]).map(n=>n.id)])')
  last=[i for i,c in enumerate(cl) if c[0]=='cancel' and any(x not in range(9050,9057) for x in c[1]) or c[0]=='cancel' and len(c[1])>7]
  sch=[i for i,c in enumerate(cl) if c[0]=='schedule' and 9050 in c[1]+[9051]]
  ok('the reminder refresh puts the morning notes back',any(c[0]=='schedule' and any(9050<=x<=9056 for x in c[1]) for c in cl),cl[-4:])
  E('S.cfg.mnOn=false;window.__calls.length=0;mnSchedule()');pg.wait_for_timeout(200)
  ok('turning it off cancels them',any(c[1]=='cancel' for c in E('window.__calls')) and not any(c[1]=='schedule' for c in E('window.__calls')))
  E('S.cfg.mnOn=true')
  # ---------- widget ----------
  E('window.__calls.length=0;v54ahead()');pg.wait_for_timeout(200)
  w=[c[2] for c in E('window.__calls') if c[1]=='setAhead']
  ok('the Money ahead widget gets the forecast',len(w)==1 and w[0]['end'] and 'Lowest' in w[0]['low'],w)
  # ---------- loans ----------
  E('''S.loans.push({id:"lnA",name:"Test car loan",emi:2000,rate:12,cur:"INR",total:36,paid:6,out:55000,next:addDays(today(),5)},{id:"lnB",name:"Test gold loan",emi:3000,rate:9,cur:"INR",total:24,paid:3,out:60000,next:addDays(today(),8)});save()''')
  P=E('(()=>{const p=v54loans(5000);return [p.order[0].l.name,p.fast.m<p.base.m,p.fast.int<p.base.int]})()')
  ok('the highest-interest loan comes first and extra payments save time and interest',P==['Test car loan',True,True],P)
  E('tab="invest";render()');pg.wait_for_timeout(200)
  ok('Wealth shows which loan to clear first','Which loan to clear first' in pg.inner_text('#app'))
  # ---------- split ----------
  E('''window.__sx=addTx(stamp({kind:"out",acc:S.acc.find(a=>a.cur=="QAR").id,amt:300,cur:"QAR",cat:"Food",payee:"TESTDINNER",date:today()}));save();ACT.v54SplitOpen(__sx.id)''')
  pg.wait_for_selector('#v54add');pg.fill('#v54add','Test Friend');pg.click('#over [data-act="v54AddWho"]');pg.fill('#v54add','Test Cousin');pg.click('#over [data-act="v54AddWho"]');pg.wait_for_timeout(100)
  ok('equal shares are suggested',E('$$("#v54sh .v54amt").map(i=>+i.value)')==[100,100])
  pg.click('#over [data-act="v54Split"]');pg.wait_for_timeout(200)
  r=E('[S.tx.find(x=>x.id==__sx.id).amt,S.lend.filter(l=>l.split==__sx.id).map(l=>[l.person,l.amt,l.dir])]')
  ok('my share stays spending and the others owe me theirs',r[0]==100 and sorted(r[1])==[['Test Cousin',100,'lent'],['Test Friend',100,'lent']],r)
  q=E('''(()=>{const t=S.tx.find(x=>x.id==__sx.id);S.cfg.smsq=[{id:"q1",from:"CBQ",body:"Your account debited QAR 300.00 at TESTDINNER",t:Date.now(),p:{kind:"out",amt:300,date:t.date,acc:t.acc,cur:"QAR",payee:"TESTDINNER"}},{id:"q2",from:"CBQ",body:"Your account debited QAR 77.00 at TESTOTHER",t:Date.now(),p:{kind:"out",amt:77,date:t.date,acc:t.acc,cur:"QAR",payee:"TESTOTHER"}}];const n300=S.tx.filter(x=>+x.amt==300).length;dedupeQ();return [(S.cfg.smsq||[]).map(m=>m.p.amt),S.tx.filter(x=>+x.amt==300).length-n300,(S.cfg.smsq||[]).some(m=>m.p.amt==77)||S.tx.some(x=>+x.amt==77)]})()''')
  ok('a later message with the full amount is seen as the same payment',300 not in q[0] and q[1]==0 and q[2],q)
  E('S.cfg.smsq=[];save()')
  # ---------- bills from messages ----------
  d=E('(()=>{const d=addDays(today(),10);return d.slice(8)+"-"+d.slice(5,7)+"-"+d.slice(0,4)})()')
  b=E('v54bill(%r,"SMS · TESTTEL")'%('Dear customer, your Ooredoo bill of QAR 250.00 is due on %s. Pay now.'%d))
  ok('a bill message gives the name, amount and due date',b and b['name']=='Ooredoo' and b['amt']==250 and b['cur']=='QAR' and b['date']==E('addDays(today(),10)'),b)
  B=lambda t:E('(v54bill(%r,"SMS · TESTCO")||{}).date||""'%t)
  y=E('today().slice(0,4)');ny=str(int(y)+1)
  ok('an amount after "due" is not read as a date',B('Amount due 45.50 QAR, pay by 20-12-2026')=='2026-12-20' and B('Amount due 10.05 QAR. Pay by 20-12-2026')=='2026-12-20')
  ok('ordinal, month-first and ISO dates are read',B('Your bill of QAR 99 is due on 21st Dec 2026')=='2026-12-21' and B('Bill of Rs 500 due Dec 21, 2026')=='2026-12-21' and B('Bill amount INR 500. Due date: 2026-12-21')=='2026-12-21')
  ok('a date without a year that has passed is next year',B('Your bill of QAR 99 is due on 02-01')==(y+'-01-02' if E('today()')<=y+'-01-22' else ny+'-01-02'))
  ok('no due date means no date',B('Your bill of QAR 99 is due soon')=='')
  ok('"Rs" inside a word is not an amount',E('v54bill("Your service is due in 24 hours","SMS · TESTCO")') is None)
  E('''S.cfg.v51not=[{id:"bu",from:"SMS · TESTUS",body:"Your bill of USD 40.00 is due on %s.",why:"Bill or reminder — nothing paid yet",t:Date.now()}];save()'''%d)
  ok('a bill in a currency the app does not keep is not offered',E('v54billsFound().length')==0)
  E('''S.cfg.v51not=[{id:"b1",from:"SMS · TESTTEL",body:%r,why:"Bill or reminder — nothing paid yet",t:Date.now()}];save();tab="home";render()'''%('Your Ooredoo bill of QAR 250.00 is due on %s.'%d))
  ok('Home offers to add the bill as a due',pg.locator('#app .v54billrev').count()==1)
  pg.click('#app .v54billrev');pg.wait_for_timeout(300)
  ok('it opens a due form already filled in',pg.input_value('#f_name')=='Ooredoo' and pg.input_value('#f_amt')=='250' and pg.input_value('#f_date')==E('addDays(today(),10)'))
  E('done();tab="home";render()');pg.wait_for_timeout(200)
  ok('cancelling the form keeps offering it',pg.locator('#app .v54billrev').count()==1)
  pg.click('#app .v54billrev');pg.wait_for_timeout(300);pg.click('#over [data-act="saveDate"]');pg.wait_for_timeout(300);E('done();tab="home";render()');pg.wait_for_timeout(200)
  ok('…and once saved it stops offering it',pg.locator('#app .v54billrev').count()==0 and E('S.dates.some(d=>d.name=="Ooredoo")'))
  # ---------- report and loan input ----------
  E('window.__pm=null;const _p=ACT.pdfMonth;ACT.pdfMonth=function(){window.__pm=mon};window.__keep=mon;ACT.v54Pdf("2026-10");ACT.pdfMonth=_p')
  ok('the report button makes that month\'s PDF and leaves the screen month alone',E('__pm')=='2026-10' and E('mon==__keep'))
  E('tab="invest";render()');pg.wait_for_timeout(200);pg.fill('#v54ex','0');pg.dispatch_event('#v54ex','change');E('render()');pg.wait_for_timeout(200)
  ok('the extra amount is kept, even 0',pg.input_value('#v54ex')=='0')
  # ---------- More ----------
  E('ACT.v49More()');pg.wait_for_selector('#over .v49more')
  ok('More has the morning note','Morning note' in pg.inner_text('#over'))
  c.close()
finally:
  h.done()
