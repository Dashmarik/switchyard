{
/* =====================================================================
   Table kit (v4): FilterBar · Popover · Dropdown · ColumnPicker ·
   SavedViews · Pagination · BulkBar · sortable headers.
   One state object per table id; every control writes to it and
   calls the page's rerender. Popovers live outside #main, so the page
   can re-render underneath them without losing focus.
   ===================================================================== */
const $=s=>document.querySelector(s);
const fmtN=n=>Number(n).toLocaleString('en-GB');
window.fmtN=fmtN;

/* ---------- popover ---------- */
document.body.insertAdjacentHTML('beforeend',`<div id="pop" role="dialog" class="fixed z-50 hidden max-h-[min(30rem,70vh)] w-72 flex-col overflow-hidden rounded-lg bg-surface-raised shadow-floating ring-1 ring-line data-open:flex"></div>`);
const pop=$('#pop');let popKey=null,popRender=null,popAnchorSel=null,popOpener=null;
function placePop(){const a=popAnchorSel&&document.querySelector(popAnchorSel);if(!a){closePop();return}const r=a.getBoundingClientRect();const w=pop.offsetWidth||288;
  let x=Math.min(r.left,innerWidth-w-8);x=Math.max(8,x);let y=r.bottom+6;const h=pop.offsetHeight;if(y+h>innerHeight-8&&r.top-h-6>8)y=r.top-h-6;pop.style.left=x+'px';pop.style.top=y+'px'}
function openPop(anchorSel,key,render,{width,maxH}={}){popOpener=document.activeElement;popKey=key;popRender=render;popAnchorSel=anchorSel;pop.style.width=width||'';pop.style.maxHeight=maxH||'';pop.style.overflowY=maxH?'auto':'';pop.innerHTML=render();pop.setAttribute('data-open','');placePop();
  setTimeout(()=>{const f=pop.querySelector('[data-autofocus]')||pop.querySelector('input,button,[tabindex]');f&&f.focus()},20)}
function refreshPop(keepScroll=true){if(!pop.hasAttribute('data-open')||!popRender)return;const l=pop.querySelector('[data-scroll]');const st=l?l.scrollTop:0;
  const ae=document.activeElement;const aeSel=ae&&pop.contains(ae)&&ae.dataset.keep?`[data-keep="${ae.dataset.keep}"]`:null;const caret=ae&&ae.selectionStart;
  pop.innerHTML=popRender();placePop();const l2=pop.querySelector('[data-scroll]');if(l2&&keepScroll)l2.scrollTop=st;
  if(aeSel){const n=pop.querySelector(aeSel);if(n){n.focus();try{n.setSelectionRange(caret,caret)}catch(e){}}}}
let popOnClose=null;
function closePop(){if(!pop.hasAttribute('data-open'))return;pop.removeAttribute('data-open');popKey=null;popRender=null;const oc=popOnClose;popOnClose=null;const anc=popAnchorSel;const alt=oc&&oc();const back=popOpener&&document.contains(popOpener)?popOpener:anc&&document.querySelector(anc)||alt&&document.querySelector(alt);back&&back.focus({preventScroll:true});popOpener=null}
window.openPop=openPop;window.refreshPop=refreshPop;window.closePop=closePop;window.popKey=()=>popKey;
addEventListener('resize',()=>pop.hasAttribute('data-open')&&placePop());
addEventListener('scroll',()=>pop.hasAttribute('data-open')&&placePop(),true);
document.addEventListener('mousedown',e=>{if(pop.hasAttribute('data-open')&&!pop.contains(e.target)&&!e.target.closest('[data-pop-anchor]')&&!e.target.closest('#modS'))closePop()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pop.hasAttribute('data-open')){e.stopPropagation();closePop()}},true);
window.addEventListener('hashchange',closePop);

/* ---------- table state ---------- */
const TV={};
const tv=(id,init={})=>TV[id]||(TV[id]={q:'',f:{},sort:null,page:1,size:25,sel:new Set(),allSel:false,cols:null,view:null,...init});
window.tv=tv;

/* field types:
   multi  — checkbox list with counts. get(row) → value | [values]; opts(rows) optional fixed order
   range  — min/max on get(row) (number), unit prefix
   time   — presets over row.day/row.ts                                  */
const matchField=(fd,v,row)=>{
  if(fd.type==='multi'){const x=fd.get(row);return Array.isArray(x)?x.some(y=>v.has(y)):v.has(x)}
  if(fd.type==='range'){const x=fd.get(row);const [a,b]=rangeOf(v);return (a==null||x>=a)&&(b==null||x<=b)}
  if(fd.type==='time')return timePred(v)(row);
  return true};
/* From/To typed the wrong way round still means the range between them */
const rangeOf=v=>v[0]!=null&&v[1]!=null&&v[0]>v[1]?[v[1],v[0]]:v;
const TIMEP=[
 ['1h','Last hour',r=>r.day===0&&r.ts>=NOWS-3600],
 ['4h','Last 4 hours',r=>r.day===0&&r.ts>=NOWS-4*3600],
 ['today','Today',r=>r.day===0],
 ['since940','Since the dip · 09:40',r=>r.day===0&&r.ts>=9*3600+40*60],
 ['yesterday','Yesterday',r=>r.day===-1],
 ['7d','Last 7 days',r=>r.day>=-6,-6],
];
/* custom ranges are stored as "r:<from>:<to>" in day offsets (0 = today) */
const MAXR=31;
const parseR=v=>typeof v==='string'&&v.startsWith('r:')?v.slice(2).split(':').map(Number):null;
const timePred=v=>{const r=parseR(v);if(r)return x=>x.day>=r[0]&&x.day<=r[1];const p=TIMEP.find(t=>t[0]===v)||TIMEP[2];return p[2]};
const timeMin=v=>{const r=parseR(v);if(r)return r[0];const p=TIMEP.find(t=>t[0]===v);return p&&p[3]!=null?p[3]:-1};
const timeLbl=v=>{const r=parseR(v);if(r){const [a,b]=r;return a===b?dayLbl(a,1):`${dayLbl(a)} – ${dayLbl(b)}`}return (TIMEP.find(t=>t[0]===v)||[,''])[1]};
const setTime=(id,k,v,after)=>{const a=Math.max(timeMin(v),-(KEEP_DAYS-1));const r=parseR(v);const b=r?r[1]:0;const miss=[];for(let d=b;d>=a;d--)if(!dayMade(d))miss.push(d);
  const apply=()=>{tv(id).f[k]=v;after&&after()};tv(id)._calA=null;
  if(miss.length<=2){miss.forEach(makeDay);if(miss.length)sortPays();apply();return}
  /* bigger ranges load a day at a time so the page stays responsive */
  const tk=toastX({title:`Loading ${miss.length} days of payments`,body:`0 of ${miss.length} days`,tone:'work',progress:0,sticky:true});let i=0;
  const step=()=>{makeDay(miss[i++]);toastX({id:tk,title:`Loading ${miss.length} days of payments`,body:`${i} of ${miss.length} days`,tone:'work',progress:i/miss.length,sticky:true});
    if(i<miss.length)setTimeout(step,0);else{sortPays();closeToast(tk);apply()}};setTimeout(step,30)};
