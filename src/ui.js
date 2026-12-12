{
const $=s=>document.querySelector(s);
const SCRIM='fixed inset-0 z-40 hidden items-start justify-center bg-surface-inverse/30 pt-[12vh] backdrop-blur-[2px] data-open:flex';
document.body.insertAdjacentHTML('beforeend',`
<div class="${SCRIM}" id="cmdS" data-scrim><div class="w-[min(35rem,92vw)] overflow-hidden rounded-lg bg-surface-raised shadow-floating" role="dialog" aria-modal="true" aria-label="Search">
  <div class="flex items-center gap-3 border-b border-line px-5 py-4 text-fg-muted">${ic('search',16)}<input id="cmdIn" class="flex-1 bg-transparent text-body-lg font-normal text-fg outline-none placeholder:text-fg-muted" placeholder="Search payments, rules, providers…" autocomplete="off" role="combobox" aria-controls="cmdL" aria-expanded="true">${Kbd('Esc')}</div>
  <div id="cmdL" role="listbox" class="max-h-[60vh] overflow-auto pb-2"></div>
  <div class="flex gap-4 border-t border-line px-4 py-2 text-caption text-fg-muted"><span>↑↓ to move</span><span>↵ to open</span><span>Esc to close</span></div></div></div>
<div class="${SCRIM}" id="modS" data-scrim><div class="w-[min(30rem,92vw)] rounded-lg bg-surface-raised p-8 shadow-floating" role="dialog" aria-modal="true" aria-labelledby="modT"><h3 id="modT" class="mb-2 text-heading"></h3><p id="modP" class="text-body text-fg-muted"></p><div id="modX"></div><div class="mt-6 flex justify-end gap-2">${Button({'data-close':true},'Cancel')}<button type="button" class="${btn('primary')}" id="modOk"></button></div></div></div>
<div id="toast" role="status" class="pointer-events-none fixed bottom-6 right-6 z-50 flex w-[28rem] max-w-[calc(100vw-2rem)] translate-y-4 gap-3 rounded-lg bg-surface-raised p-4 opacity-0 shadow-floating transition data-open:pointer-events-auto data-open:translate-y-0 data-open:opacity-100"><span class="grid size-8 shrink-0 place-items-center rounded-full bg-notice-subtle text-notice-fg">${ic('check',13,2.2)}</span><div class="flex-1"><b id="tT" class="block text-body font-medium"></b><span id="tP" class="text-caption text-fg-muted"></span><div id="tA" class="mt-2"></div></div><button type="button" aria-label="Close" data-tclose class="self-start text-fg-muted hover:text-fg">${ic('x',14)}</button></div>
<aside id="drawer" aria-label="Notifications" class="fixed inset-y-2 right-2 z-40 flex w-[min(50rem,calc(100vw-1rem))] translate-x-[calc(100%+1rem)] flex-col rounded-lg bg-surface-raised shadow-floating transition-transform duration-200 data-open:translate-x-0"></aside>
<div id="menu" role="menu" class="fixed z-40 hidden w-52 rounded-md bg-surface-raised p-1 shadow-floating data-open:block"><div class="px-3 py-1 text-caption font-medium text-fg-muted">Rule</div>${[['edit','edit','Edit','⌘E'],['dup','copy','Duplicate','⌘D'],['pause','pause','Pause rule','⌘P'],['test','flask','Test a payment','⌘T'],['del','trash','Delete rule','Del']].map(([k,i,l,s])=>`<button type="button" role="menuitem" data-mi="${k}" class="flex h-8 w-full items-center gap-3 rounded-sm px-3 text-body hover:bg-surface-sunken ${k==='del'?'text-danger-fg':''}">${ic(i,14)}${l}<span class="ml-auto font-mono text-micro text-fg-muted">${s}</span></button>`).join('')}</div>`);

const open=(sel,on=true)=>$(sel).toggleAttribute('data-open',on);
const isOpen=sel=>$(sel).hasAttribute('data-open');
let tt;
function toast(t,p,undo=true){$('#tT').textContent=t;$('#tP').textContent=p;$('#tA').innerHTML=undo?Button({size:'sm','data-tclose':true},'Undo'):'';open('#toast');clearTimeout(tt);tt=setTimeout(()=>open('#toast',false),5200)}
window.toast=toast;
let modOk=null,lastFocus=null;
function modal(t,p,ok,fn,extra=''){lastFocus=document.activeElement;$('#modT').textContent=t;$('#modP').textContent=p;$('#modX').innerHTML=extra;$('#modOk').textContent=ok;modOk=fn;open('#modS');setTimeout(()=>$('#modOk').focus(),30)}
window.modal=modal;
const NOTES=[
 ['payments','alert','danger','Adyen is below the approval floor','UK Visa debit at 61% since 09:40. Rule 1 is cascading to Checkout.com.','09:41',1,'#rule-uk-cards','Open rule'],
 ['payments','shield','accent','WD-214 is waiting on you','€18,500 withdrawal to a new bank account. Jonas Becker approved.','10:48',1,'#approvals','Review'],
 ['payments','alert','warning','Bulk refund finished with 2 failures','18 of 20 refunds sent. 2 cards had expired.','10:12',1,'#payments-refunded','See failures'],
 ['security','key','warning','Checkout.com API key expires in 3 days','Rotate it before Saturday or rule 1 loses its fallback.','09:00',0,'#providers','Rotate'],
 ['security','lock','','New sign-in for Jonas Becker','Chrome on macOS, Kyiv. If this wasn’t him, revoke the session.','08:12',0,'',''],
 ['system','cal','','Trustly maintenance on Sunday','02:00–02:30 UTC. Rule 7 falls back to cards; Global fallback is ready.','Yesterday',0,'#routing','View fallback'],
 ['system','clock','warning','Ebanx settlement report is late','Expected at 06:00. Reconciliation for Pix waits for it.','Yesterday',0,'',''],
 ['payments','dl','','Export ready','Payments 1–24 Nov, 41,862 rows. The link works for 7 days.','Mon',0,'',''],
 ['releases','spark','accent','New payment method: Wero','Live in Germany through Trustly. Add it in Checkout to show it to clients.','Mon',0,'#methods','Add to checkout'],
];
window.NOTES=NOTES;
window.pushNote=n=>{NOTES.unshift(n);document.querySelectorAll('[data-bell] .bell-dot').forEach(x=>x.hidden=false);window.onNotes&&window.onNotes()};
/* NotificationItem({ tone, icon, title, body, time, unread, action }) */
const NTONE={danger:'bg-danger-subtle text-danger-fg',accent:'bg-notice-subtle text-notice-fg',warning:'bg-warning-subtle text-warning-fg','':'bg-surface-sunken text-fg-secondary'};
const NCAT1={payments:'Payments',finance:'Finance',security:'Security',system:'System',releases:'Releases'};
const NotificationItem=n=>`<div class="relative flex items-start gap-3 rounded-md px-3 py-3 hover:bg-surface-muted">${n[6]?'<span class="absolute left-0.5 top-6 size-1.5 rounded-full bg-notice" aria-label="Unread"></span>':''}<span class="grid size-9 shrink-0 place-items-center rounded-md ${NTONE[n[2]]}">${ic(n[1],15)}</span><div class="min-w-0 flex-1"><div class="flex flex-wrap items-center gap-2"><b class="text-body font-medium">${esc(n[3])}</b><span class="rounded-xs bg-surface-sunken px-1.5 text-micro text-fg-muted">${NCAT1[n[0]]||''}</span></div><p class="mt-0.5 text-caption text-fg-muted">${esc(n[4])}</p></div>${n[7]?`<span class="shrink-0 pt-0.5">${Button({size:'sm',href:n[7],'data-nclose':true},esc(n[8]))}</span>`:''}<span class="w-10 shrink-0 pt-1.5 text-right font-mono text-micro text-fg-muted">${/^\d/.test(n[5])?n[5]:''}</span></div>`;
let ntab='all';
function drawNotes(){
  const l=NOTES.filter(n=>!n[9]&&(ntab==='all'||n[0]===ntab)).slice(0,12);const un=NOTES.filter(n=>n[6]).length;
  $('#drawer').innerHTML=`<div class="flex items-center gap-2 px-4 pb-2 pt-4"><h3 class="text-heading">Notifications</h3>${un?Count(un):''}${Button({variant:'ghost',size:'sm','data-nread':true,cls:'ml-auto'},'Mark all read')}<button type="button" class="${btn('ghost','icon-sm')}" data-nclose aria-label="Close">${ic('x',15)}</button></div>
  <div class="px-4">${Tabs([['all','All'],['payments','Payments'],['finance','Finance'],['security','Security'],['system','System']],ntab,'data-ntab','','mb-0')}</div>
  <div class="flex-1 overflow-auto px-2 py-2">${l.length?l.map((n,i)=>`${i===0||(l[i-1][5]!=='Yesterday'&&n[5]==='Yesterday')||(l[i-1][5]==='Yesterday'&&n[5]==='Mon')?`<div class="px-2 pb-1 pt-3 text-caption font-medium text-fg-muted">${n[5]==='Yesterday'?'Yesterday':n[5]==='Mon'?'Earlier':'Today'}</div>`:''}${NotificationItem(n)}`).join(''):EmptyState({icon:ic('bell',18),title:'Nothing new',body:'Releases and product news show up here.',min:'min-h-60'})}</div>
  <div class="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-caption text-fg-muted"><a href="#settings-notifications" data-nclose class="lnk">Preferences</a><a href="#inbox" data-nclose class="${btn('secondary','sm','','trailing')}">See all ${ic('arrow',16,1.2,16)}</a></div>`;
}
const closeAll=()=>{['#drawer','#cmdS','#modS','#menu'].forEach(s=>open(s,false));if(lastFocus&&document.contains(lastFocus))lastFocus.focus();lastFocus=null};

/* command palette */
const CMD=()=>[
 ['Rules',...RULES.slice(0,4).map(r=>[ic('route',14),`${r.name}`,'#rule-'+r.id,`rule ${r.no}`])],
 ['Payments',[ic('pay',14),HERO1+' · £2,400 recovered on Checkout.com','#pay-'+HERO1.slice(4),''],[ic('pay',14),HERO2+' · €3,000 stolen card, not retried','#pay-'+HERO2.slice(4),'']],
 ['Providers',...['adyen','checkout','truelayer'].map(k=>[ProviderLogo(k),PV[k].n,'#providers',PV[k].t])],
 ['Actions',[ic('route',14),'Make Checkout.com primary for UK cards · 1 h','!shift','P'],[ic('plus',14),'New routing rule','#rule-new','N'],[ic('flask',14),'Test a payment against your rules','#routing','T'],[ic('moon',14),'Switch theme · light, dark, system','!theme','']],
];
let ci=0,citems=[];
function renderCmd(q=''){
  q=q.toLowerCase();let h='';citems=[];
  CMD().forEach(([g,...it])=>{const f=it.filter(x=>!q||x[1].toLowerCase().includes(q)||x[3].toLowerCase().includes(q));if(!f.length)return;h+=`<div class="px-4 pb-1 pt-3 text-caption font-medium text-fg-muted">${g}</div>`;f.forEach(x=>{const n=citems.length;h+=`<div role="option" aria-selected="${n===ci}" data-ci="${n}" class="flex h-9 cursor-pointer items-center gap-3 px-4 text-body aria-selected:bg-surface-sunken">${x[0]}<span class="truncate">${esc(x[1])}</span><span class="ml-auto whitespace-nowrap text-caption text-fg-muted">${esc(x[3])}</span></div>`;citems.push(x)})});
  $('#cmdL').innerHTML=h||`<div class="p-8 text-center text-body text-fg-muted">Nothing matches “${esc(q)}”.</div>`;
}
function openCmd(){lastFocus=document.activeElement;ci=0;$('#cmdIn').value='';renderCmd();open('#cmdS');setTimeout(()=>$('#cmdIn').focus(),20)}
function runCmd(x){closeAll();if(!x)return;if(x[2]==='!shift')shift();else if(x[2]==='!theme')cycleTheme();else location.hash=x[2]}
$('#cmdIn').addEventListener('input',e=>{ci=0;renderCmd(e.target.value)});
$('#cmdIn').addEventListener('keydown',e=>{if(e.key==='ArrowDown'){ci=Math.min(ci+1,citems.length-1);renderCmd($('#cmdIn').value);e.preventDefault()}else if(e.key==='ArrowUp'){ci=Math.max(ci-1,0);renderCmd($('#cmdIn').value);e.preventDefault()}else if(e.key==='Enter')runCmd(citems[ci])});

function shift(){modal('Make Checkout.com primary for UK cards?','For the next hour, UK cards try Checkout.com first and cascade to Adyen. Rule changes in Live need one admin, so Jonas Becker gets an approval request.','Send for approval',()=>toast('Sent to Jonas Becker','Rule 1 switches as soon as he approves. It reverts at 12:02.'),`<div class="mt-4 rounded-md bg-surface-panel p-3 ring-1 ring-inset ring-line">${SectionLabel('New route for UK cards')}${Route([{provider:'checkout',account:'UK'},{provider:'adyen',account:'UK'}])}</div>${Checkbox({checked:true,label:'Revert automatically after 1 hour',cls:'mt-4'})}${Checkbox({label:'Notify #payments-ops in Slack'})}`)}

document.addEventListener('click',e=>{
  const t=e.target.closest('[data-go],[data-ptab],[data-pvtab],[data-stab],[data-mside],[data-msel],[data-meth],[data-wz],[data-strat],[data-swap],[data-approve],[data-decline],[data-ap],[data-toast],[data-shift],[data-publish],[data-cmd],[data-menu],[data-mi],[data-close],[data-tclose],[data-ci],[data-bell],[data-nclose],[data-ntab],[data-nread],[data-nprefs],[data-theme-cycle],[data-set-theme],[data-range]');
  if(!e.target.closest('#menu')&&!e.target.closest('[data-menu]'))open('#menu',false);
  if(isOpen('#drawer')&&!e.target.closest('#drawer')&&!e.target.closest('[data-bell]'))open('#drawer',false);
  if(e.target.hasAttribute('data-scrim')){closeAll();return}
  if(!t)return;
  const d=t.dataset;
  if(d.themeCycle!==undefined){cycleTheme();return}
  if(d.setTheme){setTheme(d.setTheme);t.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===t));return}
  if(d.range){t.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===t));return}
  if(d.menu!==undefined){e.stopPropagation();const r=t.getBoundingClientRect();const m=$('#menu');m.style.left=Math.min(r.right-208,innerWidth-216)+'px';m.style.top=(r.bottom+4)+'px';m.dataset.rule=d.menu;open('#menu');return}
  if(d.mi){const id=$('#menu').dataset.rule;open('#menu',false);const r=RULES.find(x=>x.id===id);
    if(d.mi==='edit')location.hash='#routing';else if(d.mi==='test')openCmd();
    else if(d.mi==='del')modal(`Delete “${r.name}”?`,'Payments it catches fall through to the next rule. You can restore it from the audit log for 30 days.','Delete rule',()=>toast('Rule deleted',`“${r.name}” is gone. Its payments now match the next rule.`));
    else toast(d.mi==='dup'?'Rule duplicated':'Rule paused',d.mi==='dup'?`A draft copy of “${r.name}” is in Drafts.`:`“${r.name}” stops matching. Its payments fall through.`);return}
  if(d.go!==undefined&&!e.target.closest('button:not([data-go]),a:not([data-go]),input')){location.hash=d.go;return}
  if(d.ci!==undefined){runCmd(citems[+d.ci]);return}
  if(t.closest('[data-bell]')){drawNotes();open('#drawer');return}
  if(t.closest('[data-nclose]')){open('#drawer',false);if(!t.closest('a'))return}
  if(t.closest('[data-ntab]')){ntab=t.closest('[data-ntab]').dataset.ntab;drawNotes();return}
  if(t.closest('[data-nread]')){NOTES.forEach(n=>n[6]=0);drawNotes();return}
  if(t.closest('[data-nprefs]')){open('#drawer',false);setTimeout(()=>window.sTabSet&&window.sTabSet('notifications'),30);return}
  if(d.cmd!==undefined){openCmd();return}
  if(d.close!==undefined){closeAll();return}
  if(d.tclose!==undefined){open('#toast',false);return}
  if(d.ptab){const sub=d.ptab;location.hash=sub==='all'?'#payments':'#payments-'+sub;return}
  if(d.pvtab){window.pvTabSet(d.pvtab);return}
  if(d.stab){window.sTabSet(d.stab);return}
  if(d.mside){window.mSet({side:d.mside});return}
  if(d.msel){window.mSet({sel:d.msel});return}
  if(d.meth){window.mSet({tog:d.meth,on:t.checked});return}
  if(d.wz){window.wzSet({step:+d.wz});return}
  if(d.strat){window.wzSet({strat:d.strat});return}
  if(d.swap!==undefined){window.wzSet({swap:1});return}
  if(d.approve){e.stopPropagation();decideAppr(d.approve,'ok');return}
  if(d.decline){e.stopPropagation();const a=APPR.find(x=>x.id===d.decline);modal('Decline this request?',`${a.ttl}. The requester sees your reason.`,'Decline',()=>decideAppr(d.decline,'no',(document.getElementById('dr')||{}).value),`<div class="mt-4">${Label('Reason','dr')}${Input({id:'dr',value:'Name on the account doesn’t match the client'})}</div>`);return}
  if(d.ap){window.apSet(d.ap);return}
  if(d.toast){const [a,b]=d.toast.split('|');toast(a,b);return}
  if(d.shift!==undefined){shift();return}
  if(d.publish!==undefined){modal('Send “UK cards — weekend” for approval?','Jonas Becker approves rule changes in Live. Once he does, it sits above rule 1 and catches its first payment on Saturday at 00:00.','Send for approval',()=>{location.hash='#routing';setTimeout(()=>toast('Sent for approval','“UK cards — weekend” goes live when Jonas approves.'),60)},`${Checkbox({checked:true,label:'Notify me when it goes live',cls:'mt-4'})}${Checkbox({label:'Run a live test with €1 first'})}`);return}
});
$('#modOk').addEventListener('click',()=>{const f=modOk;closeAll();f&&f()});
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();isOpen('#cmdS')?closeAll():openCmd()}
  else if(e.key==='Escape')closeAll();
  else if((e.key==='Enter'||e.key===' ')&&document.activeElement?.dataset?.ap){e.preventDefault();window.apSet(document.activeElement.dataset.ap)}
  else if((e.key==='Enter'||e.key===' ')&&document.activeElement?.dataset?.msel){e.preventDefault();window.mSet({sel:document.activeElement.dataset.msel})}
});
window.addEventListener('hashchange',()=>{['#drawer','#cmdS','#modS','#menu'].forEach(s=>open(s,false))});
document.addEventListener('input',e=>{if(e.target.type==='range'){const s=e.target.nextElementSibling;if(s)s.textContent=e.target.value+'%'}});
}
