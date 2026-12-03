"""Version 47: names for the people in the shared space, seen the same on every phone (all made-up data)."""
import json,sys
sys.path.insert(0,'test')
from h import H
h=H();ok=h.ok
try:
  c,pg=h.page(native=True);E=pg.evaluate
  E('S.acc.push({id:"qb",name:"Test Bank",type:"bank",cur:"QAR",open:1000,l4:"0005"});save()')
  # ---------- the list is inside the What to share panel ----------
  E('SY={...SY,on:true,members:["partner@example.com"],email:"self@example.com"};S.cfg.shareAdm="self@example.com";save();shareSheet()');pg.wait_for_timeout(250)
  ok('Who is who is inside the What to share panel',pg.locator('#over .sheet h3:has-text("Who is who")').count()==1)
  ok('nothing is drawn outside the panel',E('[...document.querySelector("#over").children].filter(x=>!x.classList.contains("back")).length')==0)
  ok('one box for each person in the space, and this phone',pg.locator('#over .sheet [data-mn="partner@example.com"]').count()==1 and pg.locator('#over .sheet [data-mn="self@example.com"]').count()==1)
  ok('this phone is marked',"(you)" in pg.inner_text('#over .sheet'))
  # ---------- a name can be set and saved ----------
  pg.fill('#over [data-mn="partner@example.com"]','Amma')
  pg.click('#over [data-act="mnSave"]');pg.wait_for_timeout(200)
  ok('a name is saved',E('S.cfg.mnames["partner@example.com"]')=='Amma',E('JSON.stringify(S.cfg.mnames)'))
  ok('the name carries a time, so phones can merge them',E('+S.cfg.mnamesT["partner@example.com"]>0'))
  ok('names travel with the settings that sync',E('PREFX.includes("mnames")&&PREFX.includes("mnamesT")'))
  E('sheet("");S.tx.push({id:"w1",kind:"out",acc:"qb",amt:5,cur:"QAR",date:today(),cat:"Food",by:"partner@example.com",ct:Date.now(),ut:Date.now()});save()')
  ok('an entry shows the name',"by Amma" in E('(tForm(S.tx.find(x=>x.id=="w1")),document.querySelector("#over").innerText)'))
  E('sheet("")')
  # ---------- two phones: names merge one person at a time ----------
  m=E('''()=>{const now=Date.now();
    const r1=mergeCalc({prefs:{pu:0,mnames:{"partner@example.com":"Amma","other@example.com":"Appa"},mnamesT:{"partner@example.com":now-9000,"other@example.com":now-8000}}}).prefs.mnames;
    const r2=mergeCalc({prefs:{pu:0,mnames:{"partner@example.com":"Amma2"},mnamesT:{"partner@example.com":now+9000}}}).prefs.mnames;
    const r3=mergeCalc({prefs:{pu:0,mnames:{},mnamesT:{"partner@example.com":now+9000}}}).prefs.mnames;
    return [r1,r2,r3]}''')
  ok('a name from the other phone is added, the one here is kept',m[0].get('partner@example.com')=='Amma' and m[0].get('other@example.com')=='Appa',m[0])
  ok('a newer name from the other phone wins',m[1].get('partner@example.com')=='Amma2',m[1])
  ok('a name cleared on the other phone goes away',('partner@example.com' not in m[2]),m[2])
  ok('the upload carries every name',E('JSON.stringify(mergeCalc({prefs:{pu:0,mnames:{"other@example.com":"Appa"},mnamesT:{"other@example.com":1}}}).prefs.mnames)')=='{"partner@example.com":"Amma","other@example.com":"Appa"}')
  # a name is taken in even when the other settings on that phone are older
  E('S.cfg.pu=Date.now()')
  ok('a name arrives even when the other settings are older',E('prefsIn({pu:1,mnames:{"third@example.com":"Chithi"},mnamesT:{"third@example.com":Date.now()}}),S.cfg.mnames["third@example.com"]')=='Chithi')
  ok('the settings that are older are still not taken',E('S.cfg.mnames["partner@example.com"]')=='Amma')
  # ---------- old data without names still works ----------
  ok('data with no names is fine',E('mergeCalc({prefs:{pu:0}}).prefs.mnames["partner@example.com"]')=='Amma')
  ok('names survive a backup and restore',E('JSON.parse(bk()).cfg.mnames["partner@example.com"]')=='Amma')
  c.close()
finally:
  h.done()