window.setTimeFilter=setTime;window.timeLbl=timeLbl;window.timePred=timePred;
window.TIMEP=TIMEP;
const isActive=(fd,v)=>v!=null&&(fd.type==='multi'?v.size>0:fd.type==='range'?(v[0]!=null||v[1]!=null):fd.type==='time'?true:!!v);
/* apply every filter except `skip` */
function applyFilters(id,rows,fields,skip){const s=tv(id);const act=fields.filter(fd=>fd.k!==skip&&isActive(fd,s.f[fd.k]));
  const q=s.q.trim().toLowerCase();
  return rows.filter(r=>{for(const fd of act)if(!matchField(fd,s.f[fd.k],r))return false;if(q&&skip!=='__q'){const hay=fields.searchText?fields.searchText(r):'';if(!hay.toLowerCase().includes(q))return false}return true})}
window.applyFilters=applyFilters;
function facet(id,rows,fields,fd){const base=applyFilters(id,rows,fields,fd.k);const m=new Map();for(const r of base){const x=fd.get(r);for(const y of Array.isArray(x)?x:[x]){if(y==null||y==='')continue;m.set(y,(m.get(y)||0)+1)}}
  let opts=fd.opts?fd.opts.map(o=>[o[0],o[1],m.get(o[0])||0,o[2]]):[...m.entries()].map(([k,n])=>[k,fd.label2?fd.label2(k):k,n]).sort((a,b)=>b[2]-a[2]);
  return opts}

/* ---------- FilterBar ---------- */
const chipTxt=(fd,v)=>{if(fd.type==='multi'){const a=[...v];const nm=x=>{const o=fd.opts&&fd.opts.find(o=>o[0]===x);return o?o[1]:fd.label2?fd.label2(x):x};return a.length<=2?a.map(nm).join(', '):`${nm(a[0])} +${a.length-1}`}
  if(fd.type==='range'){const u=fd.unit||'';v=rangeOf(v);return v[0]!=null&&v[1]!=null?`${u}${fmtN(v[0])}–${u}${fmtN(v[1])}`:v[0]!=null?`≥ ${u}${fmtN(v[0])}`:`≤ ${u}${fmtN(v[1])}`}
  if(fd.type==='time')return timeLbl(v);return String(v)};
/* FilterBar({ id, fields, placeholder, right }) */
window.FilterBar=({id,fields,placeholder='Search',right=''})=>{const s=tv(id);
  const chips=fields.filter(fd=>(isActive(fd,s.f[fd.k])||s._open===fd.k)&&!fd.pinned).map(fd=>`<span class="inline-flex h-8 items-center rounded-md bg-surface-raised text-caption shadow-xs ring-1 ring-inset ring-line"><button type="button" class="flex h-full items-center gap-1.5 rounded-l-md pl-2.5 pr-1.5 hover:bg-surface-muted" data-fb-edit="${id}|${fd.k}" data-pop-anchor="fb-${id}-${fd.k}" id="fb-${id}-${fd.k}"><span class="text-fg-muted">${fd.label}</span><b class="max-w-48 truncate font-medium text-fg">${esc(isActive(fd,s.f[fd.k])?chipTxt(fd,s.f[fd.k]):'Any')}</b>${ic('down',14,1,14)}</button><button type="button" class="grid h-full w-7 place-items-center rounded-r-md border-l border-line text-fg-muted hover:bg-surface-muted hover:text-fg" data-fb-clear="${id}|${fd.k}" aria-label="Remove ${fd.label} filter">${ic('x',14,1,14)}</button></span>`).join('');
  const pinned=fields.filter(fd=>fd.pinned).map(fd=>`<button type="button" class="${btn('secondary','sm','','trailing')}" data-fb-edit="${id}|${fd.k}" data-pop-anchor="fb-${id}-${fd.k}" id="fb-${id}-${fd.k}">${fd.icon?ic(fd.icon,16,1.2,16):''}${esc(isActive(fd,s.f[fd.k])?chipTxt(fd,s.f[fd.k]):fd.label)}${ic('down',16,1.2,16)}</button>`).join('');
  const n=fields.filter(fd=>isActive(fd,s.f[fd.k])&&!fd.pinned).length;const moved=fields.some(fd=>fd.pinned&&fd.def!=null&&s.f[fd.k]!=null&&s.f[fd.k]!==fd.def);
  return `<div class="mb-3 flex flex-wrap items-center gap-2" data-fb="${id}">
    <label class="flex h-8 w-64 items-center gap-2 rounded-md border border-line-control bg-surface-sunken px-2.5 text-caption text-fg-muted focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/20 max-sm:w-full">${ic('search',16,1,16)}<input type="search" class="min-w-0 flex-1 bg-transparent text-body text-fg outline-none placeholder:text-fg-muted" placeholder="${esc(placeholder)}" value="${esc(s.q)}" data-fb-q="${id}" aria-label="${esc(placeholder)}"></label>
    ${pinned}${chips}
    <button type="button" class="${btn('ghost','sm','','leading')}" data-fb-add="${id}" data-pop-anchor="fb-${id}-add" id="fb-${id}-add">${ic('filter',16,1.2,16)}${n?'Add filter':'Filter'}</button>
    ${n||s.q||moved?`<button type="button" class="${btn('ghost','sm')} text-fg-muted" data-fb-reset="${id}">Clear all</button>`:''}
    <span class="ml-auto flex items-center gap-2">${right}</span></div>`};

