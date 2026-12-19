{
/* =====================================================================
   Switchyard kit. Each function is a React component in waiting:
   same name, same props, Tailwind classes written out in full so the
   Tailwind scanner finds them. Variant maps follow the cva pattern.
   ===================================================================== */
const cx=(...a)=>a.filter(Boolean).join(' ');
window.cx=cx;
const attrs=o=>Object.entries(o||{}).filter(([,v])=>v!==false&&v!=null).map(([k,v])=>v===true?k:`${k}="${esc(v)}"`).join(' ');

/* Icon({ name, size, stroke }) */
window.Icon=(name,size=18,stroke=1)=>ic(name,size,stroke);

/* buttonVariants({ variant: primary|secondary|ghost|danger|inverse, size: md|sm|icon|icon-sm }) */
const BTN_V={
  primary:'bg-primary text-primary-fg hover:opacity-85',
  secondary:'bg-surface-raised text-fg shadow-raised ring-1 ring-inset ring-line hover:bg-surface-muted',
  ghost:'text-fg-secondary hover:bg-surface-sunken hover:text-fg',
  danger:'text-danger-fg hover:bg-danger-subtle',
  'danger-solid':'bg-danger-fg text-surface-raised hover:opacity-90',
  /* bar actions: only on bg-bar surfaces (changes bars, bulk bars) */
  inverse:'bg-bar-action text-bar-action-fg hover:opacity-90',
  'inverse-ghost':'text-bar-fg hover:bg-bar-fg/10',
};
/* Size sets height, gap and type; the icon position sets padding per side.
   The icon side gets button-padding-icon (8), the text side button-padding-text-md|sm (12|10). */
const BTN_S={
  md:'h-9 gap-(--button-gap-md) text-button-md',
  sm:'h-8 gap-(--button-gap-sm) text-button-sm',
  lg:'h-10 w-full justify-center gap-(--button-gap-md) px-4 text-button-md',
  icon:'size-9 justify-center',
  'icon-sm':'size-8 justify-center',
};
const BTN_PAD={
  md:{none:'pl-(--button-padding-text-md) pr-(--button-padding-text-md)',leading:'pl-(--button-padding-icon) pr-(--button-padding-text-md)',trailing:'pl-(--button-padding-text-md) pr-(--button-padding-icon)'},
  sm:{none:'pl-(--button-padding-text-sm) pr-(--button-padding-text-sm)',leading:'pl-(--button-padding-icon) pr-(--button-padding-text-sm)',trailing:'pl-(--button-padding-text-sm) pr-(--button-padding-icon)'},
};
const btn=(variant='secondary',size='md',extra='',pos='none')=>cx('inline-flex shrink-0 items-center whitespace-nowrap rounded-button font-medium transition-colors disabled:pointer-events-none disabled:opacity-50',BTN_V[variant],BTN_S[size],BTN_PAD[size]?.[pos],extra);
window.btn=btn;
/* Button({ variant, size, icon, iconRight, href, children, ...attrs })
   iconPosition follows the props: icon → leading, iconRight → trailing, icon and no label → only. */
const bIcon=(n,size)=>size==='sm'?ic(n,16,1.2,16):ic(n,18,1.2);
window.Button=({variant,size='md',icon,iconRight,href,cls,...a},children='')=>{
  const tag=href?'a':'button';
  const only=icon&&!children;const sz=only?(size==='sm'?'icon-sm':'icon'):size;
  const pos=only?'only':icon?'leading':iconRight?'trailing':'none';
  return `<${tag} class="${btn(variant,sz,cls,pos)}" ${href?`href="${href}"`:'type="button"'} ${attrs(a)}>${icon?bIcon(icon,size):''}${children}${iconRight?bIcon(iconRight,size):''}</${tag}>`;
};

/* Kbd */
window.Kbd=t=>`<kbd class="ml-auto rounded-xs bg-surface-raised px-1 font-mono text-micro text-fg-muted ring-1 ring-inset ring-line">${t}</kbd>`;

/* StatusBadge({ tone: neutral|positive|attention|danger|warning|pending }, children) */
const BADGE={
  neutral:['bg-surface-sunken text-fg-secondary','bg-fg-muted'],
  positive:['bg-surface-sunken text-fg-secondary','border-2 border-highlight'],
  attention:['bg-notice-subtle text-notice-fg',''],
  recovered:['bg-highlight-subtle text-highlight-fg','bg-highlight'],
  danger:['bg-danger-subtle text-danger-fg','bg-danger'],
  warning:['bg-warning-subtle text-warning-fg','bg-warning'],
  pending:['bg-surface-sunken text-fg-secondary','border-2 border-dashed border-fg-muted'],
};
window.StatusBadge=(tone='neutral',text='')=>{const [c,d]=BADGE[tone]||BADGE.neutral;
  return `<span class="inline-flex h-6 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-(--badge-padding-x) text-caption ${c}">${d?`<i class="size-2 rounded-full ${d}"></i>`:''}${esc(text)}</span>`};

/* CountBadge */
window.Count=n=>`<span class="inline-grid h-5 min-w-5 place-items-center rounded-full bg-notice-subtle px-1.5 text-micro font-medium text-notice-fg">${n}</span>`;

/* IdChip — data, so mono */
window.IdChip=(id,icon)=>`<span class="inline-flex items-center gap-1 whitespace-nowrap rounded-xs bg-surface-raised px-2 py-0.5 font-mono text-micro text-fg-secondary ring-1 ring-inset ring-line">${icon?ic(icon,13.5,1,13.5):''}${esc(id)}</span>`;

/* Switch({ checked, disabled, ...attrs }) — round track, round knob */
const SWITCH='relative h-5 w-8 shrink-0 cursor-pointer appearance-none rounded-full bg-line-control transition-colors before:absolute before:left-0.5 before:top-0.5 before:size-4 before:rounded-full before:bg-surface-raised before:shadow-raised before:transition-transform checked:bg-accent checked:before:translate-x-3 checked:before:bg-accent-contrast disabled:cursor-not-allowed disabled:opacity-50';
window.SWITCH=SWITCH;
window.Switch=(a={})=>{const {checked,disabled,...r}=a;return `<input type="checkbox" role="switch" class="${SWITCH}" ${checked?'checked':''} ${disabled?'disabled':''} ${attrs(r)}>`};

/* Checkbox({ checked, disabled, label, hint }) */
window.Checkbox=({checked,disabled,label,hint,cls,...a}={})=>`<label class="${cx('my-2 flex items-start gap-3 text-body',cls)}"><input type="checkbox" class="checkbox mt-0.5" ${checked?'checked':''} ${disabled?'disabled':''} ${attrs(a)}>${label!=null?`<span>${label}${hint?`<small class="block text-caption text-fg-muted">${hint}</small>`:''}</span>`:''}</label>`;

/* Typed fields: white, line-control edge (3:1 on raised, panel and sidebar). */
const FIELD_BASE='w-full rounded-md border border-line-control bg-surface-raised text-fg shadow-xs outline-none transition placeholder:text-fg-muted focus:border-accent focus:ring-4 focus:ring-accent/20 disabled:border-line-strong disabled:text-fg-disabled';
const FIELD=FIELD_BASE+' h-10 px-3 text-body';
const FIELD_SM=FIELD_BASE+' h-9 px-3 text-caption';
window.FIELD_BASE=FIELD_BASE;
window.FIELD=FIELD;window.FIELD_SM=FIELD_SM;
window.Input=(a={})=>`<input class="${FIELD}" ${attrs(a)}>`;
window.Label=(t,forId)=>`<label class="mb-1 block text-label text-fg-secondary" ${forId?`for="${forId}"`:''}>${t}</label>`;
window.Hint=(t,cls='')=>`<p class="${cx('mt-2 text-caption text-fg-muted',cls)}">${t}</p>`;
/* SelectButton — a closed dropdown. Fields you click to open are sunken wells with a line-control edge. */
window.SEARCH_FIELD='flex h-10 items-center gap-2 rounded-md border border-line-control bg-surface-sunken px-3 text-left text-body text-fg-muted hover:text-fg';
window.SelectButton=(label,icon,cls='')=>`<button type="button" class="${cx('inline-flex h-10 '+(/\bmin-w-/.test(cls)?'':'min-w-40 ')+'items-center gap-2 rounded-md border border-line-control bg-surface-sunken px-3 text-body text-fg hover:bg-surface-muted',cls)}">${icon?ic(icon,14):''}<span class="min-w-0 truncate">${label}</span><span class="ml-auto shrink-0 text-fg-muted">${ic('down',14)}</span></button>`;
window.Select=(val,opts,a={},small=true)=>`<select class="${small?FIELD_SM:FIELD}" ${attrs(a)}>${opts.map(o=>`<option ${o===val?'selected':''}>${esc(o)}</option>`).join('')}</select>`;

/* SectionLabel — sentence case, no mono */
window.SectionLabel=(t,cls='')=>`<div class="${cx('mb-2 text-label text-fg-muted',cls)}">${t}</div>`;

/* Tabs({ items:[{id,label,count}], value, attr }) */
window.Tabs=(items,val,attr,right='',cls='mb-6')=>`<div class="${cx('flex items-center gap-8 overflow-x-auto border-b border-line',cls)}" role="tablist">${items.map(([k,l,n])=>`<button type="button" role="tab" aria-selected="${val===k}" ${attr}="${k}" class="-mb-px h-10 whitespace-nowrap border-b-2 border-transparent text-body text-fg-muted hover:text-fg aria-selected:border-fg aria-selected:font-medium aria-selected:text-fg">${l}${n!=null?` <span class="ml-1 text-caption text-fg-muted">${n}</span>`:''}</button>`).join('')}${right?`<span class="ml-auto hidden whitespace-nowrap text-caption text-fg-muted lg:block">${right}</span>`:''}</div>`;

/* Segmented({ items, value }) */
/* Outer radius lg (12) with 4 padding, so options are md (8). Icon-only options are 32 × 32. */
window.SEG_BTN='h-8 rounded-md px-3 text-caption text-fg-muted hover:text-fg aria-pressed:bg-surface-raised aria-pressed:text-fg aria-pressed:shadow-raised';
const SEG_ICON='grid h-8 w-8 place-items-center rounded-md px-(--segmented-padding-icon) text-fg-muted hover:text-fg aria-pressed:bg-surface-raised aria-pressed:text-fg aria-pressed:shadow-raised';
/* size 'sm' = 32 px overall, the same height as an sm button, for panel headers */
window.Segmented=(items,val,attr='',id='',size='md')=>`<div class="inline-flex rounded-lg bg-surface-sunken ${size==='sm'?'gap-0.5 p-0.5':'gap-1 p-1'}" ${id?`id="${id}"`:''}>${items.map(([k,l,aria])=>`<button type="button" aria-pressed="${val===k}" ${attr?`${attr}="${k}"`:`data-v="${k}"`} ${aria?`aria-label="${aria}"`:''} class="${String(l).startsWith('<svg')?SEG_ICON:SEG_BTN}${size==='sm'?String(l).startsWith('<svg')?' !h-7 !w-7':' !h-7 !px-2.5':''}">${l}</button>`).join('')}</div>`;

/* ProviderLogo({ provider, size: sm|lg })
   Logo slot: looks for logos/<key>.svg next to the HTML (see logos/README.md).
   Found → the official mark on a white tile. Missing → the initials tile.
   The result is cached per key so a missing file is asked for once. */
window.LOGO_OK=window.LOGO_OK||{};
const logoImg=(key,cls)=>LOGO_OK[key]===false?'':`<img src="logos/${key}.svg" alt="" class="${cls}" ${LOGO_OK[key]?'':`style="opacity:0" onload="LOGO_OK['${key}']=true;this.style.opacity=1" onerror="LOGO_OK['${key}']=false;this.remove()"`}>`;
window.logoImg=logoImg;
window.ProviderLogo=(k,size='sm')=>`<span class="${size==='lg'?'size-9 text-body-lg':'size-6 text-micro'} logo-t relative grid shrink-0 place-items-center overflow-hidden rounded-sm bg-surface-inverse font-medium text-fg-inverse" title="${esc(PV[k]?PV[k].n:k)}">${PV[k]?PV[k].s:'—'}${logoImg(k,'absolute inset-0 size-full object-contain p-0.5')}</span>`;
/* MethodLogo(key) — card brands, wallets and local methods in a 32 × 20 card frame */
const MLOGO={visa:'VISA',mastercard:'MC',amex:'AMEX','apple-pay':'Pay','google-pay':'GPay',pix:'Pix',skrill:'Sk',neteller:'Nt',usdc:'USDC',ideal:'iD',wero:'Wero',sepa:'SEPA','pay-by-bank':'Bank'};
window.MethodLogo=k=>`<span class="logo-t relative inline-grid h-5 w-8 shrink-0 place-items-center overflow-hidden rounded-xs bg-surface-raised font-mono text-[9px] font-medium leading-none text-fg-secondary ring-1 ring-inset ring-line" title="${esc(k)}">${MLOGO[k]||k.slice(0,4)}${logoImg(k,'absolute inset-0 size-full object-contain p-0.5')}</span>`;
window.methodKey=p=>p.mg==='Card'?(p.brand||'').toLowerCase().replace('mastercard','mastercard'):p.mg==='Apple Pay'?'apple-pay':p.mg==='Google Pay'?'google-pay':p.mg==='Pay by bank'?(p.c==='NL'?'ideal':'pay-by-bank'):p.mg.toLowerCase();
window.lg=(k,big)=>ProviderLogo(k,big?'lg':'sm');

/* ConditionChip({ field, operator, value }) */
window.ConditionChip=([f,o,v])=>`<span class="inline-flex h-6 max-w-full items-center gap-1 whitespace-nowrap rounded-xs bg-surface-sunken px-2 text-caption text-fg-secondary">${f?`<span class="text-fg-muted">${esc(f)}</span>`:''}${o?`<span class="text-fg-muted">${esc(o)}</span>`:''}<b class="truncate font-medium text-fg">${esc(v)}</b></span>`;

/* HourBars({ values: 24 × ok|fail|attention|warning|future }) */
const HB={ok:'bg-fg-secondary',fail:'bg-danger',attention:'bg-highlight',warning:'bg-warning',future:'bg-surface-sunken'};
window.HourBars=(v,full)=>`<span class="${full?'grid':'inline-grid grid-flow-col grid-rows-3 gap-px'}" ${full?`style="grid-template-columns:repeat(${v.length},5px);grid-template-rows:repeat(3,5px);grid-auto-flow:column;gap:1px"`:''} role="img" aria-label="Last 24 hours: ${v.filter(x=>x==='fail').length} hours with failures">${v.map((x,i)=>[0,1,2].map(r=>`<i class="block ${full?'size-[5px] rounded-[1px]':'size-1.5 rounded-[1px]'} ${HB[x]}" style="${x==='future'||x==='none'?'':(r===0&&x==='ok'&&(i*7)%5===0)?'opacity:.45':''}"></i>`).join('')).join('')}</span>`;

/* ------------------------------------------------------------------
   Route — the signature. hops: [{ provider, account?, outcome, share? }]
   outcome: idle (ring, not tried) | approved | declined | skipped
   strategy: priority (chain, fallbacks dashed) | split (fork, shares)
   ------------------------------------------------------------------ */
const MARK={idle:'border-2 border-fg-muted bg-surface-raised',approved:'bg-highlight',declined:'bg-danger',skipped:'bg-warning'};
const MARK_LABEL={idle:'not tried',approved:'approved',declined:'declined',skipped:'skipped, unhealthy'};
window.Route=(hops,{strategy='priority',compact=false,names=true}={})=>{
  const hop=(h,i)=>{const o=h.outcome||'idle';
    return `<span class="inline-flex shrink-0 items-center gap-2" title="${esc(PV[h.provider].n)} · ${MARK_LABEL[o]}"><i class="size-2 shrink-0 rounded-full ${MARK[o]}" aria-hidden="true"></i>${ProviderLogo(h.provider)}${names&&!compact?`<span class="leading-4"><b class="block whitespace-nowrap text-caption font-medium text-fg">${PV[h.provider].n}</b>${h.account||h.share!=null?`<small class="block whitespace-nowrap font-mono text-micro text-fg-muted">${esc(h.account||'')}${h.share!=null?`${h.account?' · ':''}${h.share}%`:''}</small>`:''}</span>`:''}<span class="sr-only">${MARK_LABEL[o]}</span></span>`};
  if(strategy==='split')return `<span class="inline-flex flex-wrap items-center gap-2" aria-label="Split route">${hops.map((h,i)=>`${i?'<span class="h-4 w-px bg-line-strong"></span>':''}${hop(h,i)}`).join('')}</span>`;
  return `<span class="inline-flex flex-wrap items-center gap-y-2" aria-label="Route">${hops.map((h,i)=>{
    if(!i)return hop(h,i);
    const prev=hops[i-1].outcome||'idle',taken=prev==='declined'||prev==='skipped';
    return `<span class="inline-flex shrink-0 items-center"><span class="mx-2 ${compact?'w-3':'w-5'} ${taken?'border-t border-fg-secondary':'border-t border-dashed border-line-control'}" aria-hidden="true"></span>${hop(h,i)}</span>`}).join('')}</span>`;
};
/* chain(['adyen','checkout'],{short}) — config view of a route: nothing tried yet */
window.chain=(ks,opt={})=>Route(ks.map(k=>({provider:k})),{compact:opt.short});
/* outcomes of a payment's actual route */
window.payRoute=(p,compact)=>{const n=p.route.length;if(!n)return `<span class="inline-flex items-center gap-2 text-caption text-fg-muted"><i class="size-2 rounded-full bg-danger"></i>Declined by rule</span>`;return Route(p.route.map((k,i)=>({provider:k,outcome:p.st==='fail'?'declined':p.st==='cas'&&i<n-1?'declined':p.st==='pend'||p.st==='abn'?'idle':'approved'})),{compact})};

/* DataList({ rows:[[label, value]] , align }) */
window.DataList=(rows,{left=false,cls=''}={})=>`<dl class="${cx('grid text-body',left?'grid-cols-[8rem_minmax(0,1fr)]':'grid-cols-[minmax(0,1fr)_auto]',cls)}">${rows.map(([k,v],i)=>{const b=i<rows.length-1?'border-b border-line':'';return `<dt class="py-3 pr-4 text-fg-muted ${b}">${k}</dt><dd class="py-3 tabular-nums ${left?'':'whitespace-nowrap text-right'} ${b}">${v}</dd>`}).join('')}</dl>`;

/* TimelineItem({ status: done|failed|waiting|neutral|attention, icon, title, subtitle, time }) */
const TL={done:'bg-highlight-subtle text-highlight-fg',failed:'bg-danger text-fg-inverse',waiting:'bg-warning-subtle text-warning-fg',neutral:'bg-surface-sunken text-fg-muted'};
window.TimelineItem=({status='done',icon,title,subtitle='',time='',go})=>`<li class="relative flex gap-3 py-3 before:absolute before:left-4 before:top-12 before:-bottom-3 before:w-px before:bg-line-strong last:before:hidden ${go?'cursor-pointer':''}" ${go?`data-go="${go}"`:''}><span class="grid size-8 shrink-0 place-items-center rounded-full ${TL[status]}">${ic(icon||(status==='failed'?'x':status==='waiting'?'clock':status==='neutral'?'info':'check'),12,2)}</span><div class="min-w-0 pt-1"><b class="block text-body font-medium">${title}</b>${subtitle?`<span class="text-caption text-fg-muted">${subtitle}</span>`:''}</div>${time?`<span class="ml-auto whitespace-nowrap font-mono text-micro text-fg-muted">${time}</span>`:''}</li>`;
window.Timeline=items=>`<ul>${items.join('')}</ul>`;

/* Panel + Card surfaces */
window.PANEL='rounded-lg bg-surface-panel p-6 ring-1 ring-inset ring-line';
window.CARD='rounded-lg bg-surface-raised shadow-raised';
window.PanelHead=(title,{count,actions='',extra=''}={})=>`<div class="mb-4 flex flex-wrap items-center gap-3"><h3 class="text-body-lg">${title}</h3>${count!=null?Count(count):''}${extra}${actions?`<div class="ml-auto flex items-center gap-2">${actions}</div>`:''}</div>`;

/* Banner({ tone: info|danger, icon, title, body, actions }) */
const BTONE={danger:['bg-danger-subtle ring-1 ring-inset ring-danger/25','before:bg-danger','text-danger-fg','text-fg-secondary'],warning:['bg-warning-subtle ring-1 ring-inset ring-warning/30','before:bg-warning','text-warning-fg','text-fg-secondary'],accent:['bg-notice-subtle ring-1 ring-inset ring-notice/25','before:bg-notice','text-notice-fg','text-fg-secondary'],info:['bg-surface-raised shadow-raised','before:bg-line-control','text-fg-muted','text-fg-muted']};
window.Banner=({tone='info',icon='info',title,body,actions='',cls='mb-4'})=>{const t=BTONE[tone]||BTONE.info;return `<div role="${tone==='info'?'status':'alert'}" class="${cx('relative flex flex-wrap items-center gap-4 rounded-lg py-4 pl-5 pr-4 before:absolute before:inset-y-4 before:left-0 before:w-0.5 before:rounded-xs',t[0],t[1],cls)}"><span class="${t[2]}">${ic(icon,16)}</span><div class="min-w-0 flex-1 basis-60"><b class="block text-body font-medium ${tone==='info'||tone==='accent'?'':t[2]}">${title}</b><span class="text-caption ${t[3]}">${body}</span></div>${actions?`<div class="flex items-center gap-2">${actions}</div>`:''}</div>`};

/* Callout — insight strip: accent-tinted icon box, text and actions only */
window.Callout=({icon='zap',body,actions='',cls='mt-4'})=>`<div class="${cx('flex flex-wrap items-center gap-4 rounded-lg bg-surface-raised p-4 text-body ring-1 ring-inset ring-line',cls)}"><span class="grid size-9 shrink-0 place-items-center rounded-md bg-notice-subtle text-notice-fg">${ic(icon)}</span><div class="min-w-0 flex-1 basis-72">${body}</div>${actions?`<div class="flex flex-wrap items-center gap-2">${actions}</div>`:''}</div>`;

/* EmptyState */
window.EmptyState=({icon,title,body,actions='',extra='',min='min-h-96'})=>`<div class="grid place-items-center px-4 py-16 text-center ${min}"><div>${icon?`<div class="mx-auto mb-4 grid size-12 place-items-center rounded-lg bg-surface-raised shadow-raised">${icon}</div>`:''}<h3 class="mb-2 text-body-lg">${title}</h3><p class="mx-auto mb-4 max-w-sm text-body text-fg-muted">${body}</p>${extra}${actions?`<div class="flex justify-center gap-2">${actions}</div>`:''}</div></div>`;

/* Skeleton */
window.Skeleton=(w,cls='h-3')=>`<div class="${cx('skeleton',cls)}" style="width:${w}px"></div>`;

/* Crumb + PageHeader */
window.crumb=(...p)=>`<nav class="text-caption text-fg-muted" aria-label="Breadcrumb"><a class="hover:text-fg" href="#overview">Switchyard</a>${p.map(x=>` <span class="text-fg-disabled">/</span> ${x}`).join('')}</nav>`;
window.PageHeader=({title,sub='',actions='',crumbs=[]})=>`${crumb(...crumbs)}<div class="mb-8 mt-3 flex flex-wrap items-end gap-4"><div class="min-w-0"><h1 class="text-title">${title}</h1>${sub?`<p class="mt-1 text-body text-fg-muted">${sub}</p>`:''}</div>${actions?`<div class="flex flex-wrap items-center gap-2 lg:ml-auto">${actions}</div>`:''}</div>`;

/* back-compat helper for v2 call sites */
window.pill=(tone,t)=>StatusBadge(tone,t);
window.mono=(t,cls='')=>`<span class="${cx('font-mono text-micro',cls)}">${t}</span>`;
}

