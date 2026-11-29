/* ===== Version 40a: the Tamil calendar, holidays and festivals, worked out on the phone ===== */
/* The sun and the moon (Meeus), sunrise and sunset, tithi, star, and the Tamil date. Tamil months start as in
   the Tamil Nadu (Vakya) calendars; tithis and stars are the modern (Thirukanitha) ones. */
const PJ=(()=>{const R=Math.PI/180,N=x=>((x%360)+360)%360,sin=x=>Math.sin(x*R);
  const jd=ms=>ms/864e5+2440587.5;
  function sun(J){const T=(J-2451545)/36525,L0=280.46646+36000.76983*T+0.0003032*T*T,M=357.52911+35999.05029*T-0.0001537*T*T,
    C=(1.914602-0.004817*T-0.000014*T*T)*sin(M)+(0.019993-0.000101*T)*sin(2*M)+0.000289*sin(3*M),O=125.04-1934.136*T;
    return {lon:N(L0+C-0.00569-0.00478*sin(O)),L0,M,T}}
  const ML=[[0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],[0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],
    [2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],[0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],[4,0,-1,0,10675],
    [0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],[2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],[2,0,2,0,3994],[4,0,0,0,3861],
    [2,0,-3,0,3665],[0,1,-2,0,-2689],[2,0,-1,2,-2602],[2,-1,-2,0,2390],[1,0,1,0,-2348],[2,-2,0,0,2236],[0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],
    [2,0,1,-2,-1773],[2,0,0,2,-1595],[4,-1,-1,0,1215],[0,0,2,2,-1110],[3,0,-1,0,-892],[2,1,1,0,-810],[4,-1,-2,0,759],[0,2,-1,0,-713],[2,2,-1,0,-700],
    [2,1,-2,0,691],[2,-1,0,-2,596],[4,0,1,0,549],[0,0,4,0,537],[4,-1,0,0,520],[1,0,-2,0,-487],[2,1,0,-2,-399],[0,0,2,-2,-381],[1,1,1,0,351],[3,0,-2,0,-340],
    [4,0,-3,0,330],[2,-1,2,0,327],[0,2,1,0,-323],[1,1,-1,0,299],[2,0,3,0,294]];
  function moon(J){const T=(J-2451545)/36525,T2=T*T,T3=T2*T,T4=T3*T;
    const Lp=218.3164477+481267.88123421*T-0.0015786*T2+T3/538841-T4/65194000,D=297.8501921+445267.1114034*T-0.0018819*T2+T3/545868-T4/113065000,
      M=357.5291092+35999.0502909*T-0.0001536*T2+T3/24490000,Mp=134.9633964+477198.8675055*T+0.0087414*T2+T3/69699-T4/14712000,
      F=93.2720950+483202.0175233*T-0.0036539*T2-T3/3526000+T4/863310000,E=1-0.002516*T-0.0000074*T2,A1=119.75+131.849*T,A2=53.09+479264.290*T;
    let s=0;for(const [d,m,mp,f,c] of ML){const e=Math.abs(m)==1?E:Math.abs(m)==2?E*E:1;s+=c*e*sin(d*D+m*M+mp*Mp+f*F)}
    s+=3958*sin(A1)+1962*sin(Lp-F)+318*sin(A2);return N(Lp+s/1e6-0.00478*sin(125.04452-1934.136261*T))}
  const ayan=J=>{const T=(J-2451545)/36525;return 23.857092+1.396971278*T+0.000308889*T*T};
  const sid=(lon,J)=>N(lon-ayan(J));
  /* the Vakya-style sun that the Tamil Nadu calendars use for the start of each month */
  const vsun=ms=>{const A=jd(ms)-588465.5+0.32,m=((A/365.258756484)%1)*360;return N(m-Math.asin(0.0388*Math.sin((m-77.5)*R))/R)};
  function riseSet(y,mo,d,lat,lon,tz){let noon=Date.UTC(y,mo-1,d,12)-tz*36e5,out=[0,0];
    for(let k=0;k<2;k++){const S=sun(jd(noon)),T=S.T,e=23.439291-0.0130042*T,y2=Math.tan(e/2*R)**2,ec=0.016708634-0.000042037*T,L0=S.L0*R,M=S.M*R,
      eot=4/R*(y2*Math.sin(2*L0)-2*ec*Math.sin(M)+4*ec*y2*Math.sin(M)*Math.cos(2*L0)-0.5*y2*y2*Math.sin(4*L0)-1.25*ec*ec*Math.sin(2*M)),
      dec=Math.asin(Math.sin(e*R)*Math.sin(S.lon*R)),ch=(Math.sin(-0.833*R)-Math.sin(lat*R)*Math.sin(dec))/(Math.cos(lat*R)*Math.cos(dec)),H=Math.acos(Math.max(-1,Math.min(1,ch)))/R,
      sn=Date.UTC(y,mo-1,d)+(720-4*lon-eot)*6e4;noon=sn;out=[sn-4*H*6e4,sn+4*H*6e4]}
    return out}
  const elong=ms=>{const J=jd(ms);return N(moon(J)-sun(J).lon)};
  const tithi=ms=>Math.floor(elong(ms)/12);
  const nak=ms=>{const J=jd(ms);return Math.floor(sid(moon(J),J)/(360/27))};
  const rasi=ms=>{const J=jd(ms);return Math.floor(sid(sun(J).lon,J)/30)};
  const vrasi=ms=>Math.floor(vsun(ms)/30);
  const sunSid=ms=>{const J=jd(ms);return sid(sun(J).lon,J)};
  /* when a steadily growing angle next passes a step: the end of a tithi or a star */
  function endOf(ms,f,step){const v0=f(ms),target=(Math.floor(v0/step)+1)*step,g=t=>{let v=f(t);if(v<v0-180)v+=360;return v};let a=ms,b=ms+30*36e5;if(g(b)<target)b=ms+44*36e5;
    for(let i=0;i<30;i++){const m=(a+b)/2;if(g(m)>=target)b=m;else a=m}return b}
  const tithiEnd=ms=>endOf(ms,elong,12);
  const nakEnd=ms=>endOf(ms,t=>{const J=jd(t);return sid(moon(J),J)},360/27);
  return {jd,sun,moon,ayan,sid,vsun,riseSet,elong,tithi,nak,rasi,vrasi,sunSid,tithiEnd,nakEnd}})();