/* editor popover for one field */
function fieldEditor(id,fd){const s=tv(id);const rows=FBROWS[id]();const fields=FBFIELDS[id];
  if(fd.type==='multi'){const v=s.f[fd.k]||new Set();const q=(s._pq||'').toLowerCase();const opts=facet(id,rows,fields,fd);const shown=opts.filter(o=>!q||String(o[1]).toLowerCase().includes(q)||String(o[0]).toLowerCase().includes(q));
    return `<div class="flex items-center justify-between px-3 pb-1 pt-3"><b class="text-label text-fg-muted">${fd.label}</b>${v.size?`<button type="button" class="text-caption font-medium text-fg-secondary hover:text-fg" data-fe-none="${id}|${fd.k}">Clear</button>`:''}</div>
    ${opts.length>7?`<div class="px-3 pb-2"><label class="flex h-8 items-center gap-2 rounded-md border border-line-control bg-surface-sunken px-2 text-fg-muted">${ic('search',16,1,16)}<input data-keep="fe-q" data-autofocus class="min-w-0 flex-1 bg-transparent text-body text-fg outline-none placeholder:text-fg-muted" placeholder="Search ${fd.label.toLowerCase()}" value="${esc(s._pq||'')}" data-fe-q="${id}|${fd.k}"></label></div>`:''}
    <div class="flex-1 overflow-auto px-1 pb-1" data-scroll role="listbox" aria-multiselectable="true" aria-label="${fd.label}">${shown.length?shown.map(o=>`<label class="flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 text-body hover:bg-surface-muted ${o[2]?'':'text-fg-disabled'}"><input type="checkbox" class="checkbox" data-keep="opt-${esc(o[0])}" data-fe-opt="${id}|${fd.k}" value="${esc(o[0])}" ${v.has(o[0])?'checked':''}>${o[3]||''}<span class="min-w-0 flex-1 truncate">${esc(o[1])}</span><span class="font-mono text-micro text-fg-muted">${fmtN(o[2])}</span></label>`).join(''):`<p class="px-3 py-6 text-center text-caption text-fg-muted">No ${fd.label.toLowerCase()} matches “${esc(s._pq)}”.</p>`}</div>
    ${fd.hint?`<p class="border-t border-line px-3 py-2 text-caption text-fg-muted">${fd.hint}</p>`:''}`}
  if(fd.type==='range'){const v=s.f[fd.k]||[null,null];const u=fd.unit||'';
    return `<div class="px-3 pb-3 pt-3"><b class="mb-2 block text-label text-fg-muted">${fd.label}${fd.unitLabel?` · ${fd.unitLabel}`:''}</b>
      <div class="grid grid-cols-2 gap-2"><label class="block"><span class="mb-1 block text-caption text-fg-muted">From</span><input class="${FIELD_SM}" inputmode="decimal" data-keep="fe-min" data-autofocus data-fe-min="${id}|${fd.k}" value="${v[0]??''}" placeholder="${u}0"></label><label class="block"><span class="mb-1 block text-caption text-fg-muted">To</span><input class="${FIELD_SM}" inputmode="decimal" data-keep="fe-max" data-fe-max="${id}|${fd.k}" value="${v[1]??''}" placeholder="Any"></label></div>
      <div class="mt-3 flex flex-wrap gap-1.5">${(fd.presets||[]).map(([l,a,b])=>`<button type="button" class="h-7 rounded-full bg-surface-sunken px-2.5 text-caption text-fg-secondary hover:text-fg aria-pressed:bg-primary aria-pressed:text-primary-fg" aria-pressed="${v[0]===a&&v[1]===b}" data-fe-preset="${id}|${fd.k}|${a??''}|${b??''}">${l}</button>`).join('')}</div>
      <p class="mt-3 text-caption text-fg-muted" aria-live="polite">${v[0]!=null&&v[1]!=null&&v[0]>v[1]?`From is more than To, so this shows ${u}${fmtN(v[1])}–${u}${fmtN(v[0])}. `:''}${fmtN(applyFilters(id,rows,fields).length)} match</p></div>`}
  if(fd.type==='time'){const v=s.f[fd.k]||'today';const r=parseR(v);
    const cnt=t=>{const m=t[3]!=null?t[3]:-1;for(let d=m;d<=0;d++)if(!dayMade(d))return '';return fmtN(rows.filter(t[2]).length)};
    const presets=TIMEP.map(t=>`<button type="button" role="radio" aria-checked="${v===t[0]}" data-fe-time="${id}|${fd.k}|${t[0]}" class="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-body hover:bg-surface-muted"><span class="grid size-4 shrink-0 place-items-center rounded-full border border-line-control ${v===t[0]?'border-[5px] border-fg':''}"></span>${t[1]}<span class="ml-auto font-mono text-micro text-fg-muted">${cnt(t)}</span></button>`).join('');
    /* calendar */
    const mo=s._calM??0;const base=dayDate(0);const first=new Date(base.getFullYear(),base.getMonth()+mo,1);const days=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();const lead=(first.getDay()+6)%7;
    const off=dt=>Math.round((dt-dayDate(0))/864e5);const A=s._calA;const minOff=-(KEEP_DAYS-1);
    let cells='';for(let i=0;i<lead;i++)cells+='<span></span>';
    for(let dd=1;dd<=days;dd++){const o=off(new Date(first.getFullYear(),first.getMonth(),dd));const dis=o>0||o<minOff;const inR=r&&o>=r[0]&&o<=r[1];const edge=r&&(o===r[0]||o===r[1]);const pend=A!=null&&o===A;
      const far=A!=null&&Math.abs(o-A)>=MAXR;
      cells+=`<button type="button" ${dis||far?'disabled':''} data-cal-day="${id}|${fd.k}|${o}" aria-label="${dayDate(o).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}" aria-pressed="${!!(edge||pend)}" class="h-8 rounded-md text-caption tabular-nums ${edge||pend?'bg-primary font-medium text-primary-fg':inR?'bg-surface-sunken text-fg':o===0?'font-medium text-fg ring-1 ring-inset ring-line-strong hover:bg-surface-muted':'text-fg-secondary hover:bg-surface-muted'} disabled:text-fg-muted/40 disabled:hover:bg-transparent">${dd}</button>`}
    const hint=A!=null?`${dayLbl(A,1)} · ${fmtN(rows.filter(timePred(v)).length)} payments. Pick another day for a range, up to ${MAXR} days.`:r?`${r[1]-r[0]+1} day${r[1]>r[0]?'s':''} · ${fmtN(rows.filter(timePred(v)).length)} payments`:'Pick a day, or a first and last day';
    return `<div class="grid sm:grid-cols-[16rem_minmax(0,1fr)]"><div class="px-1 py-2 sm:border-r sm:border-line" role="radiogroup" aria-label="${fd.label}">${presets}</div>
      <div class="px-3 pb-3 pt-2 max-sm:border-t max-sm:border-line"><div class="mb-1 flex items-center"><b class="flex-1 text-body font-medium">${first.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</b><button type="button" class="${btn('ghost','icon-sm')}" data-cal-nav="${id}|${fd.k}|-1" aria-label="Previous month" ${off(first)<=minOff?'disabled':''}>${ic('left',16,1,16)}</button><button type="button" class="${btn('ghost','icon-sm')}" data-cal-nav="${id}|${fd.k}|1" aria-label="Next month" ${mo>=0?'disabled':''}>${ic('right',16,1,16)}</button></div>
      <div class="grid grid-cols-7 gap-0.5 text-center">${['Mo','Tu','We','Th','Fr','Sa','Su'].map(x=>`<span class="py-1 text-micro text-fg-muted">${x}</span>`).join('')}${cells}</div>
      <p class="mt-2 text-caption text-fg-muted" aria-live="polite">${hint}</p><p class="mt-1 text-caption text-fg-muted">Payments are searchable here for ${KEEP_DAYS} days. Older ones are in monthly reports.</p></div></div>`}
  return ''}
