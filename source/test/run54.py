"""Version 45: simpler entry form, category from the message, pop-up category hand-off, pop-up settings, who added what
(all made-up data)."""
import json,sys
sys.path.insert(0,'test')
from h import H
h=H();ok=h.ok
try:
  c,pg=h.page(native=True);E=pg.evaluate
  E('S.acc.push({id:"qb",name:"Test Bank",type:"bank",cur:"QAR",open:1000,l4:"0005"});save()')
  # ---------- the form ----------
  E('qForm("out")');pg.wait_for_timeout(200)
  ok('no Paid to / from and no Tags boxes',pg.locator('#over input#f_payee[type=hidden]').count()==1 and pg.locator('#over label[for=f_payee]').count()==0 and pg.locator('#over input#f_tags[type=hidden]').count()==1 and pg.locator('#over label[for=f_tags]').count()==0)
  ok('no Saved tab, Spent and Income stay',E('getComputedStyle(document.querySelector("#q_k [data-id=save]")).display')=="none" and pg.locator('#q_k [data-id=out]').is_visible() and pg.locator('#q_k [data-id=in]').is_visible())
  E('sheet("");S.tx.push({id:"s1",kind:"save",acc:"qb",amt:50,cur:"QAR",date:today(),cat:"Savings",ct:Date.now(),ut:Date.now()});S.tx.push({id:"p1",kind:"out",acc:"qb",amt:12,cur:"QAR",date:today(),cat:"Food",payee:"Test Shop",tags:["ev:t1"],ct:Date.now(),ut:Date.now()});save()')
  E('tForm(S.tx.find(x=>x.id=="s1"))');pg.wait_for_timeout(150);ok('an entry that already is Saved still shows its tab',pg.locator('#q_k [data-id=save]').is_visible())
  E('sheet("");tForm(S.tx.find(x=>x.id=="p1"))');pg.wait_for_timeout(150);pg.fill('#f_amt','13');pg.click('#over [data-act="saveTx"]');pg.wait_for_timeout(200)
  p=E('S.tx.find(x=>x.id=="p1")');ok('saving keeps the shop and tags it had',p['amt']==13 and p['payee']=='Test Shop' and p['tags']==['ev:t1'],p)
  # ---------- category from the message ----------
  E('S.fam=[{id:"f1",name:"Testa Kumar"}];S.tx.push({id:"m1",kind:"out",acc:"qb",amt:300,cur:"INR",date:today(),cat:"",payee:"TESTA",msg:{via:"SMS",from:"Test Bank",t:Date.now(),body:"INR 300 debited. Info: UPI/P2A/123456/TESTA"},ct:Date.now(),ut:Date.now()});save()')
  E('sheet("");tForm(S.tx.find(x=>x.id=="m1"))');pg.wait_for_timeout(150);ok('money sent to a family member is Family',pg.input_value('#f_cat')=='Family',pg.input_value('#f_cat'))
  g=E('[catGuess("AL MEERA DOHA"),catGuess("LULU EXCHANGE remittance"),catGuess("SNOONU QATAR"),catGuess("WOQOD station"),catGuess("KAHRAMAA")]')
  ok('shops, exchange houses, food, fuel and bills get a category',all(g),g)
  E('S.tx.push({id:"m2",kind:"out",acc:"qb",amt:200,cur:"INR",date:today(),cat:"",payee:"SOMEONE",msg:{via:"SMS",from:"Test Bank",t:Date.now(),body:"INR 200 debited. Info: UPI/P2A/654321/SOMEONE"},ct:Date.now(),ut:Date.now()});save()')
  E('sheet("");tForm(S.tx.find(x=>x.id=="m2"))');pg.wait_for_timeout(150);ok('money sent to someone else is Money sent',pg.input_value('#f_cat')=='Money sent',pg.input_value('#f_cat'))
  E('sheet("")')
  # ---------- the category picked on the pop-up ----------
  E('S.tx.push({id:"t1",kind:"out",acc:"qb",amt:9,cur:"QAR",date:today(),cat:"Other",ct:1,ut:1});S.cfg.payTx={"test.wallet:x1":"t1"};save()')
  E('payApply({id:"test.wallet:x1",act:"add",cat:"Food",t:Date.now()})');ok('a category picked on the pop-up goes on the entry',E('S.tx.find(x=>x.id=="t1").cat')=='Food')
  E('window.__calls=[];popCatsJ="";popCatsSync()');pc=E('(__calls.filter(c=>c[1]=="popCats").pop()||[])[2]')
  ok('the pop-up gets your top categories, shops and word rules',pc and 'Food' in pc['out'] and pc['payees'].get('test shop')=='Food' and len(pc['rules'])>10,pc and list(pc.keys()))
  # ---------- pop-up settings ----------
  E('popToneSheet()');pg.wait_for_timeout(300)
  ok('pop-up settings list what pops up, the tone and ringing on silent',pg.locator('#over [data-pp=k_pay]').count()==1 and pg.locator('#over [data-pp=k_rem]').count()==1 and pg.locator('#over #pp_tone').count()==1 and pg.locator('#over [data-pp=alarm]').count()==1)
  E('window.__calls=[]');pg.locator('#over [data-pp=k_fest]').uncheck();pg.select_option('#pp_tone','system');pg.wait_for_timeout(150)
  cs=E('__calls.filter(c=>c[1]=="popPrefs").map(c=>c[2])');ok('changes go to the phone',{'k_fest':False} in cs and {'tone':'system'} in cs,cs)
  E('sheet("")')
  # ---------- who added ----------
  E('S.tx.push({id:"w1",kind:"out",acc:"qb",amt:5,cur:"QAR",date:today(),cat:"Food",by:"partner@example.com",ct:Date.now()-5000,ut:Date.now()-5000},{id:"w2",kind:"out",acc:"qb",amt:6,cur:"QAR",date:today(),cat:"Food",by:"self@example.com",ct:Date.now()-4000,ut:Date.now()-4000});S.cfg.mnames={"partner@example.com":"Test Partner"};save()')
  E('tForm(S.tx.find(x=>x.id=="w1"))');pg.wait_for_timeout(150);ok('the entry says who added it',"by Test Partner" in pg.inner_text('#over'))
  E('sheet("");tab="spend";render()');pg.wait_for_timeout(200);ok('the list shows who added entries from others',"by Test Partner" in pg.inner_text('#app'))
  E('SY.members=["partner@example.com"];shareSheet()');pg.wait_for_timeout(150);ok('What to share has a Who is who list',pg.locator('#over [data-mname="partner@example.com"]').count()==1)
  pg.fill('#over [data-mname="partner@example.com"]','Test Name2');pg.locator('#over [data-mname="partner@example.com"]').dispatch_event('change');ok('a name can be changed',E('S.cfg.mnames["partner@example.com"]')=='Test Name2')
  ok('names sync to the other phone',E('PREFX.includes("mnames")'))
  E('sheet("")')
  c.close()
finally:
  h.done()