const TC=(()=>{const TN={lat:13.0827,lon:80.2707,tz:5.5},p2=n=>String(n).padStart(2,"0"),isoU=t=>{const d=new Date(t);return d.getUTCFullYear()+"-"+p2(d.getUTCMonth()+1)+"-"+p2(d.getUTCDate())};
  const PLACES={doha:["Doha",25.2854,51.531,3],chennai:["Chennai",13.0827,80.2707,5.5],madurai:["Madurai",9.9252,78.1198,5.5],coimbatore:["Coimbatore",11.0168,76.9558,5.5],
    trichy:["Tiruchirappalli",10.7905,78.7047,5.5],salem:["Salem",11.6643,78.146,5.5],tirunelveli:["Tirunelveli",8.7139,77.7567,5.5],bengaluru:["Bengaluru",12.9716,77.5946,5.5],dubai:["Dubai",25.2048,55.2708,4]};
  const MON=[["Chithirai","சித்திரை"],["Vaikasi","வைகாசி"],["Aani","ஆனி"],["Aadi","ஆடி"],["Avani","ஆவணி"],["Purattasi","புரட்டாசி"],["Aippasi","ஐப்பசி"],["Karthigai","கார்த்திகை"],["Margazhi","மார்கழி"],["Thai","தை"],["Maasi","மாசி"],["Panguni","பங்குனி"]];
  const STAR=[["Ashwini","அசுவினி"],["Bharani","பரணி"],["Karthigai","கார்த்திகை"],["Rohini","ரோகிணி"],["Mirugasirisham","மிருகசீரிடம்"],["Thiruvathirai","திருவாதிரை"],["Punarpoosam","புனர்பூசம்"],["Poosam","பூசம்"],["Ayilyam","ஆயில்யம்"],
    ["Magam","மகம்"],["Pooram","பூரம்"],["Uthiram","உத்திரம்"],["Hastham","அஸ்தம்"],["Chithirai","சித்திரை"],["Swathi","சுவாதி"],["Visakam","விசாகம்"],["Anusham","அனுஷம்"],["Kettai","கேட்டை"],["Moolam","மூலம்"],
    ["Pooradam","பூராடம்"],["Uthiradam","உத்திராடம்"],["Thiruvonam","திருவோணம்"],["Avittam","அவிட்டம்"],["Sadhayam","சதயம்"],["Poorattathi","பூரட்டாதி"],["Uthirattathi","உத்திரட்டாதி"],["Revathi","ரேவதி"]];
  const TITHI=[["Prathamai","பிரதமை"],["Dwitiyai","துவிதியை"],["Thrithiyai","திருதியை"],["Chathurthi","சதுர்த்தி"],["Panchami","பஞ்சமி"],["Sashti","சஷ்டி"],["Sapthami","சப்தமி"],["Ashtami","அஷ்டமி"],
    ["Navami","நவமி"],["Dasami","தசமி"],["Ekadasi","ஏகாதசி"],["Dwadasi","துவாதசி"],["Thrayodasi","திரயோதசி"],["Chathurdasi","சதுர்த்தசி"],["Pournami","பௌர்ணமி"]];
  const WD=[["Sunday","ஞாயிறு"],["Monday","திங்கள்"],["Tuesday","செவ்வாய்"],["Wednesday","புதன்"],["Thursday","வியாழன்"],["Friday","வெள்ளி"],["Saturday","சனி"]];
  const YRS="Prabhava பிரபவ|Vibhava விபவ|Shukla சுக்ல|Pramodhootha பிரமோதூத|Prajothpatti பிரசோற்பத்தி|Angirasa ஆங்கீரச|Srimukha ஸ்ரீமுக|Bhava பவ|Yuva யுவ|Dhaathu தாது|Eesvara ஈஸ்வர|Vehudhanya வெகுதானிய|Pramathi பிரமாதி|Vikrama விக்கிரம|Vishu விஷு|Chitrabhanu சித்திரபானு|Subhanu சுபானு|Thaarana தாரண|Paarthiba பார்த்திப|Viya விய|Sarvajith சர்வஜித்|Sarvadhari சர்வதாரி|Virodhi விரோதி|Vikruthi விக்ருதி|Kara கர|Nandhana நந்தன|Vijaya விஜய|Jaya ஜய|Manmatha மன்மத|Dhunmuki துன்முகி|Hevilambi ஹேவிளம்பி|Vilambi விளம்பி|Vikari விகாரி|Sarvari சார்வரி|Plava பிலவ|Subakrith சுபகிருது|Sobakrith சோபகிருது|Krodhi குரோதி|Visuvaavasu விசுவாவசு|Parabhava பராபவ|Plavanga பிலவங்க|Keelaka கீலக|Saumya சௌமிய|Sadharana சாதாரண|Virodhikrithu விரோதிகிருது|Paridhabi பரிதாபி|Pramadhicha பிரமாதீச|Aanandha ஆனந்த|Rakshasa ராட்சச|Nala நள|Pingala பிங்கள|Kalayukthi காளயுக்தி|Siddharthi சித்தார்த்தி|Raudhri ரௌத்திரி|Dhunmathi துன்மதி|Dhundubhi துந்துபி|Rudhrodhgaari ருத்ரோத்காரி|Raktakshi ரக்தாட்சி|Krodhana குரோதன|Akshaya அட்சய".split("|").map(s=>{const i=s.indexOf(" ");return [s.slice(0,i),s.slice(i+1)]});
  /* the days of a year (and a little around it) in Tamil Nadu */
  const YC={};
  function days(Y){if(YC[Y])return YC[Y];const out=[],s=Date.UTC(Y-1,10,1),e=Date.UTC(Y+1,1,15);
    for(let t=s;t<=e;t+=864e5){const d=new Date(t),[sr,ss]=PJ.riseSet(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate(),TN.lat,TN.lon,TN.tz),n=new Date(t+864e5),
        [sr2]=PJ.riseSet(n.getUTCFullYear(),n.getUTCMonth()+1,n.getUTCDate(),TN.lat,TN.lon,TN.tz),day=ss-sr,K={sr,pur:sr+0.4*day,noon:sr+0.5*day,apa:sr+0.7*day,ss,pra:ss+36e5,moon:ss+3*36e5,nis:(ss+sr2)/2},mt={},mn={},ml={};
      out.push({d:isoU(t),wd:d.getUTCDay(),sr,ss,sr2,day,K,tm:PJ.vrasi(ss),t:k=>mt[k]!=null?mt[k]:(mt[k]=PJ.tithi(K[k])),n:k=>mn[k]!=null?mn[k]:(mn[k]=PJ.nak(K[k])),
        lm:k=>{if(ml[k]!=null)return ml[k];const tt=K[k],e=PJ.elong(tt);return ml[k]=(PJ.rasi(tt-e/12.1907*864e5)+1)%12}})}
    out.forEach((o,i)=>{o.td=i&&out[i-1].tm==o.tm?out[i-1].td+1:i?1:15});
    const by={};out.forEach((o,i)=>{o.i=i;by[o.d]=o});out.by=by;return YC[Y]=out}
  const dayOf=iso=>{const y=+String(iso).slice(0,4);return y>1900&&y<2200?days(y).by[iso]:null};
  /* the Tamil date of a day: month, day and the year of the 60-year cycle */
  function tamil(iso){const o=dayOf(iso);if(!o)return null;const y=+iso.slice(0,4),c1=days(y).find(x=>x.d.slice(0,4)==String(y)&&x.tm==0&&x.td==1),ty=c1&&iso>=c1.d?y:y-1;
    return {m:o.tm,d:o.td,y:((ty-1987)%60+60)%60,wd:o.wd}}
  const tOn=(D,i,X,k)=>{const a=D[i].t(k);if(a==X)return true;const b=D[i+1]&&D[i+1].t(k);return a==(X+29)%30&&b==(X+1)%30};
  const nOn=(D,i,X)=>{const a=D[i].n("sr");if(a==X)return true;const b=D[i+1]&&D[i+1].n("sr");return a==(X+26)%27&&b==(X+1)%27};
  const frac=(o,X)=>{let k=0;for(let j=0;j<12;j++)if(PJ.nak(o.sr+o.day*(j+0.5)/12)==X)k++;return k/12};
  /* Tamil festivals of a year, by the rules the Tamil calendars use */
  const FC={};
  function fest(Y){if(FC[Y])return FC[Y];const D=days(Y),R=[],inY=o=>o&&o.d.slice(0,4)==String(Y),seen=new Set();
    const add=(o,k,n,ta)=>{if(!inY(o)||seen.has(o.d+k))return;seen.add(o.d+k);R.push({d:o.d,k,n,ta})};
    const tday=(tm,n)=>D.filter(o=>o.tm==tm&&o.td==n);
    /* by lunar month (amanta) and tithi at a part of the day */
    const lun=(lm,X,k,n,ta)=>{for(let i=1;i<D.length-1;i++){const o=D[i];if(tOn(D,i,X,k)&&(o.lm(k)==lm||D[i+1].lm(k)==lm&&o.t(k)!=X)){add(o,"fest",n,ta);i+=20}}};
    /* by Tamil month and tithi */
    const stt=(tm,X,k,n,ta)=>{let last=-99;for(let i=1;i<D.length-1;i++){const o=D[i];if(o.tm==tm&&tOn(D,i,X,k)&&i-last>20){add(o,"fest",n,ta);last=i}}};
    /* by Tamil month and star: with the full moon (the star's day nearest it, most of the daytime), or the later one */
    const star=(tm,X,n,ta,full)=>{const groups=[];D.forEach((o,i)=>{if(o.tm!=tm||i>=D.length-1)return;const g=groups.find(g=>i-g.i0<40);const c=full?frac(o,X)>0:nOn(D,i,X);if(!c)return;if(g)g.c.push(o);else groups.push({i0:i,c:[o]})});
      groups.forEach(g=>{let c;if(full){const fm=D.filter(o=>o.tm==tm&&Math.abs(o.i-g.i0)<35&&o.t("noon")==14)[0],best=g.c.filter(o=>frac(o,X)>=0.5);const L=best.length?best:g.c.sort((a,b)=>frac(b,X)-frac(a,X)).slice(0,1);
          c=fm?L.sort((a,b)=>Math.abs(a.i-fm.i)-Math.abs(b.i-fm.i))[0]:L[0]}else c=g.c[g.c.length-1];add(c,"fest",n,ta)})};
    tday(9,1).forEach(th=>{add(D[th.i-1],"fest","Bhogi","போகி");add(th,"fest","Thai Pongal","தைப்பொங்கல்");add(D[th.i+1],"fest","Mattu Pongal","மாட்டுப் பொங்கல்");add(D[th.i+2],"fest","Kaanum Pongal","காணும் பொங்கல்")});
    stt(9,29,"noon","Thai Amavasai","தை அமாவாசை");lun(10,6,"sr","Ratha Sapthami","ரத சப்தமி");star(9,7,"Thai Poosam","தைப்பூசம்",1);lun(10,28,"nis","Maha Shivaratri","மகா சிவராத்திரி");
    star(10,9,"Masi Magam","மாசி மகம்",1);
    D.forEach((o,i)=>{if(i&&o.tm==11&&D[i-1].tm==10){for(let j=i-2;j<=i;j++){const a=D[j];if(a&&PJ.vrasi(a.sr2)==11&&PJ.vrasi(a.sr)==10){add(a,"fest","Karadaiyan Nombu","காரடையான் நோன்பு");break}}}});
    lun(0,0,"sr","Ugadi (Telugu New Year)","யுகாதி");lun(0,8,"noon","Sri Rama Navami","ஸ்ரீ ராம நவமி");star(11,11,"Panguni Uthiram","பங்குனி உத்திரம்",1);
    tday(0,1).forEach(o=>add(o,"fest","Tamil New Year","தமிழ்ப் புத்தாண்டு"));lun(1,2,"pur","Akshaya Tritiya","அட்சய திருதியை");stt(0,14,"noon","Chithra Pournami","சித்ரா பௌர்ணமி");
    star(1,15,"Vaikasi Visakam","வைகாசி விசாகம்",1);tday(3,1).forEach(o=>add(o,"fest","Aadi Pirappu","ஆடிப் பிறப்பு"));tday(3,18).forEach(o=>add(o,"fest","Aadi Perukku","ஆடிப்பெருக்கு"));
    stt(3,29,"noon","Aadi Amavasai","ஆடி அமாவாசை");star(3,10,"Aadi Pooram","ஆடிப்பூரம்",0);lun(4,14,"apa","Avani Avittam","ஆவணி அவிட்டம்");
    for(let i=1;i<D.length-1;i++)if(tOn(D,i,14,"sr")&&D[i].lm("sr")==4){let j=i;while(j>0&&D[j].wd!=5)j--;add(D[j],"fest","Varalakshmi Vratham","வரலட்சுமி விரதம்");i+=20}
    lun(4,22,"sr","Krishna Jayanthi","கிருஷ்ண ஜெயந்தி");lun(5,3,"noon","Vinayagar Chathurthi","விநாயகர் சதுர்த்தி");lun(5,29,"noon","Mahalaya Amavasai","மகாளய அமாவாசை");
    lun(6,0,"sr","Navaratri begins","நவராத்திரி ஆரம்பம்");lun(6,8,"apa","Saraswathi Pooja · Ayudha Pooja","சரஸ்வதி பூஜை · ஆயுத பூஜை");lun(6,9,"apa","Vijayadasami","விஜயதசமி");
    lun(6,28,"sr","Deepavali","தீபாவளி");lun(7,5,"sr","Kanda Sashti (Soora Samharam)","கந்த சஷ்டி (சூரசம்ஹாரம்)");star(7,2,"Karthigai Deepam","கார்த்திகை தீபம்",1);
    stt(8,10,"sr","Vaikunta Ekadasi","வைகுண்ட ஏகாதசி");star(8,5,"Arudra Darisanam","ஆருத்ரா தரிசனம்",1);stt(8,29,"noon","Hanuman Jayanthi","அனுமன் ஜெயந்தி");
    {let a=0,b=0;D.forEach(o=>{if(!inY(o))return;const s=PJ.sunSid(o.sr2);if(!a&&s>=20&&s<26)a=o;if(!b&&s>=43.3333&&s<48)b=o});if(a)add(a,"fest","Agni Nakshatram begins","அக்னி நட்சத்திரம் ஆரம்பம்");if(b)add(b,"fest","Agni Nakshatram ends","அக்னி நட்சத்திரம் நிறைவு")}
    return FC[Y]=R.sort((a,b)=>a.d.localeCompare(b.d))}
  /* fasting and temple days of a year */
  const VC={};
  const FAST={pournami:["Pournami","பௌர்ணமி","🌕"],amavasai:["Amavasai","அமாவாசை","🌑"],ekadasi:["Ekadasi","ஏகாதசி","🙏"],pradosham:["Pradosham","பிரதோஷம்","🔱"],sashti:["Sashti","சஷ்டி","🦚"],
    sankatahara:["Sankatahara Chathurthi","சங்கடஹர சதுர்த்தி","🐘"],shivaratri:["Masa Shivaratri","மாத சிவராத்திரி","🔱"],karthigai:["Karthigai","கார்த்திகை","🪔"],purattasi:["Purattasi Saturday","புரட்டாசி சனி","🛕"],aadi:["Aadi Friday","ஆடி வெள்ளி","🌺"]};
  function fasts(Y){if(VC[Y])return VC[Y];const D=days(Y),R=[],inY=o=>o.d.slice(0,4)==String(Y);
    /* two days in a row at that part of the day: the one it covers more of in daylight */
    const tf=(o,x)=>{let k=0;for(let j=0;j<12;j++)if(PJ.tithi(o.sr+o.day*(j+0.5)/12)==x)k++;return k};
    const run=(key,X,k)=>{let last=-99;for(let i=1;i<D.length-1;i++){if(i-last>4&&X.some(x=>tOn(D,i,x,k))){let j=i;const x=X.find(x=>tOn(D,i,x,k));if(D[i+2]&&tOn(D,i+1,x,k)&&tf(D[i+1],x)>tf(D[i],x))j=i+1;last=j;i=j;const o=D[j];if(inY(o))R.push({d:o.d,k:"fast",f:key,n:FAST[key][0],ta:FAST[key][1]})}}};
    run("pournami",[14],"noon");run("amavasai",[29],"noon");run("ekadasi",[10,25],"sr");run("pradosham",[12,27],"ss");run("sashti",[5],"sr");run("sankatahara",[18],"moon");run("shivaratri",[28],"nis");
    {let last=-99;for(let i=1;i<D.length-1;i++){const o=D[i];if(i-last>4&&nOn(D,i,2)){last=i;if(inY(o))R.push({d:o.d,k:"fast",f:"karthigai",n:FAST.karthigai[0],ta:FAST.karthigai[1]})}}}
    D.forEach(o=>{if(!inY(o))return;if(o.tm==5&&o.wd==6)R.push({d:o.d,k:"fast",f:"purattasi",n:FAST.purattasi[0],ta:FAST.purattasi[1]});if(o.tm==3&&o.wd==5)R.push({d:o.d,k:"fast",f:"aadi",n:FAST.aadi[0],ta:FAST.aadi[1]})});
    return VC[Y]=R.sort((a,b)=>a.d.localeCompare(b.d))}
  /* the day's tithi and star with their end times, sunrise, sunset and Rahu kalam at a place */
  function panch(iso,place){const P=PLACES[place]||PLACES.doha,[y,m,d]=iso.split("-").map(Number),[sr,ss]=PJ.riseSet(y,m,d,P[1],P[2],P[3]),day=ss-sr,wd=new Date(Date.UTC(y,m-1,d)).getUTCDay();
    const seg=n=>[sr+day*(n-1)/8,sr+day*n/8],t=PJ.tithi(sr),te=PJ.tithiEnd(sr),n=PJ.nak(sr),ne=PJ.nakEnd(sr);
    return {place:P[0],tz:P[3],sr,ss,wd,t,te,t2:(t+1)%30,n,ne,n2:(n+1)%27,rahu:seg([8,2,7,5,6,4,3][wd]),yama:seg([5,4,3,2,1,7,6][wd]),kuli:seg([7,6,5,4,3,2,1][wd])}}
  /* tithi and star days by rule, for reminders that follow the Tamil calendar */
  /* the Tamil month that begins in a year (Margazhi runs into January), and the star or tithi day in it; twice in the month: the second */
  const mInst=(Y,tm)=>{const D=days(Y),s=D.find(o=>o.d.slice(0,4)==String(Y)&&o.tm==tm&&o.td==1);return s?D.filter(o=>o.i>=s.i&&o.i<s.i+33&&o.tm==tm):[]};
  function starDay(Y,tm,X){const D=days(Y),C=mInst(Y,tm).filter(o=>o.i<D.length-1&&nOn(D,o.i,X));return C.length?C[C.length-1].d:""}
  function tithiDay(Y,tm,X){const D=days(Y),C=mInst(Y,tm).filter(o=>o.i<D.length-1&&tOn(D,o.i,X,"apa"));return C.length?C[C.length-1].d:""}
  const tithiName=(t,ta)=>{const p=t<15?(ta?"வளர்பிறை":"Valarpirai"):(ta?"தேய்பிறை":"Theipirai"),i=t%15,nm=t==29?(ta?"அமாவாசை":"Amavasai"):TITHI[i][ta?1:0];return t==14||t==29?nm:p+" "+nm};
  return {PLACES,MON,STAR,TITHI,WD,YRS,FAST,days,dayOf,tamil,fest,fasts,panch,starDay,tithiDay,tithiName}})();