const FBROWS={},FBFIELDS={};
window.registerFilters=(id,rowsFn,fields)=>{FBROWS[id]=rowsFn;FBFIELDS[id]=fields};
function addMenu(id){const s=tv(id);const fields=FBFIELDS[id].filter(fd=>!fd.pinned);const q=(s._aq||'').toLowerCase();const l=fields.filter(fd=>!q||fd.label.toLowerCase().includes(q));
  return `<div class="px-3 pb-2 pt-3"><label class="flex h-8 items-center gap-2 rounded-md border border-line-control bg-surface-sunken px-2 text-fg-muted">${ic('search',16,1,16)}<input data-keep="fa-q" data-autofocus class="min-w-0 flex-1 bg-transparent text-body text-fg outline-none placeholder:text-fg-muted" placeholder="Filter by…" value="${esc(s._aq||'')}" data-fa-q="${id}"></label></div>
  <div class="flex-1 overflow-auto px-1 pb-1" data-scroll>${l.map(fd=>`<button type="button" class="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-body hover:bg-surface-muted" data-fa-pick="${id}|${fd.k}">${ic(fd.icon||'filter',18)}<span class="flex-1">${fd.label}</span>${isActive(fd,s.f[fd.k])?`<span class="size-1.5 rounded-full bg-accent"></span>`:''}</button>`).join('')||`<p class="px-3 py-6 text-center text-caption text-fg-muted">Nothing matches.</p>`}</div>`}
const fdOf=(id,k)=>FBFIELDS[id].find(f=>f.k===k);
/* One way to open a field editor, from "Add filter" or from its chip. The chip stays on the bar while the editor is open,
   even if every option is unticked; an empty filter is dropped, and a reversed range tidied, only when the editor closes. */
function openEditor(id,k){const s=tv(id),fd=fdOf(id,k);s._pq='';
  if(!fd.pinned&&s._open!==k){s._open=k;window.rerender&&window.rerender()}
  openPop('#fb-'+id+'-'+k,'fe-'+id+'-'+k,()=>fieldEditor(id,fd),fd.type==='time'?{width:'min(40rem,calc(100vw - 1rem))',maxH:'calc(100vh - 2rem)'}:{});
  popOnClose=()=>{s._open=null;const v=s.f[k];if(v!=null&&!isActive(fd,v))delete s.f[k];else if(fd.type==='range'&&v)s.f[k]=[...rangeOf(v)];window.rerender&&window.rerender();return '#fb-'+id+'-add'}}
const changed=id=>{const s=tv(id);s.page=1;s.sel.clear();s.allSel=false;s.view=null;window.rerender&&window.rerender();refreshPop()};
let qT;
document.addEventListener('input',e=>{const t=e.target;const d=t.dataset;
  if(d.fbQ){const s=tv(d.fbQ);s.q=t.value;clearTimeout(qT);qT=setTimeout(()=>{const pos=t.selectionStart;changed(d.fbQ);const n=document.querySelector(`[data-fb-q="${d.fbQ}"]`);if(n){n.focus();n.setSelectionRange(pos,pos)}},160);return}
  if(d.feQ){const [id]=d.feQ.split('|');tv(id)._pq=t.value;refreshPop();return}
  if(d.faQ){tv(d.faQ)._aq=t.value;refreshPop();return}
  if(d.feMin||d.feMax){const [id,k]=(d.feMin||d.feMax).split('|');const s=tv(id);const v=s.f[k]?[...s.f[k]]:[null,null];const n=t.value.replace(/[^0-9.]/g,'');v[d.feMin?0:1]=n===''?null:+n;s.f[k]=v;clearTimeout(qT);qT=setTimeout(()=>changed(id),250);return}
});
document.addEventListener('change',e=>{const t=e.target;const d=t.dataset;
  if(d.feOpt){const [id,k]=d.feOpt.split('|');const s=tv(id);const fd=fdOf(id,k);const v=new Set(s.f[k]||[]);let val=t.value;const o=fd.opts&&fd.opts.find(o=>String(o[0])===val);if(o)val=o[0];else if(fd.numeric)val=+val;t.checked?v.add(val):v.delete(val);s.f[k]=v;changed(id);return}
});
document.addEventListener('click',e=>{const t=e.target.closest('[data-fb-edit],[data-fb-clear],[data-fb-add],[data-fb-reset],[data-fa-pick],[data-fe-none],[data-fe-preset],[data-fe-time]');if(!t)return;const d=t.dataset;
  if(d.fbEdit){const [id,k]=d.fbEdit.split('|');const key='fe-'+id+'-'+k;if(popKey===key){closePop();return}openEditor(id,k);return}
  if(d.fbClear){const [id,k]=d.fbClear.split('|');delete tv(id).f[k];closePop();changed(id);return}
  if(d.fbAdd){const id=d.fbAdd;tv(id)._aq='';if(popKey==='fa-'+id){closePop();return}openPop('#fb-'+id+'-add','fa-'+id,()=>addMenu(id),{width:'16rem'});return}
  if(d.fbReset){const s=tv(d.fbReset);FBFIELDS[d.fbReset].forEach(fd=>{if(!fd.pinned)delete s.f[fd.k];else if(fd.def!=null)s.f[fd.k]=fd.def});s._calA=null;s._calM=0;s.q='';closePop();changed(d.fbReset);return}
  if(d.faPick){const [id,k]=d.faPick.split('|');const fd=fdOf(id,k);const s=tv(id);
    if(!isActive(fd,s.f[k]))s.f[k]=fd.type==='multi'?new Set():fd.type==='range'?[null,null]:fd.type==='time'?'today':'';
    closePop();openEditor(id,k);return}
  if(d.feNone){const [id,k]=d.feNone.split('|');tv(id).f[k]=new Set();changed(id);const f=pop.querySelector('[data-fe-opt],[data-fe-q]');f&&f.focus();return}
  if(d.fePreset){const [id,k,a,b]=d.fePreset.split('|');tv(id).f[k]=[a===''?null:+a,b===''?null:+b];changed(id);return}
  if(d.feTime){const [id,k,v]=d.feTime.split('|');setTime(id,k,v,()=>changed(id));return}
});
document.addEventListener('click',e=>{const t=e.target.closest('[data-cal-day],[data-cal-nav]');if(!t)return;e.stopPropagation();const d=t.dataset;
  if(d.calNav){const [id,k,x]=d.calNav.split('|');const s=tv(id);s._calM=(s._calM??0)+(+x);refreshPop();return}
  const [id,k,x]=d.calDay.split('|');const s=tv(id);const o=+x;
  if(s._calA==null){setTime(id,k,`r:${o}:${o}`,()=>{s._calA=o;changed(id)});return}
  const a=Math.min(s._calA,o),b=Math.max(s._calA,o);setTime(id,k,`r:${a}:${b}`,()=>changed(id))});
