"""Version 46: bank emails and notifications that warn "never share your OTP" are payments; Outlook HTML is read as text;
emails skipped before are read again once (all made-up data)."""
import json,sys
sys.path.insert(0,'test')
from h import H
h=H();ok=h.ok
try:
  c,pg=h.page(native=True);E=pg.evaluate
  C=json.load(open('test/otp_cases.json'))
  r=E('C=>C.filter(([k,t])=>isOtpMsg(t)!=(k=="otp"))',C)
  ok('payment alerts with an OTP warning are payments, real one-time codes are skipped (%d made-up cases)'%len(C),r==[],r)
  t=E('mailText("<html><head><style>td{color:red}</style></head><body><table><tr><td>Amount Debited:</td><td>INR&nbsp;2000.00</td></tr><tr><td>Account Number:</td><td>XX1234</td></tr></table><p>Never share your OTP.</p></body></html>")')
  ok('an HTML email becomes plain text','Amount Debited:' in t and 'INR 2000.00' in t and '<' not in t and 'color' not in t,t)
  # ---------- Outlook "Check now" with made-up bank emails ----------
  n=E('''async()=>{const d=new Date(),ds=String(d.getDate()).padStart(2,"0")+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+d.getFullYear(),now=d.toISOString();
    const mk=(id,amt,ref,shop)=>({id:"AAMkTEST0000000000000000000000000000000000"+id,subject:"INR "+amt+" was debited from your A/c no. XX1234",
      from:{emailAddress:{name:"Test Bank Alerts",address:"alerts@testbank.example"}},receivedDateTime:now,bodyPreview:ds+" Dear Test User, Here's the summary of your transaction",
      body:{contentType:"text",content:ds+"\\nDear Test User,\\nHere's the summary of your transaction:\\nAmount Debited: INR "+amt+"\\nAccount Number: XX1234\\nDate & Time: "+ds.slice(0,6)+ds.slice(8)+", 12:36:10 IST\\nTransaction Info: UPI/P2A/"+ref+"/"+shop+"\\nIf this transaction was not done by you, call us.\\nNever share your OTP, PIN or CVV with anyone."}});
    const otp={...mk("09","1.00","1","X"),subject:"Your one-time password",bodyPreview:"Your OTP for a purchase of INR 999.00 is 482913",body:{contentType:"text",content:"Your OTP for a purchase of INR 999.00 at TESTSHOP is 482913. It is valid for 5 minutes."}};
    const p1=[mk("01","2000.00","111111111111","TESTSHOP"),mk("02","2000.00","222222222222","TESTMART")],p2=[mk("03","1300.00","333333333333","TESTCAFE"),otp];
    msToken=async()=>"test-token";window.__urls=[];
    window.fetch=async u=>{__urls.push(String(u));const two=/skiptoken/.test(u);return {ok:true,status:200,json:async()=>two?{value:p2}:{value:p1,"@odata.nextLink":MS.graph+"/messages?%24skiptoken=TEST"}}};
    msLS("on","1");msLS("rt","test-token");msLS("last",null);return await msScan()}''')
  q=E('(S.cfg.smsq||[]).filter(m=>/^m:o/.test(m.id)).map(m=>[m.p.amt,m.p.cur,m.p.kind,m.p.l4])')
  ok('the Outlook check finds all three debits, including two of the same amount',sorted(x[0] for x in q)==[1300,2000,2000] and all(x[1]=='INR' and x[2]=='out' and x[3]=='1234' for x in q),(n,q))
  ok('the one-time-password email is not a payment',not any(x[0]==999 for x in q),q)
  ok('the check reads the next page of results too',E('__urls.filter(u=>/skiptoken/.test(u)).length')==1,E('__urls'))
  # ---------- an Outlook notification with the same warning ----------
  E('''async()=>{S.cfg.ntfAuto=true;window.__n.items=[{id:"com.microsoft.office.outlook:test1",pkg:"com.microsoft.office.outlook",app:"Outlook",
    body:"Test Bank Alerts. INR 750.00 was debited from your A/c no. XX1234. Dear Test User, never share your OTP with anyone.",time:Date.now()}];await notifScan()}''')
  ok('the Outlook notification is read as a payment',E('(S.cfg.smsq||[]).some(m=>m.p&&m.p.amt==750)'))
  E('''async()=>{S.cfg.smsAuto=true;window.__n.sms=[{id:"s55",address:"TESTBANK",date:String(Date.now()),body:"INR 1,250.00 debited from A/c no. XX1234 to TESTSHOP. Never share your OTP with anyone."}];await smsScan()}''')
  ok('a bank SMS with the warning line is read as a payment',E('(S.cfg.smsq||[]).some(m=>m.p&&m.p.amt==1250)'))
  # ---------- emails skipped by the old check are read again once ----------
  E('''S.cfg.mailSeen=["oKEEP1","oDROP1"];S.cfg.payLog=(S.cfg.payLog||[]).concat([{id:"m:oKEEP1",act:"add",t:1}]);delete S.cfg.v46mail;
    msLS("rt",null);msLS("on","1");msLS("last",new Date().toISOString());persist()''')
  pg.reload(wait_until='domcontentloaded');pg.wait_for_selector('#nav button',timeout=60000);pg.wait_for_timeout(300)
  r=E('[S.cfg.mailSeen,msLS("last"),S.cfg.v46mail]')
  ok('emails that made nothing are read again, handled ones are not',r[0]==['oKEEP1'] and r[2]==1,r)
  ok('the next Outlook check goes back 3 days',abs(E('(Date.now()-Date.parse(msLS("last")))/864e5')-3)<0.01,r[1])
  E('msLS("last",new Date().toISOString());S.cfg.mailSeen=["oX"];persist()');pg.reload(wait_until='domcontentloaded');pg.wait_for_selector('#nav button',timeout=60000);pg.wait_for_timeout(300)
  ok('this happens only once',E('[S.cfg.mailSeen,!!msLS("last")]')==[['oX'],True])
  E('msLS("on",null)')
  c.close()
finally:
  h.done()
