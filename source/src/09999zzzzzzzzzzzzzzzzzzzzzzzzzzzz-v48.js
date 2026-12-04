/* ===== Version 48: the update check runs every time the app opens, and a phone with no build number still hears about a new version ===== */
/* a release is newer when its build number is higher; when this phone carries no build number, the version number decides */
function updNewer(L){if(!L)return false;
  const code=+(L.code)||0,ver=parseFloat(String(L.ver||"").replace(/[^0-9.]/g,""))||0,mine=parseFloat(String(VER).replace(/[^0-9.]/g,""))||0;
  if(code&&buildNo())return code>buildNo();
  return ver>mine}
/* the answer is kept for a minute only, so a release that lands while the app is open is offered at the next open */
{const _uc=updCheck;updCheck=async function(force){const r=await _uc(force||Date.now()-(S.cfg.updAt||0)>6e4);
  try{const L=S.cfg.updLatest;if(!r&&updNewer(L)){S.cfg.upd=L;save();if(tab=="home")render();return L}}catch(e){}
  return r}}
NEW27.splice(0,NEW27.length,"⬆️ The update check runs each time the app opens, so a new version is offered straight away, not up to half an hour later","📱 A phone built without a build number is now told about an update by its version number",...NEW27.slice(0,3));