/* drop empty filters when their editor closes */
const _close=closePop;window.closePop=closePop;

/* ---------- Dropdown (single select menu) ---------- */
/* Dropdown({ id, value, options:[[value,label,hint?]], label, icon, width }) — writes into window.DD[id] and calls onPick */
window.DD={};const DDF={};
window.Dropdown=({id,value,options,label='',icon='',cls='',size='sm',onPick,placeholder='Select'})=>{DDF[id]={options,onPick};const o=options.find(o=>o[0]===value);
  return `<button type="button" class="${btn('secondary',size,cls,'trailing')}" id="dd-${id}" data-dd="${id}" data-pop-anchor="dd-${id}" aria-haspopup="listbox">${icon?ic(icon,16,1.2,16):''}${label?`<span class="text-fg-muted">${label}</span>`:''}<span>${esc(o?o[1]:placeholder)}</span>${ic('down',16,1.2,16)}</button>`};
document.addEventListener('click',e=>{const t=e.target.closest('[data-dd],[data-dd-pick]');if(!t)return;
  if(t.dataset.dd){const id=t.dataset.dd;const f=DDF[id];if(popKey==='dd-'+id){closePop();return}
    openPop('#dd-'+id,'dd-'+id,()=>`<div class="flex-1 overflow-auto p-1" data-scroll role="listbox">${f.options.map(o=>o[0]==='—'?`<div class="my-1 border-t border-line"></div>`:`<button type="button" role="option" data-dd-pick="${id}|${esc(o[0])}" class="flex min-h-9 w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-body hover:bg-surface-muted">${o[3]||''}<span class="flex-1"><span class="block">${esc(o[1])}</span>${o[2]?`<span class="block text-caption text-fg-muted">${esc(o[2])}</span>`:''}</span></button>`).join('')}</div>`,{width:'16rem'});return}
  if(t.dataset.ddPick){const [id,...v]=t.dataset.ddPick.split('|');const val=v.join('|');closePop();DDF[id]&&DDF[id].onPick&&DDF[id].onPick(val)}
});

/* ---------- table: header, rows, pagination, bulk ---------- */
/* DataTable({ id, rows, cols:[{k,label,cell(row),sort(row),num,cls,hide,always}], href(row), selectable, bulk:[[key,label,icon]], empty }) */
/* Sorting. defSort is the order the rows already come in (e.g. newest first); it shows as sorted, and a column's third click returns to it.
   Text sorts A→Z first, numbers high→low first. Text compares like a person reads it (Álvaro next to Alex), and ties keep the default order. */