/* PixelMeter — a value drawn as a field of squares, the same pixel language as the Needs attention card.
   Filled squares on the left, a dithered edge where the value ends, faint squares for what's left.
   Deterministic per seed, so a re-render never reshuffles the pattern. */
const PM_TONE={accent:'var(--color-accent)',danger:'var(--color-danger)',warning:'var(--color-warning)',highlight:'var(--color-highlight)',ink:'var(--color-fg-secondary)'};
const PM_SEEN=new Set();
window.PixelMeter=(v,{cols=40,rows=4,tone='accent',label='',band=.16,seed=7,cls='',anim=true}={})=>{
  v=Math.max(0,Math.min(1,+v||0));const c=PM_TONE[tone]||PM_TONE.accent;const key=label+'|'+cols+'|'+tone;if(anim&&PM_SEEN.has(key))anim=false;PM_SEEN.add(key);
  let r=Math.floor(seed*1000+v*997)%233280;const rnd=()=>(r=(r*9301+49297)%233280)/233280;
  const S=5,G=1.2,W=cols*S-G,H=rows*S-G,edge=v*cols,bw=Math.max(2.5,band*cols);let out='';
  for(let x=0;x<cols;x++)for(let y=0;y<rows;y++){const p=x+.5,X=(x*S).toFixed(1),Y=(y*S).toFixed(1),d=` style="--t:${Math.round(rnd()*2400)}ms"`;
    let f=null,o=1,tw=false;
    if(p<edge-bw/2){f=c;o=rnd()<.05?.45:1}
    else if(p<edge+bw/2){const t=(p-(edge-bw/2))/bw;const q=rnd();if(q<1-t){f=c;o=.45+.55*(1-t)*rnd()+.2;tw=true}else if(q<1.25-t*.6){f=c;o=.18;tw=true}}
    out+=f?`<rect ${tw?'class="pm-t"':''} x="${X}" y="${Y}" width="${S-G}" height="${S-G}" rx=".6" fill="${f}" opacity="${Math.min(1,o).toFixed(2)}"${d}/>`
          :`<rect x="${X}" y="${Y}" width="${S-G}" height="${S-G}" rx=".6" fill="${c}" opacity=".13"/>`}
  return `<svg class="pm${anim?' pm-in':''} block h-auto w-full ${cls}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label||Math.round(v*100)+'%')}">${out}</svg>`};
