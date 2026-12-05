"""Version 49: the new look — five tabs, a More sheet, greeting on Home, emerald design system."""
import sys,os,re
sys.path.insert(0,os.path.dirname(__file__))
from h import H
h=H()
try:
    c,pg=h.page()
    # 1: five tabs in the bottom bar
    labels=pg.eval_on_selector_all('#nav button:not([hidden])','b=>b.map(x=>x.textContent.trim())')
    h.ok('five tabs',labels==['Home','Transactions','Budgets','Accounts','More'],labels)
    h.ok('home tab active',pg.get_attribute('#nav button[data-id="home"]','class')=='on')

    # 2: Home opens with a greeting, the date and the two icons
    hi=pg.inner_text('.top')
    h.ok('greeting',re.search(r'Good (morning|afternoon|evening)',hi,re.I) is not None,hi)
    h.ok('date on home',re.search(r'\d{4}|·',hi) is not None,hi)
    h.ok('reminders bell',pg.is_visible('.top .ib[data-act="gRem"]'))
    h.ok('balance card first',pg.eval_on_selector_all('main > *','e=>e.slice(0,12).map(x=>x.className).join(" ")').count('hero')==1)

    # 3: the new palette is in use
    bg=pg.evaluate("getComputedStyle(document.body).backgroundColor")
    h.ok('off-white background',bg=='rgb(247, 249, 248)',bg)
    col=pg.evaluate("getComputedStyle(document.querySelector('.top .ib')).color")
    h.ok('charcoal ink',col=='rgb(24, 36, 33)',col)
    pri=pg.evaluate("getComputedStyle(document.querySelector('.hero')).backgroundImage")
    h.ok('emerald balance card','8, 127, 91' in pri,pri)

    # 4: Transactions tab
    pg.click('#nav button[data-id="spend"]');pg.wait_for_timeout(200)
    h.ok('transactions opens',pg.inner_text('main h1').strip()=='Spending')
    h.ok('transactions active',pg.get_attribute('#nav button[data-id="spend"]','class')=='on')

    # 5: Budgets tab jumps to the budgets section
    pg.click('#nav button[data-act="v49Bud"]');pg.wait_for_timeout(700)
    h.ok('budgets active',pg.get_attribute('#nav button[data-act="v49Bud"]','class')=='on')
    onscreen=pg.evaluate("(()=>{const e=document.getElementById('budgets');if(!e)return false;const r=e.getBoundingClientRect();return r.top>=-4&&r.top<window.innerHeight*0.6})()")
    h.ok('budgets in view',onscreen)
    pg.click('#nav button[data-id="spend"]');pg.wait_for_timeout(150)
    h.ok('budgets highlight clears',pg.get_attribute('#nav button[data-act="v49Bud"]','class')=='')

    # 6: More sheet lists everything and opens Analytics
    pg.click('#nav button[data-act="v49More"]');pg.wait_for_timeout(200)
    more=pg.inner_text('.v49more')
    h.ok('more sheet',all(x in more for x in ['Analytics','Bills','Investments','Diary','Notes','Calendar','Reminders','Tools']),more)
    pg.click('.v49more button[data-id="rep"]');pg.wait_for_timeout(250)
    h.ok('analytics opens',pg.is_visible('.v49more')==False and 'Reports' in pg.inner_text('main'))
    h.ok('fab present',pg.is_visible('.fab2'))

    # 7: no sideways scroll on a phone
    h.ok('no sideways scroll',pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+2"))
    c.close()

    # 8: desktop becomes a sidebar
    c,pg=h.page(width=1100,height=800)
    nw=pg.evaluate("document.querySelector('nav').getBoundingClientRect().width")
    ml=pg.evaluate("getComputedStyle(document.querySelector('main')).marginLeft")
    h.ok('sidebar on desktop',abs(nw-236)<2 and abs(float(ml.replace('px',''))-236)<2,(nw,ml))
    h.ok('desktop no sideways scroll',pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+2"))
    c.close()

    # 9: dark theme
    c,pg=h.page()
    dbg=pg.evaluate("document.documentElement.dataset.theme='dark';getComputedStyle(document.body).backgroundColor")
    h.ok('dark background',dbg=='rgb(14, 21, 18)',dbg)
    c.close()
finally:
    h.done()
