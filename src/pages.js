{
const $=s=>document.querySelector(s);
const app=$('#app');
const NAV=[['overview','grid','Overview'],['payments','pay','Payments'],['routing','route','Routing'],['approvals','shield','Approvals'],['providers','plug','Providers'],['methods','wallet','Checkout'],['settings','cog','Settings']];
const navOf=h=>h.startsWith('pay-')?'payments':h.startsWith('rule')?'routing':h.startsWith('payments')?'payments':h.startsWith('invoice')?'invoices':h.startsWith('settings')?'settings':h;
const B=v=>HourBars(v);
const A=(href,label,icon='arrow')=>Button({variant:'secondary',size:'sm',href,iconRight:icon},label);

/* ---------- theme: light | dark | system ---------- */
const THEMES=['system','light','dark'];
const getTheme=()=>{try{return localStorage.getItem('sy-theme')||'system'}catch(e){return 'system'}};
const applyTheme=t=>{const r=document.documentElement;if(t==='system')delete r.dataset.theme;else r.dataset.theme=t;try{localStorage.setItem('sy-theme',t)}catch(e){}
  document.querySelectorAll('[data-theme-cycle]').forEach(b=>{const slot=b.querySelector('[data-theme-icon]')||b;slot.innerHTML=ic(t==='dark'?'moon':t==='light'?'sun':'system');b.setAttribute('aria-label',`Theme: ${t}. Switch theme`);b.title=`Theme: ${t}`});
  window.dispatchEvent(new Event('themechange'))};
window.cycleTheme=()=>applyTheme(THEMES[(THEMES.indexOf(getTheme())+1)%3]);
window.setTheme=applyTheme;
applyTheme(getTheme());
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>window.dispatchEvent(new Event('themechange')));

/* ---------- shell: AppShell + Sidebar ----------
   Sidebar is one component in three states (Figma: Sidebar, state = Expanded | Collapsed | Drawer).
   Expanded and Collapsed morph into each other on desktop; below 900 px it is a drawer over a scrim.
   The panel icon toggles in every state; [ is the shortcut. Styles: .sb* in app.css. */
const SbItem=({id,icon,label,count,badge,href,dot})=>`<a class="sb-it" ${id?`data-nav="${id}"`:''} href="${href||'#'+id}" title="${label}">${dot||ic(icon)}<span class="sb-l">${label}</span>${count?`<span class="sb-c">${count}</span>`:''}${badge?`<span class="sb-b">${badge}</span>`:''}</a>`;
const SbSec=(t,rule)=>`<div class="sb-sec${rule?' sb-rule':''}"><span>${t||''}</span></div>`;
const DOT={ring:'border-2 border-highlight',acc:'bg-highlight',red:'bg-danger'};
const LiveStat=(label,count,href,d)=>SbItem({label,count,href,dot:`<span class="grid size-[18px] shrink-0 place-items-center"><i class="size-2 rounded-full ${DOT[d]}"></i></span>`});

function shell(){
  app.innerHTML=`<div class="flex min-h-dvh items-start gap-3 p-3">
  <div class="sb-scrim" data-sb-close></div>
  <aside class="sb" id="sb" aria-label="Primary">
    <div class="sb-top"><button type="button" class="sb-tgl" data-sb-toggle aria-expanded="true" aria-label="Collapse sidebar" title="Toggle sidebar  [">${ic('panel')}</button></div>
    <button type="button" class="sb-ws" title="Switch workspace" aria-label="Workspace: Dovizia. Switch workspace" data-toast="Dovizia|This is the only workspace you belong to."><span class="sb-av">D</span><span class="sb-meta"><b>Dovizia</b><small><i></i>Live · EUR</small></span><span class="sb-chev">${ic('updown',16,1,16)}</span></button>
    <button type="button" data-cmd class="sb-search" title="Search  ⌘K">${ic('search')}<span class="sb-l">Search</span>${Kbd('⌘K')}</button>
    ${SbSec('Workspace')}
    ${SbItem({id:'overview',icon:'grid',label:'Overview'})}
    ${SbItem({id:'payments',icon:'pay',label:'Payments',count:'12,480'})}
    ${SbItem({id:'routing',icon:'route',label:'Routing',count:String(RULES.length)})}
    ${SbItem({id:'approvals',icon:'shield',label:'Approvals',badge:MINE().length||''})}
    ${SbItem({id:'invoices',icon:'invoice',label:'Invoices',badge:window.INV_DUE||2})}
    ${SbSec('Connect')}
    ${SbItem({id:'providers',icon:'plug',label:'Providers',count:'8'})}
    ${SbItem({id:'methods',icon:'wallet',label:'Checkout',count:'14'})}
    <div class="sb-live"><div>${SbSec('Live today')}${LiveStat('Approved','11,756','#payments','ring')}${LiveStat('Recovered','188','#payments-recovered','acc')}${LiveStat('Failed','536','#payments-failed','red')}</div></div>
    ${SbSec('',true)}
    ${SbItem({id:'settings',icon:'sliders',label:'Settings'})}
    <button type="button" class="sb-it" data-theme-cycle title="Theme"><span data-theme-icon></span><span class="sb-l">Theme</span></button>
    <button type="button" class="sb-it" data-bell title="Notifications" aria-label="Notifications">${ic('bell')}<span class="sb-l">Notifications</span><i class="sb-dot"></i></button>
    <div class="flex-1"></div>
    <button type="button" class="sb-acc text-left" title="Account and demo states" data-acc id="sb-acc" data-pop-anchor="sb-acc" aria-haspopup="menu"><span class="sb-av">ML</span><span class="sb-meta"><b>Mara Lind</b><small>Payments ops lead</small></span><span class="sb-chev">${ic('updown',16,1,16)}</span></button>
  </aside>
  <div class="min-w-0 flex-1">
    <button type="button" class="${btn('secondary','icon')} mb-3 min-[900px]:hidden" data-sb-open aria-label="Open navigation">${ic('panel')}</button>
    <main class="min-h-[calc(100dvh-1.5rem)] min-w-0 rounded-lg bg-surface-frame p-4 outline-none md:p-8" id="main" tabindex="-1"></main>
  </div>
  </div>`;
  applyTheme(getTheme());
  sbInit();
}
/* Sidebar behaviour */
const sbMQ=matchMedia('(max-width: 899px)');
let sbOpener=null;
const sbEl=()=>document.getElementById('sb');
const sbStore=v=>{try{v==null?localStorage.getItem('sy-sb'):localStorage.setItem('sy-sb',v)}catch(e){}};
function sbSetCollapsed(c){const sb=sbEl();if(!sb)return;c?sb.setAttribute('data-collapsed',''):sb.removeAttribute('data-collapsed');
  const t=sb.querySelector('[data-sb-toggle]');t.setAttribute('aria-expanded',String(!c));t.setAttribute('aria-label',c?'Expand sidebar':'Collapse sidebar');
  try{localStorage.setItem('sy-sb',c?'collapsed':'expanded')}catch(e){}}
function sbOpen(){const sb=sbEl();sbOpener=document.activeElement;sb.inert=false;sb.setAttribute('data-open','');document.querySelector('.sb-scrim').setAttribute('data-open','');
  sb.querySelector('[data-sb-toggle]').setAttribute('aria-expanded','true');setTimeout(()=>(sb.querySelector('[aria-current=page]')||sb.querySelector('.sb-it')).focus({preventScroll:true}),60)}
function sbClose(){const sb=sbEl();if(!sb||!sb.hasAttribute('data-open'))return;sb.removeAttribute('data-open');document.querySelector('.sb-scrim').removeAttribute('data-open');
  sb.style.transform='';if(sbMQ.matches)sb.inert=true;if(sbOpener&&sbOpener.focus)sbOpener.focus({preventScroll:true})}
function sbToggle(){const sb=sbEl();if(!sb)return;if(sbMQ.matches){sb.hasAttribute('data-open')?sbClose():sbOpen()}else sbSetCollapsed(!sb.hasAttribute('data-collapsed'))}
window.sbToggle=sbToggle;
function sbMode(){const sb=sbEl();if(!sb)return;sb.classList.add('sb-noanim');if(sbMQ.matches){sb.inert=!sb.hasAttribute('data-open')}else{sb.inert=false;sbClose()}
  requestAnimationFrame(()=>requestAnimationFrame(()=>sb.classList.remove('sb-noanim')))}
let sbBound=false;
function sbInit(){
  let c=false;try{c=localStorage.getItem('sy-sb')==='collapsed'}catch(e){}
  const sb=sbEl();sb.classList.add('sb-noanim');sbSetCollapsed(c);sbMode();
  if(sbBound)return;sbBound=true;
  sbMQ.addEventListener('change',sbMode);
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-sb-toggle]')){sbToggle();return}
    if(e.target.closest('[data-sb-open]')){sbOpen();return}
    if(e.target.closest('[data-sb-close]')){sbClose();return}
    if(sbMQ.matches&&e.target.closest('#sb a[href]'))sbClose();
  });
  document.addEventListener('keydown',e=>{
    const sb=sbEl();if(!sb)return;
    if(e.key==='['&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&!document.activeElement.isContentEditable){e.preventDefault();sbToggle();return}
    if(!sb.hasAttribute('data-open'))return;
    if(e.key==='Escape'){sbClose();return}
    if(e.key==='Tab'){const f=[...sb.querySelectorAll('a[href],button')].filter(x=>x.offsetParent);const a=f[0],z=f[f.length-1];
      if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
  });
  /* swipe left to close the drawer */
  let sx=null,w=0;
  sb.addEventListener('pointerdown',e=>{if(!sb.hasAttribute('data-open')||e.pointerType==='mouse')return;sx=e.clientX;w=sb.offsetWidth;sb.classList.add('sb-noanim')});
  sb.addEventListener('pointermove',e=>{if(sx===null)return;const dx=Math.min(0,e.clientX-sx);sb.style.transform=`translateX(${dx}px)`});
  const end=e=>{if(sx===null)return;const dx=Math.min(0,e.clientX-sx);sx=null;sb.classList.remove('sb-noanim');sb.style.transform='';if(-dx>w*.3)sbClose()};
  sb.addEventListener('pointerup',end);sb.addEventListener('pointercancel',end);
}
const logo=s=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h7c3 0 4 2 5 5s2 5 5 5"/><path d="M4 17h7c2 0 3-1 4-2.5"/><path d="M17.5 7H21"/></svg>`;
window.logo=logo;

/* ---------- overview ---------- */
/* 5-row rule: the four biggest providers, the rest summed into one row */
const OVP=[['Pix, Trustly, BVNK',TODAY.filter(p=>['ebanx','trustly','bvnk'].includes(p.prov)).length,'others'],...['truelayer','nuvei','checkout','adyen'].map(k=>[PV[k].n,TODAY.filter(p=>p.prov===k).length,k])];window.OVP=OVP;
const LEG={fg:'bg-fg',acc:'bg-highlight',red:'bg-danger',exp:'border-2 border-fg-muted'};
const legend=items=>`<div class="flex flex-wrap gap-3 text-caption text-fg-muted">${items.map(([l,c])=>`<span class="flex items-center gap-1"><i class="size-2 rounded-full ${LEG[c]}"></i>${l}</span>`).join('')}</div>`;
const AppCard=(a,i,active)=>`<div class="${cx('mb-3 rounded-lg p-4',active?'ap-sel':'xl:mr-3 ring-1 ring-inset ring-line hover:bg-surface-muted cursor-pointer')}" ${i!=null?`data-ap="${a.id}" role="button" tabindex="0" aria-current="${active}"`:''}>
  <div class="flex items-center justify-between text-caption text-fg-muted">${IdChip(a.id,a.k==='rule'?'route':a.k==='rf'?'retry':a.k==='tr'?'wallet':'pay')}<span>${a.ago}</span></div>
  ${active?'<i class="ap-fil ap-fil-t" aria-hidden="true"></i><i class="ap-fil ap-fil-b" aria-hidden="true"></i>':''}<h4 class="mb-0.5 mt-2 text-body-lg">${esc(a.ttl)}</h4><p class="text-caption text-fg-muted">${esc(a.sub)}</p>${a.prog&&a.prog[0]?`<div class="mt-3">${StatusBadge('recovered',`${a.prog[0]} of ${a.prog[1]} approved`)}</div>`:a.wait?`<div class="mt-3 flex flex-wrap gap-2">${StatusBadge('pending',esc(a.wait))}${StatusBadge('warning',`Expires in ${EXP(a)[0]}`)}</div>`:`<div class="mt-3">${StatusBadge('warning',`Expires in ${EXP(a)[0]}`)}</div>`}</div>`;