/* ---------- holidays: Qatar, Tamil Nadu (government list) and India ---------- */
const HOLK={qa:["Qatar holiday","கத்தார் விடுமுறை"],qab:["Qatar banks closed","கத்தார் வங்கி விடுமுறை"],tn:["Tamil Nadu holiday","தமிழ்நாடு விடுமுறை"],tnb:["Tamil Nadu banks closed","தமிழ்நாடு வங்கி விடுமுறை"],in:["India national holiday","இந்திய தேசிய விடுமுறை"]};
const HOLD={
  2026:"01-01 tn New Year's Day|01-15 tn Pongal|01-16 tn Thiruvalluvar Day|01-17 tn Uzhavar Thirunal|01-26 in Republic Day|02-01 tn Thai Poosam|03-19 tn Telugu New Year|03-21 tn Ramzan (Idul Fitr)|03-31 tn Mahaveer Jayanthi|04-01 tnb Annual closing of bank accounts|04-03 tn Good Friday|04-14 tn Tamil New Year · Dr. Ambedkar's Birthday|05-01 tn May Day|05-28 tn Bakrid (Idul Azha)|06-26 tn Muharram|08-15 in Independence Day|08-26 tn Milad-un-Nabi|09-04 tn Krishna Jayanthi|09-14 tn Vinayagar Chathurthi|10-02 in Gandhi Jayanthi|10-19 tn Ayudha Pooja|10-20 tn Vijayadasami|11-08 tn Deepavali|12-25 tn Christmas"+
    "|02-10 qa National Sports Day|03-01 qab March bank holiday|03-20 qa Eid al-Fitr|03-21 qa Eid al-Fitr holiday|03-22 qa Eid al-Fitr holiday|05-27 qa Eid al-Adha|05-28 qa Eid al-Adha holiday|05-29 qa Eid al-Adha holiday|12-18 qa Qatar National Day",
  2027:"01-01 tn New Year's Day|01-15 tn Pongal|01-16 tn Thiruvalluvar Day|01-17 tn Uzhavar Thirunal|01-22 tn Thai Poosam|01-26 in Republic Day|03-10 tn Ramzan (Idul Fitr)|03-26 tn Good Friday|04-01 tnb Annual closing of bank accounts|04-07 tn Telugu New Year|04-14 tn Tamil New Year · Dr. Ambedkar's Birthday|04-19 tn Mahaveer Jayanthi|05-01 tn May Day|05-17 tn Bakrid (Idul Azha)|06-15 tn Muharram|08-15 in Independence Day · Milad-un-Nabi|08-25 tn Krishna Jayanthi|09-04 tn Vinayagar Chathurthi|10-02 in Gandhi Jayanthi|10-08 tn Ayudha Pooja|10-09 tn Vijayadasami|10-28 tn Deepavali|12-25 tn Christmas"+
    "|02-09 qa National Sports Day|03-07 qab March bank holiday|03-10 qa Eid al-Fitr (expected)|03-11 qa Eid al-Fitr holiday (expected)|03-12 qa Eid al-Fitr holiday (expected)|05-16 qa Eid al-Adha (expected)|05-17 qa Eid al-Adha holiday (expected)|05-18 qa Eid al-Adha holiday (expected)|12-18 qa Qatar National Day"};
