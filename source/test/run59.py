"""Version 51: only real payments wait for review; unrelated messages go to "Not payments";
a payment or transfer can go into a savings scheme, deposit or goal (all made-up data)."""
import json,sys
sys.path.insert(0,'test')
from h import H
h=H();ok=h.ok
try:
  c,pg=h.page(native=True);E=pg.evaluate
  C=json.load(open('test/pay_cases.json'))
  r=E('C=>C.filter(([k,t])=>(v51why(t)=="")!=(k=="pay")).map(([k,t])=>[k,v51why(t),t])',C)
  ok('payments are kept, offers, reminders, codes, failures and notices are not (%d made-up cases)'%len(C),r==[],r)
  # ---------- the review list ----------
  E('''S.cfg.smsq=[
    {id:"t1",from:"SMS · TESTBANK",body:"INR 2000.00 was debited from your A/c no. XX1234. UPI/P2A/123456789012/INDIA POST TEST",p:parseSms("INR 2000.00 was debited from your A/c no. XX1234. UPI/P2A/123456789012/INDIA POST TEST"),src:"s"},
    {id:"t2",from:"SMS · TESTBANK",body:"Get cashback up to Rs 500 on your next UPI payment. T&C apply",p:{kind:"out",amt:500,cur:"INR"},src:"s"},
    {id:"t3",from:"Email · bills@testbank.example",body:"Your credit card bill of INR 12,500.00 is due on 15-12-2026",p:{kind:"out",amt:12500,cur:"INR"},src:"m"},
    {id:"t4",from:"SMS · TESTBANK",body:"QAR 50.00 purchase at TESTSHOP on card ending 1234",p:parseSms("QAR 50.00 purchase at TESTSHOP on card ending 1234"),src:"s"}];
    S.cfg.v51not=[];dedupeQ();save()''')
  q=E('S.cfg.smsq.map(m=>m.id)');n=E('S.cfg.v51not.map(m=>[m.id,m.why])')
  ok('the offer and the bill reminder leave the review list',sorted(q)==['t1','t4'] and sorted(x[0] for x in n)==['t2','t3'],(q,n))
  E('ACT.v51Not()');pg.wait_for_selector('#over .v51nrow')
  ok('“Not payments” lists them with the reason',pg.locator('#over .v51nrow').count()==2 and 'Offer or advert' in pg.inner_text('#over'))
  pg.click('#over [data-act="v51Back"][data-id="t3"]');pg.wait_for_timeout(100)
  ok('“add back” returns one to the review list and it stays',E('dedupeQ();S.cfg.smsq.some(m=>m.id=="t3")'))
  pg.click('#over [data-act="v51Blk"][data-id="t2"]');pg.wait_for_timeout(100)
  ok('a sender can be blocked',E('S.cfg.v51blk')==['testbank'] and E('v51why("INR 10 debited from A/c XX1234","SMS · TESTBANK")')=="Sender you blocked")
  E('S.cfg.v51blk=[];S.cfg.smsq=S.cfg.smsq.filter(m=>m.id!="t3");save()')
  # ---------- into a savings scheme from the review card ----------
  E('''S.sacc=[{id:"sa1",type:"rd",name:"Test RD",open:"2024-01-01",dep:[]}];S.goals=S.goals||[];
    S.cfg.smsq=[{id:"t1",from:"SMS · TESTBANK",body:"INR 2000.00 was debited from your A/c no. XX1234. UPI/P2A/123456789012/INDIA POST TEST",p:parseSms("INR 2000.00 was debited from your A/c no. XX1234. UPI/P2A/123456789012/INDIA POST TEST"),src:"s"}];save();rvOpen()''')
  pg.wait_for_selector('#over #rvcard')
  ok('the card offers the savings choice and picks it for a post office payment',E('!!document.querySelector("#rv_sv")&&document.querySelector("#rv_sv").checked&&document.querySelector("#rv_sv_to").value=="sch:sa1"'))
  inr=E('S.acc.find(a=>a.cur=="INR").id');pg.select_option('#rv_acc',inr);pg.click('#over [data-act="rvOk"]');pg.wait_for_timeout(200)
  r=E('[S.sacc[0].dep.length,(S.tx.find(x=>x.link&&x.link.t=="sch"&&x.link.id=="sa1")||{}).kind,S.cfg.smsq.length]')
  ok('approving adds a deposit to the scheme, not spending',r==[1,'save',0],r)
  ok('the payee is remembered for next time',E('Object.values(S.cfg.v51sch||{})').count('sch:sa1')==1)
  # ---------- an entry already saved as spending ----------
  E('''S.goals=[...(S.goals||[]),{id:"g9",name:"Test goal",cur:"INR",target:50000,saved:0}];
    window.__t=addTx(stamp({kind:"out",acc:S.acc.find(a=>a.cur=="INR").id,amt:750,cur:"INR",cat:"Money sent",payee:"TESTNAME",date:today()}));save();sheet("");tForm(__t.id)''')
  pg.wait_for_selector('#over [data-act="v51ToSav"]');pg.click('#over [data-act="v51ToSav"]');pg.wait_for_selector('#f_svt')
  pg.select_option('#f_svt','goal:g9');pg.click('#over [data-act="v51ToSavDo"]');pg.wait_for_timeout(200)
  r=E('[!!S.tx.find(x=>x.id==__t.id),S.goals.find(g=>g.id=="g9").saved,(S.tx.find(x=>x.link&&x.link.t=="goal"&&x.link.id=="g9")||{}).amt]')
  ok('“Move into savings” turns the spending into a goal saving',r==[False,750,750],r)
  ok('a payee that only looks like a scheme word is not pre-ticked',E('v51guess({payee:"CHITRA TEST"},"Rs 500 debited to CHITRA TEST")')=="")
  E('S.cfg.smsq=[{id:"y1",from:"SMS · TESTBANK2",body:"INR 10 debited from A/c XX1234",p:{kind:"out",amt:10,cur:"INR"},yes:1},{id:"y2",from:"SMS · TESTBANK2",body:"INR 20 debited from A/c XX1234",p:{kind:"out",amt:20,cur:"INR"}}];S.cfg.v51not=[{id:"z1",from:"SMS · TESTBANK2",body:"Offer",why:"Offer or advert"}];ACT.v51Blk("z1")')
  ok('blocking keeps the one you tapped Add for and moves the rest to Not payments',E('S.cfg.smsq.map(m=>m.id)')==['y1'] and E('S.cfg.v51not.some(x=>x.id=="y2")'))
  c.close()
finally:
  h.done()