window.ApprovalCard=AppCard;
function pgOverview(){
  let RTS;
  const P=window.ovPeriod?ovPeriod():null;
  const hero=P?(()=>{const dl=(P.tot.rate-P.prevRate)*100;const busy=P.ds.slice(0,-1).reduce((a,x)=>x.n>a.n?x:a);const low=P.ds.reduce((a,x)=>x.rate<a.rate?x:a);
    return {rate:P.tot.rate,delta:dl,vs:`vs previous ${P.N} days`,line:`${fmtN(P.tot.n)} payments in ${P.N} days, ${eurM(P.tot.eur)} processed.`,
      dl:[['Recovered by cascade',`${fmtN(P.tot.cas)} of ${fmtN(P.tot.uk)}`],['Busiest day',`${dayLbl(busy.d,1)} · ${fmtN(busy.n)}`],['Lowest approval',`${dayLbl(low.d,1)} · ${(low.rate*100).toFixed(1)}%`]]}})()
    :{rate:ovLive().rate/100,delta:-0.9,vs:'vs last Wednesday',line:`<span class="lf-dot mr-1.5 inline-block align-middle" title="Live"></span><span data-ovc="n">${fmtN(ovLive().n)}</span> payments since midnight, <span data-ovc="eur">${eurM(ovLive().eur)}</span> processed.`,dl:[['Recovered by cascade','188 of 212'],['Median auth time','0.84 s'],['Peak hour','09:00']]};
  const bad=P?P.ds.filter(x=>dayBad(x.d)).length:0;
  return `${PageHeader({crumbs:['Overview'],title:'Overview',sub:P?`${dayLbl(-(P.N-1),1)} – Wed 25 Nov · live at 11:02`:'Wednesday, 25 November · 11:02',actions:`${Segmented([['t','Today'],['7','7 days'],['30','30 days']],window.OVR||'t','data-ovr')}${Button({icon:'layout','data-wcust':true,'aria-pressed':String(!!window.WEDIT)},window.WEDIT?'Done':'Customise')}${Button({variant:'primary',href:'#rule-new',icon:'plus'},'New rule')}`})}
  <div class="mb-4 grid grid-cols-12 gap-4">
  <section class="${PANEL} col-span-12 xl:col-span-8">
    ${PanelHead('Approval rate',{extra:legend([['Approved','fg'],['Recovered','acc'],['Declined','red'],['Expected','exp']]),actions:`${Segmented([['ridge',ic('sliders',15),'By provider'],['rate',ic('route',15),'Rate'],['pixels',ic('grid',15),'Pixels']],window.ovV||'ridge','','ovView','sm')}${A('#payments','All payments')}`})}
    <div class="flex flex-wrap items-end gap-x-10 gap-y-5">
      <div class="flex flex-wrap items-end gap-x-5 gap-y-2"><span class="text-display leading-none tabular-nums">${P?(hero.rate*100).toFixed(1):`<span data-ovc="rate">${(hero.rate*100).toFixed(1)}</span>`}<span class="text-heading">%</span></span><div class="pb-1"><div class="flex items-center gap-2">${Math.abs(hero.delta)<.05?`<span class="inline-flex items-center gap-1 rounded-xs bg-surface-sunken px-2 py-0.5 font-mono text-micro text-fg-secondary">± 0.0 pt</span>`:`<span class="inline-flex items-center gap-1 rounded-xs ${hero.delta<0?'bg-danger-subtle text-danger-fg':'bg-highlight-subtle text-highlight-fg'} px-2 py-0.5 font-mono text-micro">${ic(hero.delta<0?'down':'up',13.5,1.5,13.5)}${Math.abs(hero.delta).toFixed(1)} pt</span>`}<span class="text-caption text-fg-muted">${hero.vs}</span></div>
        <p class="mt-1.5 text-caption text-fg-muted">${hero.line}</p></div></div>
      <dl class="grid grid-cols-3 gap-x-6 pb-1 max-2xl:hidden 2xl:ml-auto">${hero.dl.map(([k,v])=>`<div><dt class="text-caption text-fg-muted">${k}</dt><dd class="mt-1 whitespace-nowrap text-body-lg">${v}</dd></div>`).join('')}</dl>
    </div>
    <div class="relative mt-6 min-h-72" id="ovFig"><svg id="ovSvg" class="absolute inset-0 size-full" role="img" aria-label="${P?`Payments by provider per day, last ${P.N} days.`:'Payments by provider through the day. Adyen drops at 09:40, Checkout.com picks up the volume.'}"></svg></div>
    <p class="mt-2 text-caption text-fg-muted max-2xl:hidden">One row per connected provider that took payments in this period · <a href="#providers" class="lnk font-normal">Manage providers</a></p>
    ${P?Callout({cls:'mt-4 max-2xl:hidden',body:P.N===7?`Adyen dipped on UK cards on <b class="font-medium">${bad} of 7 days</b>; today’s drop to 61% is the deepest. Checkout.com recovered ${fmtN(P.tot.cas)} of ${fmtN(P.tot.uk)} cascaded payments this week.`:`Over 30 days Adyen dipped on UK cards on <b class="font-medium">${bad} days</b>. Checkout.com recovered ${fmtN(P.tot.cas)} payments, ${eurM(P.tot.cas*175)} that would have been lost.`,
      actions:`${Button({variant:'primary',size:'sm',icon:'route','data-shift':true},'Make Checkout.com primary · 1 h')}${Button({variant:'ghost',size:'sm',href:'#rule-uk-cards',iconRight:'arrow'},'Trace')}`}):''}
  </section>
  ${AttnCard()}
  </div>
  <div class="grid grid-cols-12 gap-4">
    <section class="${PANEL} col-span-12 xl:col-span-6">${PanelHead('Routes',{actions:`${Segmented([['d',`Deposits <span class="text-fg-muted">${RULES.filter(r=>r.d==='deposit').length}</span>`],['w',`Withdrawals <span class="text-fg-muted">${RULES.filter(r=>r.d==='withdrawal').length}</span>`]],window.ovRT||'d','data-ovrt','','sm')}${A('#routing',`All ${RULES.length}`)}`})}
      <table class="data-table"><thead><tr><th class="w-[30%]">Rule</th><th class="w-[48%] max-sm:hidden">${P?`Last ${P.N} days`:'Last 24 h'}</th><th class="num w-px whitespace-nowrap">Status</th></tr></thead><tbody>
      ${(RTS=RULES.filter(r=>r.d===((window.ovRT||'d')==='d'?'deposit':'withdrawal')&&r.r.length).sort((a,b)=>(b.id==='uk-cards')-(a.id==='uk-cards')||b.n-a.n),capL(RTS)[0]).map(r=>`<tr data-go="#rule-${r.id}"><td class="whitespace-nowrap"><span class="block font-medium">${esc(r.name)}</span><span class="mt-1 block">${chain(r.r,{short:true})}</span></td><td class="max-sm:hidden"><div class="max-w-72 pr-2">${P?DayBars(r,P,true):HourBars(r.b,true)}</div></td><td class="num whitespace-nowrap">${StatusBadge(...r.st)}</td></tr>`).join('')}
      </tbody></table>${RTS.length>LIMIT?MoreRow(`${RTS.length-LIMIT+1} more ${(window.ovRT||'d')==='d'?'deposit':'withdrawal'} routes`,'#routing'):''}</section>
    ${LiveFeed()}
  </div>${window.OverviewWidgets?OverviewWidgets():''}`;
}
function drawOverview(){
  const s=$('#ovSvg');if(!s)return;
  const MONO='IBM Plex Mono,ui-monospace,monospace',SANS='IBM Plex Sans,sans-serif';
  const draw=()=>{
    const W=s.clientWidth,H=s.clientHeight;if(!W)return;
    const v=document.querySelector('#ovView [aria-pressed=true]')?.dataset.v||'ridge';
    if(window.ovPeriod&&ovPeriod()){s.setAttribute('viewBox',`0 0 ${W} ${H}`);s.innerHTML=drawPeriod(W,H,v,ovPeriod());return}
    const L=W<520?8:112,R=12,T=16,Bm=24,cw=W-L-R,ch=H-T-Bm;
    const X=h=>L+h/24*cw,now=11+2/60;
    let g='';
    for(let h=0;h<=24;h+=3)g+=`<text x="${X(h)}" y="${H-4}" font-size="11" text-anchor="middle" fill="var(--color-fg-muted)" font-family="${MONO}">${String(h).padStart(2,'0')}</text>`;
    g+=`<line x1="${X(now)}" x2="${X(now)}" y1="${T-4}" y2="${H-Bm}" stroke="var(--color-fg)" stroke-width="1"/><rect x="${X(now)-36}" y="0" width="72" height="16" rx="4" fill="var(--color-surface-inverse)"/><text x="${X(now)}" y="12" font-size="11" text-anchor="middle" fill="var(--color-fg-inverse)" font-family="${MONO}">now 11:02</text>`;
    if(v==='ridge'){
      const rows=OVP.length,rh=ch/rows;
      OVP.forEach(([n,vol,k],i)=>{
        const base=T+rh*(i+1)-4,amp=rh*1.15;
        const f=h=>{const day=Math.exp(-((h-10)**2)/18)*.9+Math.exp(-((h-19)**2)/10)*.55+.08;const wig=.12*Math.sin(h*3.1+i)+.06*Math.sin(h*7.3+i*2);let m=1;if(k==='adyen'&&h>9.67)m=.5+.08*Math.sin(h*11);if(k==='checkout'&&h>9.67)m=1.45;return Math.max(0,day+wig)*(.45+.55*vol/OVP[OVP.length-1][1])*m};
        const pts=[],fut=[];
        for(let h=0;h<=24;h+=.25){const y=base-f(h)*amp;(h<=now?pts:fut).push(`${X(h).toFixed(1)},${y.toFixed(1)}`)}
        fut.unshift(pts[pts.length-1]);
        g+=`<path d="M${X(0)},${base} L${pts.join(' L')} L${X(now)},${base}Z" fill="var(--color-surface-raised)" opacity=".9"/>`;
        g+=`<polyline points="${pts.join(' ')}" fill="none" stroke="var(--color-fg)" stroke-width="1.2"/><polyline points="${fut.join(' ')}" fill="none" stroke="var(--color-fg-muted)" stroke-width="1" stroke-dasharray="2 3"/>`;
        if(L>20)g+=`<text x="0" y="${base-12}" font-size="12" fill="var(--color-fg-secondary)" font-family="${SANS}">${n}</text><text x="0" y="${base+2}" font-size="11" fill="var(--color-fg-muted)" font-family="${MONO}">${vol.toLocaleString('en-GB')}</text>`;
        const tag=(c,tc,t)=>`<g class="ovtag"><rect x="${X(now)+8}" y="${base-20}" width="152" height="18" rx="4" fill="var(--color-surface-raised)" stroke="var(--color-line-strong)"/><circle cx="${X(now)+18}" cy="${base-11}" r="3" fill="${c}"/><text x="${X(now)+26}" y="${base-7}" font-size="11" fill="${tc}" font-family="${SANS}">${t}</text></g>`;
        if(k==='adyen'&&L>20){[9.67,10,10.25,10.6].forEach((h,j)=>{g+=`<circle cx="${X(h)}" cy="${base-f(h)*amp}" r="${j?2.6:3.4}" fill="var(--color-danger)"/>`});g+=tag('var(--color-danger)','var(--color-danger-fg)','Approving 61% since 09:40')}
        if(k==='checkout'&&L>20){[9.8,10.1,10.4,10.75].forEach(h=>{g+=`<circle cx="${X(h)}" cy="${base-f(h)*amp}" r="2.6" fill="var(--color-highlight)"/>`});g+=tag('var(--color-highlight)','var(--color-highlight-fg)','188 recovered here')}
      });
    }else if(v==='pixels'){
      /* one row of squares per provider, one column per 15 minutes: colour says health, density says volume */
      const rows=OVP.length,step=.25,cols=24/step,cs=cw/cols,gap=Math.max(1,cs*.18),sz=cs-gap,rpr=Math.max(2,Math.floor((ch/rows-6)/cs)),rh=rpr*cs;
      const rate=(k,h)=>k==='adyen'?(h<9.67?.918:.61):k==='checkout'?(h>9.67?.952:.946):k==='nuvei'?.892:k==='truelayer'?.962:.93;
      const vol=(i,h)=>Math.max(.06,Math.exp(-((h-10)**2)/18)*.9+Math.exp(-((h-19)**2)/10)*.55+.08+.06*Math.sin(h*7.3+i*2));
      const hs=(a)=>{let x=Math.sin(a*12.9898)*43758.5453;return x-Math.floor(x)};
      OVP.forEach(([n,cnt,k],i)=>{const top=T+i*(ch/rows)+3;
        for(let c=0;c<cols;c++){const h=c*step,past=h<=now,r=rate(k,h),vv=Math.min(1,vol(i,h)/1.05);
          const tone=r<.75?'var(--color-danger)':(k==='checkout'&&h>9.67&&h<=now)?'var(--color-highlight)':'var(--color-accent)';
          for(let y=0;y<rpr;y++){const lit=past&&hs(i*997+c*31+y*7)<.25+vv*.8;const o=!past?.08:lit?(.45+.55*vv):.12;
            g+=`<rect x="${(L+c*cs).toFixed(1)}" y="${(top+y*cs).toFixed(1)}" width="${sz.toFixed(1)}" height="${sz.toFixed(1)}" rx="${(sz*.18).toFixed(1)}" fill="${past?tone:'var(--color-fg-muted)'}" opacity="${o.toFixed(2)}"/>`}}
        if(L>20)g+=`<text x="0" y="${top+rh/2-2}" font-size="12" fill="var(--color-fg-secondary)" font-family="${SANS}">${n}</text><text x="0" y="${top+rh/2+12}" font-size="11" fill="${k==='adyen'?'var(--color-danger-fg)':'var(--color-fg-muted)'}" font-family="${MONO}">${(rate(k,now)*100).toFixed(1)}%</text>`;
      });
    }else{
      const Y=p=>T+(1-(p-.55)/.45)*ch;
      [.6,.7,.8,.9,1].forEach(p=>{g+=`<line x1="${L}" x2="${W-R}" y1="${Y(p)}" y2="${Y(p)}" stroke="var(--color-line)"/>${L>20?`<text x="${L-8}" y="${Y(p)+4}" font-size="11" text-anchor="end" fill="var(--color-fg-muted)" font-family="${MONO}">${Math.round(p*100)}%</text>`:''}`});
      const nz=(h,a)=>.006*Math.sin(h*2.3+a)+.004*Math.sin(h*5.7+a*2)+.003*Math.sin(h*11.1+a*3);
      const lines=[['truelayer',h=>.962+nz(h,1)],['checkout',h=>.946+nz(h,2)+(h>9.67?.006:0)],['nuvei',h=>.892+nz(h,3)*1.5],['adyen',h=>h<9.67?.918+nz(h,4):.629+nz(h,5)*2]];
      let used=[];
      lines.forEach(([k,fn])=>{const pts=[];for(let h=0;h<=now;h+=.1)pts.push(`${X(h).toFixed(1)},${Y(fn(h)).toFixed(1)}`);
        g+=`<polyline points="${pts.join(' ')}" fill="none" stroke="${k==='adyen'?'var(--color-danger)':k==='checkout'?'var(--color-highlight)':'var(--color-fg-secondary)'}" stroke-width="${k==='adyen'||k==='checkout'?1.8:1.1}" stroke-linejoin="round"/>`;
        let ly=Y(fn(now));while(used.some(u=>Math.abs(u-ly)<14))ly+=14;used.push(ly);
        g+=`<text x="${X(now)+6}" y="${ly+4}" font-size="12" fill="var(--color-fg-secondary)" font-family="${SANS}">${PV[k].n} · ${(fn(now)*100).toFixed(1)}%</text>`});
    }
    s.setAttribute('viewBox',`0 0 ${W} ${H}`);s.innerHTML=g;
    /* Labels share one width: the longest text + 18 px for the dot + 10 px padding. */
    const tg=s.querySelectorAll('g.ovtag');if(tg.length){const w=Math.ceil(Math.max(...[...tg].map(t=>t.querySelector('text').getComputedTextLength())))+28;tg.forEach(t=>t.querySelector('rect').setAttribute('width',w))}
  };
  const ro=new ResizeObserver(draw);ro.observe(s);window._ro=ro;
  document.querySelectorAll('#ovView button').forEach(b=>b.onclick=()=>{window.ovV=b.dataset.v;document.querySelectorAll('#ovView button').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});
}

/* ---------- payments ---------- */
const PST=[['ok','Succeeded'],['cas','Recovered'],['fail','Failed'],['pend','Pending'],['abn','Abandoned'],['ref','Refunded']];
const PAY_FIELDS=[
 {k:'time',label:'Time',type:'time',pinned:1,icon:'clock'},
 {k:'st',label:'Status',type:'multi',icon:'circle',get:p=>p.st,opts:PST},
 {k:'type',label:'Type',type:'multi',icon:'pay',get:p=>p.type,opts:[['Deposit','Deposit'],['Withdrawal','Withdrawal']]},
 {k:'prov',label:'Provider',type:'multi',icon:'plug',get:p=>p.prov,label2:k=>PV[k]?PV[k].n:'No provider (declined by rule)'},
 {k:'mg',label:'Method',type:'multi',icon:'wallet',get:p=>p.mg},
 {k:'r',label:'Rule',type:'multi',icon:'route',get:p=>p.r,label2:k=>{const r=RULES.find(x=>x.id===k);return r?`${r.name}`:k}},
 {k:'reason',label:'Decline reason',type:'multi',icon:'alert',get:p=>p.reason||null,label2:k=>{const p=PAYS.find(x=>x.reason===k);return p?`${p.code} · ${k}`:k}},
 {k:'soft',label:'Decline type',type:'multi',icon:'retry',get:p=>p.st==='fail'||p.st==='cas'?(p.soft?'Soft · can retry':'Hard · never retried'):null},
 {k:'amount',label:'Amount',type:'range',icon:'banknote',unit:'€',unitLabel:'in EUR',get:p=>p.eur,presets:[['Under €100',null,100],['€100–1,000',100,1000],['€1,000–10,000',1000,10000],['Over €10,000',10000,null]]},
 {k:'ccy',label:'Currency',type:'multi',icon:'coins',get:p=>p.ccy},
 {k:'c',label:'Country',type:'multi',icon:'globe',get:p=>p.c,label2:k=>`${COUNTRY[k]||k} · ${k}`},
 {k:'brand',label:'Card brand',type:'multi',icon:'card',get:p=>p.brand||null},
 {k:'cardType',label:'Card type',type:'multi',icon:'card',get:p=>p.cardType||null,label2:k=>k[0].toUpperCase()+k.slice(1)},
 {k:'issuer',label:'Issuer or bank',type:'multi',icon:'bank',get:p=>p.issuer||null},
 {k:'bin',label:'BIN',type:'multi',icon:'hash',get:p=>p.bin||null,label2:k=>{const p=PAYS.find(x=>x.bin===k);return `${k} · ${p?p.issuer:''}`}},
 {k:'tds',label:'3-D Secure',type:'multi',icon:'shield',get:p=>p.tds==='—'?null:p.tds,label2:k=>k==='frictionless'?'Frictionless':'Challenge'},
];
PAY_FIELDS.searchText=p=>`${p.id} ${p.cu} ${p.cuId} ${p.last4||''} ${p.bin||''} ${p.issuer} ${p.m}`;
registerFilters('pay',()=>PAYS,PAY_FIELDS);
registerViews('pay',[
 {id:'b-dip',builtin:1,name:'Adyen dip, UK cards',sub:'Since 09:40 · recovered and failed',f:{time:'since940',prov:new Set(['adyen','checkout']),r:new Set(['uk-cards']),st:new Set(['cas','fail'])}},
 {id:'b-large-wd',builtin:1,name:'Large withdrawals',sub:'Over €5,000 · today',f:{time:'today',type:new Set(['Withdrawal']),amount:[5000,null]}},
 {id:'b-soft',builtin:1,name:'Soft declines to retry',sub:'Failed, issuer may say yes later',f:{time:'today',st:new Set(['fail']),soft:new Set(['Soft · can retry'])}},
 {id:'b-pending-bank',builtin:1,name:'Waiting on banks',sub:'Pending pay-by-bank, Pix and USDC',f:{time:'today',st:new Set(['pend'])}},
 {id:'b-uk-today',builtin:1,name:'UK cards today',sub:'Issuer GB · cards',f:{time:'today',c:new Set(['GB']),mg:new Set(['Card'])}},
]);
const PAY_COLS=[
 {k:'id',label:'Payment',always:1,cell:p=>IdChip(p.id,'pay'),sort:p=>p.id},
 {k:'cu',label:'Customer',cell:p=>`<span class="block font-medium">${esc(p.cu)}</span><span class="text-caption text-fg-muted">${p.type.toLowerCase()} · ${p.c}</span>`,sort:p=>p.cu},
 {k:'m',label:'Method',cell:p=>`<span class="flex items-center gap-2 whitespace-nowrap">${MethodLogo(methodKey(p))}${esc(p.m)}${p.last4?`<span class="font-mono text-micro text-fg-muted">•${p.last4}</span>`:''}</span>`,sort:p=>p.m,tdcls:'max-sm:hidden',cls:'max-sm:hidden'},
 {k:'route',label:'Route',cell:p=>payRoute(p,true)},
 {k:'st',label:'Status',cell:p=>StatusBadge(...ST[p.st]),sort:p=>p.st},
 {k:'reason',label:'Decline reason',hide:1,cell:p=>p.reason?`<span class="whitespace-nowrap"><span class="font-mono text-micro text-fg-muted">${p.code}</span> ${esc(p.reason)}</span>`:'<span class="text-fg-muted">—</span>',sort:p=>p.reason},
 {k:'r',label:'Rule',hide:1,cell:p=>{const r=RULES.find(x=>x.id===p.r);return `<a class="lnk whitespace-nowrap font-normal" href="#rule-${p.r}">${esc(r?r.name:p.r)}</a>`},sort:p=>p.r},
 {k:'issuer',label:'Issuer',hide:1,cell:p=>`<span class="whitespace-nowrap">${esc(p.issuer||'—')}${p.bin?` <span class="font-mono text-micro text-fg-muted">${p.bin}</span>`:''}</span>`,sort:p=>p.issuer},
 {k:'fee',label:'Fee',hide:1,num:1,cell:p=>money(p.fee,'€'),sort:p=>p.fee},
 {k:'eur',label:'In EUR',hide:1,num:1,cell:p=>money(Math.round(p.eur*100)/100,'€'),sort:p=>p.eur},
 {k:'ms',label:'Auth time',hide:1,num:1,cell:p=>`<span class="font-mono text-micro">${(p.ms/1000).toFixed(2)} s</span>`,sort:p=>p.ms},
 {k:'a',label:'Amount',always:1,num:1,cell:p=>`<span class="whitespace-nowrap">${p.type==='Withdrawal'?'−':''}${money(p.a,p.cur)}</span>`,sort:p=>p.eur},
 {k:'t',label:'Time',num:1,cell:p=>`<span class="font-mono text-micro text-fg-muted">${p.day===-1?'Yday ':p.day?dayLbl(p.day)+' ':''}${p.t}</span>`,sort:p=>p.day*86400+p.ts,tdcls:'max-sm:hidden',cls:'max-sm:hidden'},
];
registerCols('pay',PAY_COLS);window.PAY_FIELDS=PAY_FIELDS;
function pgPayments(state){
  const s=tv('pay');if(!s.f.time)s.f.time='today';
  const all=applyFilters('pay',PAYS,PAY_FIELDS);
  const tabBase=applyFilters('pay',PAYS,PAY_FIELDS,'st');
  const cnt=k=>k==='all'?tabBase.length:tabBase.filter(p=>p.st===k).length;
  const cur=s.f.st&&s.f.st.size===1?[...s.f.st][0]:(!s.f.st||!s.f.st.size)?'all':'';
  const head=PageHeader({crumbs:['Payments'],title:'Payments',sub:state==='loading'?'Loading payments…':state==='error'?'The list didn’t load. Payments keep processing.':(()=>{const tp=PAYS.filter(timePred(s.f.time||'today'));const A=agg(tp);const lb=timeLbl(s.f.time||'today');return `${lb==='Today'?`${fmtN(A.n)} today`:`${fmtN(A.n)} payments · ${lb}`} · ${(A.rate*100).toFixed(1)}% approved · ${fmtN(A.pend)} pending`})(),
    actions:`${SavedViews('pay',[])}${Button({icon:'dl','data-export':'pay'},'Export')}`});
  const tabs=Tabs([['all','All'],['cas','Recovered'],['fail','Failed'],['pend','Pending'],['ref','Refunded']].map(([k,l])=>[k,l,state?'–':fmtN(cnt(k))]),cur,'data-pst');
  const bar=FilterBar({id:'pay',fields:PAY_FIELDS,placeholder:'Payment ID, customer, last 4, BIN',right:`${ColumnPicker('pay')}<span class="flex items-center gap-2 text-caption text-fg-muted max-lg:hidden"><span class="size-1.5 rounded-full bg-highlight"></span>Live · 11:02</span>`});
  let body;
  if(state==='loading')body=`<table class="data-table"><thead><tr><th>Payment</th><th>Customer</th><th>Route</th><th>Status</th><th class="num">Amount</th></tr></thead><tbody>${Array.from({length:11},()=>`<tr><td>${Skeleton(70)}</td><td>${Skeleton(110+rnd2()*60,'mb-1')}${Skeleton(70,'h-2')}</td><td>${Skeleton(120)}</td><td>${Skeleton(70,'h-5 rounded-full')}</td><td class="num">${Skeleton(60,'ml-auto')}</td></tr>`).join('')}</tbody></table>`;
  else if(state==='error')body=EmptyState({icon:`<span class="text-danger">${ic('alert',20)}</span>`,title:'Couldn’t load payments',body:'Switchyard didn’t answer in 10 seconds. Nothing is lost: routing keeps running, only this list failed.',extra:`<p class="mb-4 font-mono text-micro text-fg-muted">Error 503 · request 8f2c1a</p>`,actions:`${Button({variant:'primary',href:'#payments',icon:'retry'},'Try again')}${Button({},'Status page')}`});
  else body=DataTable({id:'pay',rows:all,cols:PAY_COLS,href:p=>'#pay-'+p.id.slice(4),selectable:true,caption:'Payments',
    bulk:[['retry','Retry','retry'],['refund','Refund','rotate-ccw'],['export','Export','dl']],
    empty:EmptyState({icon:ic('inbox',20),title:'No payments match',body:'Nothing matches these filters. Remove one, or widen the time range.',actions:Button({variant:'primary','data-fb-reset':'pay'},'Clear filters')})});
  return head+`<section class="${PANEL}">${tabs}${state==='error'?'':bar}${body}</section>`;
}
let rs=3;const rnd2=()=>((rs=(rs*9301+49297)%233280)/233280);