const COLL=new Intl.Collator('en',{sensitivity:'base',numeric:true});
const cmp=(x,y)=>x==null||x===''?(y==null||y===''?0:1):y==null||y===''?-1:typeof x==='string'||typeof y==='string'?COLL.compare(String(x),String(y)):x-y;
const firstDir=c=>c.num?-1:1;const DTS={};
window.DataTable=({id,rows,cols,href,selectable,bulk=[],empty='',total,caption='',defSort=null,fixed=false})=>{const s=tv(id);DTS[id]={cols,defSort};
  const vis=cols.filter(c=>c.always||(s.cols?s.cols.has(c.k):!c.hide));
  let list=rows;if(s.sort){const c=cols.find(c=>c.k===s.sort[0]);if(c&&c.sort){const dir=s.sort[1];list=rows.map((r,i)=>[c.sort(r),i,r]).sort((a,b)=>{const d=cmp(a[0],b[0]);return d?(a[0]==null||a[0]===''||b[0]==null||b[0]===''?d:d*dir):a[1]-b[1]}).map(x=>x[2])}else s.sort=null}
  const eff=s.sort||defSort;
  const pages=Math.max(1,Math.ceil(list.length/s.size));if(s.page>pages)s.page=pages;
  const page=list.slice((s.page-1)*s.size,s.page*s.size);
  const pageIds=page.map(r=>r.id);const allOnPage=pageIds.length&&pageIds.every(x=>s.sel.has(x)||s.allSel);
  const nSel=s.allSel?list.length:s.sel.size;
  s._list=list;
  const th=c=>{const on=eff&&eff[0]===c.k;const dir=on?eff[1]:firstDir(c);
    const grip=fixed?`<span class="absolute inset-y-0 ${c===vis[vis.length-1]&&!filler?'right-0':'-right-1'} z-[1] w-2 cursor-col-resize touch-none outline-none before:absolute before:inset-y-2 before:left-[3px] before:w-0.5 before:rounded-full before:bg-transparent hover:before:bg-line-strong focus-visible:before:bg-accent data-dragging:before:bg-accent max-sm:hidden" role="separator" aria-orientation="vertical" tabindex="0" aria-label="Resize ${esc(c.label)} column" aria-valuenow="${Math.round(cwOf(c)||0)}" title="Drag to resize · double-click to reset" data-cw-grip="${id}|${c.k}"></span>`:'';
    return `<th class="${fixed?'relative':''} ${c.num?'num':''} ${c.cls||''}" ${c.sort?`aria-sort="${on?(dir>0?'ascending':'descending'):'none'}"`:''}>${c.sort?`<button type="button" class="group/s inline-flex items-center gap-1 rounded-xs align-middle hover:text-fg focus-visible:text-fg ${on?'text-fg':''} ${c.num?'flex-row-reverse':''}" data-tv-sort="${id}|${c.k}">${c.label}<span class="grid size-3.5 place-items-center ${on?'':'opacity-0 group-hover/s:opacity-60 group-focus-visible/s:opacity-60'}" aria-hidden="true">${ic(dir<0?'chevron-down':'chevron-up',14,1.2,14)}</span></button>`:c.label}${grip}</th>`};
  /* fixed: column widths don't change with what's on the page, so sorting and paging never shift columns. From sm up only; phones scroll sideways as before. */
  /* widths the user dragged win over the defaults; the one column without a default width soaks up spare room,
     and once that column has been sized too, an empty filler column does it, so no column changes size behind the one being dragged */
  if(fixed&&s.cw===undefined){try{s.cw=JSON.parse(localStorage.getItem('sy-cw-'+id)||'{}')}catch(e){s.cw={}}}
  const cwOf=c=>fixed&&s.cw[c.k]||c.w;const filler=fixed&&vis.every(c=>cwOf(c));
  const wsum=fixed?vis.reduce((a,c)=>a+(cwOf(c)||120),selectable?48:0):0;
  const colg=fixed?`<colgroup>${selectable?'<col class="sm:w-(--cw)" style="--cw:48px">':''}${vis.map(c=>`<col data-cw="${c.k}"${cwOf(c)?` class="sm:w-(--cw)" style="--cw:${cwOf(c)}px"`:''}>`).join('')}${filler?'<col>':''}</colgroup>`:'';
  const bulkBar=selectable&&nSel?`<div class="sticky top-0 z-10 mb-2 flex flex-wrap items-center gap-3 rounded-md bg-bar ring-1 ring-inset ring-bar-line px-3 py-2 text-body text-bar-fg" role="region" aria-label="Bulk actions"><b class="font-medium">${fmtN(nSel)} selected</b>${!s.allSel&&allOnPage&&list.length>page.length?`<button type="button" class="text-caption underline underline-offset-2 opacity-80 hover:opacity-100" data-tv-allsel="${id}">Select all ${fmtN(list.length)} that match</button>`:''}<span class="ml-auto flex flex-wrap gap-1">${bulk.map(([k,l,i])=>`<button type="button" class="${btn('inverse-ghost','sm','','leading')}" data-tv-bulk="${id}|${k}">${ic(i,16,1.2,16)}${l}</button>`).join('')}<button type="button" class="${btn('inverse-ghost','sm')}" data-tv-clear="${id}">Clear</button></span></div>`:'';
  if(!rows.length)return bulkBar+empty;
  return `${bulkBar}<div class="overflow-x-auto"><table class="data-table group max-sm:min-w-160 ${fixed?'sm:table-fixed sm:min-w-(--tw)':''}" ${fixed?`style="--tw:${wsum}px"`:''} ${caption?`aria-label="${esc(caption)}"`:''}>${colg}<thead><tr>${selectable?`<th class="w-8"><input type="checkbox" class="checkbox" aria-label="Select this page" data-tv-page="${id}" ${allOnPage?'checked':''}></th>`:''}${vis.map(th).join('')}${filler?'<th aria-hidden="true"></th>':''}</tr></thead><tbody>
  ${page.map(r=>`<tr ${href?`data-go="${href(r)}" tabindex="0"`:''} ${s.sel.has(r.id)||s.allSel?'data-selected':''}>${selectable?`<td><input type="checkbox" class="checkbox" aria-label="Select ${esc(r.id)}" data-tv-row="${id}|${esc(r.id)}" ${s.sel.has(r.id)||s.allSel?'checked':''}></td>`:''}${vis.map(c=>`<td class="${c.num?'num':''} ${c.tdcls||''}">${c.cell(r)}</td>`).join('')}${filler?'<td></td>':''}</tr>`).join('')}
  </tbody></table></div>${Pagination(id,list.length,total)}`};
window.Pagination=(id,n,total)=>{const s=tv(id);const pages=Math.max(1,Math.ceil(n/s.size));const p=s.page;
  const nums=[];const add=x=>{if(!nums.includes(x))nums.push(x)};add(1);for(let i=p-1;i<=p+1;i++)if(i>1&&i<pages)add(i);if(pages>1)add(pages);
  const pb=(x,lbl,dis,cur)=>`<button type="button" class="grid h-8 min-w-8 place-items-center rounded-md px-2 font-mono text-micro ${cur?'bg-surface-raised text-fg shadow-raised':'text-fg-secondary hover:bg-surface-sunken'} disabled:pointer-events-none disabled:opacity-40" ${dis?'disabled':''} ${cur?'aria-current="page"':''} data-tv-page-go="${id}|${x}" aria-label="${lbl}">${typeof lbl==='string'&&lbl.length>3?ic(x<p?'left':'right',16,1.2,16):lbl}</button>`;
  let last=0,h='';nums.sort((a,b)=>a-b).forEach(x=>{if(x-last>1)h+=`<span class="px-1 text-fg-muted">…</span>`;h+=pb(x,String(x),false,x===p);last=x});
  return `<div class="flex flex-wrap items-center gap-3 px-1 pt-3 text-caption text-fg-muted"><span>${n?`${fmtN((p-1)*s.size+1)}–${fmtN(Math.min(p*s.size,n))} of ${fmtN(n)}`:'0 results'}${total&&total!==n?` · ${fmtN(total)} in total`:''}</span>
    <span class="ml-auto flex items-center gap-2">Rows ${Dropdown({id:'size-'+id,value:String(s.size),options:[['25','25'],['50','50'],['100','100']],onPick:v=>{s.size=+v;s.page=1;rerender()}})}</span>
    <nav class="flex items-center gap-1" aria-label="Pages">${pb(p-1,'Previous page',p<=1)}${h}${pb(p+1,'Next page',p>=pages)}</nav></div>`};
