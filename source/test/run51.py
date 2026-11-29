"""Version 41: today's plan on the widget; no pop-ups for payments already handled; "Was this you?" only for new
payments; exact balances; the books check-up; trimming for long life (all made-up data)."""
import json,sys,time
sys.path.insert(0,'test')
from h import H
h=H();ok=h.ok
try:
  c,pg=h.page(native=True);E=pg.evaluate
  E('S.acc.push({id:"qb",name:"Test QNB",type:"bank",cur:"QAR",open:1000,l4:"0005"},{id:"qc",name:"Test Card",type:"card",cur:"QAR",open:0,l4:"0808",lim:3000});save()')
  # ---------- exact balances ----------
  E('S.acc.push({id:"z1",name:"Test Cents",type:"cash",cur:"QAR",open:0.1});S.tx.push({id:"zc1",kind:"in",acc:"z1",amt:0.2,cur:"QAR",date:today(),ct:1,ut:1});for(let i=0;i<1000;i++)S.tx.push({id:"zc"+(i+2),kind:"out",acc:"z1",amt:0.01,cur:"QAR",date:today(),ct:1,ut:1});S.tx.push({id:"zbad",kind:"out",acc:"z1",amt:"abc",cur:"QAR",date:today(),ct:1,ut:1});save()')
  ok('balances add up to the fils (0.1 + 0.2 − 1000 × 0.01 = −9.70), a bad amount doesn’t spoil them',E('bal(ac("z1"))')==-9.7,E('bal(ac("z1"))'))
  E('S.tx=S.tx.filter(x=>!String(x.id).startsWith("zc")&&x.id!="zbad");S.acc=S.acc.filter(a=>a.id!="z1");save()')
  # ---------- remembered results stay right after a change ----------
  m=E('today().slice(0,7)');n0=E('m=>mTx(m,"out").length',m)
  E('put("tx",stamp({id:"mt1",kind:"out",acc:"qb",amt:5,cur:"QAR",date:today(),payee:"Test Cafe",cat:"Food"}));save()')
  ok('month lists see a new entry at once',E('m=>mTx(m,"out").length',m)==n0+1)
  E('trash("tx","mt1");save()');ok('…and a deleted one goes at once',E('m=>mTx(m,"out").length',m)==n0)
  ok('days apart stay right',E('[dl(today()),dl(plus(1)),dl(plus(-30)),dl("2026-02-30x")]')[:3]==[0,1,-30])
  # ---------- "Was this you?" only for new payments, dated in the last days ----------
  E('''(()=>{const now=Date.now();for(let i=0;i<8;i++)S.tx.push({id:"wp"+i,kind:"out",acc:"qc",amt:20+i,cur:"QAR",date:plus(-40-i),payee:"Test Grocer",ct:now-60*864e5,ut:1});
    S.tx.push({id:"wold",kind:"out",acc:"qc",amt:1200,cur:"QAR",date:plus(-29),payee:"Test Old Shop",ct:now-3600e3,ut:1,imp:"imp1",raw:"TEST OLD SHOP DOHA"});
    S.tx.push({id:"wnew",kind:"out",acc:"qc",amt:900,cur:"QAR",date:today(),payee:"Test New Shop",ct:now-3600e3,ut:1,msg:{t:now,from:"Test Bank",via:"App notification",body:"Card 0808 used for QAR 900 at TEST NEW SHOP",id:"n1"}});save()})()''')
  W=E('wtyList().map(w=>w.x.id)');ok('an old payment just brought in from a statement isn’t asked about; a new one from a bank alert is',W==["wnew"],W)
  E('S.tx.push({id:"wwk",kind:"out",acc:"qc",amt:950,cur:"QAR",date:plus(-9),payee:"Test Week Shop",ct:Date.now()-9*864e5,ut:1,msg:{t:1,from:"x",via:"SMS",body:"x",id:"n2"}});S.cfg.trimAt=0;save()')
  E('start.__t41=1');
  # ---------- payments answered in the app: the phone is told ----------
  E('window.__calls=[]')
  E('''(()=>{const b="Your Credit Card ending with 0808 was used for QAR 14.00 at TEST BURGER HOUSE";S.cfg.smsq=[{id:"com.testbank.mobile:1a2b",from:"Test Bank",body:b,src:"n",t:Date.now(),p:parseSms(b)}];save()})()''')
  E('ACT.smsQuick("com.testbank.mobile:1a2b")');pg.wait_for_timeout(1200)
  ok('saving a payment tells the phone it’s handled (no more pop-up for it)',E('__calls.some(c=>c[1]=="payDone"&&(c[2].ids||[]).includes("com.testbank.mobile:1a2b"))'))
  E('window.__calls=[]');E('payOpen("com.testbank.mobile:1a2b")');pg.wait_for_timeout(600)
  t=pg.inner_text('body');ok('opening a pop-up for a payment already saved shows that entry, not a dead end',"Already in your entries" in t or "Edit" in pg.inner_text('#over'),t[-300:])
  pg.click('#over .x') if pg.locator('#over .x').count() else None
  E('payOpen("com.unknown:ffff")');pg.wait_for_timeout(600);ok('…and an unknown one just says it’s handled',"already handled" in pg.inner_text('body'))
  # ---------- the widget: today's plan ----------
  E('''S.rems=[{id:"w1",kind:"appt",title:"Test dentist",date:today(),time:"23:50",place:"Test Clinic",cat:"dentist",before:[60],ct:1,ut:1},{id:"w2",kind:"rem",title:"Test call",date:plus(1),time:"09:00",before:[0],ct:1,ut:1}];
       S.dates.push({id:"wd1",name:"Test insurance",type:"premium",date:today(),amt:500,cur:"QAR",rep:"yearly"},{id:"wd2",name:"Test damaged",type:"premium",date:today(),amt:1,cur:"QAR",freq:"odd"},{id:"wd3",name:"Test no date",type:"premium",amt:1,cur:"QAR",rep:"monthly"});save()''')
  E('window.__calls=[];nativeWidget()');pg.wait_for_timeout(300)
  w=E('__calls.filter(c=>c[1]=="setWidget").pop()[2]');P=json.loads(w['plan']);d=P['days'][E('today()')]
  ok('the widget gets a week of days',len(P['days'])==7 and P['label']=="TODAY’S PLAN",list(P['days'].keys()))
  ok('today: the date with the Tamil date, then the plan in order',d['hd'].endswith(E('tcTd(today())')) and any('Test dentist' in x['x'] and x['t']=="23:50" for x in d['items']) and any('Test insurance' in x['x'] for x in d['items']),d)
  ok('a timed item shows its time first',[x['x'] for x in d['items'] if 'Test dentist' in x['x']][0].startswith("11:50 PM"))
  ok('what’s next',d['next'].startswith("Next · Tomorrow: 9:00 AM ⏰ Test call") or "Next ·" in d['next'],d['next'])
  ok('money line',w['line2'].startswith("Safe to spend"),w['line2'])
  ok('a damaged due doesn’t stop the widget or the screens',any('Test damaged' in x['x'] for x in d['items']) and E('(()=>{try{tab="dates";render();tab="home";render();return true}catch(e){return false}})()'))
  ok('attention line: payments and other things to look at',w['attn']=="" or w['attn'].startswith("⚠"),w['attn'])
  E('S.cfg.hide=true;window.__calls=[];nativeWidget()');pg.wait_for_timeout(200);w2=E('__calls.filter(c=>c[1]=="setWidget").pop()[2]')
  ok('amounts hidden when the app hides amounts',w2['line2']=="Amounts hidden" and "500" not in w2['plan'],w2['line2'])
  E('S.cfg.hide=false')
  # widget taps
  E('window.__n.launch=JSON.stringify({add:"today"});nativeLaunch()');pg.wait_for_timeout(500);ok('tapping today’s plan opens the day',E('tcTd(today())') in pg.inner_text('#over') and "Rahu kalam" in pg.inner_text('#over'))
  pg.click('#over .x')
  E('S.cfg.smsq=[];save();window.__n.launch=JSON.stringify({add:"review"});nativeLaunch()');pg.wait_for_timeout(800);ok('the attention line with nothing to review goes Home',E('tab')=="home")
  # ---------- the books check-up ----------
  E('''S.tx.push({id:"bk1",kind:"out",acc:"gone",amt:10,cur:"QAR",date:today(),payee:"Test Orphan",ct:1,ut:1},{id:"bk2",kind:"tr",acc:"qb",to:"qc",amt:100,got:0,cur:"QAR",date:today(),ct:1,ut:1},
       {id:"bk3",kind:"out",acc:"qb",amt:0,cur:"QAR",date:today(),payee:"Test Zero",ct:1,ut:1},{id:"bk4",kind:"out",acc:"qb",amt:5,cur:"QAR",date:"2026-13-45",payee:"Test Bad Date",ct:1,ut:1},
       {id:"bk5",kind:"out",acc:"qb",amt:5,cur:"QAR",date:"2099-01-01",payee:"Test Far",ct:1,ut:1},{id:"bk6",kind:"out",acc:"qb",amt:5,cur:"INR",date:today(),payee:"Test Rupees",ct:1,ut:1});save()''')
  G=E('(()=>{const g=booksCheck();return Object.fromEntries(Object.entries(g).map(([k,v])=>[k,v.map(x=>x.id)]))})()')
  ok('finds every kind of entry that would make a total wrong',G=={"orphan":["bk1"],"tr":["bk2"],"cur":["bk6"],"amt":["bk3"],"date":["bk4"],"fut":["bk5"],"ddate":["wd3"]},G)
  ok('Home asks to fix them',any('need a fix' in x['tx'] for x in E('todoItems()')))
  E('ACT.booksCheck()');pg.wait_for_timeout(200);t=pg.inner_text('#over');ok('the check-up lists them with fixes',"Books check-up" in t and "Transfers missing the other side" in t and "Fill in the amount received (1)" in t,t[:400])
  pg.click('#over [data-act="bkFixGot"]');pg.wait_for_timeout(200);ok('a transfer gets its amount received',E('S.tx.find(x=>x.id=="bk2").got')==100)
  pg.select_option('#over #bk_to','qb');pg.click('#over [data-act="bkMove"]');pg.wait_for_timeout(200);ok('an entry from a deleted account moves to a real one',E('S.tx.find(x=>x.id=="bk1").acc')=="qb")
  E('settings()');pg.wait_for_timeout(200);ok('Settings has the check-up',pg.locator('#over [data-act="booksCheck"]').count()==1)
  pg.click('#over .x')
  E('S.tx=S.tx.filter(x=>!/^bk/.test(x.id));save()')
  # ---------- long life: old records trimmed once a day ----------
  E('''S.del=S.del||[];for(let i=0;i<500;i++)S.del.push({id:"old"+i,c:"tx",at:Date.now()-500*864e5});S.del.push({id:"new1",c:"tx",at:Date.now()});S.cfg.payTx={};for(let i=0;i<500;i++)S.cfg.payTx["k"+i]="t"+i;
       S.cfg.snz=[{rem:"x",at:Date.now()-3*864e5},{rem:"y",at:Date.now()+6e5}];S.cfg.trimAt=0;save();start()''')
  pg.wait_for_timeout(7500)
  ok('old sync records, review links and snoozes are trimmed',E('S.del.some(t=>t.id=="new1")') and not E('S.del.some(t=>t.id=="old1")') and E('Object.keys(S.cfg.payTx).length')==300 and E('S.cfg.snz.length')==1)
  ok('a “Was this you?” left for a week stops asking',E('!!(S.cfg.wtyOk||{}).wwk'))
  ok('the phone hears about everything handled so far',E('__calls.some(c=>c[1]=="payDone")'))
  c.close()
finally:
  h.done()
