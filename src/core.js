{
/* ---------- icons ---------- */
/* Lucide icons (lucide-static, ISC). build.py inlines every icon the source names into LUCIDE.
   Old names map to Lucide names here, so ic('pay') and ic('arrow-left-right') both work. */
const ALIAS={grid:'layout-grid',pay:'arrow-left-right',route:'route',shield:'shield-check',plug:'plug',wallet:'wallet',cog:'settings',search:'search',plus:'plus',down:'chevron-down',updown:'chevrons-up-down',right:'chevron-right',left:'chevron-left',arrow:'arrow-right',back:'arrow-left',check:'check',x:'x',alert:'triangle-alert',info:'info',pause:'pause',play:'play',retry:'rotate-ccw',dl:'download',up:'chevron-up',sliders:'sliders-horizontal',edit:'pencil',copy:'copy',trash:'trash-2',more:'ellipsis',clock:'clock',bell:'bell',lock:'lock',mail:'mail',key:'key-round',grip:'grip-vertical',flask:'flask-conical',bolt:'qr-code',globe:'globe',card:'credit-card',bank:'landmark',link:'link',cal:'calendar',inbox:'inbox',spark:'sparkles',user:'user',crypto:'coins',phone:'smartphone',dot:'circle-small',sun:'sun',moon:'moon',panel:'panel-left',zap:'zap',system:'monitor',filter:'list-filter',columns:'columns-3',invoice:'receipt-text',file:'file-text',ext:'external-link',eye:'eye',hide:'eye-off',pin:'pin',sort:'arrow-up-down',logout:'log-out',history:'history',wifi:'wifi-off',wrench:'wrench',upload:'upload',palette:'palette',minus:'minus',refresh:'refresh-cw',bookmark:'bookmark',chart:'chart-column',trend:'trending-up',trenddown:'trending-down',map:'map-pin',scale:'scale',banknote:'banknote',send:'send',hourglass:'hourglass',devices:'monitor-smartphone',mobile:'smartphone',desktop:'monitor',gauge:'gauge',layout:'layout-dashboard',users:'users',percent:'percent',hash:'hash',fileminus:'file-minus',checkall:'check-check',square:'square',circle:'circle'};
const LUCIDE=/*LUCIDE*/{};

/* Icons: 18px minimum, whatever size a call asks for. */
/* Stroke follows the text beside it: 1 next to Regular text, 1.2 next to Medium (buttons, active nav). */
const ICON_MIN=18;
/* stroke is in real pixels: w=1 draws a 1 px line at any size (viewBox 24 → stroke-width scaled). */
const ic=(n,s=ICON_MIN,w=1,min=ICON_MIN)=>{s=Math.max(s,min);const sw=+(w*24/s).toFixed(3);return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="lucide">${LUCIDE[ALIAS[n]||n]||''}</svg>`};
window.ic=ic;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.esc=esc;

/* ---------- reference data ---------- */
const PV={
adyen:{n:'Adyen',s:'Ad',t:'Cards · acquiring',d:'EU and UK cards with local acquiring. Primary for EU and UK issuers.',auth:'91.8%',vol:'3,912',m:['Visa','Mastercard','Amex','Apple Pay','Google Pay'],st:'warn',stx:'Degraded'},
checkout:{n:'Checkout.com',s:'Co',t:'Cards · acquiring',d:'UK cards and high-value deposits. Fallback when Adyen dips.',auth:'95.6%',vol:'2,486',m:['Visa','Mastercard','Apple Pay'],st:'ok',stx:'Connected',exp:true},
nuvei:{n:'Nuvei',s:'Nv',t:'Cards · APMs · payouts',d:'Card fallback, Skrill and Neteller, push-to-card payouts.',auth:'89.2%',vol:'1,904',m:['Visa','Mastercard','Skrill','Neteller','Visa Direct'],st:'ok',stx:'Connected'},
truelayer:{n:'TrueLayer',s:'TL',t:'Open banking · UK',d:'Pay-by-bank deposits over Faster Payments, instant confirmation.',auth:'97.1%',vol:'1,236',m:['UK pay-by-bank'],st:'ok',stx:'Connected'},
trustly:{n:'Trustly',s:'Tr',t:'Open banking · EU',d:'Pay-by-bank across 12 EU markets, including iDEAL and SEPA Instant.',auth:'96.4%',vol:'1,018',m:['SEPA Instant','iDEAL / Wero'],st:'ok',stx:'Connected'},
ebanx:{n:'Ebanx',s:'Eb',t:'LATAM · Pix',d:'Pix deposits and withdrawals in BRL for Brazilian clients.',auth:'98.3%',vol:'864',m:['Pix','Boleto'],st:'ok',stx:'Connected'},
bvnk:{n:'BVNK',s:'Bv',t:'Stablecoins',d:'USDC and USDT deposits, settled to EUR the same day.',auth:'99.1%',vol:'212',m:['USDC','USDT'],st:'ok',stx:'Connected'},
wise:{n:'Wise',s:'Wi',t:'Bank payouts',d:'Withdrawals to bank accounts in 40 currencies.',auth:'—',vol:'386',m:['SEPA','Faster Payments','SWIFT'],st:'ok',stx:'Connected'},
paysafe:{n:'Paysafe',s:'Ps',t:'E-wallets · vouchers',d:'Skrill and paysafecard direct, if you want them off Nuvei.',st:'off',stx:'Not connected'},
stripe:{n:'Stripe',s:'St',t:'Cards · wallets',d:'Global cards and wallets. Useful as a third card route.',st:'off',stx:'Not connected'},
worldpay:{n:'Worldpay',s:'Wp',t:'Cards · acquiring',d:'US and UK acquiring at high volume.',st:'off',stx:'Not connected'},
yapily:{n:'Yapily',s:'Ya',t:'Open banking · UK/EU',d:'Wide bank coverage with a white-label consent flow.',st:'off',stx:'Not connected'},
dlocal:{n:'dLocal',s:'dL',t:'Emerging markets',d:'Local cards and payouts in LATAM, Africa and APAC.',st:'off',stx:'Not connected'},
};
window.PV=PV;


/* 24 hourly values for HourBars: ok | fail | attention | warning | future */
const H=p=>[...(p+'e'.repeat(24)).slice(0,24)].map(c=>({'.':'ok',r:'fail',a:'attention',m:'warning',e:'future'})[c]);
window.H=H;
/* Rules as the builder lists them. vol, auth and the 24-hour bars are filled from the dataset (data.js). */
const RULES=[
{id:'bin-block',no:1,name:'Blocked BINs',m:['BIN on block list'],r:[],s:'Decline',st:['neutral','Declining'],d:'deposit'},
{id:'velocity',no:2,name:'Too many attempts',m:['> 5 tries in 10 min'],r:[],s:'Decline',st:['neutral','Declining'],d:'deposit'},
{id:'vip-cards',no:3,name:'VIP cards',m:['Card','Tag VIP'],r:['checkout','adyen'],s:'Priority',st:['positive','Healthy'],d:'deposit'},
{id:'ftd-uk',no:4,name:'First deposit, UK cards',m:['Card','First deposit','Issuer GB'],r:['checkout','adyen'],s:'Force 3DS',st:['positive','Healthy'],d:'deposit'},
{id:'declined-before',no:5,name:'Declined on Adyen today',m:['Card','Declined on Adyen < 24 h'],r:['checkout','nuvei'],s:'Priority',st:['positive','Healthy'],d:'deposit'},
{id:'high-value',no:6,name:'Deposits over €10,000',m:['Card','Amount > 10,000'],r:['checkout'],s:'3DS forced',st:['attention','Waiting on you'],d:'deposit'},
{id:'amex',no:7,name:'Amex',m:['Card','Brand Amex'],r:['adyen'],s:'Single',st:['positive','Healthy'],d:'deposit'},
{id:'uk-cards',no:8,name:'UK cards',m:['Card','Issuer GB'],r:['adyen','checkout'],s:'Priority',st:['danger','Adyen 61%'],d:'deposit'},
{id:'mc-test',no:9,name:'EU Mastercard cost test',m:['Mastercard','Issuer EEA'],r:['adyen','nuvei'],s:'Split 70 / 30',st:['pending','Test · day 6'],d:'deposit'},
{id:'eu-cards',no:10,name:'EU cards',m:['Card','Issuer EEA'],r:['adyen','nuvei'],s:'Priority',st:['positive','Healthy'],d:'deposit'},
{id:'ob-uk',no:11,name:'Pay-by-bank, UK',m:['Open banking','Country GB'],r:['truelayer','trustly'],s:'Priority',st:['positive','Healthy'],d:'deposit'},
{id:'ob-eu',no:12,name:'Pay-by-bank, EU',m:['Open banking','Country EEA'],r:['trustly'],s:'Single',st:['positive','Healthy'],d:'deposit',maint:1},
{id:'pix',no:13,name:'Brazil, Pix',m:['Pix','Currency BRL'],r:['ebanx'],s:'Single',st:['positive','Healthy'],d:'deposit'},
{id:'ewallet',no:14,name:'Skrill and Neteller',m:['Skrill, Neteller'],r:['nuvei'],s:'Single',st:['positive','Healthy'],d:'deposit'},
{id:'crypto',no:15,name:'Stablecoins',m:['USDC, USDT'],r:['bvnk'],s:'Single',st:['positive','Healthy'],d:'deposit'},
{id:'default',no:16,name:'Everything else',m:['Any'],r:['nuvei'],s:'Single',st:['positive','Healthy'],d:'deposit'},
{id:'wd-large',no:1,name:'Over €5,000',m:['Amount > 5,000'],r:['wise'],s:'Two approvers',st:['attention','2 waiting'],d:'withdrawal'},
{id:'wd-card',no:2,name:'Back to card',m:['Payout','Card on file'],r:['nuvei'],s:'Visa Direct',st:['positive','Healthy'],d:'withdrawal'},
{id:'wd-pix',no:3,name:'Pix payouts',m:['Payout','Currency BRL'],r:['ebanx'],s:'Single',st:['positive','Healthy'],d:'withdrawal'},
{id:'wd-bank',no:4,name:'Back to bank',m:['Payout','Bank account'],r:['wise'],s:'Single',st:['positive','Healthy'],d:'withdrawal'},
{id:'wd-wallet',no:5,name:'Back to wallet',m:['Payout','Skrill, Neteller'],r:['nuvei'],s:'Single',st:['positive','Healthy'],d:'withdrawal'},
{id:'wd-crypto',no:6,name:'Stablecoin payouts',m:['Payout','USDC'],r:['bvnk'],s:'Single',st:['positive','Healthy'],d:'withdrawal'},
{id:'wd-default',no:7,name:'Everything else',m:['Any payout'],r:['wise'],s:'Single',st:['positive','Healthy'],d:'withdrawal'},
];
window.RULES=RULES;


const ST={ok:['positive','Succeeded'],cas:['recovered','Recovered'],fail:['danger','Failed'],pend:['pending','Pending'],ref:['neutral','Refunded'],abn:['neutral','Abandoned']};
window.ST=ST;
const money=(a,cur)=>cur+a.toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
window.money=money;

const APPR=[
{id:'WD-214',ttl:'Withdraw €18,500 to a new bank account',sub:'Withdrawal · Hannah Weiss',ago:'12m',k:'wd',amt:'€18,500.00',who:'Hannah Weiss · client since 2021',to:'DE89 •••• 3000 · added 2 days ago',via:'wise',prog:[1,2],why:'Over €5,000 and to an account added in the last 30 days',first:'Jonas Becker approved at 10:48. Your approval releases it.'},
{id:'WD-213',ttl:'Withdraw €7,420 to card',sub:'Withdrawal · Luca Bianchi',ago:'34m',k:'wd',amt:'€7,420.00',who:'Luca Bianchi · client since 2019',to:'Visa •••• 4417 · deposited from it 31 times',via:'nuvei',prog:[0,2],why:'Over the €5,000 single-approver limit',first:'Needs two approvers. You would be the first.'},
{id:'RL-07',ttl:'Make Checkout.com primary for UK cards',sub:'Rule change · asked by Jonas Becker',ago:'3 min',k:'rule',amt:'1 hour',who:'Jonas Becker · payments ops',to:'Rule 10 · UK cards',via:'checkout',why:'Adyen approval on UK Visa debit is at 61% since 09:40',first:'Rule changes in Live need one approver from Admin.',exp:'12 min',expTo:'the request is dropped and Jonas Becker is told',temp:1},
{id:'TR-031',ttl:'Move €120,000 to the Wise payout balance',sub:'Balance transfer · asked by Priya Natarajan',ago:'2h',k:'tr',amt:'€120,000.00',who:'Priya Natarajan · finance',to:'Adyen pay-in balance → Wise payout balance · EUR',via:'wise',exp:'3 h',wait:'Needs a Finance admin',why:'The payout balance covers 1.4 days of withdrawals. The target is 3 days',first:'Transfers between balances need one admin from Finance.'},
{id:'RF-089',ttl:'Refund £1,620 to Ben Carter',sub:'Refund · over the £1,000 auto-limit',ago:'1h',k:'rf',amt:'£1,620.00',who:'Ben Carter · client since 2024',to:'Apple Pay · original payment PAY-8790',via:'adyen',why:'Refunds over £1,000 need a person',first:'Support raised it from ticket #44120.'},
];
window.APPR=APPR;
/* Decided today: newest first. DEC_N is the full count; the list shows the latest. */
window.DECIDED=[{status:'done',title:'Withdraw €2,100 to Mei Tanaka',subtitle:'Auto-approved by rule',time:'10:52'},{status:'done',title:'Refund £480 to Chloe Martin',subtitle:'Mara Lind',time:'10:31'},{status:'failed',title:'Withdraw €9,000 to a new card',subtitle:'Declined by Jonas Becker · name mismatch',time:'09:58'},{status:'done',title:'Raise Nuvei daily cap to €400k',subtitle:'Mara Lind',time:'09:44'}];
window.DEC_N=11;
}

/* the UK cards incident (Adyen below its floor): one state every page reads.
   dip = nothing requested · waiting = a request to make Checkout.com primary is with an approver · live = Checkout.com primary until UKS.until */
window.UKS={s:'waiting',req:'RL-07',by:'Jonas Becker',until:'12:02'};
window.uksSet=(s,o={})=>{Object.assign(UKS,{s},o);document.dispatchEvent(new CustomEvent('uks'));window.rerender&&window.rerender()};
/* approvals: who can act. Requests you can't decide (wrong role, or you asked) are read-only under "Waiting on others". */
window.MINE=()=>APPR.filter(a=>!a.wait);
window.OTHERS=()=>APPR.filter(a=>a.wait);
/* one expiry per request type; the tile and the pane read the same value */
window.EXP=a=>a.k==='wd'?['23 h','the client is told it was declined']:a.k==='rf'?['23 h','the requester is told']:a.k==='tr'?['3 h','Priya Natarajan is told']:a.k==='rule'&&a.temp?['12 min',`the request is dropped and ${a.byName||'Jonas Becker'} is told`]:['23 h','the draft goes back to Mara Lind'];
window.expLine=a=>{const e=EXP(a);return `Expires in ${e[0]}, then ${e[1]}`};

/* usability sessions: ?session=test starts with no pending request, so the participant makes the routing change themselves */
if(/[?&]session=test/.test(location.search)){const i=APPR.findIndex(a=>a.id==='RL-07');if(i>=0)APPR.splice(i,1);UKS.s='dip';UKS.req='';UKS.by=''}
