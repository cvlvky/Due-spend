"""Version 53: family messages between two phones (sync replaced by an in-memory copy; all made-up data)."""
import sys
sys.path.insert(0,'test')
from h import H
h=H();ok=h.ok
# one phone: signed in to the family space as B; the "cloud" is a shared list the test also writes to as A
SETUP='''window.__cloud=[];fdb={};SY.space="test-space";SY.email="b@test.example";SY.members=["a@test.example","b@test.example","c@test.example"];
  S.cfg.mnames={"a@test.example":"Test A","b@test.example":"Test B","c@test.example":"Test C"};
  NU.io={async add(x){__cloud=[x,...__cloud];setTimeout(()=>nuOnItems(__cloud),10)},async patch(id,fn){__cloud=__cloud.map(x=>x.id==id?{...x,...fn(x)}:x);setTimeout(()=>nuOnItems(__cloud),10)},async members(){},listen(cb){window.__cb=cb;cb(__cloud);return ()=>0}};
  NU.unsub=null;NU.shown.clear();NU.later={};nuStart();save()'''
try:
  c,pg=h.page(native=True);E=pg.evaluate
  E(SETUP)
  # ---------- sending from an entry ----------
  tid=E('S.tx.find(x=>x.kind=="out").id')
  E('sheet("");tForm(%r)'%tid);pg.wait_for_selector('#over [data-act="nuAsk"]');pg.click('#over [data-act="nuAsk"]');pg.wait_for_selector('#nu_to')
  ok('the message form lists the family and links the entry',pg.locator('#nu_to .nuchip').count()==3 and pg.locator('#over .nuref').count()==1 and 'Please update this payment' in pg.input_value('#nu_text'))
  pg.click('#nu_to [data-id="c@test.example"]');pg.click('#over [data-act="nuSend"]');pg.wait_for_timeout(200)
  r=E('__cloud[0]')
  ok('it is sent to the chosen person with the entry attached',r['to']=='c@test.example' and r['from']=='b@test.example' and r['ref']['t']=='tx' and r['ref']['id']==tid and not r['done'],r)
  # ---------- receiving on this phone ----------
  E('''__cloud=[{id:"m1",from:"a@test.example",fromName:"Test A",to:"b@test.example",kind:"ask",text:"What was the QAR 50 at TESTSHOP?",ref:{t:"tx",id:%r,label:"TESTSHOP · QAR 50"},t:Date.now(),done:false},...__cloud];window.__calls.length=0;nuOnItems(__cloud)'''%tid)
  pg.wait_for_selector('#over .nupop')
  t=pg.inner_text('#over')
  ok('a message for me pops up at once with who sent it and the entry','Test A' in t and 'What was the QAR 50' in t and pg.locator('#over [data-act="nuOpenRef"]').count()==1)
  ok('…and a phone alert is posted on the alerts range',any(c[0]=='LocalNotifications' and 23000<=c[2]['notifications'][0]['id']<23900 for c in E('window.__calls') if c[1]=='schedule'),[c for c in E('window.__calls') if c[1]=='schedule'][:1])
  pg.fill('#nu_reply','It was lunch');pg.click('#over [data-act="nuDone"]');pg.wait_for_timeout(300)
  r=E('[__cloud.find(x=>x.id=="m1").done,__cloud.find(x=>x.kind=="reply"&&x.replyTo=="m1")]')
  ok('Done marks it done and sends the reply back',r[0] is True and r[1] and r[1]['to']=='a@test.example' and r[1]['text']=='It was lunch',r)
  # ---------- not shown twice, "Later", messages for others ----------
  E('done();nuOnItems(__cloud)');pg.wait_for_timeout(200)
  ok('a done message does not pop up again',pg.locator('#over .nupop').count()==0)
  E('__cloud=[{id:"m2",from:"a@test.example",to:"c@test.example",kind:"note",text:"For C only",t:Date.now()},{id:"m3",from:"a@test.example",to:"all",kind:"pay",text:"Please pay the TESTBILL",t:Date.now()},...__cloud];nuOnItems(__cloud)')
  pg.wait_for_selector('#over .nupop');t=pg.inner_text('#over')
  ok('a message to everyone pops up, one for someone else does not','TESTBILL' in t and 'For C only' not in t)
  pg.click('#over [data-act="nuLater"]');pg.wait_for_timeout(300)
  ok('Later puts it away for now',pg.locator('#over .nupop').count()==0 and E('nuPending().map(x=>x.id)')==['m3'])
  # ---------- Home and the list ----------
  E('tab="home";render()')
  ok('Home shows waiting family messages',pg.locator('#app .nurev').count()==1)
  E('ACT.nuList()');pg.wait_for_selector('#over .nurow');t=pg.inner_text('#over')
  ok('the list shows messages for me and the ones I sent','For you' in t and 'Sent' in t and 'To Test C' in t and 'TESTBILL' in t)
  # ---------- without sync ----------
  E('done();SY.space="";nuCompose(null)');pg.wait_for_timeout(100)
  ok('without sync it explains how to turn it on','Set up sync' in pg.inner_text('#over'))
  E('SY.space="test-space";done();ACT.v49More()');pg.wait_for_selector('#over .v49more')
  ok('More has Family messages','Family messages' in pg.inner_text('#over'))
  # ---------- everyone: done only when everyone has answered; sync off stops it ----------
  E('done();__cloud=[{id:"m4",from:"a@test.example",to:"all",kind:"note",text:"TESTALL",t:Date.now(),doneBy:{"c@test.example":1}},...__cloud];nuOnItems(__cloud)')
  pg.wait_for_selector('#over .nupop');pg.click('#over [data-act="nuDone"]');pg.wait_for_timeout(300)
  ok('a message to everyone is done once everyone has answered',E('__cloud.find(x=>x.id=="m4").done')==True)
  E('done();window.__calls.length=0;ACT.syncOff()');pg.wait_for_timeout(200)
  ok('turning sync off stops the background check',any(c[1]=='nudgeCfg' and c[2].get('on') is False for c in E('window.__calls')) and E('NU.unsub')==None)
  c.close()
finally:
  h.done()