/* ---------- payment detail ---------- */
window.pgPayment=pgPayment;
/* what support can tell the client about a failed payment, by decline code */
const CLIENT_MSG={soft:"Your bank didn’t approve this payment. Please try again in a few minutes, or use another card.",funds:"Your bank declined the payment. Please check your balance or use another card.",fraud:"We couldn’t take this payment. Please contact your bank, or deposit with another method.",pix:"The Pix code expired before payment. Please start a new deposit.",exp:"This card has expired. Please use another card.",details:"Some card details didn’t match. Please check them and try again.",tds:"Your bank’s security check wasn’t completed. Please try again and approve it in your banking app.",cancel:"The payment was cancelled in your banking app. Please start a new deposit if you want to continue.",other:"We couldn’t complete this payment. Please try again, or use another method."};
const FRAUD=new Set(['43','41','RB','VEL','CR2']);
const msgKey=c=>FRAUD.has(c)?'fraud':['05','91','65','61','OB3'].includes(c)?'soft':['51','OB2','EW1'].includes(c)?'funds':c==='PX1'?'pix':c==='54'?'exp':['14','N7'].includes(c)?'details':c==='3D'?'tds':c==='OB1'?'cancel':'other';
window.clientMsg=p=>{const k=msgKey(p.code),t=CLIENT_MSG[k];return `<div class="mb-4 flex flex-wrap items-start gap-3 rounded-lg bg-surface-raised p-4 ring-1 ring-inset ring-line"><span class="grid size-8 shrink-0 place-items-center rounded-md bg-surface-sunken text-fg-secondary">${ic('mail',15)}</span><div class="min-w-0 flex-1 basis-60"><b class="block text-caption font-medium text-fg-muted">What to tell the client</b><p class="mt-0.5 text-body" data-cmsg>${t}</p>${k==='fraud'?`<p class="mt-1 flex items-center gap-1.5 text-caption text-warning-fg">${ic('alert',13,1.2,13)}Don’t mention the reason to the client.</p>`:''}</div>${Button({size:'sm',icon:'copy','data-copymsg':true},'Copy')}</div>`};
document.addEventListener('click',e=>{const b=e.target.closest('[data-copymsg]');if(!b)return;const t=b.closest('div').querySelector('[data-cmsg]')?.textContent||'';try{navigator.clipboard.writeText(t)}catch(_){}toast('Copied','Paste it into your reply to the client.')});
function pgPayment(id,mode){
  const p=PAYS.find(x=>x.id==='PAY-'+id);if(!p)return null;
  const cas=p.st==='cas',fail=p.st==='fail',blocked=!p.route.length;
  const rule=RULES.find(r=>r.id===p.r);const cu=CUSMAP.get(p.cuId);
  const amt=`${p.type.toLowerCase()} ${money(p.a,p.cur)}`;const meth=p.last4?`${p.m} · BIN ${p.bin} (${p.c}) · •${p.last4}`:`${p.m}${p.issuer?' · '+p.issuer:''}`;
  const key=p.id.slice(-4);const dip=cas&&p.r==='uk-cards'&&p.day===0&&p.ts>=9*3600+40*60;
  const logL=[['I',`payment ${p.id} created · ${amt} · ${meth}`]];
  if(blocked){logL.push(['E',`rule "${rule.name}" matched · declined before routing · ${p.code}`],['I','webhook '+(p.type==='Deposit'?'deposit':'payout')+'.failed → dovizia-backoffice 200'])}
  else{logL.push(['I',`rule ${rule.no} "${rule.name}" (${rule.id}) matched · ${rule.s.toLowerCase()} ${rule.r.join(' → ')}`]);
    p.route.forEach((k,i)=>{const last=i===p.route.length-1;logL.push(['I',`attempt ${i+1} ${k} · idem key ${key}-a${i+1}${p.tds!=='—'?' · 3DS '+p.tds:''}`]);
      if(!last||fail){const soft=!last||p.soft;logL.push([soft?'W':'E',`attempt ${i+1} ${k} · refused · ${(last?p.code:'05')} ${(last?p.reason:'Do not honour').toLowerCase().replace(/ /g,'_')} · ${soft?'soft':'hard'} · ${Math.round(p.ms*.6)} ms`]);
        if(!last&&dip&&i===0)logL.push(['I','health: adyen GB visa-debit auth 61.2% (15 min, n=318) · below 75% floor']);
        if(!last)logL.push(['I',`cascade → ${p.route[i+1]} · idem key ${key}-a${i+2}`])}});
    if(fail&&!p.soft)logL.push(['I','cascade stopped · hard decline is never retried']);
    if(fail&&p.soft&&p.route.length<rule.r.length)logL.push(['I','cascade stopped · next provider below health floor']);
    if(p.st==='ok'||cas||p.st==='ref')logL.push(['I',`attempt ${p.route.length} ${p.prov} · authorised · auth code ${(p.id.charCodeAt(5)*7919%46656).toString(36).toUpperCase().padStart(3,'0')}K${key.slice(-2)} · ${p.ms} ms`],['I',`captured ${money(p.a,p.cur)} · settles ${p.mg==='Card'?'Thu 26 Nov':'today'}`]);
    if(p.st==='pend')logL.push(['I',p.note.toLowerCase()]);
    if(p.st==='abn')logL.push(['W',p.note.toLowerCase()+' · expired after 15 min']);
    if(p.st==='ref')logL.push(['I',`refund ${money(p.a,p.cur)} sent · ${p.note.toLowerCase()}`]);
    if(p.st!=='pend')logL.push(['I',`webhook ${p.type==='Deposit'?'deposit':'payout'}.${p.st==='fail'||p.st==='abn'?'failed':p.st==='ref'?'refunded':'succeeded'} → dovizia-backoffice 200`]);}
  const t0=p.t;let sec=Number(t0.slice(6)),mm=Number(t0.slice(3,5));
  const LV={I:['INFO','text-fg-muted'],W:['WARN','text-warning-fg'],E:['ERROR','text-danger-fg']};
  const logs=logL.map(([lv,tx],i)=>{const s=(sec+i*0.21);const ts=`${t0.slice(0,3)}${String(Math.min(59,mm+Math.floor(s/60))).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}.${String(Math.floor((s%1)*1000)).padStart(3,'0')}`;
    return `<div class="grid gap-3 rounded-xs px-2 sm:grid-cols-[6rem_3rem_minmax(0,1fr)] ${lv!=='I'?'bg-surface-raised':''}"><span class="text-fg-muted">${ts}</span><span class="max-sm:hidden ${LV[lv][1]}">${LV[lv][0]}</span><span>${esc(tx)}</span></div>`}).join('');
  const steps=[
    TimelineItem({status:blocked?'failed':'neutral',icon:'route',title:`Matched rule ${rule.no} · ${esc(rule.name)}`,subtitle:rule.m.join(' · '),time:'0 ms'}),
    ...p.route.map((k,i)=>{const last=i===p.route.length-1;const ok=last&&!fail&&p.st!=='abn';return TimelineItem({status:ok?(p.st==='pend'?'waiting':'done'):p.st==='abn'&&last?'neutral':'failed',title:`Attempt ${i+1} · ${PV[k].n}`,subtitle:ok?(p.st==='pend'?esc(p.note):p.mg==='Card'||p.mg==='Apple Pay'||p.mg==='Google Pay'?`Authorised · 3DS ${p.tds}`:'Confirmed by the payer’s bank'):p.st==='abn'&&last?esc(p.note):last?`Refused · ${p.code} ${esc(p.reason)} · ${p.soft?'soft':'hard'}`:'Refused · 05 Do not honour · soft',time:`${Math.round(p.ms*(last?1:.6))} ms`})}),
    fail&&!p.soft&&!blocked?TimelineItem({status:'neutral',icon:'pause',title:'Cascade stopped',subtitle:'Hard declines are never retried.',time:'—'}):'',
    p.st==='ok'||cas?TimelineItem({status:'done',title:'Captured',subtitle:p.mg==='Card'?'Settles Thu 26 Nov':'Settled',time:'+4 ms'}):'',
    p.st==='ref'?TimelineItem({status:'neutral',icon:'retry',title:'Refunded',subtitle:esc(p.note),time:'later'}):''
  ].join('');
  const outcome=(k,i)=>{const last=i===p.route.length-1;return fail?'declined':!last?'declined':p.st==='pend'||p.st==='abn'?'idle':'approved'};
  const rest=rule.r.filter(k=>!p.route.includes(k)).map(k=>({provider:k,outcome:'idle'}));
  const ACTS=`${Button({href:'#rule-'+p.r,icon:'route'},'Open rule')}${p.st==='ok'||cas?Button({variant:'primary',icon:'retry','data-toast':`Refund started|${money(p.a,p.cur)} goes back to ${p.cu} in 1–3 days.`},'Refund'):fail&&p.soft&&!blocked?Button({variant:'primary',icon:'retry','data-toast':`Retry sent|${p.id} goes to the next healthy provider with a new idempotency key.`},'Retry'):fail?Button({variant:'primary',icon:'shield'},'Review customer'):''}`;
  const BANNERS=`${cas?Banner({title:'Recovered by cascade',body:`${PV[p.route[0]].n} refused it with a soft decline${dip?' during the 09:40 dip':''}. ${PV[p.prov].n} approved it ${(p.ms/1000).toFixed(1)} s later; the customer saw one payment.`}):''}
  ${fail?Banner({tone:'danger',icon:'alert',title:blocked?'Declined by a rule':p.soft?(rest.length?`Declined on ${p.route.map(k=>PV[k].n).join(' and ')}`:'Declined on every provider'):'Hard decline, not retried',body:blocked?`${esc(p.note)}. No provider saw this payment.`:p.soft?`${esc(p.reason)}. The issuer may approve it later; you can retry it once.`:`${esc(p.reason)}. Retrying on another provider would risk a chargeback and a fraud flag.`}):''}${fail?clientMsg(p):''}`;
  const ROUTEBLK=`<div class="mb-4 rounded-lg bg-surface-raised p-4 shadow-raised">${blocked?payRoute(p):Route([...p.route.map((k,i)=>({provider:k,outcome:outcome(k,i)})),...(fail?rest:[])])}</div>
      ${Timeline([steps])}
      ${DataList([['Customer',`${esc(p.cu)} · <span class="font-mono text-micro">${p.cuId}</span>`],['Client since',cu?String(cu.since):'—'],['Method',esc(p.m)+(p.last4?` <span class="font-mono text-micro text-fg-muted">•${p.last4}</span>`:'')],['Issuer',esc(p.issuer||'—')],['Rule',esc(rule.name)],['In EUR',money(Math.round(p.eur*100)/100,'€')],['Fees',money(p.fee,'€')],['Payment ID',mono(p.id)]],{cls:'mt-3'})}`;
  if(mode==='drawer')return payDrawerHTML(p,{ACTS,BANNERS,ROUTEBLK,logs,lines:logL.length});
  return `${PageHeader({crumbs:['<a class="hover:text-fg" href="#payments">Payments</a>',p.id],title:`${p.type==='Withdrawal'?'−':''}${money(p.a,p.cur)}`,
    sub:`<span class="inline-flex flex-wrap items-center gap-2">${esc(p.cu)} · ${p.type.toLowerCase()} by ${esc(p.m)} · <span class="font-mono text-micro">${p.day?dayLbl(p.day,1)+' ':''}${p.t}</span> ${StatusBadge(...ST[p.st])}</span>`,
    actions:ACTS})}
  ${BANNERS}
  <div class="grid grid-cols-12 gap-4">
    <section class="${PANEL} col-span-12 xl:col-span-5">${PanelHead('Route',{count:p.route.length})}
      ${ROUTEBLK}</section>
    <section class="${PANEL} col-span-12 xl:col-span-7">${PanelHead('Log',{actions:`<button type="button" class="${btn('secondary','icon-sm')}" aria-label="Copy log" data-toast="Log copied|${logL.length} lines on your clipboard.">${ic('copy',14)}</button>`})}<div class="min-h-80 overflow-auto rounded-md bg-surface-sunken p-4 font-mono text-micro leading-6">${logs}</div></section>
  </div>`;
}

