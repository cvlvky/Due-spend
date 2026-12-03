/* ===== Version 46: bank emails with a "never share your OTP" line are read again; Outlook emails are read as text ===== */

/* a one-time-code message, not a payment. Lines that only warn ("never share your OTP", "the bank never asks for your OTP")
   don't count. A line that names a code next to the word (123456 is your OTP, OTP: 4821) makes it a code; a mention with no
   code is a code unless money already moved (debited, spent, used for...). Same rule as DuePay.otpMsg in the phone app. */
const OTPW=/\botps?\b|one[- .]?time[- ]?(?:pass(?:word|code)|pin)\b|verification code|passcode/i,
  OTPWARN=/\b(?:never|not|no one|nobody|beware|fraud|fraudsters|scam|caution|disclose|confidential|secret|safe|asks?|asking|requests?)\b|n't\b/i,
  OTPN="(?<![\\w.,\\/:-]|\\d\\s)\\d{4,8}(?![\\d.,\\/:-]?\\d|\\s\\d)",
  OTPCODE=new RegExp("\\b(?:otps?|password|passcode|code)\\b[^\\d\\n]{0,25}?"+OTPN+"|"+OTPN+"[^\\d\\n]{0,25}?\\b(?:otps?|one[- .]?time|password|passcode|code)\\b|\\bis\\s*:?\\s*"+OTPN,"i"),
  OTPPHONE=/\b(?:call|dial|sms|contact|helpline|phone|whatsapp|toll[- ]?free|customer care)\b[^\d\n]{0,15}[\d\s+()-]{4,}/gi,
  OTPLATER=/\b(?:will|to|would|shall|can|may|might|could)\s+(?:not\s+|also\s+|then\s+|only\s+)?(?:be|get)\s+(?:auto[- ]?)?(?:debited|credited|deducted|transferred|paid|spent|withdrawn|used|charged|approved)\b/gi,
  OTPDONE=/\b(?:debited|credited|spent|withdrawn|deducted|transferred|paid|charged|was used|has been used|used (?:for|at)|(?:is|was|has been) approved)\b|\b(?:debit|received)\s+(?:of\s+)?(?:INR|Rs\.?|QAR|QR|USD|AED|₹)/i;
function isOtpMsg(t){t=String(t||"");if(!OTPW.test(t))return false;
  /* a line counts when it names a code (next to the word, after "is", or alone on the next line) or isn't a warning;
     phone numbers after "call", "SMS" and the like are not codes */
  const P=t.split(/(?<=[.!?;])\s+|\n+/);let live=0,code=0;
  P.forEach((x,i)=>{if(!OTPW.test(x))return;const y=x.replace(OTPPHONE," "),c=OTPCODE.test(y)||/^\s*\d{4,8}\s*$/.test(P[i+1]||"");
    if(OTPWARN.test(y)&&!c)return;live++;if(c)code++});
  if(!live)return false;if(code)return true;return !OTPDONE.test(t.replace(OTPLATER," "))}
/* an email's HTML as plain text: no styles or scripts, line breaks kept */
function mailText(h){h=String(h||"");if(!/<[a-z!\/]/i.test(h))return h;
  h=h.replace(/<(style|script|head)[\s\S]*?<\/\1>/gi," ").replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d|table)>/gi,"\n").replace(/<[^>]+>/g," ");
  try{const x=document.createElement("textarea");x.innerHTML=h;h=x.value}catch(e){h=h.replace(/&nbsp;/g," ").replace(/&amp;/g,"&")}
  return h.replace(/[ \t ]+/g," ").replace(/\s*\n\s*/g,"\n").replace(/\n{3,}/g,"\n\n").trim()}
/* once: emails skipped by the old one-time-code check are read again by the next check (last 3 days) */
{const _s46=start;start=function(...a){const r=_s46.apply(this,a);try{if(!S.cfg.v46mail){S.cfg.v46mail=1;const al=S.cfg.qAlias||{},keep=new Set([...(S.cfg.payLog||[]),...(S.cfg.smsq||[]),...(S.cfg.ntfNo||[])].map(x=>String(x&&x.id)).concat(Object.keys(al),Object.values(al).map(String)));
  S.cfg.mailSeen=(S.cfg.mailSeen||[]).filter(id=>keep.has("m:"+id));if(typeof msLS=="function"&&msLS("on")){const l=Date.parse(msLS("last"))||0,b=Date.now()-3*864e5;if(l>b)msLS("last",new Date(b).toISOString())}persist()}}catch(e){console.warn("mail re-read",e)}return r}}
NEW27.splice(0,NEW27.length,"📧 Bank emails and notifications that end with “never share your OTP” are read as payments again (Axis emails were skipped before); the last 3 days of Outlook email are checked again once","📨 Outlook emails are read as plain text, and the hourly check looks at the newest emails first",...NEW27.slice(0,4));
/* the Outlook check reads up to 300 emails (5 pages), so a busy inbox doesn't hide older bank emails */
{const _mg=msGet;msGet=async function(path,...a){const r=await _mg.call(this,path,...a);
  try{if(/^\/messages\?/.test(String(path))&&/(?:%24|\$)top=60\b/.test(String(path))&&r&&Array.isArray(r.value)){let nx=r["@odata.nextLink"],n=0;
    while(nx&&n<4&&String(nx).startsWith(MS.graph+"/")){const r2=await _mg.call(this,String(nx).slice(MS.graph.length),...a);r.value=r.value.concat((r2&&r2.value)||[]);nx=r2&&r2["@odata.nextLink"];n++}}}catch(e){console.warn("outlook next page",e)}return r}}