document.addEventListener('click',e=>{const t=e.target.closest('[data-tv-sort],[data-tv-page-go],[data-tv-allsel],[data-tv-clear],[data-tv-bulk]');if(!t)return;const d=t.dataset;e.stopPropagation();
  if(d.tvSort){const [id,k]=d.tvSort.split('|');const s=tv(id);const D=DTS[id]||{cols:[]};const c=D.cols.find(c=>c.k===k)||{};const def=D.defSort;const f=firstDir(c);
    /* default column: toggles between its default order and the reverse. Other columns: first order → reverse → back to default */
    if(def&&def[0]===k)s.sort=s.sort&&s.sort[0]===k&&s.sort[1]!==def[1]?null:[k,-def[1]];
    else s.sort=!s.sort||s.sort[0]!==k?[k,f]:s.sort[1]===f?[k,-f]:null;
    s.page=1;s.view=null;rerender();return}
  if(d.tvPageGo){const [id,x]=d.tvPageGo.split('|');tv(id).page=+x;rerender();const m=document.querySelector('#main [data-fb="'+id+'"]')||document.querySelector('#main');m&&m.scrollIntoView({block:'start'});return}
  if(d.tvAllsel){tv(d.tvAllsel).allSel=true;rerender();return}
  if(d.tvClear){const s=tv(d.tvClear);s.sel.clear();s.allSel=false;rerender();return}
  if(d.tvBulk){const [id,k]=d.tvBulk.split('|');window.onBulk&&window.onBulk(id,k);return}
},true);
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;
  if(d.tvRow){const [id,rid]=d.tvRow.split('|');const s=tv(id);if(s.allSel){s.allSel=false;(s._list||[]).forEach(r=>s.sel.add(r.id))}t.checked?s.sel.add(rid):s.sel.delete(rid);rerender();return}
  if(d.tvPage){const s=tv(d.tvPage);const ids=[...document.querySelectorAll(`[data-tv-row^="${d.tvPage}|"]`)].map(x=>x.dataset.tvRow.split('|')[1]);if(t.checked)ids.forEach(x=>s.sel.add(x));else{s.allSel=false;ids.forEach(x=>s.sel.delete(x))}rerender();return}
});
/* row checkbox clicks must not open the row */
document.addEventListener('click',e=>{if(e.target.closest('[data-tv-row],[data-tv-page]'))e.stopPropagation()},true);

/* ---------- ColumnPicker ---------- */
window.ColumnPicker=(id,cols)=>`<button type="button" class="${btn('ghost','sm','','leading')}" data-colp="${id}" id="colp-${id}" data-pop-anchor="colp-${id}">${ic('columns',16,1.2,16)}Columns</button>`;
const COLS={};window.registerCols=(id,cols)=>COLS[id]=cols;
document.addEventListener('click',e=>{const t=e.target.closest('[data-colp],[data-colp-reset]');if(!t)return;
  if(t.dataset.colp){const id=t.dataset.colp;if(popKey==='colp-'+id){closePop();return}
    openPop('#colp-'+id,'colp-'+id,()=>{const s=tv(id);const cols=COLS[id];const on=c=>c.always||(s.cols?s.cols.has(c.k):!c.hide);
      return `<div class="px-3 pb-1 pt-3 text-label text-fg-muted">Show columns</div><div class="flex-1 overflow-auto px-1" data-scroll>${cols.map(c=>`<label class="flex h-9 items-center gap-2.5 rounded-md px-2 text-body ${c.always?'text-fg-muted':'cursor-pointer hover:bg-surface-muted'}"><input type="checkbox" class="checkbox" data-colp-c="${id}|${c.k}" ${on(c)?'checked':''} ${c.always?'disabled':''}>${c.label||c.name}${c.always?'<span class="ml-auto text-caption">Always</span>':''}</label>`).join('')}</div><div class="border-t border-line p-2"><button type="button" class="${btn('ghost','sm','w-full justify-center')}" data-colp-reset="${id}">Reset to default</button></div>`},{width:'15rem'});return}
  if(t.dataset.colpReset){const s=tv(t.dataset.colpReset);s.cols=null;s.cw={};try{localStorage.removeItem('sy-cw-'+t.dataset.colpReset)}catch(e){}rerender();refreshPop()}
});
document.addEventListener('change',e=>{const d=e.target.dataset;if(!d.colpC)return;const [id,k]=d.colpC.split('|');const s=tv(id);const cols=COLS[id];if(!s.cols)s.cols=new Set(cols.filter(c=>!c.hide).map(c=>c.k));e.target.checked?s.cols.add(k):s.cols.delete(k);rerender();refreshPop()});

/* ---------- SavedViews ---------- */
/* views: [{id,name,f:{...},q,sort,builtin}] stored per table */
const VIEWS={};
const loadViews=(id,builtin)=>{if(VIEWS[id])return VIEWS[id];let mine=[];try{mine=JSON.parse(localStorage.getItem('sy-views-'+id)||'[]')}catch(e){}VIEWS[id]=[...builtin,...mine];return VIEWS[id]};
const saveMine=id=>{try{localStorage.setItem('sy-views-'+id,JSON.stringify(VIEWS[id].filter(v=>!v.builtin).map(v=>({...v,f:Object.fromEntries(Object.entries(v.f).map(([k,x])=>[k,x instanceof Set?{set:[...x]}:x]))}))))}catch(e){}};
const revive=f=>Object.fromEntries(Object.entries(f||{}).map(([k,x])=>[k,x&&x.set?new Set(x.set):Array.isArray(x)?x:x instanceof Set?new Set(x):x]));
window.SavedViews=(id,builtin)=>{const s=tv(id);const vs=loadViews(id,BUILT[id]||builtin);const cur=vs.find(v=>v.id===s.view);
  return `<button type="button" class="${btn('secondary','sm','','trailing')}" data-sv="${id}" id="sv-${id}" data-pop-anchor="sv-${id}">${ic('bookmark',16,1.2,16)}${esc(cur?cur.name:'Views')}${ic('down',16,1.2,16)}</button>`};