/* Islamic dates from the tabular calendar (a day either way), Easter by the usual rule */
const hijriJD=(y,m,d)=>d+Math.ceil(29.5*(m-1))+(y-1)*354+Math.floor((3+11*y)/30)+1948439.5-1;
const jdIso=j=>{const t=(j-2440587.5)*864e5;return new Date(t+432e5).toISOString().slice(0,10)};
function hijriIn(Y,m,d){const L=[];for(let h=Y-580;h<=Y-576;h++){const s=jdIso(hijriJD(h,m,d));if(s.slice(0,4)==String(Y))L.push(s)}return L}
function easter(Y){const a=Y%19,b=Math.floor(Y/100),c=Y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return Y+"-"+String(mo).padStart(2,"0")+"-"+String(da).padStart(2,"0")}
const isoAdd=(s,n)=>new Date(Date.parse(s)+n*864e5).toISOString().slice(0,10);
const HC={};
function holidays(Y){if(HC[Y])return HC[Y];let L=[];
  if(HOLD[Y])L=HOLD[Y].split("|").map(s=>{const m=s.match(/^(\d\d-\d\d) (\w+) (.+)$/);return {d:Y+"-"+m[1],k:"hol",h:m[2],n:m[3]}});
  else{const F=TC.fest(Y),fd=n=>(F.find(x=>x.n==n)||{}).d,add=(d,h,n)=>d&&L.push({d,k:"hol",h,n});const e=" (expected)";
    add(Y+"-01-01","tn","New Year's Day");add(fd("Thai Pongal"),"tn","Pongal");add(fd("Mattu Pongal"),"tn","Thiruvalluvar Day");add(fd("Kaanum Pongal"),"tn","Uzhavar Thirunal");add(Y+"-01-26","in","Republic Day");
    add(fd("Thai Poosam"),"tn","Thai Poosam");add(fd("Ugadi (Telugu New Year)"),"tn","Telugu New Year");hijriIn(Y,10,1).forEach(d=>{add(d,"tn","Ramzan (Idul Fitr)"+e);add(d,"qa","Eid al-Fitr"+e);add(isoAdd(d,1),"qa","Eid al-Fitr holiday"+e);add(isoAdd(d,2),"qa","Eid al-Fitr holiday"+e)});
    add(Y+"-04-01","tnb","Annual closing of bank accounts");add(isoAdd(easter(Y),-2),"tn","Good Friday");add(Y+"-04-14","tn","Tamil New Year · Dr. Ambedkar's Birthday");add(Y+"-05-01","tn","May Day");
    hijriIn(Y,12,10).forEach(d=>{add(d,"tn","Bakrid (Idul Azha)"+e);add(d,"qa","Eid al-Adha"+e);add(isoAdd(d,1),"qa","Eid al-Adha holiday"+e);add(isoAdd(d,2),"qa","Eid al-Adha holiday"+e)});
    hijriIn(Y,1,10).forEach(d=>add(d,"tn","Muharram"+e));add(Y+"-08-15","in","Independence Day");hijriIn(Y,3,12).forEach(d=>add(d,"tn","Milad-un-Nabi"+e));
    add(fd("Krishna Jayanthi"),"tn","Krishna Jayanthi");add(fd("Vinayagar Chathurthi"),"tn","Vinayagar Chathurthi");add(Y+"-10-02","in","Gandhi Jayanthi");
    add(fd("Saraswathi Pooja · Ayudha Pooja"),"tn","Ayudha Pooja");add(fd("Vijayadasami"),"tn","Vijayadasami");add(fd("Deepavali"),"tn","Deepavali");add(Y+"-12-25","tn","Christmas");
    /* Qatar: Sports Day is the second Tuesday of February, banks close on the first Sunday of March */
    {const f=new Date(Date.UTC(Y,1,1)),off=(2-f.getUTCDay()+7)%7;add(Y+"-02-"+String(1+off+7).padStart(2,"0"),"qa","National Sports Day")}
    {const f=new Date(Date.UTC(Y,2,1)),off=(7-f.getUTCDay())%7;add(Y+"-03-"+String(1+off).padStart(2,"0"),"qab","March bank holiday")}
    add(Y+"-12-18","qa","Qatar National Day")}
  return HC[Y]=L.sort((a,b)=>a.d.localeCompare(b.d))}