/* PixelPill — the meter in a raised pill with its value, for a single headline number. */
window.PixelPill=(v,text,{tone='accent',sub=''}={})=>`<div class="flex items-center gap-4 rounded-full bg-surface-raised py-2.5 pr-5 pl-3 shadow-raised ring-1 ring-inset ring-line"><div class="min-w-0 flex-1">${PixelMeter(v,{cols:26,rows:5,tone,label:text})}</div><div class="text-right"><b class="block text-heading tabular-nums leading-none" style="color:${PM_TONE[tone]||PM_TONE.accent}">${text}</b>${sub?`<span class="mt-0.5 block text-micro text-fg-muted">${sub}</span>`:''}</div></div>`;

/* ApprovalMeter — a label line and a full-width meter, no container. Same width and square size on every card. */
window.ApprovalMeter=(v,text,{tone='accent',sub='approved today'}={})=>`<div><div class="mb-1.5 flex items-baseline justify-between gap-2 text-caption"><span class="${tone==='danger'?'text-danger-fg':'text-fg-muted'}">${sub}</span><b class="font-medium tabular-nums" style="color:${PM_TONE[tone]||PM_TONE.accent}">${text}</b></div>${PixelMeter(v,{cols:60,rows:3,tone,label:text+' '+sub,anim:false})}</div>`;
/* PixelSplit — two parts of one total as squares (e.g. money in and money out), then the faint remainder. */
window.PixelSplit=(a,b,max,{cols=44,rows=3,toneA='ink',toneB='accent',label=''}={})=>{
  const ca=PM_TONE[toneA],cb=PM_TONE[toneB],na=Math.round(a/max*cols),nb=Math.max(b>0?1:0,Math.round(b/max*cols));
  const S=5,G=1.2,W=cols*S-G,H=rows*S-G;let out='';
  for(let x=0;x<cols;x++)for(let y=0;y<rows;y++){const f=x<na?ca:x<na+nb?cb:null;out+=`<rect x="${x*S}" y="${y*S}" width="${S-G}" height="${S-G}" rx=".6" fill="${f||'var(--color-fg-muted)'}" opacity="${f?1:.12}"/>`}
  return `<svg class="pm pm-in block h-auto w-full" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${out}</svg>`};