const BUILT={};window.registerViews=(id,b)=>BUILT[id]=b;
document.addEventListener('click',e=>{const t=e.target.closest('[data-sv],[data-sv-pick],[data-sv-save],[data-sv-del]');if(!t)return;const d=t.dataset;
  if(d.sv){const id=d.sv;if(popKey==='sv-'+id){closePop();return}openPop('#sv-'+id,'sv-'+id,()=>{const s=tv(id);const vs=loadViews(id,BUILT[id]||[]);
    return `<div class="px-3 pb-1 pt-3 text-label text-fg-muted">Saved views</div><div class="flex-1 overflow-auto px-1" data-scroll>${vs.map(v=>`<div class="flex items-center rounded-md hover:bg-surface-muted ${s.view===v.id?'bg-surface-muted':''}"><button type="button" class="flex min-h-9 flex-1 items-center gap-2.5 px-2.5 py-1.5 text-left text-body" data-sv-pick="${id}|${v.id}">${ic(v.builtin?'bookmark':'user',16,1,16)}<span class="flex-1"><span class="block">${esc(v.name)}</span>${v.sub?`<span class="block text-caption text-fg-muted">${esc(v.sub)}</span>`:''}</span>${s.view===v.id?ic('check',16,1.2,16):''}</button>${v.builtin?'':`<button type="button" class="${btn('ghost','icon-sm')}" data-sv-del="${id}|${v.id}" aria-label="Delete view ${esc(v.name)}">${ic('trash',16,1,16)}</button>`}</div>`).join('')}</div>
    <div class="border-t border-line p-2"><button type="button" class="${btn('ghost','sm','w-full','leading')}" data-sv-save="${id}">${ic('plus',16,1.2,16)}Save current filters as a view</button></div>`},{width:'18rem'});return}
  if(d.svPick){const [id,vid]=d.svPick.split('|');const v=loadViews(id,BUILT[id]||[]).find(v=>v.id===vid);const s=tv(id);
    const keep=Object.fromEntries(Object.entries(s.f).filter(([k])=>(FBFIELDS[id]||[]).find(f=>f.k===k&&f.pinned)));
    s.f={...keep,...revive(v.f)};s.q=v.q||'';s.sort=v.sort||null;s.page=1;s.sel.clear();s.allSel=false;closePop();rerender();s.view=vid;rerender();return}
  if(d.svDel){const [id,vid]=d.svDel.split('|');VIEWS[id]=VIEWS[id].filter(v=>v.id!==vid);saveMine(id);if(tv(id).view===vid)tv(id).view=null;rerender();refreshPop();return}
  if(d.svSave){const id=d.svSave;closePop();modal('Save this view','Saves the filters, search and sort you have now. Only you see it.','Save view',()=>{const n=(document.getElementById('svN').value||'My view').trim();const s=tv(id);const v={id:'v'+Date.now(),name:n,f:Object.fromEntries(Object.entries(s.f).filter(([k])=>!(FBFIELDS[id]||[]).find(f=>f.k===k&&f.pinned))),q:s.q,sort:s.sort};VIEWS[id].push(v);saveMine(id);s.view=v.id;rerender();toast('View saved',`“${n}” is in Views.`,false)},`<div class="mt-4">${Label('Name','svN')}${Input({id:'svN',value:'',placeholder:'e.g. UK cards declined today'})}</div>`);setTimeout(()=>document.getElementById('svN')?.focus(),60)}
});
let MINW=72,drag=null;
/* ---------- column resizing ----------
   Drag a header's right edge (or focus it and use ← →, Shift for bigger steps). Double-click resets that column.
   While dragging only the <col> width changes, so nothing re-renders and nothing else moves. Widths are kept on this device. */
const colEl=(tb,k)=>tb.querySelector(`col[data-cw="${k}"]`);
const setW=(tb,k,w)=>{const c=colEl(tb,k);c.classList.add('sm:w-(--cw)');c.style.setProperty('--cw',w+'px');
  const sum=[...tb.querySelectorAll('col')].reduce((a,x)=>a+(parseFloat(x.style.getPropertyValue('--cw'))||0),0);tb.style.setProperty('--tw',Math.round(sum+(tb.querySelector('col[data-cw]:not([style])')?120:0))+'px')};
const save=(id,k,w)=>{const s=tv(id);s.cw=s.cw||{};if(w==null)delete s.cw[k];else s.cw[k]=Math.round(w);try{localStorage.setItem('sy-cw-'+id,JSON.stringify(s.cw))}catch(e){}};
const minOf=th=>{const b=th.querySelector('button');return Math.max(MINW,b?Math.ceil(b.scrollWidth)+34:MINW)};
document.addEventListener('pointerdown',e=>{const g=e.target.closest('[data-cw-grip]');if(!g||e.button!==0)return;e.preventDefault();e.stopPropagation();
  const [id,k]=g.dataset.cwGrip.split('|');const th=g.parentElement,tb=th.closest('table');
  drag={id,k,g,tb,x:e.clientX,w:th.getBoundingClientRect().width,min:minOf(th)};
  g.setPointerCapture(e.pointerId);g.setAttribute('data-dragging','');document.documentElement.style.cursor='col-resize';document.body.style.userSelect='none'},true);
document.addEventListener('pointermove',e=>{if(!drag)return;const w=Math.max(drag.min,Math.min(900,drag.w+e.clientX-drag.x));drag.cur=w;setW(drag.tb,drag.k,w);drag.g.setAttribute('aria-valuenow',Math.round(w))});
const end=()=>{if(!drag)return;drag.g.removeAttribute('data-dragging');document.documentElement.style.cursor='';document.body.style.userSelect='';
  if(drag.cur!=null){save(drag.id,drag.k,drag.cur);window._cwJust=Date.now()}const {id,k,cur}=drag;drag=null;
  /* sizing the column that had no default width adds the filler column: re-render once so it appears */
  if(cur!=null){const D=DTS[id];const c=D&&D.cols.find(c=>c.k===k);if(c&&!c.w)rerender()}};
document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
/* a drag that ends over a header must not count as a sort click */
document.addEventListener('click',e=>{if(window._cwJust&&Date.now()-window._cwJust<250&&e.target.closest('thead')){e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('dblclick',e=>{const g=e.target.closest('[data-cw-grip]');if(!g)return;const [id,k]=g.dataset.cwGrip.split('|');save(id,k,null);rerender()});
document.addEventListener('keydown',e=>{const g=e.target.closest&&e.target.closest('[data-cw-grip]');if(!g||!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();
  const [id,k]=g.dataset.cwGrip.split('|');const th=g.parentElement,tb=th.closest('table');
  if(e.key==='Home'){save(id,k,null);rerender();return}
  const w=Math.max(minOf(th),Math.min(900,th.getBoundingClientRect().width+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?48:12)));setW(tb,k,w);save(id,k,w);g.setAttribute('aria-valuenow',Math.round(w))});

}
