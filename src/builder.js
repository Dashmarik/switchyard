{
/* =========================================================
   Routing builder (v2): collections → rules → route, draggable
   ========================================================= */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const pad=n=>String(n).padStart(2,'0');
const EEA=['DE','FR','NL','ES','IT','PL','PT','CZ','AT','BE','IE','SE','FI','DK'];
const ACC={adyen:['EU','UK','US'],checkout:['UK','UK-3DS','High value','VIP MID'],nuvei:['EU-2','APM','Default','Visa Direct'],truelayer:['Default'],trustly:['Default'],ebanx:['BR'],bvnk:['Default'],wise:['EUR payouts','GBP payouts'],stripe:['Default'],paysafe:['Default'],worldpay:['Default'],yapily:['Default'],dlocal:['Default']};
const R=(p,a,w)=>w==null?[p,a]:[p,a,w];
const M={
deposit:[
 {id:'blocks',name:'Blocks',pre:[],note:'A match declines before any provider sees the payment.',rules:[
  {id:'bin-block',name:'Blocked BINs',c:[['BIN','is in','214 BINs']],a:{t:'decline',code:'BIN_BLOCKED'},v:'31'},
  {id:'velocity',name:'Too many attempts',c:[['Attempts by customer','>','5 in 10 min']],a:{t:'decline',code:'VELOCITY'},v:'12'},
  {id:'territory',name:'Restricted territories',c:[['IP country','is in','US, IR, KP +6']],a:{t:'decline',code:'RESTRICTED_TERRITORY'},v:'4'}]},
 {id:'vip',name:'VIP clients',pre:[['Customer tag','is','VIP']],rules:[
  {id:'vip-cards',name:'VIP cards',c:[['Method','is','Card']],a:{t:'route',s:'Priority',r:[R('checkout','VIP MID'),R('adyen','UK')]},v:'86'}]},
 {id:'ftd',name:'First deposits',pre:[['First deposit','is','Yes']],rules:[
  {id:'ftd-prepaid',name:'Prepaid cards',c:[['BIN type','is','Prepaid']],a:{t:'decline',code:'RESTRICTED_CARD'},v:'9'},
  {id:'ftd-uk',name:'First deposit, UK cards',c:[['Method','is','Card'],['Issuer country','is','GB']],a:{t:'route',s:'Priority',r:[R('checkout','UK-3DS'),R('adyen','UK')],tds:'Force 3DS'},v:'212'}]},
 {id:'cards',name:'Cards',pre:[['Method','is','Card']],rules:[
  {id:'declined-before',name:'Declined on Adyen today',c:[['Declined before on','is','Adyen'],['Within','<','24 h']],a:{t:'route',s:'Priority',r:[R('checkout','UK'),R('nuvei','EU-2')]},v:'64'},
  {id:'high-value',name:'Deposits over €10,000',c:[['Amount','>','€10,000']],a:{t:'route',s:'Priority',r:[R('checkout','High value')],tds:'Force 3DS'},v:'41'},
  {id:'amex',name:'Amex',c:[['Card brand','is','Amex']],a:{t:'route',s:'Priority',r:[R('adyen','EU')]},v:'188'},
  {id:'uk-cards',name:'UK cards',c:[['Issuer country','is','GB']],a:{t:'route',s:'Priority',r:[R('adyen','UK'),R('checkout','UK')]},v:'3,120',bad:'Adyen 61%'},
  {id:'mc-test',name:'EU Mastercard cost test',c:[['Card brand','is','Mastercard'],['Issuer country','is in','EEA']],a:{t:'route',s:'Split',r:[R('adyen','EU',70),R('nuvei','EU-2',30)]},v:'1,102'},
  {id:'eu-cards',name:'EU cards',c:[['Issuer country','is in','EEA']],a:{t:'route',s:'Priority',r:[R('adyen','EU'),R('nuvei','EU-2')]},v:'2,744'},
  {id:'night',name:'Nuvei night window',c:[['Time','between','Mon–Sun · 01:00–05:00']],a:{t:'route',s:'Priority',r:[R('adyen','EU')]},v:'—',off:1}]},
 {id:'bank',name:'Bank and local methods',pre:[['Method','is in','Pay-by-bank, iDEAL, Pix']],rules:[
  {id:'ob-uk',name:'Pay-by-bank, UK',c:[['Country','is','GB']],a:{t:'route',s:'Priority',r:[R('truelayer','Default'),R('trustly','Default')]},v:'1,236'},
  {id:'ob-eu',name:'Pay-by-bank, EU',c:[['Country','is in','EEA']],a:{t:'route',s:'Priority',r:[R('trustly','Default')]},v:'1,018'},
  {id:'pix',name:'Brazil, Pix',c:[['Currency','is','BRL']],a:{t:'route',s:'Priority',r:[R('ebanx','BR')]},v:'864'}]},
 {id:'wallets',name:'Wallets and crypto',pre:[['Method','is in','Skrill, Neteller, USDC']],rules:[
  {id:'ewallet',name:'Skrill and Neteller',c:[['Method','is in','Skrill, Neteller']],a:{t:'route',s:'Priority',r:[R('nuvei','APM')]},v:'318'},
  {id:'crypto',name:'Stablecoins',c:[['Method','is in','USDC, USDT']],a:{t:'route',s:'Priority',r:[R('bvnk','Default')]},v:'212'}]},
 {id:'default',name:'Everything else',pre:[],locked:1,note:'Catches what nothing above matched.',rules:[
  {id:'default',name:'Catch-all',c:[],a:{t:'route',s:'Priority',r:[R('nuvei','Default')]},v:'402',locked:1}]},
],
withdrawal:[
 {id:'wd-review',name:'Needs a person',pre:[],note:'Holds the payout until approvers release it in Approvals.',rules:[
  {id:'wd-name',name:'Name doesn’t match',c:[['Account holder name match','is','No']],a:{t:'decline',code:'NAME_MISMATCH'},v:'3'},
  {id:'wd-large',name:'Over €5,000',c:[['Amount','>','€5,000']],a:{t:'hold',label:'Two approvers'},v:'7'},
  {id:'wd-new',name:'New payout account',c:[['Payout account age','<','30 days']],a:{t:'hold',label:'Two approvers'},v:'2'}]},
 {id:'wd-route',name:'Closed loop',pre:[],note:'Money goes back the way it came in.',rules:[
  {id:'wd-card',name:'Back to card',c:[['Last deposit method','is','Card']],a:{t:'route',s:'Priority',r:[R('nuvei','Visa Direct')]},v:'214'},
  {id:'wd-pix',name:'Pix payouts',c:[['Currency','is','BRL']],a:{t:'route',s:'Priority',r:[R('ebanx','BR')]},v:'38'},
  {id:'wd-bank',name:'Back to bank',c:[['Last deposit method','is in','Pay-by-bank, iDEAL']],a:{t:'route',s:'Priority',r:[R('wise','EUR payouts'),R('wise','GBP payouts')]},v:'172'},
  {id:'wd-wallet',name:'Back to wallet',c:[['Last deposit method','is in','Skrill, Neteller']],a:{t:'route',s:'Priority',r:[R('nuvei','APM')]},v:'0'},
  {id:'wd-crypto',name:'Stablecoin payouts',c:[['Method','is in','USDC, USDT']],a:{t:'route',s:'Priority',r:[R('bvnk','Default')]},v:'0'}]},
 {id:'wd-default',name:'Everything else',pre:[],locked:1,rules:[{id:'wd-default',name:'Catch-all',c:[],a:{t:'route',s:'Priority',r:[R('wise','EUR payouts')]},v:'21',locked:1}]},
],
tds:[
 {id:'tds-ex',name:'Exemptions',pre:[['Issuer country','is in','EEA, GB']],note:'Ask the issuer to skip the challenge. It may still say no.',rules:[
  {id:'tds-low',name:'Low value',c:[['Amount','<','€30']],a:{t:'text',label:'Request low-value exemption'},v:'640'},
  {id:'tds-tra',name:'Low risk',c:[['Risk score','<','20'],['Amount','<','€250']],a:{t:'text',label:'Request TRA exemption'},v:'2,108'}]},
 {id:'tds-force',name:'Always challenge',pre:[],rules:[
  {id:'tds-ftd',name:'First deposits',c:[['First deposit','is','Yes']],a:{t:'text',label:'Force 3DS challenge'},v:'1,320'},
  {id:'tds-new',name:'New card on file',c:[['Methods used before','is not','This card']],a:{t:'text',label:'Force 3DS challenge'},v:'880'}]},
 {id:'tds-fb',name:'3DS fallback',pre:[['3DS2','is','Not supported by issuer']],rules:[
  {id:'tds-v1',name:'Fall back to 3DS1',c:[],a:{t:'text',label:'Retry with 3DS1 on Adyen 3DS server'},v:'17'}]},
],
fallback:[
 {id:'fb-down',name:'Provider down',pre:[['Provider status','is','Down or circuit open']],note:'Runs only when a provider stops answering. Replaces the whole route for 10 minutes.',rules:[
  {id:'fb-adyen',name:'Adyen down',c:[['Provider','is','Adyen']],a:{t:'route',s:'Split',r:[R('checkout','UK',80),R('nuvei','EU-2',20)]},v:'0'},
  {id:'fb-checkout',name:'Checkout.com down',c:[['Provider','is','Checkout.com']],a:{t:'route',s:'Priority',r:[R('adyen','UK')]},v:'0'},
  {id:'fb-truelayer',name:'TrueLayer down',c:[['Provider','is','TrueLayer']],a:{t:'route',s:'Priority',r:[R('trustly','Default')]},v:'0'},
  {id:'fb-all',name:'All card providers down',c:[['Providers','are','Adyen, Checkout.com, Nuvei']],a:{t:'text',label:'Hide cards in checkout'},v:'0'}]},
]};
/* volumes on the tiles come from today's data where a rule exists in it */
['deposit','withdrawal'].forEach(t=>M[t].forEach(c=>c.rules.forEach(r=>{const n=TODAY.filter(p=>p.r===r.id).length;if(RULES.some(x=>x.id===r.id))r.v=fmtN(n);else if(r.id==='wd-name')r.v='3';else if(r.id==='wd-new')r.v='2'})));
const TABS=[['deposit','Deposits'],['withdrawal','Withdrawals'],['tds','3-D Secure'],['fallback','Global fallback']];
const LIVE=new Set(TABS.flatMap(t=>M[t[0]].flatMap(c=>c.rules.map(r=>r.id))));
let gsel=null,tab='deposit',sel=null,mode='palette',changes=[],hist=[],collapsed={};
const snap=()=>hist.push(JSON.stringify(M));
const log=t=>{changes.push(t);};
const findRule=id=>{for(const c of M[tab]){const i=c.rules.findIndex(r=>r.id===id);if(i>-1)return{c,i,r:c.rules[i]}}return null};
const ccount=()=>M[tab].reduce((a,c)=>a+c.rules.length,0);

/* ---------- tiles: RuleTile, CollectionHeader, FlowConnector ---------- */
const cchip=ConditionChip;
function act(r){
  const a=r.a;
  if(a.t==='decline')return `${StatusBadge('danger','Decline')}${mono(a.code,'text-fg-muted')}`;
  if(a.t==='hold')return `${StatusBadge('attention','Hold')}<span class="text-caption text-fg-muted">${esc(a.label)}</span>`;
  if(a.t==='text')return StatusBadge('positive',a.label);
  return `${Route(a.r.map(h=>({provider:h[0],account:h[1],share:a.s==='Split'?h[2]:null})),{strategy:a.s==='Split'?'split':'priority'})}${a.tds?mono(a.tds.toLowerCase(),'text-fg-muted'):''}`;
}
let N=0;
const RULE_TILE='js-rule group grid min-h-16 cursor-pointer grid-cols-[1rem_1.5rem_minmax(0,1fr)_2rem] items-center gap-x-4 gap-y-2 rounded-lg bg-surface-raised py-3 pl-3 pr-4 shadow-raised transition hover:shadow-floating data-selected:ring-2 data-selected:ring-fg md:grid-cols-[1rem_1.5rem_minmax(0,1fr)_minmax(0,1.5fr)_4.5rem_2rem] data-[test=dim]:opacity-35 data-[test=offr]:opacity-35 data-[test=miss]:opacity-75 data-[test=hit]:shadow-floating data-[test=hit]:ring-2 data-[test=hit]:ring-accent';
const GRIP='grid h-7 w-4 place-items-center rounded-xs text-fg-muted touch-none';
const rtile=(r,c)=>{N++;const sh=shadowBy(c,c.rules.indexOf(r)),tmp=r.id==='uk-cards'&&tab==='deposit'&&UKS.s==='live';return `<div class="${RULE_TILE} ${r.off?'hatch shadow-none! ring-1 ring-inset ring-line':''} ${sh?'opacity-70':''}" data-id="${r.id}" data-rid="${r.id}" ${sel===r.id?'data-selected':''} ${r.locked?'data-locked':''} tabindex="0" role="listitem" aria-label="Rule ${N}: ${esc(r.name)}">
  <span class="${GRIP} ${r.locked?'cursor-default':'cursor-grab hover:bg-surface-sunken hover:text-fg'}" ${r.locked?'':'data-drag="rule"'} title="${r.locked?'Always last':'Drag to change priority'}">${ic(r.locked?'lock':'grip',15)}</span>
  <span class="js-no text-center font-mono text-micro text-fg-muted group-data-[test=hit]:font-medium group-data-[test=hit]:text-highlight-fg group-data-[test=miss]:text-danger-fg">${LIVE.has(r.id)?pad(ruleNo(r.id)):'<span class="rounded-xs bg-accent-subtle px-1 py-0.5 font-sans text-accent-fg" title="Added in this draft. Gets a number when it goes live.">New</span>'}</span>
  <div class="min-w-0"><b class="block truncate text-body-lg ${r.off?'text-fg-muted':''}">${esc(r.name)}</b><div class="mt-1 flex flex-wrap items-center gap-1">${r.c.length?r.c.map(cchip).join('<span class="text-caption text-fg-muted">and</span>'):ConditionChip(['','','Any payment'])}</div>${sh?`<div class="mt-1.5 flex items-center gap-1.5 text-caption text-warning-fg">${ic('alert',13,1.2,13)}Never matches · ${esc(sh.name)} above catches every payment</div>`:''}${tmp?`<div class="mt-1.5">${StatusBadge('pending','Temporary · until '+UKS.until)}</div>`:''}</div>
  <div class="js-zone col-span-2 col-start-3 flex min-h-10 flex-wrap items-center gap-2 rounded-sm border-2 border-dashed border-transparent px-2 py-1 transition data-over:border-accent data-over:bg-accent-subtle md:col-span-1 md:col-start-auto ${r.off?'opacity-60':''}" data-zone="${r.id}" data-dropzone>${tmp?act({...r,a:{...r.a,r:[...r.a.r].reverse()}}):act(r)}</div>
  <div class="min-w-16 text-right max-md:hidden ${''}">${ED&&ED.id===r.id?StatusBadge('attention','Unsaved'):r.pend?StatusBadge('pending','Awaiting approval'):r.bad&&!tmp?`<span title="${esc(r.bad)} approval, last 15 min">${StatusBadge('danger',r.bad.replace(/^\D+/,''))}</span>`:r.off?StatusBadge('pending','Off'):`<span class="block font-mono text-micro text-fg">${r.v}</span><small class="text-caption text-fg-muted">today</small>`}</div>
  <span class="col-start-4 row-start-1 md:col-start-auto md:row-start-auto">${Switch({checked:!r.off,'data-rtog':r.id,'aria-label':'Rule on',disabled:!!r.locked})}</span>
</div>`};
const FlowConnector=()=>`<div class="js-flow flex items-center gap-2 px-10 py-3 text-caption text-fg-muted" aria-hidden="true"><span class="h-px flex-1 bg-line-strong"></span>No match ${ic('down',12)}<span class="h-px flex-1 bg-line-strong"></span></div>`;
const ctile=(c,i,arr)=>`<section class="js-col rounded-lg bg-surface-panel p-4 ring-inset transition-opacity ${gsel===c.id&&mode==='group'?'ring-2 ring-fg':'ring-1 ring-line'} data-[test=skip]:opacity-40 ${c.off?'opacity-50':''}" data-id="${c.id}" data-cid="${c.id}" ${c.locked?'data-locked':''}>
  <header class="flex flex-wrap items-center gap-3 px-1 pb-3">
    <span class="${GRIP} ${c.locked?'cursor-default':'cursor-grab hover:bg-surface-sunken hover:text-fg'}" ${c.locked?'':'data-drag="col"'} title="${c.locked?'Always last':'Drag group'}">${ic(c.locked?'lock':'grip',15)}</span>
    <h3 class="text-body-lg"><button type="button" class="rounded-xs hover:underline hover:underline-offset-4" data-gsel="${c.id}" title="Group settings">${esc(c.name)}</button></h3>${Count(c.rules.length)}${c.off?StatusBadge('pending','Off'):''}${c.id==='blocks'?StatusBadge('neutral','Checked first'):c.locked?StatusBadge('neutral','Always last'):''}
    <span class="flex flex-wrap items-center gap-1 max-md:order-last max-md:w-full"><span class="mr-1 text-caption font-medium text-fg-muted">Only if</span>${c.pre.length?c.pre.map(cchip).join(''):ConditionChip(['','','All payments'])}</span>
    <span class="js-why text-caption font-medium text-danger-fg empty:hidden"></span>
    <button type="button" class="${btn('ghost','sm','ml-auto','leading')}" data-gsel="${c.id}" aria-label="Edit ${esc(c.name)}">${ic('sliders',14,1.2,14)}Edit group</button><button type="button" class="${btn('ghost','icon-sm')}" data-coll="${c.id}" aria-label="${collapsed[c.id]?'Expand':'Collapse'}" aria-expanded="${!collapsed[c.id]}">${ic(collapsed[c.id]?'down':'up',14)}</button></header>
  ${c.note&&!collapsed[c.id]?`<p class="mx-1 mb-2 text-caption text-fg-muted">${esc(c.note)}</p>`:''}
  <div class="js-list flex min-h-2 flex-col gap-3" role="list" ${collapsed[c.id]?'hidden':''}>${c.rules.map(r=>rtile(r,c)).join('')}</div>
  ${collapsed[c.id]?(()=>{N+=c.rules.length;return `<div class="truncate px-2 py-1 text-caption text-fg-muted">${c.rules.length} rules hidden · ${c.rules.map(r=>esc(r.name)).join(' · ')}</div>`})():c.locked?'':`<button type="button" class="mt-1 flex h-9 w-full items-center gap-2 rounded-sm px-3 text-caption text-fg-muted hover:bg-surface-raised hover:text-fg" data-addrule="${c.id}">${ic('plus',13)}Add rule</button>`}
</section>`;
/* filter: search, provider, state — non-matching tiles hide, collections with no match fold */
const BF={q:'',prov:'',st:''};
const ruleState=r=>r.off?'off':r.bad?'attention':r.a.t==='decline'?'declining':r.a.t==='hold'?'hold':'healthy';
const bfMatch=r=>{const q=BF.q.trim().toLowerCase();if(q&&!(r.name+' '+r.c.map(c=>c.join(' ')).join(' ')).toLowerCase().includes(q))return false;if(BF.prov&&!(r.a.r||[]).some(h=>h[0]===BF.prov))return false;if(BF.st&&ruleState(r)!==BF.st)return false;return true};
const bfOn=()=>BF.q||BF.prov||BF.st;
function board(){N=0;const html=`<div id="cols" class="flex flex-col gap-4">${M[tab].map(ctile).join('')}</div><button type="button" class="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-line-control text-body text-fg-secondary hover:border-fg-muted hover:bg-surface-panel hover:text-fg" data-gnew>${ic('plus',14)}New group</button>`;if(!bfOn())return html;
  const n=M[tab].reduce((a,c)=>a+c.rules.filter(bfMatch).length,0);
  return `<div class="mb-3 flex items-center gap-2 text-caption text-fg-muted">${ic('filter',16,1,16)}${n} of ${ccount()} rules match<button type="button" class="ml-1 font-medium text-fg-secondary hover:text-fg" data-bf-clear>Clear</button></div>`+(n?html:EmptyState({icon:ic('route',20),title:'No rules match',body:'Try another provider or state, or clear the search.',min:'min-h-60'}))}
const bfApply=()=>{if(!bfOn())return;document.querySelectorAll('#board .js-rule').forEach(el=>{const f=findRule(el.dataset.id);if(f&&!bfMatch(f.r))el.hidden=true});document.querySelectorAll('#board .js-col').forEach(c=>{if(![...c.querySelectorAll('.js-rule')].some(x=>!x.hidden)){c.hidden=true;const n=c.nextElementSibling;if(n&&n.classList.contains('js-flow'))n.hidden=true}})};
window.bfBar=()=>`<div class="mb-4 flex flex-wrap items-center gap-2"><label class="flex h-8 w-64 items-center gap-2 rounded-md border border-line-control bg-surface-sunken px-2.5 text-fg-muted focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/20 max-sm:w-full">${ic('search',16,1,16)}<input type="search" class="min-w-0 flex-1 bg-transparent text-body text-fg outline-none placeholder:text-fg-muted" placeholder="Search rules and conditions" value="${esc(BF.q)}" data-bf-q aria-label="Search rules"></label>
  ${Dropdown({id:'bf-prov',value:BF.prov,label:'Provider',placeholder:'Any',options:[['','Any provider'],['—'],...['adyen','checkout','nuvei','truelayer','trustly','ebanx','bvnk','wise'].map(k=>[k,PV[k].n,'',ProviderLogo(k)])],onPick:v=>{BF.prov=v;rerender()}})}
  ${Dropdown({id:'bf-st',value:BF.st,label:'State',placeholder:'Any',options:[['','Any state'],['—'],['healthy','Healthy','Routing normally'],['attention','Needs attention','A provider is below its floor'],['declining','Declining','Blocks before routing'],['hold','Holding','Waits for approvers'],['off','Off','Paused rules']],onPick:v=>{BF.st=v;rerender()}})}</div>`;
document.addEventListener('input',e=>{if(e.target.hasAttribute('data-bf-q')){BF.q=e.target.value;const pos=e.target.selectionStart;render(true);bfApply();const n=document.querySelector('[data-bf-q]');}});
document.addEventListener('click',e=>{if(e.target.closest('[data-bf-clear]')){BF.q='';BF.prov='';BF.st='';rerender()}});

/* ---------- side panel ---------- */
const FIELDS={Payment:['Amount','Currency','Method','Transaction type'],Card:['BIN','Card brand','BIN type','Issuer country'],Customer:['Country','IP country','Customer tag','First deposit','KYC status','Account age'],History:['Declined before on','Last status code','Methods used before','Attempts by customer','Within'],Device:['Channel'],Time:['Time']};
const OPS=['is','is not','is in','is not in','>','<','between','matches regex'];
const fsel=(name,val,opts,attr='')=>`<select class="${FIELD_SM}" ${attr}>${opts.map(o=>`<option ${o===val?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
const XB=(attr,label,size=13)=>`<button type="button" class="${btn('ghost','icon-sm')}" ${attr} aria-label="${label}">${ic('x',size)}</button>`;
const ISEC='border-t border-line py-4';
const CROW='mb-2 grid grid-cols-[minmax(0,1.2fr)_4.5rem_minmax(0,1fr)_1.75rem] items-center gap-2';
function palette(){
  return `${EmptyState({icon:ic('route',20),title:'Select a rule',body:'Its conditions, route and fallbacks open here. Click a tile, or tab to one and press Enter.',min:'min-h-64'})}
  <div class="border-t border-line pt-2"></div>
  ${SectionLabel('How it runs','mt-4')}
  <ol class="grid list-decimal gap-2 pl-4 text-caption text-fg-secondary"><li>Groups run top to bottom. If a payment fails a group’s <b class="font-medium">Only if</b>, the whole group is skipped.</li><li>Inside, the first rule whose conditions all match wins.</li><li>Its route tries each provider in order. Soft declines move to the next one.</li></ol>
  ${SectionLabel('Route marks','mt-6')}
  <div class="grid gap-2 text-caption text-fg-secondary">
    <span class="flex items-center gap-2"><i class="size-2 rounded-full border-2 border-fg-muted"></i>Not tried yet<span class="ml-auto w-5 border-t border-dashed border-line-control"></span>Fallback</span>
    <span class="flex items-center gap-2"><i class="size-2 rounded-full bg-highlight"></i>Approved<span class="ml-auto w-5 border-t border-fg-secondary"></span>Path taken</span>
    <span class="flex items-center gap-2"><i class="size-2 rounded-full bg-danger"></i>Declined</span>
    <span class="flex items-center gap-2"><i class="size-2 rounded-full bg-warning"></i>Skipped, unhealthy</span></div>
  ${SectionLabel('Keyboard','mt-6')}
  ${DataList([['Move selected rule',mono('Alt ↑ ↓')],['Undo last change',mono('⌘Z')],['Close panel',mono('Esc')]])}`;
}
function edBar(){const on=ED&&ED.id===sel;
  return on?`<div id="edBar" class="sticky top-0 z-10 my-2 flex flex-wrap items-center gap-2 rounded-md bg-accent-subtle px-3 py-2 ring-1 ring-inset ring-accent/30"><span class="size-2 shrink-0 rounded-full bg-accent"></span><span class="min-w-0 flex-1 text-caption"><b class="block font-medium text-accent-fg">${ED.edits.length} unsaved edit${ED.edits.length>1?'s':''}</b><span class="text-fg-secondary">Not in the draft yet.</span></span>${Button({variant:'ghost',size:'sm','data-ed-discard':true},'Discard')}${Button({variant:'primary',size:'sm','data-ed-save':true},'Save rule')}</div>`
  :`<p class="my-2 text-caption text-fg-muted">Edits here stay in this panel until you save the rule.</p>`}
function edBarPaint(){const s=$('#edSlot');if(s)s.innerHTML=edBar()}
function inspector(){
  const f=findRule(sel);if(!f){mode='palette';return palette()}
  const {r,c}=f,a=r.a,ro=r.locked;
  const allIdx=M[tab].flatMap(x=>x.rules).findIndex(x=>x.id===r.id)+1;
  const condRow=(x,i)=>`<div class="${CROW}"><select class="${FIELD_SM}" data-cf="${i}" aria-label="Field">${Object.entries(FIELDS).map(([g,fs])=>`<optgroup label="${g}">${fs.map(o=>`<option ${o===x[0]?'selected':''}>${o}</option>`).join('')}</optgroup>`).join('')}${Object.values(FIELDS).flat().includes(x[0])?'':`<option selected>${esc(x[0])}</option>`}</select>${fsel('',x[1],OPS,`data-co="${i}" aria-label="Operator"`)}<input class="${FIELD_SM}" value="${esc(x[2])}" data-cv="${i}" aria-label="Value">${XB(`data-cdel="${i}"`,'Remove condition')}
    ${x[0]==='Time'?`<div class="col-span-full flex flex-wrap items-center gap-1 py-2">${['M','T','W','T','F','S','S'].map(d=>`<button type="button" data-day aria-pressed="true" class="size-7 rounded-xs bg-surface-sunken text-caption text-fg-muted aria-pressed:bg-fg aria-pressed:text-surface-raised">${d}</button>`).join('')}<input class="${FIELD_SM} w-16!" value="01:00" aria-label="From"><span>–</span><input class="${FIELD_SM} w-16!" value="05:00" aria-label="To"><span class="font-mono text-micro text-fg-muted">UTC</span></div>`:''}</div>`;
  const HOP='js-hop mb-2 grid grid-cols-[1rem_1.5rem_minmax(0,1.2fr)_minmax(0,1fr)_auto_1.75rem] items-center gap-2 rounded-lg bg-surface-raised p-2 shadow-raised';
  const hops=a.t==='route'?`<div class="js-hops rounded-md border-2 border-dashed border-transparent p-0.5 transition data-over:border-accent data-over:bg-accent-subtle" data-zone="${r.id}" data-dropzone>${a.r.map((h,i)=>`<div class="${HOP}" data-id="${i}"><span class="${GRIP} cursor-grab hover:bg-surface-sunken hover:text-fg" data-drag="hop">${ic('grip',14)}</span>${ProviderLogo(h[0])}${fsel('',PV[h[0]].n,Object.keys(ACC).map(k=>PV[k].n),`data-hp="${i}" aria-label="Provider"`)}${fsel('',h[1],ACC[h[0]],`data-ha="${i}" aria-label="Account"`)}${a.s==='Split'?`<span class="flex items-center gap-1 text-caption text-fg-muted"><input class="${FIELD_SM} w-12! text-right" value="${h[2]??50}" data-hw="${i}" aria-label="Share">%</span>`:'<span></span>'}${XB(`data-hdel="${i}"`,'Remove provider')}</div>`).join('')}
    ${ro?'':`<button type="button" id="hopAdd" data-hop-add="${r.id}" data-pop-anchor="hopAdd" aria-haspopup="menu" class="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-dashed border-line-control text-caption font-medium text-fg-secondary hover:border-fg-muted hover:bg-surface-muted hover:text-fg">${ic('plus',16,1,16)}Add provider</button>`}</div>`:'';
  return `<div class="mb-2 flex items-center justify-between"><span class="text-caption font-medium text-fg-muted">${LIVE.has(r.id)?'Rule '+pad(ruleNo(r.id)):'New rule'} · ${esc(c.name)}</span>${XB('data-close-insp','Close panel',15)}</div>
  <input class="w-full rounded-md border border-transparent bg-transparent px-2 py-1 -mx-2 text-heading outline-none hover:border-line focus:border-accent focus:ring-4 focus:ring-accent/20 disabled:text-fg-muted" value="${esc(r.name)}" data-rname ${ro?'disabled':''} aria-label="Rule name">
  <label class="mb-2 mt-2 flex items-center gap-2 text-caption text-fg-muted">${Switch({checked:!r.off,'data-rtog':r.id,disabled:!!ro})}${r.off?'Off · skipped':'On · checked in order'}</label>
  <div id="edSlot">${edBar()}</div>
  <div class="${ISEC}">${SectionLabel('Only if · from the group')}<div class="flex flex-wrap gap-1">${c.pre.length?c.pre.map(cchip).join(''):ConditionChip(['','','All payments'])}</div></div>
  <div class="${ISEC}">${SectionLabel('When · all must match')}${r.c.map(condRow).join('')||Hint('No conditions. Every payment that reaches this rule matches.','mb-2 mt-0')}${ro?'':Button({variant:'ghost',size:'sm',icon:'plus','data-cadd':true},'Add condition')}</div>
  <div class="${ISEC}">${SectionLabel('Then')}
    ${a.t==='route'?`<div class="mb-3">${Segmented(['Priority','Split','Cheapest'].map(s=>[s,s]),a.s,'data-strat2')}</div>
    ${Hint(a.s==='Split'?`Shares must add up to 100%. Now ${a.r.reduce((x,h)=>x+(+h[2]||0),0)}%.`:a.s==='Cheapest'?'Lowest fee among providers above the 75% approval floor. Fees come from Providers → Costs.':'Tries each provider in order. Drag to reorder.','mb-2 mt-0')}${hops}`
    :a.t==='decline'?`<div class="mb-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">${StatusBadge('danger','Decline')}${fsel('',a.code,['BIN_BLOCKED','VELOCITY','RESTRICTED_TERRITORY','RESTRICTED_CARD','NAME_MISMATCH','FRAUD_SCORE_THRESHOLD'],'data-dcode aria-label="Decline code"')}</div>${Hint('The customer sees “This payment method isn’t available. Try another one.”')}`
    :StatusBadge(a.t==='hold'?'attention':'positive',a.label)}
  </div>
  ${a.t==='route'?`<div class="${ISEC}">${SectionLabel('If it fails')}
    ${Checkbox({checked:true,label:'Try the next provider on a soft decline',hint:'Once per provider, new idempotency key each time.'})}
    <div class="mb-1 ml-7 flex flex-wrap gap-1">${['do_not_honor','issuer_unavailable','PSP_OUT_OF_SERVICE','READ_TIMEOUT'].map(x=>`<span class="inline-flex h-6 items-center rounded-xs bg-surface-sunken px-2 font-mono text-micro text-fg-secondary">${x}</span>`).join('')}</div>
    ${Checkbox({checked:true,disabled:true,label:'Never retry hard declines',hint:'Lost, stolen, fraud and do-not-try-again codes stop the route. Locked on.'})}</div>
  <div class="${ISEC}">${SectionLabel('3-D Secure')}${fsel('',a.tds||'Use 3-D Secure rules',['Use 3-D Secure rules','Force 3DS','Request exemption'],'data-tds aria-label="3-D Secure"')}</div>`:''}
  <div class="${ISEC}">${SectionLabel('Note')}<textarea class="${FIELD_SM} h-16 resize-y py-2" placeholder="Why this rule exists, for the next person" aria-label="Note">${r.id==='declined-before'?'Card already refused by Adyen today: a second Adyen try almost never passes. Added after the 18 Nov dip.':''}</textarea></div>
  ${ED&&ED.id===r.id?`<div class="flex justify-end gap-2 border-t border-line py-3">${Button({variant:'ghost',size:'sm','data-ed-discard':true},'Discard edits')}${Button({variant:'primary',size:'sm',icon:'check','data-ed-save':true},'Save rule')}</div>`:''}
  <div class="flex flex-wrap gap-2 border-t border-line pt-3">${RULES.some(x=>x.id===r.id)?Button({size:'sm',icon:'sliders',href:'#rule-'+r.id},'Performance'):''}${ro?'':Button({variant:'ghost',size:'sm',icon:'copy','data-rdup':true},'Duplicate')+Button({variant:'danger',size:'sm',icon:'trash','data-rdel':true},'Delete')}</div>`;
}
let T={m:'Card',brand:'Visa',ic:'GB',amt:2400,ftd:false,vip:false,dec:true,ccy:'GBP',down:'None'};
function tester(){
  const L=(l,el)=>`<label class="flex flex-col gap-1 text-caption text-fg-muted">${l}${el}</label>`;
  return `<div class="flex items-center justify-between"><h3 class="text-body-lg">Test a payment</h3>${XB('data-close-insp','Close panel',15)}</div>
  ${Hint('Runs against this draft. Nothing is charged.','mb-3 mt-1')}
  <div class="grid grid-cols-2 gap-2">
    ${L('Method',fsel('',T.m,['Card','Pay-by-bank','Pix','Skrill','USDC'],'data-t="m"'))}
    ${L('Card brand',fsel('',T.brand,['Visa','Mastercard','Amex'],'data-t="brand"'))}
    ${L('Issuer or country',fsel('',T.ic,['GB','DE','FR','BR','US'],'data-t="ic"'))}
    ${L('Amount (€)',`<input class="${FIELD_SM}" value="${T.amt}" data-t="amt">`)}
    <div class="col-span-2">${L('Provider down',fsel('',T.down,['None','Adyen','Checkout.com','TrueLayer'],'data-t="down"'))}</div></div>
  ${Checkbox({'data-tb':'dec',checked:T.dec,label:'Declined by Adyen earlier today'})}
  ${Checkbox({'data-tb':'ftd',checked:T.ftd,label:'First deposit'})}
  ${Checkbox({'data-tb':'vip',checked:T.vip,label:'VIP client'})}
  ${Button({variant:'primary',size:'lg',icon:'play','data-run':true,cls:'mt-2'},'Run')}
  <div id="tres"></div>
  ${SectionLabel('Presets','mt-6')}
  ${[['UK Visa, declined on Adyen today',{m:'Card',brand:'Visa',ic:'GB',amt:2400,dec:true,ftd:false,vip:false}],['First deposit, German Mastercard',{m:'Card',brand:'Mastercard',ic:'DE',amt:500,dec:false,ftd:true,vip:false}],['Pix, Brazil',{m:'Pix',brand:'Visa',ic:'BR',amt:300,dec:false,ftd:false,vip:false}],['€14,000 UK card',{m:'Card',brand:'Visa',ic:'GB',amt:14000,dec:false,ftd:false,vip:false}]].map(([l,o])=>`<button type="button" class="${btn('secondary','sm','mb-2 w-full justify-between','trailing')}" data-preset='${JSON.stringify(o)}'>${l}${ic('arrow',16,1.2,16)}</button>`).join('')}`;
}
function side(){return mode==='test'?tester():mode==='group'&&gsel&&M[tab].some(c=>c.id===gsel)?gpanel():sel?inspector():palette()}

/* ---------- evaluator ---------- */
const P={blocks:()=>true,vip:p=>p.vip,ftd:p=>p.ftd,cards:p=>p.m==='Card',bank:p=>['Pay-by-bank','Pix'].includes(p.m),wallets:p=>['Skrill','USDC'].includes(p.m),default:()=>true};
const PRE_WHY={vip:'not VIP',ftd:'not a first deposit',cards:'method is not Card',bank:'not a bank method',wallets:'not a wallet'};
const Q={'bin-block':()=>false,velocity:()=>false,territory:p=>p.ic==='US','vip-cards':p=>p.m==='Card','ftd-prepaid':()=>false,'ftd-uk':p=>p.m==='Card'&&p.ic==='GB','declined-before':p=>p.dec,'high-value':p=>p.amt>10000,amex:p=>p.brand==='Amex','uk-cards':p=>p.ic==='GB','mc-test':p=>p.brand==='Mastercard'&&EEA.includes(p.ic),'eu-cards':p=>EEA.includes(p.ic),night:()=>false,'ob-uk':p=>p.ic==='GB','ob-eu':p=>EEA.includes(p.ic),pix:p=>p.ic==='BR',ewallet:p=>p.m==='Skrill',crypto:p=>p.m==='USDC',default:()=>true};
function run(){
  const steps=[];let hit=null;
  for(const c of M.deposit){
    if(c.off||!(P[c.id]||(()=>true))(T)){steps.push(['c',c.id,'skip',PRE_WHY[c.id]||'off']);continue}
    steps.push(['c',c.id,'in']);
    for(const r of c.rules){if(r.off){steps.push(['r',r.id,'offr']);continue}
      const ok=(Q[r.id]||(()=>false))(T);steps.push(['r',r.id,ok?'hit':'miss']);if(ok){hit={r,c};break}}
    if(hit)break;
  }
  $$('#board .js-rule').forEach(x=>x.dataset.test='dim');$$('#board .js-col').forEach(x=>x.dataset.test='');$$('#board .js-why').forEach(x=>x.textContent='');
  steps.forEach(([k,id,st,why],i)=>setTimeout(()=>{const el=$(`#board [data-${k==='c'?'cid':'rid'}="${id}"]`);if(!el)return;el.dataset.test=st;if(why){el.querySelector('.js-why').textContent='Skipped · '+why}if(st==='hit')el.scrollIntoView({block:'center',behavior:'smooth'})},i*170));
  setTimeout(()=>{const t=$('#tres');if(!t)return;
    if(!hit){t.innerHTML='';return}
    const a=hit.r.a;
    /* a provider outage swaps the route for the Global fallback rule that names it */
    const fb=T.down!=='None'&&a.t==='route'&&a.r.some(h=>PV[h[0]].n===T.down)?M.fallback.flatMap(c=>c.rules).find(r=>!r.off&&r.c[0]&&r.c[0][2]===T.down):null;
    if(fb){const sp=fb.a.r.map(h=>`${PV[h[0]].n}${h[2]?' '+h[2]+'%':''}`).join(', ');
      t.innerHTML=`<div class="mt-4 rounded-lg bg-surface-raised p-4 shadow-raised"><div class="text-caption font-medium text-warning-fg">${esc(T.down)} down · Global fallback rule ${pad(ruleNo(fb.id))}</div><b class="mt-1 block text-body-lg">${esc(sp)}</b>
      <div class="my-2">${Route(fb.a.r.map(h=>({provider:h[0]})))}</div>
      <span class="text-caption text-fg-muted">Would have matched ${esc(ruleLabel(hit.r.id))}. While ${esc(T.down)} is down, the fallback replaces its route for 10 minutes.</span></div>`;return}
    t.innerHTML=`<div class="mt-4 rounded-lg bg-surface-raised p-4 shadow-raised"><div class="text-caption font-medium text-highlight-fg">Matched · ${esc(hit.c.name)}</div><b class="mt-1 block text-body-lg">${esc(hit.r.name)}</b>
    <div class="my-2">${a.t==='route'?Route(a.r.map(h=>({provider:h[0]}))):StatusBadge(a.t==='decline'?'danger':'positive',a.t==='decline'?'Declined · '+a.code:a.label)}</div>
    <span class="text-caption text-fg-muted">${steps.filter(s=>s[2]==='skip').length} groups skipped · ${steps.filter(s=>s[2]==='miss').length} rules checked before it${hit.r.id==='declined-before'?' · without this rule it would have gone to Adyen again':''}</span></div>`},steps.length*170+60);
}

/* ---------- page ---------- */
let rtTipOff=false;try{rtTipOff=localStorage.getItem('sy-rt-tip')==='off'}catch(e){}
const rtTip=()=>rtTipOff?'':`<div class="mb-4 flex items-center gap-3 rounded-md bg-surface-panel px-4 py-2.5 text-caption text-fg-secondary ring-1 ring-inset ring-line" id="rtTip">${ic('info',16,1,16)}<span class="flex-1">${tab==='deposit'?'Payments go top to bottom. A group is skipped when its <b class="font-medium text-fg">Only if</b> doesn’t match; inside it, the first rule that matches picks the providers.':tab==='withdrawal'?'Payouts go top to bottom. The first rule that matches decides: hold it for approvers, or send it back the way the money came in.':tab==='tds'?'Decides whether a card payment asks the issuer to skip the 3-D Secure challenge, or always shows it. Add and edit these rules here.':'Only runs while a provider is down. It replaces the whole route for 10 minutes. Add and edit these rules here.'}</span><button type="button" class="${btn('ghost','icon-sm')}" data-rt-tip aria-label="Hide this tip">${ic('x',14)}</button></div>`;
document.addEventListener('click',e=>{if(e.target.closest('[data-rt-tip]')){rtTipOff=true;try{localStorage.setItem('sy-rt-tip','off')}catch(_){}document.getElementById('rtTip')?.remove()}});
/* the guided flow reads deposit groups and adds the finished rule here */
const addQuick=c=>{const id='new-'+Date.now().toString(36);const nr={id,name:'New rule',c:[['Amount','>','€0']],a:{t:'route',s:'Priority',r:[R('nuvei','Default')]},v:'—',off:1};
    sel=id;mode='insp';change(`Added “New rule” to ${c.name} (off until you turn it on)`,()=>{c.rules.unshift(nr)});flash(id);setTimeout(()=>{const n=$('[data-rname]');n&&n.select()},50);};
function gpanel(){const i=M[tab].findIndex(c=>c.id===gsel),c=M[tab][i],ro=!!c.locked;
  const movable=!ro&&!(c.id==='blocks');const last=M[tab].filter(x=>!x.locked).length-1;
  const allF=Object.values(FIELDS).flat();
  const prow=(x,j)=>`<div class="${CROW}"><select class="${FIELD_SM}" data-gcf="${j}" aria-label="Field">${Object.entries(FIELDS).map(([g,fs])=>`<optgroup label="${g}">${fs.map(o=>`<option ${o===x[0]?'selected':''}>${o}</option>`).join('')}</optgroup>`).join('')}${allF.includes(x[0])?'':`<option selected>${esc(x[0])}</option>`}</select><select class="${FIELD_SM}" data-gco="${j}" aria-label="Operator">${[...new Set([x[1],...OPS])].map(o=>`<option ${o===x[1]?'selected':''}>${o}</option>`).join('')}</select><input class="${FIELD_SM}" value="${esc(x[2])}" data-gcv="${j}" aria-label="Value">${XB(`data-gcdel="${j}"`,'Remove condition')}</div>`;
  return `<div class="mb-2 flex items-center justify-between"><span class="text-caption font-medium text-fg-muted">Group ${i+1} of ${M[tab].length} · ${TABS.find(t=>t[0]===tab)[1]}</span>${XB('data-close-insp','Close panel',15)}</div>
  <input class="w-full rounded-md border border-transparent bg-transparent px-2 py-1 -mx-2 text-heading outline-none hover:border-line focus:border-accent focus:ring-4 focus:ring-accent/20" value="${esc(c.name)}" data-gname aria-label="Group name">
  <label class="mb-2 mt-2 flex items-center gap-2 text-caption text-fg-muted">${Switch({checked:!c.off,'data-gtog':c.id,disabled:ro})}${ro?'Always on · catches what nothing above matched':c.off?'Off · every rule in it is skipped':'On · checked in order'}</label>
  <div class="${ISEC}">${SectionLabel('Only if · all must match')}${Hint(ro?'The last group takes every payment that reaches it, so it has no filter.':'A payment that fails this skips the whole group and moves to the next one.','mb-2 mt-0')}
    ${ro?'':c.pre.map(prow).join('')||`<div class="mb-2 rounded-md bg-surface-sunken px-3 py-2 text-caption text-fg-secondary">No filter · every payment enters this group</div>`}${ro?'':Button({variant:'ghost',size:'sm',icon:'plus','data-gcadd':true},'Add condition')}</div>
  <div class="${ISEC}">${SectionLabel(`Rules · ${c.rules.length}`)}${c.rules.length?`<div class="grid gap-1">${c.rules.map(r=>`<button type="button" class="flex h-9 items-center gap-2 rounded-sm px-2 text-left text-caption hover:bg-surface-muted" data-rsel="${r.id}"><span class="flex-1 truncate ${r.off?'text-fg-muted':'text-fg'}">${esc(r.name)}</span>${r.pend?StatusBadge('pending','Awaiting approval'):r.off?StatusBadge('pending','Off'):''}${ic('right',14)}</button>`).join('')}</div>`:Hint('No rules yet.','mb-2 mt-0')}
    ${ro?'':Button({variant:'ghost',size:'sm',icon:'plus','data-addrule':c.id},'Add rule')}</div>
  <div class="${ISEC}">${SectionLabel('Position')}<div class="flex flex-wrap items-center gap-2">${movable?`${Button({size:'sm',icon:'up','data-gmv':'-1',...(i<=(M[tab][0].id==='blocks'?1:0)?{disabled:true}:{})},'Move up')}${Button({size:'sm',icon:'down','data-gmv':'1',...(i>=last?{disabled:true}:{})},'Move down')}`:`<span class="text-caption text-fg-muted">${ro?'Always last.':'Always first: blocks run before any provider sees a payment.'}</span>`}</div></div>
  ${ro?'':`<div class="flex flex-wrap items-center gap-2 border-t border-line pt-3">${Button({variant:'danger',size:'sm',icon:'trash','data-gdel':true,...(c.rules.length?{disabled:true}:{})},'Delete group')}${c.rules.length?`<span class="text-caption text-fg-muted">Move or delete its ${c.rules.length} rule${c.rules.length>1?'s':''} first.</span>`:''}</div>`}`}
window.rtLog=t=>{log(t)};
window.rtGroups=(k='deposit')=>M[k].filter(c=>!c.locked&&c.id!=='blocks'&&!c.id.startsWith('wd-review-x'));
window.rtAddGroup=(k,name)=>{const id='g-'+Date.now().toString(36);const at=M[k].findIndex(c=>c.locked);M[k].splice(at<0?M[k].length:at,0,{id,name:name||'New group',pre:[],rules:[]});log(`Added group “${name||'New group'}”`);return id};
window.rtInsert=(gid,pos,rule,k='deposit')=>{const c=M[k].find(x=>x.id===gid);if(!c)return;tab=k;if(rule.a.r)rule.a.r=rule.a.r.map(h=>[h[0],h[1]||(ACC[h[0]]||['Default'])[0],h[2]]);snap();c.rules.splice(Math.max(0,Math.min(pos,c.rules.length)),0,rule);sel=rule.id;mode='insp'};
window.pgBuilder=()=>{
  const live=13;
  return `${PageHeader({crumbs:['Routing'],title:'Routing',sub:`Live version ${live}${UKS.s==='live'?' + 1 temporary change':''} · published 24 Nov by Mara Lind · <span id="dstate">${changes.length?`draft has ${changes.length} change${changes.length>1?'s':''}`:'no draft changes'}</span>`,
    actions:`${Button({icon:'flask','data-test':true},'Test a payment')}${Button({variant:'primary',icon:'plus','data-newrule':true},'New rule')}`})}
  ${Tabs(TABS.map(([k,l])=>[k,l,M[k].reduce((a,c)=>a+c.rules.length,0)]),tab,'data-btab',tab==='deposit'?'Drag to change the order':tab==='fallback'?'Only runs when a provider is down':tab==='tds'?'Decides how the card is authenticated':'Withdrawals over €5,000 wait for two approvers')}
  ${rtTip()}${bfBar()}<div class="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_30rem]"><div id="board" class="min-w-0">${board()}</div><aside class="${PANEL} xl:sticky xl:top-3 xl:max-h-[calc(100dvh-1.5rem)] xl:overflow-auto" id="bside" aria-label="Rule details">${side()}</aside></div>
  <div class="sticky bottom-4 z-20 mt-6 hidden items-center gap-3 rounded-lg bg-bar ring-1 ring-inset ring-bar-line py-3 pl-5 pr-3 text-bar-fg shadow-floating data-open:flex" id="cbar" role="status"></div>`;
};
function cbar(){
  const b=$('#cbar');if(!b)return;b.toggleAttribute('data-open',!!changes.length);
  b.innerHTML=`<span class="size-2 shrink-0 rounded-full bg-highlight ring-4 ring-highlight/30"></span><div class="min-w-0 flex-1"><b class="block text-body font-medium">${changes.length} unpublished change${changes.length>1?'s':''}</b><span class="block truncate text-caption opacity-70">${esc(changes[changes.length-1]||'')}</span></div>${Button({variant:'inverse-ghost',size:'sm',icon:'retry','data-undo':true},'Undo')}${Button({variant:'inverse-ghost',size:'sm','data-discard':true},'Discard')}${Button({variant:'inverse',size:'sm','data-review':true},'Review and publish')}`;
  const d=$('#dstate');if(d)d.textContent=changes.length?`draft has ${changes.length} change${changes.length>1?'s':''}`:'no draft changes';
}
function render(keepSide){
  const b=$('#board');if(!b)return;b.innerHTML=board();bfApply();
  if(!keepSide)$('#bside').innerHTML=side();
  cbar();
}
window.initBuilder=()=>{cbar();bfApply()};
const flash=id=>{const el=$(`#board [data-id="${id}"]`);if(el){el.classList.add('animate-flash');setTimeout(()=>el.classList.remove('animate-flash'),900)}};
/* a rule can't be reached when an earlier, enabled rule in its group matches everything it matches */
const ckey=x=>x.join('|');
const covers=(e,l)=>e.c.every(x=>l.c.some(y=>ckey(y)===ckey(x)));
const shadowBy=(c,i)=>{const l=c.rules[i];if(l.off||c.off)return null;for(let j=0;j<i;j++){const e=c.rules[j];if(!e.off&&covers(e,l))return e}return null};
const shadowed=(k=tab)=>{const out=[];for(const c of M[k])c.rules.forEach((r,i)=>{const e=shadowBy(c,i);if(e)out.push({r,e,c,k})});return out};
const allShadowed=()=>TABS.flatMap(t=>shadowed(t[0]));
/* Edits made in the rule panel are held as one unsaved edit until "Save rule".
   Only then do they join the draft (the bar at the bottom), which is published as a whole. */
let ED=null,evInsp=false;
['click','change','input','keydown'].forEach(ty=>document.addEventListener(ty,e=>{evInsp=mode==='insp'&&!!(e.target.closest&&e.target.closest('#bside'))},true));
const edSummary=()=>{const nm=ED.name,m=new Map();ED.edits.forEach(t=>{let x=t.split(`“${nm}” `).join('').split(` “${nm}”`).join('').replace(/ (in|of|to|from)$/,'');x=x[0].toLowerCase()+x.slice(1);m.delete(x.split(' ').slice(0,2).join(' '));m.set(x.split(' ').slice(0,2).join(' '),x)});const u=[...m.values()];return u.slice(0,3).join(', ')+(u.length>3?` and ${u.length-3} more`:'')};
const edSave=()=>{if(!ED)return;const f=findRule(ED.id);hist.push(ED.M);const sh=allShadowed().filter(x=>!ED.sh.has(x.r.id));log(`Edited “${f?f.r.name:ED.name}” · ${edSummary()}${sh.length?` · ${sh.map(x=>x.r.name).join(', ')} can’t be reached`:''}`);ED=null;render();toast('Rule saved to the draft','Review and publish sends all draft changes for approval.',false)};
const edDiscard=()=>{if(!ED)return;const s=JSON.parse(ED.M);Object.keys(M).forEach(k=>M[k]=s[k]);ED=null;render()};
const edNudge=()=>{const b=$('#edBar');if(b){b.classList.remove('animate-flash');b.offsetWidth;b.classList.add('animate-flash');b.scrollIntoView({block:'nearest'})}toast('Save or discard this rule first','Your edits to this rule aren’t in the draft yet.',false)};
document.addEventListener('click',e=>{if(!ED||!$('#board'))return;
  if(e.target.closest('[data-ed-save]')){edSave();return}
  if(e.target.closest('[data-ed-discard]')){edDiscard();return}
  const away=e.target.closest('[data-close-insp],[data-btab],[data-gsel],[data-gnew],[data-rsel],[data-test],[data-newrule],[data-review],[data-undo],[data-discard]')||(e.target.closest('#board [data-id]')&&!e.target.closest(`#board [data-id="${ED.id}"]`)&&!e.target.closest('#bside'));
  if(away){e.preventDefault();e.stopImmediatePropagation();edNudge()}},true);
document.addEventListener('keydown',e=>{if(ED&&e.key==='Escape'&&$('#board')&&!$('#modS[data-open]')){e.stopImmediatePropagation();edNudge()}},true);
window.addEventListener('hashchange',()=>{if(ED){const f=findRule(ED.id);hist.push(ED.M);log(`Edited “${f?f.r.name:ED.name}” · ${edSummary()}`);ED=null}});
const change=(t,fn,keepSide)=>{
  if(evInsp&&sel){if(!ED||ED.id!==sel){const f=findRule(sel);ED={id:sel,name:f&&f.r.name,M:JSON.stringify(M),sh:new Set(allShadowed().map(x=>x.r.id)),edits:[]}}fn();ED.edits.push(t);render(keepSide);if(keepSide)edBarPaint();return}
  const before=new Set(allShadowed().map(x=>x.r.id));snap();fn();const nw=allShadowed().filter(x=>!before.has(x.r.id));log(nw.length?`${t} · ${nw.map(x=>x.r.name).join(', ')} can’t be reached`:t);render(keepSide)};
/* one number per rule: its position on the board, always with its name */
/* numbers belong to live rules only: a rule added in this draft shows "New" and shifts nothing until it's approved */
window.ruleNo=id=>{if(!LIVE.has(id))return 0;for(const t of TABS){let n=0;for(const c of M[t[0]])for(const r of c.rules){if(!LIVE.has(r.id))continue;n++;if(r.id===id)return n}}return 0};
window.ruleLabel=id=>{const f=TABS.flatMap(t=>M[t[0]].flatMap(c=>c.rules)).find(r=>r.id===id);return f?(ruleNo(id)?`Rule ${pad(ruleNo(id))} · ${f.name}`:`New rule · ${f.name}`):id};
/* add a provider to the open rule's route from a menu */
document.addEventListener('click',e=>{const t=e.target.closest('[data-hop-add],[data-hop-pick]');if(!t)return;
  if(t.dataset.hopAdd){if(popKey()==='hop'){closePop();return}const f=findRule(t.dataset.hopAdd);if(!f)return;const used=f.r.a.r.map(h=>h[0]);
    openPop('#hopAdd','hop',()=>`<div class="px-3 pb-1 pt-3 text-caption text-fg-muted">Tried after ${used.length?PV[used[used.length-1]].n:'nothing yet'}</div><div class="p-1" role="menu">${Object.keys(ACC).map(k=>{const on=used.includes(k);return `<button type="button" role="menuitem" ${on?'disabled':''} data-hop-pick="${f.r.id}|${k}" class="flex min-h-11 w-full items-center gap-3 rounded-md px-2.5 py-1.5 text-left text-body hover:bg-surface-muted disabled:opacity-50 disabled:hover:bg-transparent">${ProviderLogo(k)}<span class="min-w-0 flex-1"><span class="block">${PV[k].n}</span><span class="block truncate text-caption text-fg-muted">${ACC[k].length} account${ACC[k].length>1?"s":""} · ${PV[k].auth} approved</span></span>${on?'<span class="shrink-0 text-caption text-fg-muted">In route</span>':k==='adyen'?StatusBadge('warning','Degraded'):''}</button>`}).join('')}</div>`,{width:'20rem',maxH:'calc(100vh - 2rem)'});return}
  const [id,k]=t.dataset.hopPick.split('|');const f=findRule(id);closePop();if(!f)return;
  change(`Added ${PV[k].n} to “${f.r.name}”`,()=>{f.r.a.r.push(f.r.a.s==="Split"?R(k,ACC[k][0],0):R(k,ACC[k][0]))});flash(f.r.id)});

/* ---------- drag ---------- */
let D=null;
const ITEM={rule:'.js-rule',col:'.js-col',hop:'.js-hop',prov:'.js-prov'};
document.addEventListener('mousedown',e=>{if(e.target.closest('[data-drag]'))e.preventDefault()});
document.addEventListener('pointerdown',e=>{
  const g=e.target.closest('[data-drag]');if(!g||!$('#board')||e.button)return;
  const kind=g.dataset.drag;const el=g.closest(ITEM[kind]);
  D={kind,el,id:el.dataset.id,x0:e.clientX,y0:e.clientY,on:false};e.preventDefault();
});
const PH={rule:'min-h-11 rounded-md',col:'my-1 rounded-lg',hop:'mb-2 min-h-9 rounded-md'};
function startDrag(e){
  const r=D.el.getBoundingClientRect();D.dx=e.clientX-r.left;D.dy=e.clientY-r.top;
  const g=D.el.cloneNode(true);g.removeAttribute('data-selected');
  g.classList.add('fixed','z-50','pointer-events-none','m-0','-rotate-1','scale-101','opacity-95','shadow-floating!','ring-2!','ring-fg!');
  if(D.kind==='col')g.classList.add('max-h-56','overflow-hidden');
  g.style.width=r.width+'px';g.style.left=r.left+'px';g.style.top=r.top+'px';document.body.appendChild(g);D.g=g;
  document.body.dataset.dragging=D.kind;
  if(D.kind!=='prov'){const ph=document.createElement('div');ph.className=`js-ph flex items-center justify-center border-2 border-dashed border-accent bg-accent-subtle text-caption text-accent-fg ${PH[D.kind]}`;ph.dataset.ph=D.kind;ph.style.height=r.height+'px';ph.innerHTML=D.kind==='rule'?`<span>Drop here · <b class="js-phn font-mono font-medium"></b></span>`:D.kind==='col'?'<span>Drop group here</span>':'';D.el.after(ph);D.el.classList.add('hidden!');D.el.dataset.dragged='';D.ph=ph}
  D.on=true;
}
function place(e){
  D.g.style.left=(e.clientX-D.dx)+'px';D.g.style.top=(e.clientY-D.dy)+'px';
  if(e.clientY<70)scrollBy(0,-14);else if(e.clientY>innerHeight-70)scrollBy(0,14);
  const u=document.elementFromPoint(e.clientX,e.clientY);if(!u)return;
  if(D.kind==='prov'){$$('[data-over]').forEach(x=>x.removeAttribute('data-over'));const z=u.closest('.js-zone,.js-hops');if(z){z.setAttribute('data-over','');D.zone=z.dataset.zone}else D.zone=null;return}
  const listSel=D.kind==='rule'?'.js-list':D.kind==='col'?'#cols':'.js-hops';
  let list=u.closest(listSel);
  if(D.kind==='rule'&&!list){const col=u.closest('.js-col');if(col&&!col.hasAttribute('data-locked'))list=col.querySelector('.js-list')}
  if(!list||(D.kind==='rule'&&list.closest('.js-col[data-locked]'))){return}
  const itemSel=D.kind==='rule'?'.js-rule:not([data-dragged]):not([data-locked])':D.kind==='col'?'.js-col:not([data-dragged])':'.js-hop:not([data-dragged])';
  const items=[...list.querySelectorAll(':scope>'+itemSel)];
  let before=items.find(x=>{const b=x.getBoundingClientRect();return e.clientY<b.top+b.height/2});
  if(D.kind==='col'){const lk=list.querySelector(':scope>.js-col[data-locked]');if(!before||before===lk){before=lk}if(before){const prev=before.previousElementSibling;list.insertBefore(D.ph,prev&&prev.classList.contains('js-flow')?prev:before)}else list.appendChild(D.ph)}
  else if(before)list.insertBefore(D.ph,before);else list.appendChild(D.ph);
  if(D.kind==='rule'){let n=0;const dl=LIVE.has(D.id);$$('#board .js-rule:not([data-dragged]),#board .js-ph').forEach(x=>{const ph=x.classList.contains('js-ph'),live=ph?dl:LIVE.has(x.dataset.id);if(!live){if(ph)x.querySelector('.js-phn').textContent='New';return}n++;if(ph)x.querySelector('.js-phn').textContent=pad(n);else x.querySelector('.js-no').textContent=pad(n)})}
}
document.addEventListener('pointermove',e=>{if(!D)return;if(!D.on){if(Math.hypot(e.clientX-D.x0,e.clientY-D.y0)<5)return;startDrag(e)}place(e)});
function endDrag(cancel){
  if(!D)return;const d=D;D=null;delete document.body.dataset.dragging;
  if(!d.on)return;
  d.g.remove();$$('[data-over]').forEach(x=>x.removeAttribute('data-over'));
  if(cancel){d.ph&&d.ph.remove();render(true);return}
  if(d.kind==='rule'){
    const col=d.ph.closest('.js-col');if(!col){render(true);return}
    const toC=M[tab].find(c=>c.id===col.dataset.id);let idx=[...d.ph.parentNode.children].filter(x=>x===d.ph||(x.classList.contains('js-rule')&&!x.hasAttribute('data-dragged'))).indexOf(d.ph);
    const f=findRule(d.id);const same=f.c===toC&&f.i===idx;
    if(same){render(true);return}
    const from=f.c.name;
    change(`Moved “${f.r.name}” to ${toC===f.c?`position ${idx+1} in ${toC.name}`:`${toC.name}, position ${idx+1}`}`,()=>{f.c.rules.splice(f.i,1);toC.rules.splice(idx,0,f.r)},true);
    sel=d.id;mode='insp';$('#bside').innerHTML=side();flash(d.id);
    if(toC.name!==from&&toC.pre.length)toast('Moved to '+toC.name,`It now also needs: ${toC.pre.map(p=>p.join(' ')).join(', ')}.`);
  }else if(d.kind==='col'){
    const order=[...$('#cols').children].filter(x=>x===d.ph||(x.classList.contains('js-col')&&!x.hasAttribute('data-dragged')));const idx=order.indexOf(d.ph);
    const i0=M[tab].findIndex(c=>c.id===d.id);if(idx===i0){render(true);return}
    const c=M[tab][i0];change(`Moved group “${c.name}” to position ${idx+1}`,()=>{M[tab].splice(i0,1);M[tab].splice(idx,0,c)},true);flash(d.id);
  }else if(d.kind==='hop'){
    const f=findRule(sel);const items=[...d.ph.parentNode.children].filter(x=>x===d.ph||(x.classList.contains('js-hop')&&!x.hasAttribute('data-dragged')));const idx=items.indexOf(d.ph);const i0=+d.id;
    if(idx===i0){$('#bside').innerHTML=side();return}
    change(`Reordered the route of “${f.r.name}”`,()=>{const h=f.r.a.r.splice(i0,1)[0];f.r.a.r.splice(idx,0,h)});
  }else if(d.kind==='prov'&&d.zone){
    const f=findRule(d.zone);if(!f)return;
    if(f.r.a.t!=='route'){toast('Can’t add a provider here',`“${f.r.name}” ${f.r.a.t==='decline'?'declines payments':'doesn’t route'}, so it has no route.`,false);return}
    if(f.r.a.r.some(h=>h[0]===d.id)){toast('Already in this route',`${PV[d.id].n} is already in “${f.r.name}”.`,false);return}
    sel=f.r.id;mode='insp';
    change(`Added ${PV[d.id].n} to “${f.r.name}”`,()=>{f.r.a.r.push(f.r.a.s==='Split'?R(d.id,ACC[d.id][0],0):R(d.id,ACC[d.id][0]))});flash(f.r.id);
  }
}
document.addEventListener('pointerup',()=>endDrag(false));
document.addEventListener('pointercancel',()=>endDrag(true));

/* ---------- clicks ---------- */
document.addEventListener('click',e=>{
  if(!$('#board'))return;
  const t=e.target;
  const q=s=>t.closest(s);
  let x;
  if(x=q('[data-btab]')){tab=x.dataset.btab;sel=null;gsel=null;mode='palette';rerender();return}
  if(x=q('[data-gsel]')){gsel=x.dataset.gsel;sel=null;mode='group';$$('#board [data-selected]').forEach(r=>r.removeAttribute('data-selected'));render();return}
  if(x=q('[data-gnew]')){let id;change('Added a new group',()=>{const at=M[tab].findIndex(c=>c.locked);id='g-'+Date.now().toString(36);M[tab].splice(at<0?M[tab].length:at,0,{id,name:'New group',pre:[],rules:[]})});gsel=id;sel=null;mode='group';render();flash(id);setTimeout(()=>{const n=$('[data-gname]');n&&(n.focus(),n.select())},50);return}
  if(x=q('[data-rsel]')){sel=x.dataset.rsel;gsel=null;mode='insp';render();flash(sel);return}
  if(mode==='group'&&gsel){const c=M[tab].find(c=>c.id===gsel);if(c){
    if(x=q('[data-gtog]')){change(`Turned ${c.off?'on':'off'} group “${c.name}”`,()=>{c.off=!c.off});return}
    if(x=q('[data-gmv]')){const i=M[tab].indexOf(c),j=i+(+x.dataset.gmv);change(`Moved group “${c.name}” ${+x.dataset.gmv<0?'up':'down'}`,()=>{M[tab].splice(i,1);M[tab].splice(j,0,c)});return}
    if(x=q('[data-gdel]')){gsel=null;mode='palette';change(`Deleted group “${c.name}”`,()=>{M[tab].splice(M[tab].indexOf(c),1)});return}
    if(x=q('[data-gcadd]')){change(`Added a filter to “${c.name}”`,()=>c.pre.push(['Method','is','Card']));return}
    if(x=q('[data-gcdel]')){change(`Removed a filter from “${c.name}”`,()=>c.pre.splice(+x.dataset.gcdel,1));return}}}
  if(x=q('[data-rtog]')){e.stopPropagation();const f=findRule(x.dataset.rtog);change(`Turned ${f.r.off?'on':'off'} “${f.r.name}”`,()=>{f.r.off=!f.r.off});return}
  if(x=q('[data-coll]')){const id=x.dataset.coll;collapsed[id]=!collapsed[id];render(true);return}
  if(x=q('[data-newrule]')){if(tab==='deposit'||tab==='withdrawal'){wzStart(null,tab);return}const g=M[tab].find(c=>!c.locked);if(g)addQuick(g);return}
  if(x=q('[data-addrule]')){const c=M[tab].find(c=>c.id===x.dataset.addrule);if((tab==='deposit'||tab==='withdrawal')&&rtGroups(tab).some(g=>g.id===c.id)){wzStart(c.id,tab);return}addQuick(c);return}
  if(x=q('[data-test]')){mode='test';sel=null;if(tab!=='deposit'){tab='deposit';rerender();return}$('#bside').innerHTML=side();$$('#board [data-selected]').forEach(r=>r.removeAttribute('data-selected'));return}
  if(x=q('[data-close-insp]')){sel=null;gsel=null;mode='palette';render();return}
  if(x=q('[data-preset]')){Object.assign(T,JSON.parse(x.dataset.preset));$('#bside').innerHTML=side();run();return}
  if(x=q('[data-run]')){run();return}
  if(x=q('[data-undo]')){if(!hist.length)return;const s=JSON.parse(hist.pop());Object.keys(M).forEach(k=>M[k]=s[k]);changes.pop();render();toast('Undone','The last change was reversed.',false);return}
  if(x=q('[data-discard]')){if(!hist.length)return;const s=JSON.parse(hist[0]);Object.keys(M).forEach(k=>M[k]=s[k]);hist=[];changes=[];render();toast('Draft discarded','Routing matches live version 13 again.',false);return}
  if(x=q('[data-review]')){openReview();return}
  if(x=q('[data-strat2]')){const f=findRule(sel);const s=x.dataset.strat2;change(`Changed “${f.r.name}” to ${s.toLowerCase()}`,()=>{f.r.a.s=s;if(s==='Split'){const n=f.r.a.r.length;f.r.a.r.forEach((h,i)=>h[2]=i?Math.floor(100/n):100-Math.floor(100/n)*(n-1))}else f.r.a.r.forEach(h=>h.length=2)});return}
  if(x=q('[data-hdel]')){const f=findRule(sel);if(f.r.a.r.length<2){toast('A route needs one provider','Add another before removing this one.',false);return}const i=+x.dataset.hdel;change(`Removed ${PV[f.r.a.r[i][0]].n} from “${f.r.name}”`,()=>f.r.a.r.splice(i,1));return}
  if(x=q('[data-cadd]')){const f=findRule(sel);change(`Added a condition to “${f.r.name}”`,()=>f.r.c.push(['Channel','is','iOS']));return}
  if(x=q('[data-cdel]')){const f=findRule(sel);const i=+x.dataset.cdel;change(`Removed “${f.r.c[i][0]}” from “${f.r.name}”`,()=>f.r.c.splice(i,1));return}
  if(x=q('[data-rdup]')){const f=findRule(sel);const n=JSON.parse(JSON.stringify(f.r));n.id=f.r.id+'-copy';n.name=f.r.name+' (copy)';n.off=1;delete n.bad;sel=n.id;change(`Duplicated “${f.r.name}”`,()=>f.c.rules.splice(f.i+1,0,n));flash(n.id);return}
  if(x=q('[data-rdel]')){const f=findRule(sel);sel=null;mode='palette';change(`Deleted “${f.r.name}”`,()=>f.c.rules.splice(f.i,1));return}
  if(x=q('[data-day]')){x.setAttribute('aria-pressed',x.getAttribute('aria-pressed')!=='true');return}
  if((x=q('#board .js-rule'))&&!q('input,button,[data-drag]')){sel=x.dataset.id;mode='insp';$$('#board .js-rule').forEach(r=>r.toggleAttribute('data-selected',r===x));$('#bside').innerHTML=side();return}
});
document.addEventListener('change',e=>{
  if(!$('#board'))return;const t=e.target,f=sel&&findRule(sel);const d=t.dataset;
  if(d.t!==undefined){T[d.t]=d.t==='amt'?+t.value||0:t.value;return}
  if(d.tb!==undefined){T[d.tb]=t.checked;return}
  if(mode==='group'&&gsel){const c=M[tab].find(c=>c.id===gsel);if(c){
    if(d.gname!==undefined){const v=t.value.trim()||c.name;change(`Renamed group “${c.name}” to “${v}”`,()=>c.name=v);return}
    if(d.gcf!==undefined){change(`Edited the filter of “${c.name}”`,()=>c.pre[+d.gcf][0]=t.value);return}
    if(d.gco!==undefined){change(`Edited the filter of “${c.name}”`,()=>c.pre[+d.gco][1]=t.value);return}
    if(d.gcv!==undefined){change(`Edited the filter of “${c.name}”`,()=>c.pre[+d.gcv][2]=t.value);return}}}
  if(!f)return;
  if(d.rname!==undefined)change(`Renamed “${f.r.name}” to “${t.value}”`,()=>f.r.name=t.value);
  else if(d.cf!==undefined)change(`Edited a condition in “${f.r.name}”`,()=>f.r.c[+d.cf][0]=t.value);
  else if(d.co!==undefined)change(`Edited a condition in “${f.r.name}”`,()=>f.r.c[+d.co][1]=t.value);
  else if(d.cv!==undefined)change(`Edited a condition in “${f.r.name}”`,()=>f.r.c[+d.cv][2]=t.value);
  else if(d.hp!==undefined){const k=Object.keys(ACC).find(k=>PV[k].n===t.value);change(`Swapped a provider in “${f.r.name}”`,()=>{f.r.a.r[+d.hp][0]=k;f.r.a.r[+d.hp][1]=ACC[k][0]})}
  else if(d.ha!==undefined)change(`Changed the ${PV[f.r.a.r[+d.ha][0]].n} account in “${f.r.name}”`,()=>f.r.a.r[+d.ha][1]=t.value);
  else if(d.hw!==undefined)change(`Changed the split in “${f.r.name}”`,()=>f.r.a.r[+d.hw][2]=+t.value||0);
  else if(d.dcode!==undefined)change(`Changed the decline code of “${f.r.name}”`,()=>f.r.a.code=t.value);
  else if(d.tds!==undefined)change(`Changed 3-D Secure for “${f.r.name}”`,()=>{if(t.value==='Use 3-D Secure rules')delete f.r.a.tds;else f.r.a.tds=t.value});
});
document.addEventListener('keydown',e=>{
  if(!$('#board'))return;
  if(e.key==='Escape'&&D){endDrag(true);return}
  if(e.key==='Escape'&&(sel||mode==='test'||mode==='group')&&!document.querySelector('[data-scrim][data-open]')){sel=null;gsel=null;mode='palette';render();return}
  const inField=/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!inField){e.preventDefault();$('[data-undo]')?.click();return}
  if(e.altKey&&(e.key==='ArrowUp'||e.key==='ArrowDown')&&sel&&!inField){
    e.preventDefault();const f=findRule(sel);if(f.r.locked)return;const up=e.key==='ArrowUp';const cols=M[tab];const ci=cols.indexOf(f.c);
    if(up&&f.i>0)change(`Moved “${f.r.name}” up to position ${f.i} in ${f.c.name}`,()=>{f.c.rules.splice(f.i,1);f.c.rules.splice(f.i-1,0,f.r)},true);
    else if(!up&&f.i<f.c.rules.length-1)change(`Moved “${f.r.name}” down in ${f.c.name}`,()=>{f.c.rules.splice(f.i,1);f.c.rules.splice(f.i+1,0,f.r)},true);
    else{const nc=cols[ci+(up?-1:1)];if(!nc||nc.locked)return;change(`Moved “${f.r.name}” to ${nc.name}`,()=>{f.c.rules.splice(f.i,1);up?nc.rules.push(f.r):nc.rules.unshift(f.r)},true);toast('Moved to '+nc.name,nc.pre.length?`It now also needs: ${nc.pre.map(p=>p.join(' ')).join(', ')}.`:'No extra conditions.')}
    flash(sel);$(`#board [data-id="${sel}"]`)?.focus();
  }
  if(e.key==='Enter'&&document.activeElement.classList.contains('js-rule')){sel=document.activeElement.dataset.id;mode='insp';render()}
});

/* ---------- review ---------- */
function openReview(){
  const sh=allShadowed(),n=sh.length;
  const all=TABS.flatMap(t=>M[t[0]].flatMap(c=>c.rules));
  const byName=nm=>all.find(r=>r.name===nm);
  const vol=r=>+(String(r?.v||'0').replace(/\D/g,''))||0;
  /* replay: one scripted line per change, naming the rule it touches */
  const line=t=>{
    const nm=(t.match(/“([^”]+)”/)||[])[1],r=byName(nm);
    if(/can’t be reached/.test(t))return sh.filter(x=>t.includes(x.r.name)).map(x=>{const sp=x.r.a.s==='Split'?x.r.a.r.filter(h=>h[2]&&h[0]!==x.e.a.r?.[0]?.[0]).map(h=>` · ${PV[h[0]].n}’s ${h[2]}% split ends`).join(''):'';return `<b class="font-medium">${esc(x.r.name)}</b>: ${x.r.v} payments a day stop reaching it${sp} · fee change +€0.02 per payment`}).join('<br>');
    if(/Swapped a provider|Reordered the route|Added .* to “|Removed .* from “/.test(t)&&r)return `<b class="font-medium">${esc(nm)}</b>: ${fmtN(Math.round(vol(r)*.9))} payments a day go to a different first provider`;
    if(/Changed the split|to split/.test(t)&&r)return `<b class="font-medium">${esc(nm)}</b>: ${fmtN(Math.round(vol(r)*.3))} payments a day move between providers · fee change ±€0.01 per payment`;
    if(/Turned off “/.test(t)&&r)return `<b class="font-medium">${esc(nm)}</b>: ${r.v} payments a day fall through to the next rule`;
    if(/^Moved “/.test(t)&&r)return `<b class="font-medium">${esc(nm)}</b>: checked in a new place · no payment changes route`;
    return 'No change to where payments go';
  };
  const btn=n?`Send with ${n} unreachable rule${n>1?'s':''}`:'Send for approval';
  window.modal(`Publish ${changes.length} change${changes.length>1?'s':''} as version 14?`,'Rule changes in Live need one admin. Jonas Becker gets the request; it goes live when he approves.',btn,()=>{hist=[];changes=[];render();toast('Version 14 sent for approval','Jonas Becker approves rule changes. Live stays on version 13 until then.',false)},
  `<ol class="mt-3 grid max-h-56 list-decimal gap-2 overflow-auto pl-5 text-caption">${changes.map(c=>`<li><span class="block text-fg">${esc(c)}</span><span class="block text-fg-secondary">${line(c)}</span></li>`).join('')}</ol>
  <div class="mt-3 rounded-md bg-surface-panel p-3 ring-1 ring-inset ring-line"><div class="mb-1 text-caption font-medium text-highlight-fg">Replay · last 7 days · 84,210 payments</div>
  ${DataList([['Approval rate',n?'94.2% → <b class="font-medium">94.1%</b>':'94.2% → <b class="font-medium">94.6%</b>'],['Unreachable rules',n?`<b class="font-medium text-danger-fg">${n} · ${sh.map(x=>esc(x.r.name)).join(', ')}</b>`:'0']])}</div>`);
}
}

/* every page reads a rule's number from its place on the board */
RULES.forEach(r=>{if(ruleNo(r.id))Object.defineProperty(r,'no',{get:()=>String(ruleNo(r.id)).padStart(2,"0"),configurable:true})});
