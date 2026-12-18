{
/* =====================================================================
   Switchyard v4 dataset. One deterministic model every screen reads:
   ~39,400 payments (yesterday in full, today 00:00–11:02), customers,
   cards with BINs and issuers, decline codes, provider fees.
   Today's totals are pinned to the numbers the product quotes:
   12,480 payments · 11,756 approved (94.2%) · 188 recovered of 212
   cascades · 536 failed · 41 pending · 23 refunded · 147 abandoned.
   ===================================================================== */
let s0=20261125;const R=()=>(s0=(s0*48271)%2147483647)/2147483647;
const pick=a=>a[Math.floor(R()*a.length)];
const wpick=(items,wkey=1)=>{let t=0;for(const x of items)t+=x[wkey];let r=R()*t;for(const x of items){r-=x[wkey];if(r<=0)return x}return items[items.length-1]};
const NOW=11*3600+2*60; /* 11:02 */

/* ---------- reference ---------- */
const CUR={GBP:{sym:'£',eur:1.17},EUR:{sym:'€',eur:1},BRL:{sym:'R$',eur:.17},USD:{sym:'$',eur:.94},PLN:{sym:'zł',eur:.23},SEK:{sym:'kr',eur:.087},CZK:{sym:'Kč',eur:.04}};
const COUNTRY={GB:'United Kingdom',DE:'Germany',FR:'France',NL:'Netherlands',PL:'Poland',BR:'Brazil',PT:'Portugal',ES:'Spain',IT:'Italy',SE:'Sweden',CZ:'Czechia',IE:'Ireland',AT:'Austria',BE:'Belgium'};
const NAMES={
GB:[['Oliver','Amelia','Harry','Isla','Jack','Ava','George','Freya','Noah','Mia','Charlie','Grace','Ben','Chloe','Thomas','Hannah','James','Emily','Daniel','Sophie','Priya','Amara','Ahmed','Rohan'],['Smith','Jones','Taylor','Brown','Williams','Wilson','Evans','Thomas','Roberts','Walker','Wright','Carter','Hughes','Patel','Khan','Okafor','Natarajan','Rahman','Clarke','Murphy','Bennett','Hall']],
IE:[['Seán','Aoife','Ciarán','Niamh','Conor','Siobhán','Liam','Róisín'],['Murphy','Kelly','O’Brien','Walsh','Byrne','Ryan','Doyle','Kennedy']],
DE:[['Jonas','Lena','Lukas','Hannah','Felix','Lea','Maximilian','Nina','Paul','Laura','Leon','Sophie','Tim','Anna'],['Müller','Schmidt','Schneider','Fischer','Weber','Becker','Wagner','Hoffmann','Vogel','Weiss','Koch','Richter']],
AT:[['Florian','Katharina','Matthias','Julia'],['Gruber','Huber','Bauer','Pichler']],
FR:[['Lucas','Chloé','Hugo','Manon','Louis','Camille','Jules','Inès','Arthur','Léa'],['Martin','Bernard','Dubois','Moreau','Laurent','Simon','Michel','Lefèvre','Leroy','Girard']],
BE:[['Thomas','Emma','Arne','Lotte'],['Peeters','Janssens','Maes','Dubois']],
NL:[['Daan','Sanne','Bram','Fleur','Lars','Julia','Sem','Noor'],['de Jong','Jansen','de Vries','van Dijk','Bakker','Visser','Smit','Meijer']],
PL:[['Jakub','Zuzanna','Kacper','Julia','Michał','Maja','Daniel','Ola'],['Nowak','Kowalski','Wiśniewski','Wójcik','Kamiński','Lewandowski','Zieliński','Szymański']],
CZ:[['Marek','Tereza','Jan','Eliška','Tomáš','Adéla'],['Novák','Svoboda','Novotný','Dvořák','Černý','Procházka']],
BR:[['Lucas','Ana','Rafael','Beatriz','Gabriel','Mariana','Tomás','Larissa','Pedro','Júlia','Matheus','Camila'],['Silva','Santos','Oliveira','Souza','Costa','Ferreira','Pereira','Rodrigues','Almeida','Lima','Carvalho','Ribeiro']],
PT:[['Tiago','Inês','Duarte','Beatriz','Rodrigo','Leonor'],['Silva','Duarte','Ferreira','Costa','Martins','Sousa']],
ES:[['Pablo','Lucía','Álvaro','Carmen','Diego','Elena'],['García','Fernández','López','Martínez','Sánchez','Romero']],
IT:[['Luca','Giulia','Matteo','Chiara','Lorenzo','Sofia'],['Rossi','Bianchi','Romano','Colombo','Ricci','Marino']],
SE:[['Oskar','Freya','Erik','Astrid','Elias','Maja'],['Lindqvist','Andersson','Johansson','Karlsson','Nilsson','Hansen']],
};
/* issuers and BIN ranges (illustrative) */
const ISS={
GB:[['Barclays','465858','Visa','debit'],['HSBC UK','454638','Visa','debit'],['Lloyds Bank','492181','Visa','debit'],['NatWest','475183','Visa','debit'],['Monzo','535522','Mastercard','debit'],['Starling','535481','Mastercard','debit'],['Revolut','539123','Mastercard','debit'],['Santander UK','430532','Visa','debit'],['Barclaycard','543460','Mastercard','credit'],['American Express UK','374288','Amex','credit']],
IE:[['Bank of Ireland','465942','Visa','debit'],['AIB','483397','Visa','debit']],
DE:[['Deutsche Bank','520073','Mastercard','debit'],['Commerzbank','465226','Visa','debit'],['N26','535600','Mastercard','debit'],['DKB','432171','Visa','credit'],['Sparkasse','523602','Mastercard','debit']],
AT:[['Erste Bank','515749','Mastercard','debit']],
FR:[['BNP Paribas','497010','Visa','debit'],['Société Générale','497411','Visa','debit'],['Crédit Agricole','513283','Mastercard','debit'],['Boursorama','497846','Visa','debit']],
BE:[['KBC','479180','Visa','debit']],
NL:[['ING','535118','Mastercard','debit'],['ABN AMRO','445093','Visa','debit'],['Rabobank','524892','Mastercard','debit']],
PL:[['PKO BP','427781','Visa','debit'],['mBank','535470','Mastercard','debit'],['Pekao','516878','Mastercard','debit']],
CZ:[['Česká spořitelna','479052','Visa','debit'],['ČSOB','535522','Mastercard','debit']],
BR:[['Nubank','516292','Mastercard','credit'],['Itaú','411158','Visa','credit'],['Bradesco','422061','Visa','debit']],
PT:[['Millennium bcp','491788','Visa','debit'],['Caixa Geral','516310','Mastercard','debit']],
ES:[['CaixaBank','459850','Visa','debit'],['BBVA','454881','Visa','debit'],['Santander','516732','Mastercard','debit']],
IT:[['Intesa Sanpaolo','402360','Visa','debit'],['UniCredit','535180','Mastercard','debit']],
SE:[['Nordea','457131','Visa','debit'],['SEB','516721','Mastercard','debit'],['Swedbank','492500','Visa','debit']],
};
const BANKS={GB:['Barclays','HSBC UK','Lloyds Bank','NatWest','Monzo','Starling','Santander UK','Nationwide'],NL:['ING','ABN AMRO','Rabobank','bunq'],DE:['Deutsche Bank','N26','Commerzbank','Sparkasse'],FR:['BNP Paribas','Société Générale','Crédit Agricole'],ES:['CaixaBank','BBVA','Santander'],IT:['Intesa Sanpaolo','UniCredit'],BE:['KBC','Belfius'],AT:['Erste Bank'],PL:['PKO BP','mBank'],SE:['Nordea','SEB','Swedbank'],IE:['Bank of Ireland','AIB'],PT:['Millennium bcp','Caixa Geral'],CZ:['Česká spořitelna']};

/* decline codes: [code, reason, soft?, applies to] */
const DECL={
card:[['05','Do not honour',1,30],['51','Insufficient funds',1,26],['54','Expired card',0,7],['14','Invalid card number',0,5],['61','Exceeds withdrawal limit',1,6],['65','Activity limit exceeded',1,5],['91','Issuer unavailable',1,4],['N7','CVV mismatch',0,5],['3D','3-D Secure failed',0,9],['57','Transaction not permitted',0,4],['41','Lost card',0,1],['43','Stolen card',0,1],['RB','Blocked by risk rule',0,3]],
bank:[['OB1','Consent rejected at bank',0,40],['OB2','Insufficient funds at bank',1,30],['OB3','Bank timed out',1,20],['OB4','Account not supported',0,10]],
pix:[['PX1','QR code expired',1,70],['PX2','Payer CPF mismatch',0,30]],
wallet:[['EW1','Wallet balance too low',1,60],['EW2','Wallet account restricted',0,40]],
crypto:[['CR1','Underpaid transfer',1,60],['CR2','Address screening hit',0,40]],
};
const RULE_PROV={'bin-block':[],'velocity':[],'vip-cards':['checkout','adyen'],'ftd-uk':['checkout','adyen'],'declined-before':['checkout','nuvei'],'high-value':['checkout'],'amex':['adyen'],'uk-cards':['adyen','checkout'],'mc-test':['adyen','nuvei'],'eu-cards':['adyen','nuvei'],'ob-uk':['truelayer','trustly'],'ob-eu':['trustly'],'pix':['ebanx'],'ewallet':['nuvei'],'crypto':['bvnk'],'default':['nuvei'],'wd-large':['wise'],'wd-card':['nuvei'],'wd-pix':['ebanx'],'wd-bank':['wise'],'wd-wallet':['nuvei'],'wd-crypto':['bvnk'],'wd-default':['wise']};

/* segments a payment can come from: [weight, countries, method key, currency] */
const SEG=[
[36,['GB'],'card','GBP'],[7,['GB'],'apple','GBP'],[3,['GB'],'google','GBP'],[2,['GB'],'amex','GBP'],[10,['GB'],'obuk','GBP'],
[9,['DE','FR','IT','ES','AT','BE','PT','IE'],'card','EUR'],[4,['FR','DE','ES','IT'],'mc','EUR'],[8,['NL','DE','BE','AT','ES','FR','IT'],'obeu','EUR'],
[2.4,['SE'],'card','SEK'],[3,['PL','CZ'],'card','EUR'],[2.2,['PL'],'skrill','PLN'],[1.4,['DE','AT','IT'],'neteller','EUR'],
[7,['BR'],'pix','BRL'],[1.7,['PT','ES','DE','NL'],'usdc','USD'],[1.3,['GB','DE','FR','NL'],'other','EUR'],
];
const METHOD={card:'Card',apple:'Apple Pay',google:'Google Pay',amex:'Amex',mc:'Card',obuk:'Pay by bank',obeu:'Pay by bank',skrill:'Skrill',neteller:'Neteller',pix:'Pix',usdc:'USDC',other:'Card'};

/* ---------- customers ---------- */
const CUS=[];const byCountry={};
let cid=20418;
for(const [c,[fn,ln]] of Object.entries(NAMES)){
  const n={GB:1500,DE:380,FR:300,NL:240,PL:220,BR:520,PT:90,ES:160,IT:150,SE:140,CZ:110,IE:110,AT:70,BE:70}[c];
  byCountry[c]=[];
  for(let i=0;i<n;i++){const iss=pick(ISS[c]);const cu={id:'DV-'+(cid++),name:`${pick(fn)} ${pick(ln)}`,c,since:2017+Math.floor(R()*9),iss,last4:String(1000+Math.floor(R()*9000)),bank:BANKS[c]?pick(BANKS[c]):'',risk:R()<.03?'high':R()<.15?'medium':'low',dep:0,wd:0,n:0};CUS.push(cu);byCountry[c].push(cu)}
}
/* a few whales so "top customers" means something */
Object.values(byCountry).forEach(l=>l.slice(0,Math.ceil(l.length*.02)).forEach(c=>c.whale=1));const WHALES=CUS.filter(c=>c.whale);

/* ---------- time of day ---------- */
const HW=Array.from({length:24},(_,h)=>Math.exp(-((h-10)**2)/18)*.9+Math.exp(-((h-19)**2)/10)*.55+.08);
const tod=(lim)=>{for(;;){const h=wpick(HW.map((w,i)=>[i,w]),1)[0];const s=h*3600+Math.floor(R()*3600);if(s<lim)return s}};
const fmt=s=>[Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(x=>String(x).padStart(2,'0')).join(':');
const AMT={GBP:[50,100,150,200,250,300,500,750,1000,1500,2000,2500,3000,5000],EUR:[50,100,200,250,300,500,750,1000,1500,2000,3000,5000],BRL:[100,200,250,500,1000,1500,2500,5000],USD:[100,250,500,1000,2500,5000,10000],PLN:[100,200,500,1000,2000],SEK:[500,1000,2500,5000],CZK:[1000,2500,5000]};

function make(day,n){
  const out=[];
  const lim=day===0?NOW:86400;
  for(let i=0;i<n;i++){
    const seg=wpick(SEG,0);let cu=pick(byCountry[pick(seg[1])]);if(R()<.1){const w=WHALES.filter(x=>seg[1].includes(x.c));if(w.length)cu=pick(w)}const c=cu.c;
    const mk=seg[2];const t=tod(lim);
    const wd=R()<(mk==='pix'?.22:mk==='usdc'?.25:.11);
    const z=Math.sqrt(-2*Math.log(R()+1e-9))*Math.cos(6.2832*R());let a=140/CUR[seg[3]].eur*Math.exp(z*.95)*(cu.whale?4:1)*(wd?1.6:1);const nice=a<100?5:a<1000?10:a<10000?50:500;a=Math.max(nice*2,Math.round(a/nice)*nice);if(R()<.4){const q=pick(AMT[seg[3]]);if(q<a*2&&q>a/2)a=q}
    const card=['card','apple','google','amex','mc','other'].includes(mk);
    let rule,brand=null,iss=null;
    const eur=a*CUR[seg[3]].eur;const EEA=['DE','FR','NL','ES','IT','PL','PT','CZ','AT','BE','SE'];
    if(card){iss=mk==='amex'?ISS.GB[9]:cu.iss;brand=mk==='amex'?'Amex':iss[2];
      const x=R();
      rule=wd?(eur>5000?'wd-large':'wd-card'):x<.004?'bin-block':x<.005?'velocity':cu.whale?'vip-cards':(c==='GB'&&x<.07)?'ftd-uk':x<.085?'declined-before':eur>10000?'high-value':brand==='Amex'?'amex':(c==='GB'||c==='IE')?'uk-cards':(brand==='Mastercard'&&EEA.includes(c))?'mc-test':EEA.includes(c)?'eu-cards':'default';}
    else rule=wd?(eur>5000?'wd-large':mk==='pix'?'wd-pix':['obuk','obeu'].includes(mk)?'wd-bank':mk==='usdc'?'wd-crypto':['skrill','neteller'].includes(mk)?'wd-wallet':'wd-default'):{obuk:'ob-uk',obeu:'ob-eu',pix:'pix',usdc:'crypto',skrill:'ewallet',neteller:'ewallet'}[mk];
    const route=RULE_PROV[rule].slice();let prov=route[0]||'';
    if(rule==='mc-test'&&R()<.3){route.reverse();prov=route[0]}
    if(!prov){route.length=0}
    const o={day,ts:t,t:fmt(t),cuId:cu.id,cu:cu.name,c,mk,m:mk==='card'||mk==='mc'||mk==='other'?`${brand} ${iss[3]}`:METHOD[mk],brand,bin:iss?iss[1]:null,issuer:iss?iss[0]:(BANKS[c]?cu.bank:''),last4:card?cu.last4:null,cardType:iss?iss[3]:null,a,ccy:seg[3],cur:CUR[seg[3]].sym,eur:a*CUR[seg[3]].eur,r:rule,route:prov?[prov]:[],prov,st:'ok',type:wd?'Withdrawal':'Deposit',note:'',code:'',reason:'',soft:0,tds:card&&!wd?(R()<.86?'frictionless':'challenge'):'—',ms:Math.round(380+R()*700)};
    if(!prov){o.st='fail';o.code=rule==='velocity'?'VEL':'RB';o.reason=rule==='velocity'?'Too many attempts':'Blocked by risk rule';o.note=rule==='velocity'?'Declined by rule: more than 5 attempts in 10 minutes':'Declined by rule: BIN on the block list';o.prov='—'}
    o.mg=mk==='amex'||mk==='mc'||mk==='other'?'Card':METHOD[mk];
    out.push(o);
  }
  out.sort((x,y)=>y.ts-x.ts);
  return out;
}
const DECLKIND=p=>['card','apple','google','amex','mc','other'].includes(p.mk)?'card':['obuk','obeu'].includes(p.mk)?'bank':p.mk==='pix'?'pix':p.mk==='usdc'?'crypto':'wallet';
const fail=(p,forceHard)=>{let d=wpick(DECL[DECLKIND(p)],3);if(forceHard)d=DECL.card[11];p.st='fail';p.code=d[0];p.reason=d[1];p.soft=d[2];p.note=`${d[1]} · ${d[2]?'soft':'hard'} decline`};
/* choose exactly k items from list matching fn, spread evenly */
const take=(list,fn,k)=>{const c=list.filter(fn);const out=[];const step=c.length/k;for(let i=0;i<k&&i*step<c.length;i++)out.push(c[Math.floor(i*step+R()*step*.9)]||c[Math.floor(i*step)]);return out};

/* ---------- today ---------- */
const T=make(0,12480);
/* Adyen dip on UK cards from 09:40: 212 cascades, 188 recovered on Checkout.com, 24 failed there too */
const dip=take(T,p=>p.r==='uk-cards'&&p.ts>=9*3600+40*60&&p.type==='Deposit'&&p.prov==='adyen',212);
dip.forEach((p,i)=>{p.route=['adyen','checkout'];p.prov='checkout';const d=DECL.card[0];p.code=d[0];p.reason=d[1];p.soft=1;
  if(i%9===4){p.st='fail';p.note='Soft decline on Adyen, then '+(i%2?'insufficient funds':'do not honour')+' on Checkout.com';p.reason=i%2?'Insufficient funds':'Do not honour';p.code=i%2?'51':'05'}
  else{p.st='cas';p.note='Soft decline on Adyen, approved on Checkout.com'}});
let usedSet=new Set([...dip,...T.filter(p=>p.st==='fail')]);const preFail=T.filter(p=>p.st==='fail'&&!dip.includes(p)).length;
const free=fn=>p=>!usedSet.has(p)&&fn(p);
const mark=arr=>arr.forEach(p=>usedSet.add(p));
/* pending: 41 bank, pix and crypto deposits from the last 20 minutes */
const pend=take(T,free(p=>['obuk','obeu','pix','usdc'].includes(p.mk)&&p.ts>NOW-1500&&p.type==='Deposit'),41);pend.forEach(p=>{p.st='pend';p.note=p.mk==='usdc'?'Waiting for 12 block confirmations':p.mk==='pix'?'Waiting for the Pix payment':'Waiting for bank confirmation'});mark(pend);
/* abandoned: 147 left at 3-D Secure or the bank page */
const abn=take(T,free(p=>(p.tds==='challenge'||['obuk','obeu'].includes(p.mk))&&p.type==='Deposit'),147);abn.forEach(p=>{p.st='abn';p.note=p.tds==='challenge'?'Left at the 3-D Secure challenge':'Left the bank page without approving'});mark(abn);
/* failed: 536 in total, 24 of them already from the dip */
const fl=take(T,free(p=>true),512-preFail);fl.forEach((p,i)=>fail(p));mark(fl);
/* refunded: 23 earlier approved deposits */
const rf=take(T,free(p=>p.type==='Deposit'&&p.ts<NOW-3600*2&&p.mk!=='usdc'),23);rf.forEach(p=>{p.st='ref';p.note='Refunded by ops'});mark(rf);

/* hero payments, pinned */
const h1=T.find(p=>p.st==='cas'&&p.ts>=9*3600+41*60);Object.assign(h1,{ts:9*3600+41*60+12,t:'09:41:12',cuId:'DV-20418',cu:'Oskar Lindqvist',c:'GB',mk:'card',m:'Visa debit',brand:'Visa',bin:'465858',issuer:'Barclays',last4:'4417',cardType:'debit',a:2400,ccy:'GBP',cur:'£',eur:2400*1.17,tds:'frictionless'});
const h2=T.find(p=>p.st==='fail'&&p.r==='eu-cards'&&p.ts<10*3600&&p.prov==='adyen');Object.assign(h2,{ts:9*3600+22*60+7,t:'09:22:07',cuId:'DV-21877',cu:'Marek Novák',c:'CZ',mk:'card',m:'Mastercard debit',brand:'Mastercard',bin:'535522',issuer:'ČSOB',last4:'0381',cardType:'debit',a:3000,ccy:'EUR',cur:'€',eur:3000,route:['adyen'],prov:'adyen',code:'43',reason:'Stolen card',soft:0,note:'Card reported stolen. Cascade stopped.'});

T.sort((x,y)=>y.ts-x.ts);

/* ---------- yesterday: no dip, a little better ---------- */
s0=777;
const Y=make(-1,26910);
const ymark=new Set(Y.filter(p=>p.st==='fail'));const yPre=ymark.size;const yfree=fn=>p=>!ymark.has(p)&&fn(p);
take(Y,p=>p.r==='uk-cards'&&p.type==='Deposit',96).forEach((p,i)=>{p.route=['adyen','checkout'];p.prov='checkout';p.code='05';p.reason='Do not honour';p.soft=1;p.st=i%8?'cas':'fail';p.note=i%8?'Soft decline on Adyen, approved on Checkout.com':'Soft decline on Adyen and Checkout.com';ymark.add(p)});
take(Y,yfree(p=>p.type==='Deposit'&&(p.tds==='challenge'||['obuk','obeu'].includes(p.mk))),318).forEach(p=>{p.st='abn';p.note='Left before approving';ymark.add(p)});
take(Y,yfree(()=>true),1046-yPre).forEach(p=>{fail(p);ymark.add(p)});
take(Y,yfree(p=>p.type==='Deposit'),61).forEach(p=>{p.st='ref';p.note='Refunded by ops';ymark.add(p)});

/* ids: one running sequence, oldest first */
const ALL=[...T,...Y];
let seq=2214031;[...ALL].reverse().forEach(p=>{p.id='PAY-'+(seq++)});
const feeOf=p=>Math.round(p.eur*({adyen:.006,checkout:.0055,nuvei:.0095,truelayer:0,trustly:0,ebanx:.008,bvnk:.005,wise:.0035}[p.prov]||.006)*100)/100+({adyen:.1,checkout:.12,nuvei:.15,truelayer:.2,trustly:.3,wise:.38}[p.prov]||0);
ALL.forEach(p=>{p.fee=feeOf(p)});

/* ---------- older days, made on demand ----------
   Row-level payments go back 90 days. A day is generated the first time a
   filter asks for it, from its own seed, so it is the same every time. */
const DAY0=new Date(2026,10,25);
window.dayDate=d=>new Date(DAY0.getTime()+d*864e5);
window.dayLbl=(d,long)=>d===0?'Today':d===-1?'Yesterday':dayDate(d).toLocaleDateString('en-GB',long?{weekday:'short',day:'numeric',month:'short'}:{day:'numeric',month:'short'});
window.KEEP_DAYS=90;
const hash=d=>{let x=(d*-2654435761)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;return x/4294967296};
const dayN=d=>{const w=dayDate(d).getDay();return Math.round(26910*(w===0||w===6?.71:w===5?1.06:1)*(.92+hash(d)*.14))};
const IDBASE={};{let id=2214031;for(let d=-2;d>=-(KEEP_DAYS-1);d--){id-=dayN(d);IDBASE[d]=id}}
const MADE=new Set([0,-1]);
function makeOld(d){
  const n=dayN(d),f=n/26910;s0=50000+(-d)*7919;
  const L=make(d,n);const mk=new Set(L.filter(p=>p.st==='fail'));const pre=mk.size;const fr=fn=>p=>!mk.has(p)&&fn(p);
  const bad=hash(d*3)<.18;/* some days had a provider wobble */
  take(L,p=>p.r==='uk-cards'&&p.type==='Deposit',Math.round(96*f*(bad?2.6:1))).forEach((p,i)=>{p.route=['adyen','checkout'];p.prov='checkout';p.code='05';p.reason='Do not honour';p.soft=1;p.st=i%8?'cas':'fail';p.note=i%8?'Soft decline on Adyen, approved on Checkout.com':'Soft decline on Adyen and Checkout.com';mk.add(p)});
  take(L,fr(p=>p.type==='Deposit'&&(p.tds==='challenge'||['obuk','obeu'].includes(p.mk))),Math.round(318*f)).forEach(p=>{p.st='abn';p.note='Left before approving';mk.add(p)});
  take(L,fr(()=>true),Math.max(0,Math.round(1046*f*(.9+hash(d*5)*.25))-pre)).forEach(p=>{fail(p);mk.add(p)});
  take(L,fr(p=>p.type==='Deposit'),Math.round(61*f)).forEach(p=>{p.st='ref';p.note='Refunded by ops';mk.add(p)});
  let id=IDBASE[d]+L.length-1;L.forEach(p=>{p.id='PAY-'+(id--);p.fee=feeOf(p)});
  return L}
/* make sure every day from a to b (day offsets, a ≤ b ≤ 0) exists; returns how many were made */
window.ensureDays=(a,b=0)=>{a=Math.max(a,-(KEEP_DAYS-1));let k=0;for(let d=b;d>=a;d--){if(MADE.has(d))continue;MADE.add(d);const L=makeOld(d);for(const p of L)ALL.push(p);k++}
  if(k)ALL.sort((x,y)=>y.day-x.day||y.ts-x.ts);return k};
window.makeDay=d=>{if(MADE.has(d))return;MADE.add(d);const L=makeOld(d);for(const p of L)ALL.push(p)};window.sortPays=()=>ALL.sort((x,y)=>y.day-x.day||y.ts-x.ts);
window.dayMade=d=>MADE.has(d);window.dayCount=d=>d===0?T.length:d===-1?Y.length:dayN(d);

window.HERO1=h1.id;window.HERO2=h2.id;
window.PAYS=ALL;window.TODAY=T;window.YDAY=Y;window.CUSTOMERS=CUS;window.COUNTRY=COUNTRY;window.CURRENCY=CUR;window.DECL=DECL;window.NOWS=NOW;window.fmtT=fmt;
/* the two hero clients own their IDs: whoever had that ID before moves to a new one */
{let cid=Math.max(...CUS.map(c=>+c.id.slice(3)))+1;
[h1,h2].forEach(h=>{const old=CUS.find(c=>c.id===h.cuId);if(!old||old.name===h.cu)return;
  const moved={...old,id:'DV-'+(cid++)};CUS.push(moved);ALL.forEach(p=>{if(p.cuId===old.id&&p.cu!==h.cu)p.cuId=moved.id});
  Object.assign(old,{name:h.cu,c:h.c,last4:h.last4||old.last4})});
/* no namesakes for the hero clients, so a search for them is unambiguous */
[h1,h2].forEach(h=>CUS.filter(c=>c.name===h.cu&&c.id!==h.cuId).forEach(c=>{const nn=c.name.split(' ')[0]+' '+(h.c==='CZ'?'Horák':'Berg');c.name=nn;ALL.forEach(p=>{if(p.cuId===c.id)p.cu=nn})}));}
/* customer totals */
const cmap=new Map(CUS.map(c=>[c.id,c]));ALL.forEach(p=>{const c=cmap.get(p.cuId);if(!c)return;c.n++;if(p.st==='ok'||p.st==='cas'){p.type==='Deposit'?c.dep+=p.eur:c.wd+=p.eur}});
window.CUSMAP=cmap;

/* ---------- aggregates used across screens ---------- */
const agg=(list)=>{const o={n:list.length,ok:0,cas:0,fail:0,pend:0,ref:0,abn:0,eur:0};for(const p of list){o[p.st]++;if(p.st==='ok'||p.st==='cas'||p.st==='ref')o.eur+=p.eur}o.appr=o.ok+o.cas+o.ref;o.rate=o.appr/o.n;return o};
window.agg=agg;
window.STATS=agg(T);window.YSTATS=agg(Y);
/* expected daily totals for any day, without generating its rows (matches makeOld) */
const YAVG=agg(Y).eur/agg(Y).appr;
const PSHARE={};Y.forEach(p=>{if(p.prov&&p.prov!=='—')PSHARE[p.prov]=(PSHARE[p.prov]||0)+1});Object.keys(PSHARE).forEach(k=>PSHARE[k]/=Y.length);
const PRATE={};Object.keys(PSHARE).forEach(k=>PRATE[k]=agg(Y.filter(p=>p.prov===k)).rate);
window.dayBad=d=>d===0||(d<-1&&hash(d*3)<.18);
window.dayStats=d=>{
  if(d===0)return {...agg(T),d};if(d===-1)return {...agg(Y),d};
  if(MADE.has(d))return {...agg(ALL.filter(p=>p.day===d)),d};
  const n=dayN(d),f=n/26910,bad=hash(d*3)<.18;const uk=Math.round(96*f*(bad?2.6:1));const ukf=Math.ceil(uk/8);
  const fail=Math.round(1046*f*(.9+hash(d*5)*.25))+ukf,cas=uk-ukf,abn=Math.round(318*f),ref=Math.round(61*f);const appr=n-fail-abn;
  return {d,n,ok:appr-cas-ref,cas,fail,pend:0,ref,abn,appr,rate:appr/n,eur:appr*YAVG*(.95+hash(d*11)*.1),uk}};
window.provDay=(d,k)=>{if(d===0){const a=agg(T.filter(p=>p.prov===k));return {n:a.n,rate:a.rate}}if(d===-1){const a=agg(Y.filter(p=>p.prov===k));return {n:a.n,rate:a.rate}}
  const st=dayStats(d);const n=Math.round(st.n*(PSHARE[k]||0)*(.94+hash(d*13+k.length)*.12));let r=PRATE[k]+(hash(d*17+k.charCodeAt(0))-.5)*.012;if(k==='adyen'&&dayBad(d))r-=.011;return {n,rate:Math.min(.995,r)}};


/* rule and provider numbers from the data */
const hourBars=list=>{const H=Array.from({length:24},()=>[0,0]);list.forEach(p=>{const h=Math.floor(p.ts/3600);H[h][0]++;if(p.st==='fail')H[h][1]++});
  return H.map(([n,f],h)=>h*3600>NOW?'future':!n?'ok':f/n>.25?'fail':f/n>.12?'warning':'ok')};
RULES.forEach(r=>{const l=T.filter(p=>p.r===r.id);const a=agg(l);r.vol=a.n.toLocaleString('en-GB');r.auth=r.r.length?(a.n?(a.rate*100).toFixed(1)+'%':'—'):'—';r.b=hourBars(l);r.n=a.n;
  if(r.id==='uk-cards')r.b=r.b.map((x,h)=>h===9||h===10?'fail':x)});
Object.entries(PV).forEach(([k,v])=>{const l=T.filter(p=>p.prov===k);if(!l.length)return;const a=agg(l);v.vol=a.n.toLocaleString('en-GB');v.auth=(a.rate*100).toFixed(1)+'%';v.cnt=a.n});
window.RULE_PROV=RULE_PROV;
}
