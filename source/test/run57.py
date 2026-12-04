"""Version 48: the update check runs on every open, and a phone with no build number is still told (all made-up data)."""
import json,sys
sys.path.insert(0,'test')
from h import H
h=H();ok=h.ok
src=open('dist/due-and-spend.html',encoding='utf-8').read()
# a phone built without a build number (the placeholder is left in), but knowing its repo
open('dist/nb48.html','w',encoding='utf-8').write(src.replace('__REPO__','cvlvky/Due-spend'))
# a normal phone: build 50, version 48
open('dist/tb48.html','w',encoding='utf-8').write(src.replace('__BUILD__','50').replace('__REPO__','cvlvky/Due-spend'))
def setrel(E,ver,code,notes=""):
    E('o=>{window.__http=o}',{"releases/download/app/version.json":{"code":code,"ver":ver,"date":"2026-12-03T18:16:00Z","notes":notes}})
try:
  # ---------- a phone with no build number: the version number decides ----------
  c,pg=h.page(native=True,url='nb48.html');E=pg.evaluate
  ok('no build number in this build',E('buildNo()')==0)
  ok('a newer version number counts as an update',E('updNewer({code:99,ver:"99"})')==True)
  ok('the same version is not an update',E('updNewer({code:99,ver:"48"})')==False)
  ok('no release means no update',E('updNewer(null)')==False)
  E('S.cfg.upd=null;S.cfg.updLatest=null;S.cfg.updAt=0');setrel(E,"99",99,"Test notes")
  ok('the update is found even without a build number',E('updCheck(true).then(u=>u&&u.code)')==99)
  ok('the found update is kept for the prompt',E('S.cfg.upd&&S.cfg.upd.ver')=='99')
  E('tab="home";render()')
  ok('Home shows the new version card','New version ready' in pg.inner_text('#app') and 'Version 99' in pg.inner_text('#app'))
  # ---------- the prompt on opening ----------
  E('sheet("");updShownAt=0')
  E('updPrompt()');pg.wait_for_timeout(400)
  ok('the update prompt opens on its own','Update available' in pg.inner_text('#over'))
  E('sheet("")')
  # ---------- a release of the same version is not offered ----------
  setrel(E,"48",99)
  ok('the same version is not offered',E('updCheck(true)')==None and E('S.cfg.upd')==None)
  # ---------- the answer is kept for a minute, not six hours ----------
  E('S.cfg.updAt=Date.now();S.cfg.updErr="";window.__http={}')
  ok('a check made a moment ago is not repeated',E('updCheck(false)')==None and E('S.cfg.updErr')=='')
  E('S.cfg.updAt=Date.now()-120000');setrel(E,"99",99)
  ok('a check older than a minute looks again',E('updCheck(false).then(u=>u&&u.code)')==99)
  c.close()
  # ---------- a phone with a build number still compares builds ----------
  c,pg=h.page(native=True,url='tb48.html');E=pg.evaluate
  ok('this build carries build 50',E('buildNo()')==50)
  E('S.cfg.upd=null;S.cfg.updAt=0');setrel(E,"48",50)
  ok('the build already installed is not offered',E('updCheck(true)')==None)
  E('S.cfg.updAt=0');setrel(E,"49",51)
  ok('a higher build is offered',E('updCheck(true).then(u=>u&&u.code)')==51)
  c.close()
finally:
  h.done()
