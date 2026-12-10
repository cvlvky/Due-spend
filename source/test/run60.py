"""Version 52: new Home and Transactions, accounts as cards, budgets as rings, future balance and the money optimizer (all made-up data)."""
import sys
sys.path.insert(0,'test')
from h import H
h=H();ok=h.ok
try:
  c,pg=h.page(native=True);E=pg.evaluate
  # ---------- future balance ----------
  r=E('''(()=>{const F=v52fc(60),start=S.acc.reduce((s,k)=>s+iv(bal(k),k.cur),0);return [Math.abs(F.start-start)<1,F.pts.length,F.min.v<=F.start+1e-6||F.ev.some(e=>e.a>0),["ok","low","neg"].includes(F.risk)]})()''')
  ok('the forecast starts from what is in the accounts and runs 60 days',r==[True,61,True,True],r)
  r=E('''(()=>{const a=S.acc.find(x=>x.cur=="INR");S.rec.push({id:"r60",kind:"out",amt:999999,acc:a.id,cat:"Test big bill",day:+plus(5).slice(8),freq:"m",start:today()});const F=v52fc(60);S.rec=S.rec.filter(x=>x.id!="r60");return [F.ev.some(e=>/Test big bill/.test(e.n)),F.min.v<F.start]})()''')
  ok('a big recurring payment pulls the forecast down',r==[True,True],r)
  E('tab="home";render()')
  ok('Home shows the future balance card',pg.locator('#app .v52fcard').count()==1)
  E('ACT.v52Fc()');pg.wait_for_selector('#over .v52fc')
  ok('the forecast sheet lists what is coming up','Coming up' in pg.inner_text('#over'))
  E('ACT.closeX()')
  # ---------- money optimizer ----------
  E('''(()=>{const a=S.acc.find(x=>x.cur=="INR");for(let i=1;i<=4;i++){const d=addDays(today(),-30*i+2);addTx(stamp({kind:"out",acc:a.id,amt:649,cur:"INR",cat:"Fun",payee:"TESTSTREAM",date:d}))}
    const d0=today().slice(0,8)+"01";for(let i=1;i<=3;i++)addTx(stamp({kind:"out",acc:a.id,amt:500,cur:"INR",cat:"Snacks",payee:"TESTSNACK"+i,date:addMon(today().slice(0,7),-i)+"-01"}));
    addTx(stamp({kind:"out",acc:a.id,amt:9000,cur:"INR",cat:"Snacks",payee:"TESTSNACK9",date:d0}));save()})()''')
  O=E('v52opps().map(o=>o.t)')
  ok('a regular charge is found',any('regular' in t for t in O),O)
  ok('a category running above usual is found',any(t.startswith('Snacks') for t in O),O)
  E('ACT.v52Opt()');pg.wait_for_selector('#over #v52wp')
  pg.fill('#v52wp','30');pg.dispatch_event('#v52wp','input');pg.wait_for_timeout(100)
  ok('the what-if slider shows a yearly amount','a year' in pg.inner_text('#v52wo') and '30%' in pg.inner_text('#v52wpv'))
  E('ACT.closeX()')
  # ---------- accounts, budgets, More ----------
  E('tab="acc";render()')
  ok('accounts are shown as cards',pg.locator('#app .v52bank').count()==E('S.acc.length'))
  E('ACT.v49Bud()');pg.wait_for_timeout(200)
  ok('budgets are shown as rings',pg.locator('#app .v52bud .v52ring').count()==E('budUse(mon).length'))
  E('ACT.v49More()');pg.wait_for_selector('#over .v49more')
  t=pg.inner_text('#over')
  ok('More has the optimizer and the forecast, with line icons','Money optimizer' in t and 'Future balance' in t and pg.locator('#over .v49more button svg').count()>=10)
  # ---------- redraws keep what you typed ----------
  E('ACT.closeX();tab="spend";render()');pg.wait_for_timeout(300);pg.click('#app input[data-q]');pg.keyboard.type('tes');pg.wait_for_timeout(300)
  E('S.cfg.v52probe=Date.now();render()');pg.wait_for_timeout(100)
  ok('a redraw keeps the typed search and the focus',E('document.activeElement&&document.activeElement.matches("input[data-q]")&&document.activeElement.value')=='tes')
  E('const i=document.querySelector("#app input[data-q]");i.value="";i.dispatchEvent(new Event("input",{bubbles:true}))');pg.wait_for_timeout(200)
  # ---------- Tamil and choosing what Home shows ----------
  E('S.cfg.lang="ta";S.cfg.homeOff=["coming","month"];save();tab="home";render()')
  ok('Home in Tamil without duplicated old blocks, hidden parts stay hidden',pg.locator('#app .crow').count()==0 and pg.locator('#app [data-act="verdict"]').count()<=1 and pg.locator('#app .v51sum').count()==0 and pg.locator('#app .v51upc').count()==0)
  E('S.cfg.lang="en";S.cfg.homeOff=[];save();render()')
  # ---------- select mode keeps rows inside day cards ----------
  E('tab="spend";render()');n0=pg.locator('#app .v51day').count();pg.click('#app .v51eh button');pg.wait_for_timeout(200)
  ok('select mode keeps entries grouped by day',pg.locator('#app .v51day .row').count()>0 and pg.locator('#app .v51day').count()<=n0+1,(n0,pg.locator('#app .v51day').count()))
  c.close()
finally:
  h.done()