/* ---------- rule detail ---------- */
function pgRule(id){
  const r=RULES.find(x=>x.id===id);if(!r)return null;
  const uk=id==='uk-cards';const rr=uk&&UKS.s==='live'?[...r.r].reverse():r.r;const dip=uk&&UKS.s!=='live'&&UKS.s!=='ok';
  const Step=({no,icon,logo,title,sub,right,fail})=>`<div class="${cx('mb-3 flex min-h-16 items-center gap-3 rounded-lg bg-surface-raised px-4 py-3 shadow-raised',fail&&'ring-2 ring-danger')}"><span class="grid size-8 shrink-0 place-items-center rounded-full bg-surface-sunken font-mono text-micro text-fg-muted">${no}</span>${logo||`<span class="grid size-6 place-items-center rounded-sm bg-surface-sunken text-fg">${ic(icon,12)}</span>`}<div class="min-w-0"><b class="block text-body-lg">${title}</b><span class="text-caption text-fg-muted">${sub}</span></div><span class="ml-auto flex items-center gap-3 whitespace-nowrap font-mono text-micro text-fg-muted">${right}</span></div>`;
  const provRows=rr.map((k,i)=>Step({no:String(i+1).padStart(2,'0'),logo:ProviderLogo(k),title:`${i===0?'Try':'Cascade to'} ${PV[k].n}`,sub:i===0?'Every matched payment starts here':'On soft declines and timeouts · fresh idempotency key',right:dip&&k==='adyen'?StatusBadge('danger','61% · 15 min'):uk&&UKS.s==='live'&&i===0?StatusBadge('pending','Temporary · until '+UKS.until):PV[k].auth,fail:dip&&k==='adyen'})).join('');
  return `${PageHeader({crumbs:['<a class="hover:text-fg" href="#routing">Routing</a>',esc(r.name)],title:esc(r.name),sub:`Rule ${r.no} · ${r.m.join(' · ')} · ${r.vol} payments today`,
    actions:`<label class="flex items-center gap-2 text-body">${Switch({checked:true,'aria-label':'Active'})}Active</label>${Button({icon:'flask','data-cmd':true},'Test')}${Button({variant:'primary',href:'#routing',icon:'edit'},'Edit')}`})}
  ${uk?uksBanner():''}
  <div class="grid grid-cols-12 gap-4">
    <div class="col-span-12 grid gap-4 xl:col-span-8">
      <section class="${PANEL}">${PanelHead('Route',{count:r.r.length+2,actions:Button({size:'sm',icon:'plus'},'Add provider')})}
        <div class="mb-3 px-1">${Route(rr.map((k,i)=>({provider:k,outcome:'idle'})))}</div>
        ${Step({no:'in',icon:'route',title:'Match',sub:`${r.m.join(' and ')} · ${r.d}s only`,right:`${r.vol} today`})}
        ${provRows}
        ${Step({no:'✕',icon:'pause',title:'Stop on hard declines',sub:'stolen, lost, pickup, fraud · never retried',right:`${TODAY.filter(p=>p.r===r.id&&p.st==='fail'&&!p.soft).length} today`})}
      </section>
      <section class="${PANEL}">${PanelHead('Recent payments',{actions:A('#payments','All payments')})}
        ${Timeline((()=>{let l=PAYS.filter(p=>p.r===r.id&&p.type===(r.d==='deposit'?'Deposit':'Withdrawal'));if(uk){const h=l.find(p=>p.id===HERO1);l=l.filter(p=>p!==h).slice(0,4);l.splice(l.findIndex(p=>p.t<h.t)<0?4:l.findIndex(p=>p.t<h.t),0,h)}return l.slice(0,5)})().map(p=>TimelineItem({go:`#pay-${p.id.slice(4)}`,status:p.st==='fail'?'failed':p.st==='pend'?'neutral':'done',icon:p.st==='pend'?'clock':undefined,title:`${p.id} · ${money(p.a,p.cur)} · ${esc(p.cu)}`,subtitle:`${p.route.map(k=>PV[k].n).join(' → ')||'Declined by rule'}${p.st==='cas'?' · recovered':''}`,time:p.t.slice(0,5)}))) || ''}
      </section>
    </div>
    <div class="col-span-12 grid content-start gap-4 xl:col-span-4">
      <section class="${PANEL}">${PanelHead('Last 24 h')}${B(r.b)}${(()=>{const l=TODAY.filter(p=>p.r===r.id);const ms=l.map(p=>p.ms).sort((a,b)=>a-b);const fee=l.length?l.reduce((a,p)=>a+p.fee,0)/l.length:0;return DataList([['Approved',r.auth],['Recovered',fmtN(l.filter(p=>p.st==='cas').length)],['Median auth',ms.length?(ms[ms.length>>1]/1000).toFixed(2)+' s':'—'],['Cost per payment',money(Math.round(fee*100)/100,'€')]],{cls:'mt-3'})})()}</section>
      <section class="${PANEL}">${PanelHead('Behaviour')}${DataList([['Strategy',esc(r.s)],['Retries','1, on soft declines'],['Health floor','75% over 15 min'],['Circuit breaker','25% errors · 5 min'],['Approvals','Changes need 1 admin']])}</section>
    </div>
  </div>`;
}

/* ---------- new rule wizard ---------- */
const WZ0=()=>({step:1,kind:'deposit',hold:{n:2,who:'Payments ops or Admin',lim:'24 h'},wact:'route',newName:'',group:'cards',pos:0,strat:'priority',name:'UK cards — weekend',prov:['checkout','adyen'],share:[70,30],
  conds:[{f:'Issuer country',op:'is',v:['GB']},{f:'Day',op:'is',v:['Saturday','Sunday']}]});
let wz=WZ0();
/* each group's "Only if": the field it locks and the share of payments it lets through */
const GRP={vip:{f:'Customer tag',x:.04},ftd:{f:'First deposit',x:.09},cards:{f:'Method',x:.62},bank:{f:'Method',x:.17},wallets:{f:'Method',x:.07}};
const wzGroup=()=>wz.group==='__new'?{id:'__new',name:wz.newName.trim()||'New group',pre:[],rules:[]}:(window.rtGroups?rtGroups(wz.kind):[]).find(g=>g.id===wz.group);
const preTxt=p=>p.map(c=>c.join(' ')).join(' · ');
const wzKind=k=>{wz.kind=k;wz.pos=0;wz.conds=[];if(k==='withdrawal'){wz.group='wd-route';wz.name='';wz.prov=['wise','nuvei'];wz.strat='priority';wz.wact='route'}else{const d=WZ0();Object.assign(wz,{group:d.group,name:d.name,conds:d.conds,prov:d.prov,strat:'priority'})}};
window.wzStart=(gid,kind)=>{wz=WZ0();if(kind==='withdrawal')wzKind('withdrawal');if(gid){wz.group=gid;wz.step=2}const f=GRP[wz.group]?.f;wz.conds=wz.conds.filter(c=>c.f!==f);if(gid&&gid!=='cards'&&wz.kind==='deposit'){wz.name='';wz.conds=[]}
  if(location.hash==='#rule-new')rerender();else location.hash='#rule-new'};
const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
/* w = share of a week's payments each value catches; drives the live estimate */
const WF={
  'Method':{ops:['is','is not'],w:{Card:.62,'Apple Pay':.09,'Google Pay':.05,'Pay by bank':.12,Pix:.05,Skrill:.03,Neteller:.02,USDC:.02}},
  'Issuer country':{ops:['is','is not'],w:{GB:.31,DE:.14,FR:.1,ES:.08,IT:.08,BR:.07,IE:.06,NL:.06,CY:.04}},
  'Card brand':{ops:['is','is not'],w:{Visa:.58,Mastercard:.36,Amex:.06}},
  'Currency':{ops:['is','is not'],w:{EUR:.48,GBP:.33,USD:.12,BRL:.07}},
  'Amount':{ops:['>','<'],input:true,ph:'5,000'},
  'Customer tag':{ops:['is','is not'],w:{VIP:.04,'New client':.11,'High risk':.03}},
  'First deposit':{ops:['is'],w:{Yes:.09,No:.91}},
  'Day':{ops:['is','is not'],w:Object.fromEntries(DAYS.map(d=>[d,.143415]))}};
const WFW={
  'Last deposit method':{ops:['is','is not'],w:{Card:.58,'Pay-by-bank':.2,Skrill:.06,Neteller:.04,Pix:.07,USDC:.05}},
  'Amount':{ops:['>','<'],input:true,ph:'5,000'},
  'Currency':{ops:['is','is not'],w:{EUR:.47,GBP:.31,USD:.13,BRL:.09}},
  'Payout account age':{ops:['<','>'],input:true,ph:'30',unit:'days'},
  'Account holder name match':{ops:['is'],w:{Yes:.97,No:.03}},
  'Customer tag':{ops:['is','is not'],w:{VIP:.06,'New client':.08,'High risk':.03}}};
const WFK=()=>wz.kind==='withdrawal'?WFW:WF;
const WEEK=87360,WEEKW=11900;
const wzFactor=c=>{const F=WFK()[c.f];if(F.input){const n=parseFloat(String(c.v[0]||'').replace(/[^0-9.]/g,''));if(!n)return 1;const p=F.unit?Math.exp(-n/250):Math.min(1,Math.pow(250/n,1.1));return c.op==='>'?p:1-p}
  if(!c.v.length)return 1;const x=Math.min(1,c.v.reduce((a,v)=>a+(F.w[v]||0),0));return c.op==='is not'?1-x:x};
const wzCount=()=>Math.round((wz.kind==='withdrawal'?WEEKW:WEEK)*(GRP[wz.group]?.x??1)*wz.conds.reduce((a,c)=>a*wzFactor(c),1));
const wzMatch=()=>{const g=wzGroup();const l0=g?g.pre.map(p=>p[0]==='Method'&&p[1]==='is'?p[2]:p.join(' ')):[];const l=wz.conds.filter(c=>c.v.length&&String(c.v[0]).trim()).map(c=>{const F=WFK()[c.f];
  if(F.input){const n=parseFloat(String(c.v[0]).replace(/[^0-9.]/g,''));return F.unit?`${c.f} ${c.op} ${n||c.v[0]} ${F.unit}`:`Amount ${c.op} €${n?fmtN(n):c.v[0]}`}
  const v=c.f==='Day'&&c.v.length===2&&c.v.includes('Saturday')&&c.v.includes('Sunday')?'Sat–Sun':c.v.join(', ');
  return c.op==='is'?(c.f==='Method'||c.f==='Day'?v:`${c.f.replace('Issuer country','Issuer')} ${v}`):`${c.f} ${c.op} ${v}`});const all=[...l0,...l];return all.length?all.join(' · '):'Every payment'};
const wzPosTxt=()=>{const g=wzGroup();if(!g)return '—';return wz.pos===0?`Top of ${g.name}`:wz.pos>=g.rules.length?`Bottom of ${g.name}`:`${g.name}, after “${g.rules[wz.pos-1].name}”`};
const WZ_PROV0=['adyen','checkout','nuvei','truelayer','trustly','ebanx','bvnk','wise'],WZ_PROVW=['wise','nuvei','checkout','trustly','ebanx','bvnk'];
const wzProvs=()=>wz.kind==='withdrawal'?WZ_PROVW:WZ_PROV0;
const wzShares=()=>{const n=wz.prov.length;wz.share=wz.prov.map((_,i)=>i?Math.floor(100/n):100-Math.floor(100/n)*(n-1))};
const WZ_T=[
  {group:'cards',name:'UK cards to local acquirer',conds:[{f:'Issuer country',op:'is',v:['GB']}],strat:'priority',prov:['checkout','adyen']},
  {group:'cards',name:'Cards · cascade on soft declines',conds:[],strat:'priority',prov:['adyen','checkout','nuvei']},
  {group:'cards',name:'EU cards · 70 / 30 cost test',conds:[{f:'Currency',op:'is',v:['EUR']}],strat:'split',prov:['adyen','nuvei'],share:[70,30]}];
const WZ_TW=[
  {group:'wd-review',name:'Large payouts need two people',conds:[{f:'Amount',op:'>',v:['5000']}],wact:'hold',hold:{n:2,who:'Payments ops or Admin',lim:'24 h'}},
  {group:'wd-review',name:'New payout account waits for a person',conds:[{f:'Payout account age',op:'<',v:['30']}],wact:'hold',hold:{n:1,who:'Payments ops',lim:'24 h'}},
  {group:'wd-route',name:'Back to card, Visa Direct',conds:[{f:'Last deposit method',op:'is',v:['Card']}],wact:'route',prov:['nuvei','checkout']}];
const wzActTxt=()=>wz.kind==='withdrawal'&&wz.wact==='hold'?`Hold for ${wz.hold.n===2?'two approvers':'one approver'} · ${wz.hold.who} · ${wz.hold.lim}`:'';
const wzSum=()=>`<section class="${PANEL}" id="wzSum">${PanelHead('Summary')}${DataList([['Name',esc(wz.name)||'<span class="text-fg-muted">Untitled</span>'],['Type',wz.kind==='withdrawal'?'Withdrawals':'Deposits'],['Group',esc(wzGroup()?.name||'—')],['Matches',esc(wzMatch())],['Then',wz.step>2?(wzActTxt()?`Hold · ${wz.hold.n} ${wz.hold.n===1?'person':'people'} · ${wz.hold.lim}`:chain(wz.prov,{short:true})):'Not set yet'],['Position',esc(wzPosTxt())],['Owner','Mara Lind']])}</section>`;
function pgNew(){
  const s=wz.step;
  const st=(n,l)=>`<span class="flex items-center gap-2 whitespace-nowrap ${s===n?'font-medium text-fg':'text-fg-muted'}"><span class="grid size-7 place-items-center rounded-full text-micro ${s===n?'bg-fg text-surface-raised':s>n?'bg-accent-subtle text-accent-fg':'border border-line-control'}">${s>n?ic('check',11,2.4):n}</span>${l}</span>`;
  const ln=d=>`<span class="h-px flex-1 ${d?'bg-accent':'bg-line-strong'}"></span>`;
  const sum=wzSum();
  const row=`mt-6 flex items-center justify-between`;
  let body;
  if(s===1){const gs=window.rtGroups?rtGroups(wz.kind):[];
    const kc=(k,i,t,d)=>`<button type="button" role="radio" aria-checked="${wz.kind===k}" data-wzk="${k}" class="flex items-start gap-3 rounded-md bg-surface-raised p-4 text-left shadow-raised ring-inset hover:ring-1 hover:ring-line-strong aria-checked:ring-2 aria-checked:ring-fg"><span class="grid size-9 shrink-0 place-items-center rounded-sm bg-surface-sunken">${ic(i,16)}</span><span><b class="block text-body-lg">${t}</b><span class="text-caption text-fg-muted">${d}</span></span></button>`;
    const gr=(id,name,pre,cnt,extra='')=>`<button type="button" role="radio" aria-checked="${wz.group===id}" data-wzg="${id}" class="flex w-full items-center gap-4 rounded-md bg-surface-raised px-4 py-3 text-left shadow-raised ring-inset hover:ring-1 hover:ring-line-strong aria-checked:ring-2 aria-checked:ring-fg">
      <span class="grid size-4 shrink-0 place-items-center rounded-full border ${wz.group===id?'border-fg':'border-line-control'}">${wz.group===id?'<i class="size-2 rounded-full bg-fg"></i>':''}</span>
      <span class="min-w-0 flex-1"><b class="block text-body-lg">${esc(name)}</b><span class="mt-1 flex flex-wrap items-center gap-1 text-caption text-fg-muted">${pre}</span></span><span class="shrink-0 text-right text-caption text-fg-muted">${cnt}${extra}</span></button>`;
    body=`<section class="${PANEL}">${PanelHead('What does it route?')}
    <div class="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Type">${kc('deposit','wallet','Deposits','Money coming in: cards, bank, wallets.')}${kc('withdrawal','send','Withdrawals','Money going out to clients: payouts.')}</div>
    <p class="mt-2 text-caption text-fg-muted">3-D Secure and fallback rules are edited on their own tabs in Routing.</p>
    ${SectionLabel('Which group should it join?','mt-6')}
    <p class="mb-3 text-caption text-fg-muted">Groups run top to bottom. A group’s <b class="font-medium text-fg-secondary">Only if</b> is checked first, so your rule only sees payments that pass it. Groups are edited on the Routing board.</p>
    <div class="grid gap-2" role="radiogroup" aria-label="Group">${gs.map(g=>gr(g.id,g.name,'Only if '+(g.pre.length?g.pre.map(ConditionChip).join(''):ConditionChip(['','','All payments'])),`${g.rules.length} rule${g.rules.length===1?'':'s'}`,g.id==='cards'?`<span class="mt-1 block">${StatusBadge('neutral','Most used')}</span>`:'')).join('')}
    ${gr('__new','New group','Created at the bottom, above the last group. Add its Only if later on the board.','')}
    ${wz.group==='__new'?`<div class="ml-8">${Label('Group name','wzgn')}${Input({id:'wzgn',value:wz.newName,placeholder:'e.g. Weekend promotions'})}</div>`:''}</div>
    <div class="${row}">${Button({variant:'ghost',href:'#routing',icon:'back'},'Cancel')}${Button({variant:'primary','data-wz':2,iconRight:'arrow',...(wz.group==='__new'&&!wz.newName.trim()?{disabled:true}:{})},'Continue')}</div></section>`}
  else if(s===2){const n=wzCount(),inc=wz.conds.some(c=>!c.v.length||!String(c.v[0]).trim());
    const crow=(c,i)=>{const F=WFK()[c.f];const used=[...wz.conds.map(x=>x.f),GRP[wz.group]?.f];
      const fsel=`<select class="${FIELD} min-w-0 w-full" data-wcf="${i}" aria-label="Field">${Object.keys(WFK()).map(k=>`<option ${k===c.f?'selected':''} ${k!==c.f&&used.includes(k)?'disabled':''}>${k}</option>`).join('')}</select>`;
      const osel=`<select class="${FIELD} min-w-0 w-full" data-wco="${i}" aria-label="Operator">${F.ops.map(o=>`<option ${o===c.op?'selected':''}>${o}</option>`).join('')}</select>`;
      const rest=F.input?[]:Object.keys(F.w).filter(v=>!c.v.includes(v));
      const box=F.input?`<label class="flex min-h-10 items-center gap-1 rounded-md border border-line-control bg-surface-raised px-3 shadow-xs max-sm:col-span-2">${F.unit?'':'<span class="text-fg-muted">€</span>'}<input class="h-9 min-w-0 flex-1 bg-transparent text-body outline-none" inputmode="decimal" placeholder="${F.ph}" value="${esc(c.v[0]||'')}" data-wcin="${i}" aria-label="${c.f}">${F.unit?`<span class="text-fg-muted">${F.unit}</span>`:''}</label>`
        :`<div class="flex min-h-10 flex-wrap items-center gap-1 rounded-md border ${c.v.length?'border-line-control':'border-warning'} bg-surface-raised px-2 py-1 shadow-xs max-sm:col-span-2">${c.v.map(x=>`<span class="inline-flex h-6 items-center gap-1 rounded-xs bg-surface-sunken pl-2 pr-1 text-caption">${esc(x)}<button type="button" class="grid size-4 place-items-center rounded-xs text-fg-muted hover:bg-surface-muted hover:text-fg" data-wcx="${i}|${esc(x)}" aria-label="Remove ${esc(x)}">${ic('x',11)}</button></span>`).join('')}${rest.length?`<select class="h-7 min-w-0 rounded-xs bg-transparent pl-1 text-caption text-fg-muted hover:text-fg" data-wcadd="${i}" aria-label="Add a value"><option value="" selected>${c.v.length?'Add…':'Pick a value'}</option>${rest.map(v=>`<option>${esc(v)}</option>`).join('')}</select>`:''}</div>`;
      return `<div class="mb-2 grid grid-cols-2 items-center gap-2 sm:grid-cols-[11rem_6rem_minmax(0,1fr)_2.5rem]">${fsel}${osel}${box}<button type="button" class="${btn('ghost','icon')}" data-wcdel="${i}" aria-label="Remove condition">${ic('trash',14)}</button></div>`};
    body=`<section class="${PANEL}">${PanelHead('Which payments should it catch?')}
    ${Label('Name','rn')}${Input({id:'rn',value:wz.name})}${Hint('Shown in payments, alerts and approvals.')}
    ${SectionLabel('Conditions · all must match','mt-6')}
    ${(g=>g&&g.pre.length?`<div class="mb-2 grid grid-cols-2 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_2.5rem]" title="Set by the group"><div class="flex min-h-10 flex-wrap items-center gap-2 rounded-md bg-surface-sunken px-3 text-caption text-fg-secondary max-sm:col-span-2">${ic('lock',14)}<span class="text-fg-muted">From ${esc(g.name)}</span>${g.pre.map(ConditionChip).join('')}</div><span></span></div>`:'')(wzGroup())}
    ${wz.conds.map(crow).join('')}
    ${Object.keys(WFK()).some(k=>k!==GRP[wz.group]?.f&&!wz.conds.some(c=>c.f===k))?Button({variant:'ghost',size:'sm',icon:'plus','data-wcnew':true},'Add condition'):''}
    ${SectionLabel('Last 7 days','mt-6')}<p class="text-body" id="wzEst">${inc?'<span class="text-warning-fg">Pick a value for every condition to see what it catches.</span>':!wz.conds.length?`No conditions of its own yet, so it catches <b class="font-medium">${fmtN(n)} payments</b> a week: everything in ${esc(wzGroup()?.name||'the group')}. Add one to narrow it.`:`These conditions caught <b class="font-medium">${fmtN(n)} ${wz.kind==='withdrawal'?'payouts':'payments'}</b> in the last 7 days, ${eurM(n*251)}.`}</p>
    <div class="${row}">${Button({variant:'ghost',icon:'back','data-wz':1},'Back')}${Button({variant:'primary','data-wz':3,iconRight:'arrow',...(inc?{disabled:true}:{})},'Continue')}</div></section>`}
  else if(s===3&&wz.kind==='withdrawal')body=`<section class="${PANEL}">${PanelHead('What should happen to these payouts?')}
    <div class="grid gap-3 md:grid-cols-2">${[['route','route','Send to providers','Pay out through these providers, in order.'],['hold','shield','Hold for approvers','Wait in Approvals until people release it.']].map(([k,i,t,d])=>`<button type="button" aria-pressed="${wz.wact===k}" data-wact="${k}" class="relative min-h-24 rounded-md bg-surface-raised p-4 text-left shadow-raised ring-inset hover:ring-1 hover:ring-line-strong aria-pressed:ring-2 aria-pressed:ring-fg">${ic(i,16)}<b class="mt-2 block text-body-lg">${t}</b><span class="text-caption text-fg-muted">${d}</span></button>`).join('')}</div>
    ${wz.wact==='hold'?`${SectionLabel('Who releases it','mt-6')}<div class="grid gap-4 sm:grid-cols-3">
      <div>${Label('How many people','whn')}<select id="whn" class="${FIELD} w-full" data-wh="n"><option value="1" ${wz.hold.n===1?'selected':''}>One person</option><option value="2" ${wz.hold.n===2?'selected':''}>Two different people</option></select></div>
      <div>${Label('Who','whw')}<select id="whw" class="${FIELD} w-full" data-wh="who">${['Payments ops','Payments ops or Admin','Finance','Admin'].map(o=>`<option ${o===wz.hold.who?'selected':''}>${o}</option>`).join('')}</select></div>
      <div>${Label('Time limit','whl')}<select id="whl" class="${FIELD} w-full" data-wh="lim">${['2 h','8 h','24 h','48 h'].map(o=>`<option ${o===wz.hold.lim?'selected':''}>${o}</option>`).join('')}</select></div></div>
      ${Hint('If nobody acts in time, the payout is declined and the client is told. Requests show up in Approvals.')}`
    :`${SectionLabel('Order · first tried first','mt-6')}
    ${wz.prov.map((k,i)=>`<div class="mb-3 flex min-h-16 items-center gap-3 rounded-lg bg-surface-raised px-4 py-3 shadow-raised"><span class="w-5 text-center font-mono text-micro text-fg-muted">${i+1}</span>${ProviderLogo(k)}<div class="min-w-0"><b class="text-body-lg">${PV[k].n}</b><div class="text-caption text-fg-muted">${PV[k].auth} approved today</div></div><span class="ml-auto flex items-center gap-1"><span class="mr-2">${StatusBadge(i?'neutral':'positive',i?'Fallback':'First')}</span><button type="button" class="${btn('ghost','icon-sm')}" data-wpm="${i}|-1" ${i?'':'disabled'} aria-label="Move up">${ic('up',14)}</button><button type="button" class="${btn('ghost','icon-sm')}" data-wpm="${i}|1" ${i<wz.prov.length-1?'':'disabled'} aria-label="Move down">${ic('down',14)}</button><button type="button" class="${btn('ghost','icon-sm')}" data-wpx="${i}" ${wz.prov.length>1?'':'disabled'} aria-label="Remove ${PV[k].n}">${ic('x',14)}</button></span></div>`).join('')}
    ${wzProvs().some(k=>!wz.prov.includes(k))?`<label class="relative mb-2 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-line-control text-body text-fg-muted hover:text-fg">${ic('plus',14)}Add a provider<select class="absolute inset-0 cursor-pointer opacity-0" data-wpadd aria-label="Add a provider"><option value="" selected>Add a provider</option>${wzProvs().filter(k=>!wz.prov.includes(k)).map(k=>`<option value="${k}">${PV[k].n}</option>`).join('')}</select></label>`:''}
    ${Checkbox({checked:true,label:'Send money back the way it came in',hint:'Closed loop: card payouts go to the card that deposited. Required for most licences.'})}`}
    <div class="${row}">${Button({variant:'ghost',icon:'back','data-wz':2},'Back')}${Button({variant:'primary','data-wz':4,iconRight:'arrow'},'Continue')}</div></section>`;
  else if(s===3)body=`<section class="${PANEL}">${PanelHead('Where should they go?')}
    <div class="grid gap-3 md:grid-cols-3">${[['priority','route','Priority','Try one provider, cascade to the next on a soft decline.'],['split','sliders','Split','Share volume between providers to compare or spread load.'],['cost','wallet','Cheapest','Lowest fee among providers above an approval floor.']].map(([k,i,t,d])=>`<button type="button" aria-pressed="${wz.strat===k}" data-strat="${k}" class="relative min-h-28 rounded-md bg-surface-muted p-3 text-left ring-1 ring-inset ring-line aria-pressed:bg-surface-raised aria-pressed:shadow-floating aria-pressed:ring-2 aria-pressed:ring-fg"><span class="absolute right-3 top-3 size-4 rounded-full border border-line-control ${wz.strat===k?'border-4 border-fg':''}"></span>${ic(i,18)}<b class="mb-1 mt-3 block text-body-lg">${t}</b><span class="text-caption text-fg-muted">${d}</span></button>`).join('')}</div>
    ${SectionLabel(wz.strat==='split'?'Share of volume':wz.strat==='cost'?'Candidates':'Order · first tried first','mt-6')}
    ${wz.prov.map((k,i)=>`<div class="mb-3 flex min-h-16 items-center gap-3 rounded-lg bg-surface-raised px-4 py-3 shadow-raised"><span class="w-5 text-center font-mono text-micro text-fg-muted">${i+1}</span>${ProviderLogo(k)}<div class="min-w-0"><b class="text-body-lg">${PV[k].n}</b><div class="text-caption text-fg-muted">${PV[k].auth} approved today</div></div><span class="ml-auto flex items-center gap-1">${wz.strat==='split'?`<input type="range" class="mr-1 w-28 accent-fg" min="0" max="100" step="5" value="${wz.share[i]??0}" data-wps="${i}" aria-label="Share for ${PV[k].n}"><span class="mr-2 w-9 text-right font-mono text-micro" data-wpsl="${i}">${wz.share[i]??0}%</span>`:`<span class="mr-2">${StatusBadge(i?'neutral':'positive',wz.strat==='cost'?(i?'Candidate':'Cheapest now'):i?'Cascade':'First')}</span>`}<button type="button" class="${btn('ghost','icon-sm')}" data-wpm="${i}|-1" ${i?'':'disabled'} aria-label="Move up">${ic('up',14)}</button><button type="button" class="${btn('ghost','icon-sm')}" data-wpm="${i}|1" ${i<wz.prov.length-1?'':'disabled'} aria-label="Move down">${ic('down',14)}</button><button type="button" class="${btn('ghost','icon-sm')}" data-wpx="${i}" ${wz.prov.length>1?'':'disabled'} aria-label="Remove ${PV[k].n}">${ic('x',14)}</button></span></div>`).join('')}
    ${wz.strat==='split'&&wz.share.reduce((a,b)=>a+b,0)!==100?`<p class="mb-3 text-caption text-warning-fg" id="wzShareNote">Shares add up to ${wz.share.reduce((a,b)=>a+b,0)}%. Make them 100% to continue.</p>`:'<p class="hidden" id="wzShareNote"></p>'}
    ${wzProvs().some(k=>!wz.prov.includes(k))?`<label class="relative mb-2 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-line-control text-body text-fg-muted hover:text-fg">${ic('plus',14)}Add a provider<select class="absolute inset-0 cursor-pointer opacity-0" data-wpadd aria-label="Add a provider"><option value="" selected>Add a provider</option>${wzProvs().filter(k=>!wz.prov.includes(k)).map(k=>`<option value="${k}">${PV[k].n} · ${PV[k].auth} approved</option>`).join('')}</select></label>`:''}
    ${Checkbox({checked:true,label:'Retry soft declines on the next provider',hint:'Once, with a new idempotency key. Hard declines stop.'})}
    ${Checkbox({checked:true,label:'Skip a provider below 75% approval',hint:'Measured over 15 minutes, once it has 50 payments.'})}
    <div class="${row}">${Button({variant:'ghost',icon:'back','data-wz':2},'Back')}${Button({variant:'primary','data-wz':4,iconRight:'arrow',...(wz.strat==='split'&&wz.share.reduce((a,b)=>a+b,0)!==100?{disabled:true}:{})},'Continue')}</div></section>`;
  else body=`<section class="${PANEL}">${PanelHead('Check and publish')}
    ${Banner({icon:'flask',title:'Replay passed',body:`The last 7 days’ ${fmtN(wzCount())} matching payments, run through the new route. Nothing was charged.`})}
    ${DataList([['Name',esc(wz.name)],['Type',wz.kind==='withdrawal'?'Withdrawals':'Deposits'],['Group',esc(wzGroup()?.name||'—')],['Matches',esc(wzMatch())],[wz.kind==='withdrawal'&&wz.wact==='hold'?'Then':'Route',wz.kind==='withdrawal'&&wz.wact==='hold'?esc(wzActTxt()):chain(wz.prov)+(wz.kind==='withdrawal'?'':wz.strat==='split'?`<div class="mt-1 text-caption text-fg-muted">Split ${wz.share.join(' / ')}</div>`:wz.strat==='cost'?'<div class="mt-1 text-caption text-fg-muted">Cheapest above 85% approval</div>':'')],...(wz.kind==='withdrawal'?[]:[['On failure','Retry once on a soft decline, stop on hard']]),['Approval','Jonas Becker approves before it goes live']],{left:true})}
    ${(g=>g?`${SectionLabel('Where it sits','mt-6')}<select class="${FIELD} mb-3 w-full" data-wzpos aria-label="Position in ${esc(g.name)}"><option value="0" ${wz.pos===0?'selected':''}>Top of ${esc(g.name)} · checked before its other rules</option>${g.rules.map((r,i)=>`<option value="${i+1}" ${wz.pos===i+1?'selected':''}>After “${esc(r.name)}”${i===g.rules.length-1?' · bottom':''}</option>`).join('')}</select>
    <div class="mb-4 rounded-md bg-surface-panel p-2 ring-1 ring-inset ring-line"><div class="px-2 pb-1 pt-1 text-caption text-fg-muted">${esc(g.name)} after approval</div>${(()=>{const l=g.rules.map(r=>({n:r.name}));l.splice(wz.pos,0,{n:wz.name||'New rule',me:1});return l.map((r,i)=>`<div class="flex h-9 items-center gap-3 rounded-sm px-2 text-caption ${r.me?'bg-accent-subtle font-medium text-fg ring-1 ring-inset ring-accent':'text-fg-secondary'}"><span class="w-5 font-mono text-micro text-fg-muted">${i+1}</span><span class="flex-1 truncate">${esc(r.n)}</span>${r.me?StatusBadge('pending','New'):''}</div>`).join('')})()}</div>`:'')(wzGroup())}
    ${Checkbox({checked:true,label:'Turn it on after approval',hint:'First match will be Sat 28 Nov, 00:00 UTC.'})}
    <div class="${row}">${Button({variant:'ghost',icon:'back','data-wz':3},'Back')}${Button({variant:'primary',icon:'check','data-publish':true,...(wz.name.trim()?{}:{disabled:true})},'Send for approval')}</div></section>`;
  const meter=(l,v,w,now)=>`<div class="mb-1 mt-3 flex justify-between text-caption"><span>${l}</span><span class="font-mono text-micro">${v}</span></div><div class="h-1.5 overflow-hidden rounded-xs bg-surface-sunken"><i class="block h-full rounded-xs ${now?'bg-fg-muted':'bg-highlight'}" style="width:${w}%"></i></div>`;
  const right=s===4&&wz.kind==='withdrawal'?`<section class="${PANEL}">${PanelHead('Dry run',{extra:StatusBadge('positive','Passed')})}<p class="mb-3 text-caption text-fg-muted">Last 7 days of payouts, run through the draft</p>${DataList([['Payouts matched',fmtN(wzCount())],[wz.wact==='hold'?'Would wait for approvers':'Would go to '+PV[wz.prov[0]].n,fmtN(wzCount())],['Median payout',wz.conds.some(c=>c.f==='Amount')?'€7,400':'€420'],...(wz.wact==='hold'?[['Approver load','~'+Math.max(1,Math.round(wzCount()/7))+' a day']]:[])])}</section>`:s===4?`<section class="${PANEL}">${PanelHead('Replay',{extra:StatusBadge('positive','Passed')})}<p class="mb-3 text-caption text-fg-muted">${fmtN(wzCount())} payments · last 7 days · dry run</p>
    ${DataList([['Approved today’s way','89.6%'],['Approved with new route','<b class="font-medium">93.8%</b>'],['Extra approvals','+202'],['Extra volume','+€48,900'],['Fee change','+€0.03 / payment']])}
    <div class="mt-4">${meter('Checkout.com first','93.8%',(93.8-80)*5)}${meter('Adyen first (now)','89.6%',(89.6-80)*5,1)}</div></section>`
    :`${sum}<section class="${PANEL}">${PanelHead('Start from a template')}<p class="mb-3 text-caption text-fg-muted">${wz.kind==='withdrawal'?'Common payout rules for brokers.':'Common routes for brokers.'} Each opens here as a draft.</p>${(wz.kind==='withdrawal'?WZ_TW.map(t=>t.name):['Local cards to local acquirer','Cascade on soft declines','70 / 30 cost test','Large withdrawals need two people']).map((t,i)=>Button({size:'sm',cls:'mb-2 w-full justify-between',iconRight:'arrow','data-wt':i},t)).join('')}</section>`;
  return `${PageHeader({crumbs:['<a class="hover:text-fg" href="#routing">Routing</a>','New'],title:'New rule',sub:`Draft · saved 11:0${s+1}`,actions:`${Button({variant:'ghost',href:'#routing'},'Cancel')}${Button({'data-toast':'Draft saved|Find it under Routing → Drafts.'},'Save draft')}`})}
  <div class="mb-4 flex items-center gap-3 text-body">${st(1,'Group')}${ln(s>1)}${st(2,'Match')}${ln(s>2)}${st(3,wz.kind==='withdrawal'?'Action':'Route')}${ln(s>3)}${st(4,'Review')}</div>
  <div class="grid grid-cols-12 gap-4"><div class="col-span-12 xl:col-span-8">${body}</div><div class="col-span-12 grid content-start gap-4 xl:col-span-4">${right}</div></div>`;
}

/* ---------- providers ---------- */
let pvTab='connected';
const COSTS=[['adyen','Visa, Mastercard · EEA','0.60% + €0.10','T+1',0],['adyen','Amex','2.40% + €0.10','T+3',0],['adyen','Apple Pay, Google Pay','0.60% + €0.10','T+1',0],['checkout','Visa, Mastercard · UK','0.55% + €0.12','T+2',0],['nuvei','Visa, Mastercard','0.95% + €0.15','T+2',0],['nuvei','Skrill, Neteller','1.90%','T+1',1],['nuvei','Visa Direct payout','€0.45','Instant',0],['truelayer','UK pay-by-bank','€0.20','Instant',0],['trustly','SEPA Instant, iDEAL','€0.30','T+0',0],['ebanx','Pix','0.80%','T+1',0],['bvnk','USDC, USDT','0.50%','T+0',1],['wise','Bank payouts','€0.38 + FX 0.35%','T+0',0]];
const costs=()=>`${Hint('“Cheapest” routing reads these fees. Turn on <b class="font-medium">Client pays</b> to show the fee in checkout and add it to the amount.','mb-3 mt-0')}<div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Provider</th><th>Method</th><th class="num">Fee</th><th class="num">Settles</th><th class="num">Client pays</th></tr></thead><tbody>${COSTS.map(c=>`<tr><td><span class="flex items-center gap-2">${ProviderLogo(c[0])}${PV[c[0]].n}</span></td><td>${c[1]}</td><td class="num font-mono text-micro">${c[2]}</td><td class="num font-mono text-micro">${c[3]}</td><td class="num">${Switch({checked:c[4],'aria-label':'Client pays fee','data-toast':'Fee allocation saved|Checkout shows the new fee from the next payment.'})}</td></tr>`).join('')}</tbody></table></div><p class="px-3 pt-3 text-caption text-fg-muted">Fees from signed pricing schedules · updated 3 Nov</p>`;
function pgProviders(){
  const con=['adyen','checkout','nuvei','truelayer','trustly','ebanx','bvnk','wise'],av=['paysafe','stripe','worldpay','yapily','dlocal'];
  const ks=pvTab==='connected'?con:pvTab==='attention'?['adyen','checkout']:av;
  const ProviderCard=k=>{const p=PV[k];const off=p.st==='off';return `<div class="flex min-h-48 flex-col gap-3 rounded-lg bg-surface-raised p-5 shadow-raised"><div class="flex items-center gap-3">${ProviderLogo(k,'lg')}<div><b class="block text-body-lg">${p.n}</b><small class="text-caption text-fg-muted">${p.t}</small></div></div><p class="text-caption text-fg-secondary">${p.d}</p>${off?'':`${k==='adyen'?PixelPill(.61,'61%',{tone:'danger',sub:'UK debit · below 75% floor'}):PixelPill(parseFloat(p.auth)/100,p.auth,{sub:'approved today'})}<div class="flex gap-4 text-caption text-fg-muted"><span>Today <b class="font-medium tabular-nums text-fg">${p.vol}</b></span>${BAL&&BAL[k]?`<span>Balance <b class="font-medium tabular-nums text-fg">${eurM(BAL[k].avail)}</b></span>`:''}</div>`}<div class="mt-auto flex items-center justify-between">${off?StatusBadge('pending','Not connected'):k==='adyen'?StatusBadge('warning','UK debit degraded'):p.exp?StatusBadge('warning','Key expires in 3 days'):StatusBadge('positive','Connected')}${off?Button({variant:'primary',size:'sm','data-connect':k},'Connect'):Button({size:'sm'},'Manage')}</div></div>`};
  return `${PageHeader({crumbs:['Providers'],title:'Providers',sub:'8 connected · 2 need attention',actions:`<button type="button" data-cmd class="${SEARCH_FIELD} w-56">${ic('search')}Search providers${Kbd('⌘K')}</button>${Button({variant:'primary',icon:'plus','data-pvtab':'available'},'Add provider')}`})}
  ${Banner({icon:'key',title:'Checkout.com API key expires in 3 days',body:'Rotate it before Saturday or Rule 10 · UK cards loses its fallback.',actions:`${Button({size:'sm','data-toast':'Key rotated|Checkout.com is using the new key. Nothing was interrupted.'},'Rotate key')}<button type="button" class="${btn('ghost','icon-sm')}" aria-label="Dismiss">${ic('x',14)}</button>`})}
  <section class="${PANEL}">${Tabs([['connected','Connected',8],['attention','Needs attention',2],['balances','Balances & settlements'],['costs','Costs and fees',12],['available','Available',av.length]],pvTab,'data-pvtab')}
  ${pvTab==='costs'?(window.feeSummary?feeSummary():'')+costs():pvTab==='balances'?pvBalances():`<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">${ks.map(ProviderCard).join('')}</div>`}</section>`;
}

/* ---------- checkout / methods ---------- */
let mSide='deposit',mSel='card';
const METH=[
['card','card','Card','Visa, Mastercard, Amex',['adyen','checkout'],true,'Instant','No fee','Always'],
['apple','phone','Apple Pay · Google Pay','Shown on supported devices',['adyen'],true,'Instant','No fee','Device supports it'],
['bank','bank','Pay by bank','UK and EU, from the banking app',['truelayer','trustly'],true,'Instant','No fee','Amount ≥ £20'],
['pix','bolt','Pix','Brazil, BRL only',['ebanx'],true,'Instant','No fee','Country is BR'],
['skrill','wallet','Skrill · Neteller','E-wallet balance',['nuvei'],true,'Instant','1.9%','Not a first deposit'],
['usdc','crypto','USDC · USDT','Ethereum, Tron, Solana',['bvnk'],false,'10–30 min','0.5%','KYC verified'],
];
function pgMethods(){
  const meter=(l,v,n,a)=>`<div class="mb-1 mt-3 flex justify-between text-caption"><span>${l}</span><span class="font-mono text-micro">${v}% completed · ${n}</span></div><div class="h-1.5 overflow-hidden rounded-xs bg-surface-sunken"><i class="block h-full rounded-xs ${a?'bg-fg-muted':'bg-highlight'}" style="width:${v}%"></i></div>`;
  return `${PageHeader({crumbs:['Checkout'],title:'Checkout',sub:'What clients see in the Dovizia cashier · 14 methods across 9 countries',actions:`${Button({variant:'ghost'},'Discard')}${Button({variant:'primary',icon:'check','data-toast':'Checkout published|Clients see the new order on their next visit.'},'Publish')}`})}
  ${Tabs([['methods','Methods and order'],['appearance','Appearance']],window.ckTab||'methods','data-cktab')}
  ${window.ckTab==='appearance'?ckAppearance():`<div class="grid grid-cols-12 gap-4">
    <div class="col-span-12 grid content-start gap-4 xl:col-span-7">
      <section class="${PANEL}">${PanelHead('Methods',{count:METH.filter(m=>m[5]).length,actions:Segmented([['deposit','Deposit'],['withdraw','Withdraw']],mSide,'data-mside')})}
        <div class="mb-4 flex flex-wrap gap-2">${SelectButton('United Kingdom','globe')}${SelectButton('GBP','','min-w-24')}</div>
        ${METH.map(m=>`<div class="flex min-h-16 items-center gap-4 border-b border-line py-3 last:border-0"><span class="text-fg-disabled">${ic('grip',15)}</span><span class="grid size-9 shrink-0 place-items-center rounded-md bg-surface-sunken text-fg">${ic(m[1],13)}</span><div class="min-w-0"><b class="block text-body-lg">${m[2]}</b><span class="text-caption text-fg-muted">${m[3]}</span><div class="mt-1">${ConditionChip(['Show when','',m[8]])}</div></div><span class="ml-auto max-sm:hidden">${chain(m[4],{short:true})}</span>${Switch({checked:m[5],'data-meth':m[0],'aria-label':'Show '+m[2]})}</div>`).join('')}
      </section>
      <section class="${PANEL}">${PanelHead('Amounts')}<div class="grid gap-5 sm:grid-cols-2">${[['Minimum deposit','£50'],['Maximum without review','£10,000'],['Quick amounts','250, 1,000, 2,500'],['Recommended','1,000']].map(([l,v],i)=>`<div>${Label(l,'am'+i)}${Input({id:'am'+i,value:v})}</div>`).join('')}</div>
        ${Checkbox({checked:true,label:'Show fees before the client pays',hint:'Required for e-wallets in the EU.',cls:'mt-4'})}</section>
      <section class="${PANEL}">${PanelHead('Order test',{extra:StatusBadge('pending','Running · day 4'),actions:Button({size:'sm','data-toast':'Test stopped|Everyone sees Card first again.'},'Stop test')})}
        <p class="mb-2 text-caption text-fg-muted">Half of UK clients see Pay by bank first. Bank payments cost less and can’t be charged back.</p>
        ${meter('A · Card first (now)',71.4,'2,310 visits',1)}${meter('B · Pay by bank first',73.6,'2,288 visits')}
        ${Hint('B is ahead by 2.2 points. 3 more days for a confident result.')}</section>
    </div>
    <div class="col-span-12 xl:col-span-5"><section class="${PANEL} sticky top-4">${PanelHead('Preview',{extra:'<span class="text-caption text-fg-muted">Client view · UK</span>'})}
      <div class="mx-auto max-w-sm rounded-lg bg-surface-raised p-6 shadow-floating"><h4 class="text-heading">${mSide==='deposit'?'Add funds':'Withdraw'}</h4><div class="text-caption text-fg-muted">Dovizia · account <span class="font-mono text-micro">DV-20418</span></div>
        <div class="mb-3 mt-4 flex h-12 items-center justify-between rounded-md bg-surface-sunken px-4 text-heading font-light tabular-nums">${mSide==='deposit'?'1,000':'750'}<small class="text-body text-fg-muted">GBP</small></div>
        <div class="mb-3 grid grid-cols-3 gap-2">${['250','1,000','2,500'].map(a=>`<button type="button" aria-pressed="${a==='1,000'}" class="h-10 rounded-md bg-surface-muted text-body ring-1 ring-inset ring-line aria-pressed:bg-surface-raised aria-pressed:ring-fg">£${a}</button>`).join('')}</div>
        ${SectionLabel('Pay with')}
        ${METH.filter(m=>m[5]&&(mSide==='deposit'||['card','bank','skrill'].includes(m[0]))).map(m=>`<div role="radio" tabindex="0" aria-checked="${mSel===m[0]}" data-msel="${m[0]}" class="mb-2 flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-body ring-1 ring-inset ring-line aria-checked:ring-2 aria-checked:ring-fg">${ic(m[1],16)}<div>${m[2]}<small class="block text-caption text-fg-muted">${m[6]}</small></div><span class="ml-auto font-mono text-micro text-fg-muted">${m[7]}</span></div>`).join('')}
        ${Button({variant:'primary',size:'lg',cls:'mt-2 h-11'},mSide==='deposit'?'Deposit £1,000':'Withdraw £750')}
        <div class="mt-3 flex items-center justify-center gap-1 text-caption text-fg-muted">${ic('lock',11)}Payments processed by regulated partners</div></div>
    </section></div>
  </div>`}`;
}

/* ---------- the UK cards incident: one banner, read by Overview and the rule page ---------- */
window.uksBanner=(cls='mb-3')=>{
  const S=UKS.s,you=UKS.by==='you';
  if(S==='dip')return Callout({cls,icon:'alert',body:`<b class="font-medium">Adyen below floor</b> · Adyen is approving 61% of UK Visa debit since 09:40. The cascade is covering it: 188 of 212 recovered on Checkout.com.`,actions:`${Button({variant:'primary',size:'sm',icon:'route','data-shift':true},'Make Checkout.com primary · 1 h')}${Button({variant:'ghost',size:'sm',href:'#pay-'+HERO1.slice(4),iconRight:'arrow'},'Trace')}`});
  if(S==='waiting')return Callout({cls,icon:'hourglass',body:you?`You asked to make Checkout.com primary for 1 h · waiting for Jonas Becker to approve.`:`<b class="font-medium">Jonas Becker</b> asked to make Checkout.com primary for 1 h · waiting for approval.`,actions:Button({variant:you?'secondary':'primary',size:'sm','data-apgo':UKS.req},you?'View request':'Review')});
  if(S==='live')return Callout({cls,icon:'route',body:`<b class="font-medium">Checkout.com is primary until ${UKS.until}</b> · ${UKS.left||58} min left. UK cards try Checkout.com first, then Adyen.`,actions:`${Button({size:'sm','data-uks-end':true},'End now')}${Button({variant:'ghost',size:'sm','data-uks-ext':true},'Extend 1 h')}`});
  return '';
};
document.addEventListener('click',e=>{
  const g=e.target.closest('[data-apgo]');if(g){e.preventDefault();e.stopPropagation();apSel=g.dataset.apgo;location.hash='#approvals';if(location.hash==='#approvals')rerender();return}
  if(e.target.closest('[data-uks-end]')){uksSet('dip',{by:'',req:''});pushNote(['routing','route','warning','UK cards is back on Adyen first','Adyen is still at 61%, so the cascade is covering it again. The incident stays open.','11:02',1,'#rule-uk-cards','Open rule']);toast('UK cards is back on Adyen first','Adyen is still at 61%. The incident stays open.');return}
  if(e.target.closest('[data-uks-ext]')){uksSet('live',{until:'13:02',left:118});toast('Extended to 13:02','Checkout.com stays primary for UK cards for one more hour.');return}
},true);

/* ---------- approvals ---------- */
let apSel='WD-214';
function pgApprovals(){
  const mine=MINE(),oth=OTHERS();const a=APPR.find(x=>x.id===apSel)||mine[0]||oth[0];const ro=!!(a&&a.wait);const fresh=window._apFresh;window._apFresh=null;
  return `${PageHeader({crumbs:['Approvals'],title:'Approvals',sub:`${mine.length} waiting on you${oth.length?` · ${oth.length} waiting on others`:''} · ${DEC_N} decided today`,actions:Button({icon:'shield','data-arules':''},'Approval rules')})}
  <!-- One panel: the list on the left, a white reading pane on the right. The selected tile joins the pane like a tab. -->
  <div class="grid rounded-lg bg-surface-panel ring-1 ring-inset ring-line xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
    <div class="p-6 xl:pr-0">
      <div class="xl:mr-3">${PanelHead('Waiting on you',{count:mine.length})}</div>${mine.length?mine.map((x,i)=>AppCard(x,i,x.id===a.id)).join(''):`<p class="rounded-lg p-4 text-caption text-fg-muted ring-1 ring-inset ring-line xl:mr-3">Nothing waiting on you.</p>`}
      ${oth.length?`<div class="mt-6 xl:mr-3">${PanelHead('Waiting on others',{count:oth.length})}</div>${oth.map((x,i)=>AppCard(x,i,x.id===a.id)).join('')}`:''}
      <div class="mt-6 border-t border-line pt-6 xl:mr-3"><div class="pr-4">${PanelHead('Decided today',{count:DEC_N})}${Timeline(DECIDED.slice(0,4).map((d,i)=>{const h=TimelineItem(d);return i===0&&fresh?h.replace('<li class="','<li class="tl-new '):h}))}${DEC_N>4?MoreRow(`${DEC_N-4} more decided today`,'#approvals'):''}</div></div>
    </div>
    ${!a?`<section class="ap-pane m-3 grid place-items-center rounded-lg bg-surface-raised p-6 text-center ring-1 ring-inset ring-line xl:ml-0"><div><span class="mx-auto mb-3 grid size-10 place-items-center rounded-full bg-highlight-subtle text-highlight-fg">${ic('check',18,2)}</span><b class="block text-body-lg">All clear</b><span class="text-caption text-fg-muted">Nothing is waiting on you.</span></div></section>`:`<section class="ap-pane ${fresh?'ap-enter ':''}m-3 flex flex-col rounded-lg bg-surface-raised p-6 ring-1 ring-inset ring-line xl:ml-0" aria-label="${esc(a.id)} details">
      <div class="flex flex-wrap items-center gap-2">${IdChip(a.id)}${ro?StatusBadge('pending','Waiting on others'):StatusBadge('attention','Waiting on you')}<span class="text-caption text-fg-muted">asked ${a.ago} ago</span>${ro?'':`<div class="ml-auto flex gap-2">${Button({size:'sm','data-decline':a.id},'Decline')}${Button({variant:'primary',size:'sm',icon:'check','data-approve':a.id},'Approve')}</div>`}</div>
      <h2 class="mb-1 mt-4 text-heading">${esc(a.ttl)}</h2><p class="text-body text-fg-muted">${esc(a.why)}. <button type="button" class="lnk font-normal" data-arwhy="${a.id}">Why is this here?</button></p>
      <div class="relative my-6 flex gap-3 rounded-lg bg-accent-subtle py-4 pl-5 pr-4 text-body ring-1 ring-inset ring-accent/25 before:absolute before:inset-y-4 before:left-0 before:w-0.5 before:rounded-xs before:bg-accent"><span class="text-accent-fg">${ic('users',16)}</span><div class="min-w-0 flex-1"><b class="block font-medium text-accent-fg">${ro?esc(a.wait)+' · read-only for you':a.k==='rule'?'One admin must approve':a.k==='tr'?'One Finance admin must approve':a.prog?'Two people must approve':'One person must approve'}</b><span class="text-fg-secondary">${ro?esc(a.roWhy||a.first+' You aren’t one, so you can follow it here but not decide it.'):esc(a.first)}</span>
        ${a.prog?`<div class="mt-3 flex items-center gap-2 text-caption">${[0,1].map(i=>{const done=i<a.prog[0],you=i===a.prog[0];return `<span class="inline-flex h-7 items-center gap-1.5 rounded-full bg-surface-raised pl-1 pr-2.5 ring-1 ring-inset ${you?'ring-accent/40':'ring-line'}">${done?`<i class="grid size-5 place-items-center rounded-full bg-highlight text-white">${ic('check',12,2.4,12)}</i>`:`<i class="size-5 rounded-full border-2 border-dashed ${you?'border-accent':'border-line-strong'}"></i>`}${done?'Jonas Becker · 10:48':you?'You':'Second approver'}</span>`}).join('<i class="h-px w-4 bg-line-strong"></i>')}</div>`:''}</div></div>
      ${SectionLabel('What happens')}
      ${DataList([[a.k==='rule'?'Change':'Amount',esc(a.amt)],[a.k==='rule'||a.k==='tr'?'Asked by':'Client',esc(a.who)],[a.k==='rule'?'Rule':'Destination',esc(a.to)],['Sent via',Route([{provider:a.via}])],['Audit ID',mono(`${a.k==='rule'?'rule.update':a.k==='tr'?'balance.transfer':'payout.release'} / 7f3c-${a.id.slice(3)}`)]],{left:true})}
      ${SectionLabel('Activity','mt-6')}
      ${Timeline([TimelineItem({status:'neutral',title:`Requested by ${a.k==='rule'?'Jonas Becker':esc(a.who.split(' ·')[0])}`,subtitle:a.k==='rule'?'From the Overview alert':a.k==='tr'?'From Balances · pay-in → payout':'From the Dovizia client app',time:`10:${a.k==='rule'?'58':'50'}`}),
        a.id==='WD-214'?TimelineItem({title:'Approved by Jonas Becker',subtitle:'Payments ops · checked source of funds',time:'10:48'}):'',
        TimelineItem({status:'waiting',title:ro?esc(a.wait):'Waiting on you',subtitle:expLine(a),time:'now'})])}
    </section>`}
  </div>`;
}

/* ---------- settings ---------- */
let sTab='general';
function pgSettingsV3(){
  const SRow=(t,p,body)=>`<section class="mb-4 grid gap-8 rounded-lg bg-surface-raised p-6 shadow-raised lg:grid-cols-[15rem_minmax(0,1fr)]"><div><h3 class="mb-1 text-body-lg">${t}</h3><p class="text-caption text-fg-muted">${p}</p></div><div>${body}</div></section>`;
  const F=(l,el,h='')=>`<div>${Label(l)}${el}${h?Hint(h):''}</div>`;
  const S=(v,icon)=>SelectButton(v,icon,'w-full');
  let b;
  if(sTab==='general')b=SRow('Workspace','Name, settlement currency and time zone. Cut-offs and digests run in this time zone.',`<div class="grid gap-5 sm:grid-cols-2">${F('Workspace name',Input({value:'Dovizia'}))}${F('Environment',S('Live'))}${F('Settlement currency',S('EUR'))}${F('Time zone',S('UTC+00:00 · London','clock'))}</div>`)
    +SRow('Appearance','Follows your system unless you pick one. Stored on this device.',Segmented([['system','System'],['light','Light'],['dark','Dark']],getTheme(),'data-set-theme'))
    +SRow('Routing defaults','What Switchyard does when a provider struggles. Each rule can override these.',`${Checkbox({checked:true,label:'Retry soft declines on the next provider',hint:'Once, with a fresh idempotency key.'})}${Checkbox({checked:true,disabled:true,label:'Never retry hard declines',hint:'Stolen, lost, pickup and fraud codes stop the cascade. Locked on.'})}${Checkbox({label:'Retry insufficient funds after 24 hours',hint:'For saved cards only.'})}
      <div class="mt-4 grid gap-4 sm:grid-cols-2">${F('Health window',S('15 minutes'),'Needs 50 payments before it steers routing.')}${F('Skip a provider below',S('75% approved'))}${F('Circuit breaker',S('25% errors over 5 min'))}${F('Cool-down',S('10 minutes'))}</div>`)
    +SRow('Approvals','When money out needs a person.',`<div class="grid gap-5 sm:grid-cols-2">${F('Two approvers above',Input({value:'€5,000'}))}${F('Refunds need a person above',Input({value:'£1,000'}))}</div>${Checkbox({checked:true,label:'New payout accounts always need two approvers',hint:'For 30 days after the account is added.',cls:'mt-4'})}`);
  else if(sTab==='notifications'){const ev=[['Routing'],['A provider drops below the floor',1,1,1],['A circuit breaker trips',1,1,1],['A rule changes',1,0,0],['Approvals'],['A withdrawal is waiting on you',1,1,1],['Someone declines your request',1,1,0],['Providers'],['An API key expires in 7 days',1,1,0],['Settlement report is late',1,0,0]];
    b=SRow('Events','Pick where each event reaches you. Approvals and outages go everywhere by default.',`<div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Event</th><th class="text-center!">In app</th><th class="text-center!">Email</th><th class="text-center!">Slack</th></tr></thead><tbody>${ev.map(e=>e.length===1?`<tr><td colspan="4" class="pt-4 text-caption font-medium text-fg-muted">${e[0]}</td></tr>`:`<tr><td>${e[0]}</td>${[1,2,3].map(i=>`<td class="text-center"><input type="checkbox" class="checkbox mx-auto" ${e[i]?'checked':''} aria-label="${e[0]}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>`)
    +SRow('Quiet hours','Hold routine alerts overnight. Outages and withdrawals waiting on you still come through.',`<div class="grid gap-5 sm:grid-cols-2">${F('From',Input({value:'22:00'}))}${F('To',Input({value:'07:00'}))}</div>`)}
  else b=`<section class="${PANEL}">${PanelHead('Members',{count:6,actions:Button({variant:'primary',size:'sm',icon:'plus'},'Invite')})}<div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Person</th><th>Role</th><th class="max-sm:hidden">Approves</th><th class="num">Two-step</th></tr></thead><tbody>${[['Mara Lind','Payments ops lead','Owner','Money out, rules',1],['Jonas Becker','Payments ops','Admin','Money out, rules',1],['Priya Natarajan','Finance','Admin','Money out',1],['Daniel Kowalski','Risk','Editor','—',1],['Sofia Moreau','Support lead','Viewer','Refunds under £1,000',0],['Ben Carter','Engineering','Developer','—',1]].map(m=>`<tr><td><span class="block font-medium">${m[0]}</span><span class="text-caption text-fg-muted">${m[1]}</span></td><td>${m[2]}</td><td class="max-sm:hidden">${m[3]}</td><td class="num">${m[4]?StatusBadge('positive','On'):StatusBadge('danger','Off')}</td></tr>`).join('')}</tbody></table></div></section>`;
  return `${PageHeader({crumbs:['Settings'],title:'Settings',sub:'Workspace, routing defaults and notifications',actions:`${Button({variant:'ghost'},'Discard')}${Button({variant:'primary',icon:'check','data-toast':'Settings saved|New defaults apply to the next payment.'},'Save changes')}`})}${Tabs([['general','General'],['notifications','Notifications'],['members','Members',6]],sTab,'data-stab')}${b}`;
}

function pg404(h){
  return `${PageHeader({crumbs:['Not found'],title:'Page not found',sub:'The address may be old, or the item was deleted.'})}
  <section class="${PANEL}">${EmptyState({icon:'',title:'Nothing routes here',body:'This page may have been renamed or deleted. Check the address, or search for it by name.',
    extra:`<div class="text-display text-fg-muted">404</div><div class="mb-4 mt-1 font-mono text-micro text-fg-muted">/${esc(h)}</div>`,
    actions:`${Button({variant:'primary',href:'#overview',icon:'back'},'Go to Overview')}${Button({icon:'search','data-cmd':true},`Search <kbd class="font-mono text-micro text-fg-muted">⌘K</kbd>`)}`})}
    <div class="-mt-12 flex flex-wrap items-center justify-center gap-2 pb-8 text-caption text-fg-muted">Or jump to ${A('#payments','Payments')}${A('#routing','Routing')}${A('#approvals','Approvals')}</div></section>`;
}

/* ---------- auth ---------- */
function pgAuth(k){
  const top=`<div class="flex items-center gap-3 font-medium"><span class="grid size-8 place-items-center rounded-sm bg-surface-inverse text-fg-inverse">${logo(16)}</span>Switchyard<span class="ml-auto flex gap-4 text-caption font-normal text-fg-muted">Need help? <a class="text-fg" href="#signin">Contact support</a></span></div>`;
  const bt=`<div class="flex justify-center gap-6 pt-6 text-caption text-fg-muted"><span>Privacy</span><span>Terms</span><span>Status: all systems normal</span></div>`;
  const box=k==='verify'?`<div class="m-auto w-full max-w-sm rounded-lg bg-surface-raised p-8 shadow-floating"><h1 class="mb-2 text-title">Check it’s you</h1><p class="mb-6 text-body text-fg-muted">Enter the 6-digit code from your authenticator app for mara@dovizia.markets.</p>
    <div class="mb-4 mt-2 grid grid-cols-6 gap-2">${[4,8,1,'','',''].map((v,i)=>`<input inputmode="numeric" maxlength="1" value="${v}" aria-label="Digit ${i+1}" class="${FIELD_BASE} h-12 text-center text-heading">`).join('')}</div>
    ${Button({variant:'primary',size:'lg','data-go':'#overview'},'Verify')}<div class="mt-4 flex items-center justify-between text-caption"><a href="#signin" class="font-medium">Use a backup code</a><span class="text-fg-muted">New code in 0:24</span></div></div>`
  :`<div class="m-auto w-full max-w-sm rounded-lg bg-surface-raised p-8 shadow-floating"><h1 class="mb-2 text-title">Sign in</h1><p class="mb-6 text-body text-fg-muted">Use your work email. You stay signed in on this device for 12 hours.</p>
    <div class="mb-4">${Label('Work email','em')}${Input({id:'em',value:'mara@dovizia.markets'})}</div>
    <div class="mb-4">${Label('Password','pw')}${Input({id:'pw',type:'password',placeholder:'At least 12 characters'})}</div>
    <div class="mb-4 flex items-center justify-between text-caption">${Checkbox({checked:true,label:'Keep me signed in',cls:'my-0'})}<a href="#signin" class="text-fg-muted">Forgot password?</a></div>
    ${Button({variant:'primary',size:'lg','data-go':'#verify'},'Sign in')}<div class="my-3 text-center text-caption text-fg-muted">or</div>${Button({size:'lg',icon:'key','data-go':'#verify'},'Continue with SSO')}
    <p class="mt-4 text-caption text-fg-muted">New to Switchyard? Ask your workspace admin for an invite.</p></div>`;
  app.innerHTML=`<div class="flex min-h-dvh flex-col bg-surface-frame px-6 py-4">${top}${box}${bt}</div>`;
}

/* ---------- state setters ---------- */
window.pvTabSet=v=>{pvTab=v;rerender()};
window.sTabSet=v=>{sTab=v;rerender()};
/* Switching tiles without a re-render: the old tile steps back, the new one reaches into the pane, the pane cross-fades. */
const AP_INACT=['xl:mr-3','ring-1','ring-inset','ring-line','hover:bg-surface-muted','cursor-pointer'];
window.apSet=v=>{
  if(location.hash!=='#approvals'){apSel=v;location.hash='#approvals';return}
  const old=document.querySelector('.ap-sel'),nu=document.querySelector(`[data-ap="${v}"]`),pane=document.querySelector('.ap-pane');
  if(location.hash!=='#approvals'||!old||!nu||!pane||matchMedia('(prefers-reduced-motion: reduce)').matches){apSel=v;rerender();return}
  if(nu===old)return;
  apSel=v;const tmp=document.createElement('div');tmp.innerHTML=pgApprovals();const np=tmp.querySelector('.ap-pane');
  old.classList.remove('ap-sel','ap-sel-in');old.classList.add(...AP_INACT);old.setAttribute('aria-current','false');old.querySelectorAll('.ap-fil').forEach(x=>x.remove());
  nu.classList.remove(...AP_INACT);nu.classList.add('ap-sel','ap-sel-in');nu.setAttribute('aria-current','true');
  nu.querySelector('h4').insertAdjacentHTML('beforebegin','<i class="ap-fil ap-fil-t" aria-hidden="true"></i><i class="ap-fil ap-fil-b" aria-hidden="true"></i>');
  clearTimeout(window._apT);pane.classList.remove('ap-in');pane.classList.add('ap-out');
  window._apT=setTimeout(()=>{pane.innerHTML=np.innerHTML;pane.setAttribute('aria-label',np.getAttribute('aria-label'));pane.classList.remove('ap-out');pane.offsetWidth;pane.classList.add('ap-in');
    window._apT=setTimeout(()=>pane.classList.remove('ap-in'),700)},150);
};
window.mSet=o=>{if(o.side)mSide=o.side;if(o.sel)mSel=o.sel;if(o.tog){const m=METH.find(x=>x[0]===o.tog);m[5]=o.on;if(!o.on&&mSel===o.tog)mSel=(METH.find(x=>x[5])||[])[0]}rerender()};
window.wzSet=o=>{if(o.step){const n=document.getElementById('rn');if(n)wz.name=n.value;wz.step=o.step}if(o.strat){wz.strat=o.strat;if(o.strat==='split'&&wz.share.length!==wz.prov.length)wzShares()}rerender()};
/* guided rule: every control edits wz, then re-renders */
const wzOn=()=>location.hash==='#rule-new';
window.wzPublish=()=>{const nm=wz.name.trim()||'New rule';
  modal(`Send “${esc(nm)}” for approval?`,`Jonas Becker approves rule changes in Live. Once he does, it goes ${esc(wzPosTxt().replace(/^Top of/,'to the top of').replace(/^Bottom of/,'to the bottom of'))} and starts routing.`,'Send for approval',()=>{
    const pre=wz.conds.filter(c=>c.v.length).map(c=>[c.f,c.v.length>1?(c.op==='is'?'is in':'is not in'):c.op,WFK()[c.f].input?(WFK()[c.f].unit?c.v[0]+' '+WFK()[c.f].unit:'€'+fmtN(parseFloat(String(c.v[0]).replace(/[^0-9.]/g,''))||0)):c.v.join(', ')]);
    const S=wz.strat==='split'?'Split':wz.strat==='cost'?'Cheapest':'Priority';
    const gid=wz.group==='__new'?rtAddGroup(wz.kind,wz.newName.trim()):wz.group;
    if(wz.kind==='withdrawal'&&wz.wact==='hold'){rtInsert(gid,wz.pos,{id:'new-'+Date.now().toString(36),name:nm,c:pre,a:{t:'hold',label:wz.hold.n===2?'Two approvers':'One approver'},v:'—',off:1,pend:1},'withdrawal')}else
    rtInsert(gid,wz.pos,{id:'new-'+Date.now().toString(36),name:nm,c:pre,a:{t:'route',s:S,r:wz.prov.map((k,i)=>[k,null,wz.strat==='split'?wz.share[i]:undefined])},v:'—',off:1,pend:1},wz.kind);
    location.hash='#routing';setTimeout(()=>toast('Sent for approval',`“${nm}” is on the board, off until Jonas approves.`,false),80)},
    `${Checkbox({checked:true,label:'Notify me when it goes live',cls:'mt-4'})}${Checkbox({label:'Run a live test with €1 first'})}`)};
document.addEventListener('change',e=>{if(!wzOn())return;const t=e.target,d=t.dataset;
  if(d.wzpos!==undefined){wz.pos=+t.value;rerender();return}
  if(d.wh){wz.hold[d.wh]=d.wh==='n'?+t.value:t.value;rerender();return}
  if(d.wcf!==undefined){const c=wz.conds[+d.wcf];c.f=t.value;c.op=WFK()[c.f].ops[0];c.v=[];rerender();return}
  if(d.wco!==undefined){wz.conds[+d.wco].op=t.value;rerender();return}
  if(d.wcadd!==undefined&&t.value){wz.conds[+d.wcadd].v.push(t.value);rerender();return}
  if(d.wcin!==undefined){wz.conds[+d.wcin].v=[t.value.trim()];rerender();return}
  if(d.wpadd!==undefined&&t.value){wz.prov.push(t.value);wzShares();rerender();return}});
document.addEventListener('input',e=>{if(!wzOn())return;const t=e.target,d=t.dataset;
  if(t.id==='wzgn'){wz.newName=t.value;const go=document.querySelector('[data-wz="2"]');if(go)go.disabled=!t.value.trim();return}
  if(t.id==='rn'){wz.name=t.value;const s=document.getElementById('wzSum');if(s)s.outerHTML=wzSum();return}
  if(d.wps!==undefined){const i=+d.wps,v=+t.value;wz.share[i]=v;if(wz.prov.length===2)wz.share[1-i]=100-v;
    document.querySelectorAll('[data-wps]').forEach(r=>{r.value=wz.share[+r.dataset.wps]});document.querySelectorAll('[data-wpsl]').forEach(l=>{l.textContent=wz.share[+l.dataset.wpsl]+'%'});
    const tot=wz.share.reduce((a,b)=>a+b,0),note=document.getElementById('wzShareNote'),go=document.querySelector('[data-wz="4"]');
    if(note){note.className=tot===100?'hidden':'mb-3 text-caption text-warning-fg';note.textContent=`Shares add up to ${tot}%. Make them 100% to continue.`}if(go)go.disabled=tot!==100}});
document.addEventListener('click',e=>{if(!wzOn())return;const t=e.target.closest('[data-wcx],[data-wcdel],[data-wcnew],[data-wpm],[data-wpx],[data-wt],[data-wzg],[data-wzk],[data-wact]');if(!t)return;const d=t.dataset;
  if(d.wzk){if(d.wzk!==wz.kind){wzKind(d.wzk);rerender()}return}
  if(d.wact){wz.wact=d.wact;rerender();return}
  if(d.wzg){if(d.wzg==='__new'&&wz.group!=='__new'){wz.group='__new';rerender();setTimeout(()=>document.getElementById('wzgn')?.focus(),30);return}wz.group=d.wzg;wz.pos=0;const f=GRP[wz.group]?.f;wz.conds=wz.conds.filter(c=>c.f!==f);rerender();return}
  if(d.wcx){const [i,v]=d.wcx.split('|');const c=wz.conds[+i];c.v=c.v.filter(x=>x!==v);rerender();return}
  if(d.wcdel!==undefined){wz.conds.splice(+d.wcdel,1);rerender();return}
  if(d.wcnew!==undefined){const f=Object.keys(WFK()).find(k=>k!==GRP[wz.group]?.f&&!wz.conds.some(c=>c.f===k));if(!f)return;wz.conds.push({f,op:WFK()[f].ops[0],v:[]});rerender();setTimeout(()=>document.querySelector(`[data-wcadd="${wz.conds.length-1}"],[data-wcin="${wz.conds.length-1}"]`)?.focus(),30);return}
  if(d.wpm){const [i,dir]=d.wpm.split('|').map(Number);const j=i+dir;[wz.prov[i],wz.prov[j]]=[wz.prov[j],wz.prov[i]];[wz.share[i],wz.share[j]]=[wz.share[j],wz.share[i]];rerender();return}
  if(d.wpx!==undefined){wz.prov.splice(+d.wpx,1);wz.share.splice(+d.wpx,1);if(wz.strat==='split')wzShares();rerender();return}
  if(d.wt!==undefined){const i=+d.wt;if(wz.kind==='withdrawal'){const T=WZ_TW[i];Object.assign(wz,{step:2,group:T.group,pos:0,name:T.name,conds:T.conds.map(c=>({...c,v:[...c.v]})),wact:T.wact});if(T.hold)wz.hold={...T.hold};if(T.prov)wz.prov=[...T.prov];rerender();toast('Template applied',`“${T.name}” is a draft. Change anything before you continue.`,false);return}if(i===3){location.hash='#settings-approvals';toast('Approval rules live in Settings','Two-person approval for large withdrawals is set up there.',false);return}
    const T=WZ_T[i];Object.assign(wz,{step:2,group:T.group,pos:0,name:T.name,conds:T.conds.map(c=>({...c,v:[...c.v]})),strat:T.strat,prov:[...T.prov]});if(T.share)wz.share=[...T.share];else wzShares();rerender();toast('Template applied',`“${T.name}” is a draft. Change anything before you continue.`,false)}});

/* ---------- router ---------- */
const loaded=new Set();
function route(){
  if(window._ro){window._ro.disconnect();window._ro=null}
  let h=(location.hash||'#overview').slice(1)||'overview';
  if(h==='signin'||h==='verify'){pgAuth(h);return}
  if(!document.querySelector('#main'))shell();
  let html,state;
  if(h==='overview')html=pgOverview();
  else if(h.startsWith('payments')){const sub=h.split('-')[1];const M={recovered:'cas',failed:'fail',pending:'pend',refunded:'ref'};if(M[sub]){tv('pay').f.st=new Set([M[sub]]);tv('pay').view=null}else if(sub==='all')delete tv('pay').f.st;
    if(sub==='error')state='error';else if(sub==='loading')state='loading';else if(!loaded.has('p')){state='loading';loaded.add('p');setTimeout(()=>{if(location.hash.startsWith('#payments'))route()},700)}
    html=pgPayments(state)}
  else if(h.startsWith('pay-'))html=pgPayment(h.slice(4));
  else if(h==='routing')html=window.pgBuilder();
  else if(h==='rule-new')html=pgNew();
  else if(h.startsWith('rule-'))html=pgRule(h.slice(5));
  else if(h==='providers')html=pgProviders();
  else if(h==='methods')html=pgMethods();
  else if(h==='approvals')html=pgApprovals();
  else if(h==='settings')html=window.pgSettings();
  else if(h==='invoices'){html=pgInvoices()}
  else if(h.startsWith('invoice-'))html=pgInvoices(h.slice(8));
  else if(h==='inbox')html=pgInbox();
  else if(h.startsWith('settings-'))html=window.pgSettings(h.slice(9));
  $('#main').innerHTML=html||pg404(h);
  pageEnter(h);
  window.renderBanner&&renderBanner();
  const n=navOf(h);
  document.querySelectorAll('[data-nav]').forEach(a=>a.dataset.nav===n?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  if(h==='overview'){drawOverview();window.afterWidgets&&afterWidgets();window.initLiveFeed&&initLiveFeed();window.initFx&&initFx();window.initOvCount&&initOvCount(window._pgFresh==='overview');window._pgFresh=null}
  if(h==='routing')window.initBuilder();
}
window.addEventListener('hashchange',()=>{route();window.scrollTo(0,0)});
/* Page entrance: on a real page change (not a re-render or a filter in the hash), the header and each panel rise in turn. */
function pageEnter(h){const key=h.replace(/-.*/,'');if(key===window._pgKey)return;window._pgKey=key;window._pgFresh=key;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const m=$('#main'),els=[];
  [...m.children].forEach(c=>{const kids=[...c.children];if(/\bgrid\b/.test(c.className)&&kids.length>1&&kids.length<=12)kids.forEach(k=>els.push(k));else els.push(c)});
  els.slice(0,14).forEach((el,i)=>{el.style.setProperty('--rise-d',Math.min(i,8)*55+'ms');el.classList.add('rise');
    el.addEventListener('animationend',function f(e){if(e.target!==el)return;el.classList.remove('rise');el.style.removeProperty('--rise-d');el.removeEventListener('animationend',f)})});
}
window.rerender=()=>{const y=scrollY;route();scrollTo(0,y)};
window.route=route;
}

/* Deciding: the tile shows the verdict, folds away, and lands at the top of "Decided today". The next request opens. */
window.decideAppr=(id,v,why)=>{
  const i=APPR.findIndex(x=>x.id===id);if(i<0)return;const a=APPR[i];
  const partial=v==='ok'&&a.prog&&a.prog[0]+1<a.prog[1];
  const sub=v!=='ok'?`Declined by you${why?' · '+why:''}`:a.k==='rule'?'You · live until 12:02':partial?'You · first of two, waiting on a second approver':a.prog?`You · second approval, released to ${PV[a.via].n}`:`You · sent via ${PV[a.via].n}`;
  const commit=()=>{APPR.splice(i,1);DECIDED.unshift({status:v!=='ok'?'failed':partial?'waiting':'done',title:esc(a.ttl),subtitle:sub,time:'11:02'});DEC_N++;
    const m=MINE();apSel=(m[Math.min(i,m.length-1)]||{}).id;window._apFresh=1;if(a.id==='RL-07'){Object.assign(UKS,v==='ok'?{s:'live',until:'12:02',left:58}:{s:'dip'})}rerender();
    document.querySelectorAll('a[data-nav=approvals] .sb-b').forEach(b=>{b.textContent=MINE().length;b.hidden=!MINE().length});
    toast(v!=='ok'?'Declined':partial?'Approved · 1 of 2':a.k==='rule'?'Rule change approved':'Approved',v!=='ok'?'The requester has been told.':partial?'It needs one more approver before it goes out.':a.k==='rule'?'Checkout.com is primary for UK cards until 12:02.':`${a.amt} is on its way via ${PV[a.via].n}.`,v==='ok')};
  const tile=location.hash==='#approvals'&&document.querySelector(`[data-ap="${id}"]`);
  if(!tile||matchMedia('(prefers-reduced-motion: reduce)').matches){commit();return}
  tile.classList.add(v==='ok'?'ap-ok':'ap-no');
  tile.insertAdjacentHTML('beforeend',`<span class="ap-stamp">${ic(v==='ok'?'check':'x',14,2.2,14)}${v==='ok'?(partial?'1 of 2 approved':'Approved'):'Declined'}</span>`);
  document.querySelector('.ap-pane')?.classList.add('ap-leaving');
  setTimeout(()=>{tile.style.height=tile.offsetHeight+'px';tile.offsetHeight;tile.classList.add('ap-collapse')},650);
  setTimeout(commit,1150);
};

/* ---------- Approval rules drawer ----------
   Read-only view of the policy behind the queue. Opened from "Approval rules" (all rules)
   or from "Why is this here?" (the rules that caught one request, on top and highlighted). Editing lives in Settings. */
window.APRULES=[
 {id:'wd-high',icon:'wallet',trig:['Amount over','€5,000'],act:'Tell the client',t:'Withdrawals over €5,000',when:'A withdrawal or payout above €5,000, any method',who:'Payments ops or Admin',n:2,exp:'24 h, then the client is told',esc:'After 4 h, to Head of payments',today:7},
 {id:'new-dest',icon:'pay',trig:['Account added in the last','30 days'],act:'Tell the client',t:'Payouts to a new account',when:'The destination was added in the last 30 days',who:'Payments ops',n:2,exp:'24 h, then the client is told',esc:'After 4 h, to Head of payments',today:3},
 {id:'refund',icon:'retry',trig:['Amount over','£1,000'],act:'Tell the requester',t:'Refunds over £1,000',when:'A refund above £1,000, or above the original payment',who:'Support lead or Payments ops',n:1,exp:'24 h, then the requester is told',esc:'None',today:2},
 {id:'rule-live',icon:'route',trig:['Applies to','Live only'],act:'Drop the change',t:'Routing rule changes in Live',when:'Any change to a live rule, order or schedule',who:'Admin',n:1,exp:'24 h, then the draft goes back to its author · Temporary changes: 15 min',esc:'None',today:2},
 {id:'transfer',icon:'wallet',trig:['Amount over','€0 · every transfer'],act:'Tell the requester',t:'Transfers between balances',when:'Moving money between provider balances',who:'Finance admin',n:1,exp:'24 h, then the requester is told',esc:'After 2 h, to the CFO',today:1},
];
const AR_MATCH={'WD-214':['new-dest','wd-high'],'WD-213':['wd-high'],'RL-07':['rule-live'],'TR-031':['transfer'],'RF-089':['refund']};
const arRule=(r,hit)=>`<article class="${cx('relative rounded-lg p-4 ring-1 ring-inset',hit?'bg-accent-subtle ring-accent/30 before:absolute before:inset-y-4 before:left-0 before:w-0.5 before:rounded-xs before:bg-accent':'bg-surface-raised ring-line')}">
  <div class="flex items-start gap-3"><span class="grid size-8 shrink-0 place-items-center rounded-md ${hit?'bg-surface-raised text-accent-fg':'bg-surface-sunken text-fg-secondary'}">${ic(r.icon,16)}</span>
    <div class="min-w-0 flex-1"><b class="block text-body font-medium">${r.t}</b><span class="text-caption text-fg-muted">${r.when}</span></div>
    ${hit?StatusBadge('attention',`Caught ${hit}`):`<span class="whitespace-nowrap text-caption text-fg-muted">${r.today} today</span>`}</div>
  <dl class="mt-3 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 border-t ${hit?'border-accent/20':'border-line'} pt-3 text-caption">
    <dt class="text-fg-muted">Who approves</dt><dd>${r.who}</dd>
    <dt class="text-fg-muted">How many</dt><dd>${r.n===2?'2 different people':'1 person'}</dd>
    <dt class="text-fg-muted">Time limit</dt><dd>${r.exp}</dd>
    <dt class="text-fg-muted">Escalates</dt><dd>${r.esc}</dd></dl></article>`;
function arHTML(focus){
  const m=focus?AR_MATCH[focus]||[]:[];const a=focus&&APPR.find(x=>x.id===focus);
  const list=[...APRULES.filter(r=>m.includes(r.id)),...APRULES.filter(r=>!m.includes(r.id))];
  const strict=m.length?Math.max(...m.map(id=>APRULES.find(r=>r.id===id).n)):0;
  return `<div class="flex items-center gap-2 border-b border-line px-5 py-4"><span class="text-fg-secondary">${ic('shield',18)}</span><h3 class="text-heading">Approval rules</h3>${Count(APRULES.length)}
    <button type="button" class="${btn('ghost','icon-sm')} ml-auto" data-arclose aria-label="Close">${ic('x',16)}</button></div>
  <div class="flex-1 space-y-3 overflow-auto px-5 py-4">
    ${focus&&a?`<div class="mb-1"><p class="text-body"><b class="font-medium">${esc(focus)}</b> matched ${m.length===1?'1 rule':`${m.length} rules`}.${m.length>1?` When several match, the strictest wins: <b class="font-medium">${strict} approvers</b>.`:''}</p>
      <button type="button" class="lnk mt-1 text-caption font-normal" data-arules>Show all rules</button></div>`
      :`<p class="text-body text-fg-muted">What needs a person before it happens, and who that person is.</p>`}
    ${list.map(r=>arRule(r,m.includes(r.id)?focus:'')).join('')}
    ${SectionLabel('Never needs a person','pt-3')}
    <ul class="space-y-2 text-caption">${['Withdrawals up to €5,000 to an account used before','Refunds up to £1,000 within 30 days of the payment','Anything in Test mode'].map(t=>`<li class="flex gap-2"><span class="text-highlight-fg">${ic('check',14,2,14)}</span>${t}</li>`).join('')}</ul>
    ${SectionLabel('Always','pt-3')}
    <ul class="space-y-2 text-caption">${['You can’t approve something you asked for','Two approvals must come from two different people','Every decision is logged with its audit ID'].map(t=>`<li class="flex gap-2"><span class="text-fg-muted">${ic('lock',14,1.5,14)}</span>${t}</li>`).join('')}</ul>
  </div>
  <div class="flex items-center gap-3 border-t border-line px-5 py-3"><span class="text-caption text-fg-muted">Changing these rules needs an Admin.</span><a href="#settings-approvals" data-arclose class="${btn('secondary','sm','','trailing')} ml-auto">Edit in Settings ${ic('arrow',14,1.2,14)}</a></div>`;
}
function arOpen(focus){let d=document.getElementById('arD');
  if(!d){d=document.createElement('aside');d.id='arD';d.setAttribute('role','dialog');d.setAttribute('aria-label','Approval rules');
    d.className='fixed inset-y-2 right-2 z-40 flex w-[min(32rem,calc(100vw-1rem))] translate-x-[calc(100%+1rem)] flex-col rounded-lg bg-surface-raised shadow-floating transition-transform duration-300 ease-out data-open:translate-x-0';document.body.appendChild(d)}
  d.innerHTML=arHTML(focus);d.querySelector('.overflow-auto').scrollTop=0;
  requestAnimationFrame(()=>d.setAttribute('data-open',''));d.querySelector('[data-arclose]').focus({preventScroll:true})}
const arClose=()=>document.getElementById('arD')?.removeAttribute('data-open');
document.addEventListener('click',e=>{
  const w=e.target.closest('[data-arwhy]');if(w){e.stopPropagation();arOpen(w.dataset.arwhy);return}
  const r=e.target.closest('[data-arules]');if(r){e.stopPropagation();arOpen();return}
  if(e.target.closest('[data-arclose]')){arClose();return}
  const d=document.getElementById('arD');if(d&&d.hasAttribute('data-open')&&!e.target.closest('#arD'))arClose();
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')arClose()});
addEventListener('hashchange',arClose);

/* ---------- Settings › Approvals: edit the rules ----------
   Same rules as the drawer. Any edit raises a bar: changes to approval rules need an Admin, so they're sent, not saved. */
window.apRulesSettings=()=>{
  const ROLES=['Payments ops','Payments ops or Admin','Admin','Finance admin','Support lead or Payments ops'];
  const LIM=['2 h','8 h','24 h','48 h'],ACT=['Tell the client','Tell the requester','Drop the change','Escalate'],ESC=['None','After 2 h, to the CFO','After 4 h, to Head of payments','After 8 h, to Head of payments'];
  const fld=(l,el)=>`<div class="min-w-0">${Label(l)}${el}</div>`;
  const sel=(v,opts,k)=>Select(opts.includes(v)?v:opts[0],opts.includes(v)?opts:[v,...opts],{'data-arf':k},false);
  const card=r=>`<section class="mb-3 rounded-lg bg-surface-raised p-5 shadow-raised" data-arcard="${r.id}">
    <div class="flex items-center gap-3"><span class="grid size-9 shrink-0 place-items-center rounded-md bg-surface-sunken text-fg-secondary">${ic(r.icon,16)}</span>
      <div class="min-w-0 flex-1"><h3 class="text-body-lg">${r.t}</h3><p class="text-caption text-fg-muted">${r.when} · ${r.today} caught today</p></div>
      <label class="flex items-center gap-2 text-caption text-fg-secondary">On ${Switch({checked:true,'data-arf':r.id+'.on','aria-label':'Rule on'})}</label></div>
    <div class="mt-5 grid gap-x-4 gap-y-4 border-t border-line pt-5 sm:grid-cols-2 xl:grid-cols-3">
      ${fld(r.trig[0],r.id==='rule-live'?sel(r.trig[1],['Live only','Live and Test'],r.id+'.trig'):Input({value:r.trig[1],'data-arf':r.id+'.trig'}))}
      ${fld('Who approves',sel(r.who,ROLES,r.id+'.who'))}
      ${fld('How many',`<div>${Segmented([['1','1 person'],['2','2 people']],String(r.n),'data-arn')}</div>`.replace(/data-arn="(\d)"/g,`data-arn="$1" data-arnr="${r.id}"`))}
      ${fld('Time limit',sel(r.exp.split(',')[0],LIM,r.id+'.exp'))}
      ${fld('When it runs out',sel(r.act,ACT,r.id+'.act'))}
      ${fld('Escalate',sel(r.esc,ESC,r.id+'.esc'))}
    </div></section>`;
  return `<div class="relative mb-4 flex flex-wrap items-center gap-3 rounded-lg bg-accent-subtle py-4 pl-5 pr-4 ring-1 ring-inset ring-accent/25 before:absolute before:inset-y-4 before:left-0 before:w-0.5 before:rounded-xs before:bg-accent">
      <span class="text-accent-fg">${ic('users',16)}</span><div class="min-w-0 flex-1"><b class="block text-body font-medium text-accent-fg">Changes here need an Admin</b><span class="text-caption text-fg-secondary">You edit, Jonas Becker or Priya Natarajan approves, then the new rules apply to requests from that moment.</span></div>
      ${Button({size:'sm',variant:'ghost','data-arules':'',icon:'shield'},'Preview as a reviewer sees it')}</div>
    <div class="mb-3 flex items-end justify-between"><div><h2 class="text-heading">Rules</h2><p class="text-caption text-fg-muted">When several match one request, the strictest wins.</p></div>${Button({size:'sm',icon:'plus','data-toast':'New rule|Pick what it catches first: amount, method, destination or a change.'},'Add rule')}</div>
    ${APRULES.map(card).join('')}
    <section class="mb-3 mt-6 grid gap-8 rounded-lg bg-surface-raised p-6 shadow-raised lg:grid-cols-[15rem_minmax(0,1fr)]"><div><h3 class="mb-1 text-body-lg">Never needs a person</h3><p class="text-caption text-fg-muted">Exceptions that skip the queue, even if a rule above matches.</p></div><div>
      ${Checkbox({checked:true,label:'Withdrawals up to €5,000 to an account used before','data-arf':'skip.wd'})}${Checkbox({checked:true,label:'Refunds up to £1,000 within 30 days of the payment','data-arf':'skip.rf'})}${Checkbox({checked:true,label:'Anything in Test mode','data-arf':'skip.test'})}</div></section>
    <section class="mb-3 grid gap-8 rounded-lg bg-surface-raised p-6 shadow-raised lg:grid-cols-[15rem_minmax(0,1fr)]"><div><h3 class="mb-1 text-body-lg">Always</h3><p class="text-caption text-fg-muted">Locked for every workspace. They keep four-eyes approval honest.</p></div><div>
      ${Checkbox({checked:true,disabled:true,label:'You can’t approve something you asked for'})}${Checkbox({checked:true,disabled:true,label:'Two approvals must come from two different people'})}${Checkbox({checked:true,disabled:true,label:'Every decision is logged with its audit ID'})}</div></section>
    <div class="sticky bottom-4 z-20 mt-6 hidden items-center gap-3 rounded-lg bg-bar ring-1 ring-inset ring-bar-line py-3 pl-5 pr-3 text-bar-fg shadow-floating data-open:flex" id="arbar" role="status"></div>`;
};
(()=>{const dirty=new Set();
  const paint=()=>{const b=document.getElementById('arbar');if(!b)return;b.toggleAttribute('data-open',dirty.size>0);
    b.innerHTML=`<span class="text-body"><b class="font-medium">${dirty.size} ${dirty.size===1?'change':'changes'}</b> <span class="opacity-70">· an Admin approves before they apply</span></span><span class="ml-auto flex gap-2">${Button({variant:'inverse-ghost',size:'sm','data-ardiscard':''},'Discard')}${Button({variant:'inverse',size:'sm',icon:'send','data-arsend':''},'Send for approval')}</span>`};
  const mark=k=>{dirty.add(k);paint()};
  document.addEventListener('input',e=>{const f=e.target.closest('[data-arf]');if(f)mark(f.dataset.arf)});
  document.addEventListener('change',e=>{const f=e.target.closest('[data-arf]');if(f)mark(f.dataset.arf)});
  document.addEventListener('click',e=>{
    const n=e.target.closest('[data-arnr]');if(n){n.parentElement.querySelectorAll('[data-arn]').forEach(x=>x.setAttribute('aria-pressed',String(x===n)));mark(n.dataset.arnr+'.n');return}
    if(e.target.closest('[data-ardiscard]')){dirty.clear();rerender();return}
    if(e.target.closest('[data-arsend]')){const c=dirty.size;dirty.clear();paint();toast('Sent for approval',`${c} ${c===1?'change':'changes'} to approval rules. Jonas Becker and Priya Natarajan can approve.`);return}
  });
  addEventListener('hashchange',()=>dirty.clear());
})();
