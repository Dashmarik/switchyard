{
/* =====================================================================
   v4 additions: system messages (toasts, confirmations, banners,
   exports), payments handlers, and the new screens.
   ===================================================================== */
const $=s=>document.querySelector(s);
const sum=(l,f)=>l.reduce((a,x)=>a+f(x),0);
const eur=v=>'€'+Math.round(v).toLocaleString('en-GB');
const eurM=v=>v>=1e6?'€'+(v/1e6).toFixed(2)+'M':v>=1e4?'€'+(v/1e3).toFixed(1)+'k':eur(v);
window.eur=eur;window.eurM=eurM;

/* ---------- toasts: stack of up to 3, with progress and actions ---------- */
document.body.insertAdjacentHTML('beforeend',`<div id="toasts" class="pointer-events-none fixed bottom-6 right-6 z-50 flex w-[28rem] max-w-[calc(100vw-2rem)] flex-col-reverse gap-2" aria-live="polite"></div>`);
let tid=0;
const TT={ok:['check','bg-notice-subtle text-notice-fg'],info:['info','bg-surface-sunken text-fg-secondary'],warn:['alert','bg-warning-subtle text-warning-fg'],err:['x','bg-danger-subtle text-danger-fg'],work:['refresh','bg-surface-sunken text-fg-secondary'],dl:['dl','bg-notice-subtle text-notice-fg']};
/* toastX({ title, body, tone: ok|info|warn|err|work|dl, actions, progress 0–1, sticky }) → id */
window.toastX=({title,body='',tone='ok',actions='',progress=null,sticky=false,id})=>{const k=id||'t'+(++tid);let el=document.getElementById(k);
  const [i,c]=TT[tone]||TT.ok;
  const html=`<span class="grid size-8 shrink-0 place-items-center rounded-full ${c}">${ic(i,16,1.2,16)}</span><div class="min-w-0 flex-1"><b class="block text-body font-medium">${title}</b>${body?`<span class="block text-caption text-fg-muted">${body}</span>`:''}${progress!=null?`<div class="mt-2 h-1 overflow-hidden rounded-full bg-surface-sunken" role="progressbar" aria-valuenow="${Math.round(progress*100)}" aria-valuemin="0" aria-valuemax="100"><i class="block h-full rounded-full bg-accent transition-[width] duration-300" style="width:${Math.round(progress*100)}%"></i></div>`:''}${actions?`<div class="mt-2 flex flex-wrap gap-2">${actions}</div>`:''}</div><button type="button" aria-label="Close" data-tx-close="${k}" class="self-start text-fg-muted hover:text-fg">${ic('x',16,1,16)}</button>`;
  if(!el){el=document.createElement('div');el.id=k;el.className='pointer-events-auto flex gap-3 rounded-lg bg-surface-raised p-4 shadow-floating ring-1 ring-line transition-all duration-200 translate-y-2 opacity-0';el.setAttribute('role','status');$('#toasts').prepend(el);requestAnimationFrame(()=>el.classList.remove('translate-y-2','opacity-0'));
    const all=$('#toasts').children;if(all.length>3)all[all.length-1].remove()}
  el.innerHTML=html;clearTimeout(el._t);if(!sticky&&progress==null)el._t=setTimeout(()=>closeT(k),6000);return k};
const closeT=k=>{const el=document.getElementById(k);if(!el)return;el.classList.add('opacity-0','translate-y-2');setTimeout(()=>el.remove(),200)};
window.closeToast=closeT;
document.addEventListener('click',e=>{const t=e.target.closest('[data-tx-close]');if(t)closeT(t.dataset.txClose)});
/* route the old toast() through the stack too */
window.toast=(t,p,undo=true)=>toastX({title:t,body:p,actions:undo?`<button type="button" class="${btn('secondary','sm')}" data-tx-undo>Undo</button>`:''});
document.addEventListener('click',e=>{const t=e.target.closest('[data-tx-undo]');if(t){const el=t.closest('[id]');closeT(el.id);toastX({title:'Undone',body:'Nothing was changed.',tone:'info'})}});
/* run a fake job with a progress toast, then fn(final) */
window.runJob=({title,steps=10,ms=180,body=i=>`${i} of ${steps}`,done})=>{const k=toastX({title,body:body(0),tone:'work',progress:0,sticky:true});let i=0;
  const tick=()=>{i=Math.min(steps,i+Math.max(1,Math.round(steps/8)));toastX({id:k,title,body:body(i),tone:'work',progress:i/steps,sticky:true});if(i<steps)setTimeout(tick,ms);else setTimeout(()=>{closeT(k);done&&done()},250)};setTimeout(tick,ms)};

/* ---------- confirmations ---------- */
/* confirmX({ title, body, ok, danger, extra, typeToConfirm, onOk }) — Destructive ones ask you to type a word */
window.confirmX=({title,body,ok='Confirm',danger=false,extra='',typeToConfirm='',onOk,cancel='Cancel'})=>{
  const cb=$('#modS [data-close]');if(cb)cb.textContent=cancel;
  modal(title,body,ok,()=>onOk&&onOk(),`${extra}${typeToConfirm?`<div class="mt-4">${Label(`Type <b class="font-mono text-micro">${typeToConfirm}</b> to confirm`,'cfIn')}${Input({id:'cfIn',autocomplete:'off','data-confirm-word':typeToConfirm})}</div>`:''}`);
  const okb=$('#modOk');okb.className=btn(danger?'danger-solid':'primary');okb.disabled=!!typeToConfirm;
  if(typeToConfirm)setTimeout(()=>$('#cfIn')?.focus(),40)};
document.addEventListener('input',e=>{const w=e.target.dataset.confirmWord;if(w!=null){$('#modOk').disabled=e.target.value.trim()!==w}});

/* ---------- downloads ---------- */
const csvCell=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
/* file saves: the artifact viewer's downloads capability when present, a plain link otherwise */
let DLNS;const dlns=()=>DLNS!==undefined?Promise.resolve(DLNS):(window.claude&&claude.use?claude.use('downloads').catch(()=>null):Promise.resolve(null)).then(n=>DLNS=n||null);
window.saveFile=async(filename,blob,onDone)=>{const ns=await dlns();
  if(ns){try{await ns.save({filename,data:blob});onDone&&onDone()}catch(err){const c=err&&err.code;if(c==='declined')return;toastX({title:'Couldn’t save the file',body:c==='rate_limited'?'Another save is open. Try again in a moment.':'Saving files isn’t available in this view.',tone:'err'})}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();a.remove();onDone&&onDone()};
const SAVES={};let saveN=0;
window.downloadCSV=(name,head,rows)=>{const csv=[head,...rows].map(r=>r.map(csvCell).join(',')).join('\n');const k='f'+(++saveN);SAVES[k]=[name,new Blob([csv],{type:'text/csv'})];return `<button type="button" class="${btn('primary','sm','','leading')}" data-save="${k}">${ic('dl',16,1.2,16)}Download</button>`};
document.addEventListener('click',e=>{const t=e.target.closest('[data-save]');if(!t)return;const f=SAVES[t.dataset.save];if(f)saveFile(f[0],f[1])});
const payCSV=l=>[['Payment','Date','Time','Customer','Customer ID','Country','Type','Method','Card','Provider','Rule','Status','Decline code','Decline reason','Amount','Currency','Amount EUR','Fee EUR'],l.map(p=>[p.id,(d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`)(dayDate(p.day)),p.t,p.cu,p.cuId,p.c,p.type,p.m,p.last4?`${p.bin}••${p.last4}`:'',PV[p.prov]?PV[p.prov].n:'',p.r,ST[p.st][1],p.code,p.reason,p.a.toFixed(2),p.ccy,p.eur.toFixed(2),p.fee.toFixed(2)])];
window.exportPayments=(list,label)=>runJob({title:`Preparing ${label}`,steps:list.length,ms:list.length>2000?220:120,body:i=>`${fmtN(i)} of ${fmtN(list.length)} rows`,done:()=>{const [h,r]=payCSV(list);
  toastX({title:'Export ready',body:`${fmtN(list.length)} rows · CSV · the link works for 7 days`,tone:'dl',sticky:true,actions:downloadCSV(`switchyard-payments-${list.length}.csv`,h,r)});
  window.pushNote&&pushNote(['payments','dl','accent','Export ready',`${label[0].toUpperCase()+label.slice(1)}, ${fmtN(list.length)} rows. The link works for 7 days.`,'11:02',1,'',''])}});

/* ---------- payments: tabs, export, bulk ---------- */
const selected=id=>{const s=tv(id);return s.allSel?(s._list||[]):(s._list||[]).filter(r=>s.sel.has(r.id)).concat([...s.sel].filter(x=>!(s._list||[]).some(r=>r.id===x)).map(x=>PAYS.find(p=>p.id===x)).filter(Boolean))};
document.addEventListener('click',e=>{const t=e.target.closest('[data-pst],[data-export]');if(!t)return;
  if(t.dataset.pst){const s=tv('pay');const k=t.dataset.pst;if(k==='all')delete s.f.st;else s.f.st=new Set([k]);s.page=1;s.sel.clear();s.allSel=false;s.view=null;rerender();return}
  if(t.dataset.export==='pay'){const l=applyFilters('pay',PAYS,window.PAY_FIELDS||[]);exportPayments(tv('pay')._list||l,'payments export');return}
});
window.onBulk=(id,k)=>{
  if(id==='pay'){const l=selected('pay');
    if(k==='export'){exportPayments(l,'selected payments');return}
    if(k==='retry'){const ok=l.filter(p=>p.st==='fail'&&p.soft&&p.prov!=='—');const no=l.length-ok.length;
      if(!ok.length){toastX({title:'Nothing to retry',body:'Only soft declines can be retried. Hard declines are never sent again.',tone:'warn'});return}
      confirmX({title:`Retry ${fmtN(ok.length)} payment${ok.length>1?'s':''}?`,body:`Each one goes to the next healthy provider with a new idempotency key. Customers aren’t charged twice.${no?` ${fmtN(no)} of the ${fmtN(l.length)} selected can’t be retried: they succeeded or were hard declines.`:''}`,ok:`Retry ${fmtN(ok.length)}`,
        extra:`<div class="mt-4 rounded-md bg-surface-panel p-3 text-caption text-fg-muted ring-1 ring-inset ring-line">${DataList([['Soft declines',fmtN(ok.length)],['Value',eur(sum(ok,p=>p.eur))],['Sent to','Checkout.com, then Nuvei']])}</div>`,
        onOk:()=>runJob({title:'Retrying payments',steps:ok.length,body:i=>`${fmtN(i)} of ${fmtN(ok.length)} sent`,done:()=>{const a=Math.round(ok.length*.62);ok.forEach((p,i)=>{if(i<a){const nx=['checkout','nuvei','adyen'].find(x=>!p.route.includes(x))||'nuvei';p.st='cas';p.route=[...p.route,nx];p.prov=nx;p.note=`Retried in bulk, approved on ${PV[nx].n}`}});tv('pay').sel.clear();tv('pay').allSel=false;rerender();
          toastX({title:'Retry finished',body:`${fmtN(a)} approved, ${fmtN(ok.length-a)} declined again.`,tone:ok.length-a?'warn':'ok',sticky:true,actions:`<a class="${btn('secondary','sm')}" href="#payments-recovered" data-tx-close-nav>See recovered</a>`});
          window.pushNote&&pushNote(['payments','retry',ok.length-a?'warning':'accent','Bulk retry finished',`${fmtN(a)} of ${fmtN(ok.length)} approved. ${fmtN(ok.length-a)} declined again.`,'11:02',1,'#payments-recovered','See recovered'])}})});return}
    if(k==='refund'){const ok=l.filter(p=>(p.st==='ok'||p.st==='cas')&&p.type==='Deposit');const big=ok.filter(p=>p.eur>1170);const no=l.length-ok.length;
      if(!ok.length){toastX({title:'Nothing to refund',body:'Only approved deposits can be refunded.',tone:'warn'});return}
      confirmX({title:`Refund ${fmtN(ok.length)} deposit${ok.length>1?'s':''}?`,danger:true,typeToConfirm:ok.length>=10?'REFUND':'',body:`The money goes back to each customer’s card or account in 1–3 days. This can’t be undone.${big.length?` ${fmtN(big.length)} over £1,000 go to Approvals first.`:''}${no?` ${fmtN(no)} selected can’t be refunded.`:''}`,ok:`Refund ${eur(sum(ok,p=>p.eur))}`,
        onOk:()=>runJob({title:'Sending refunds',steps:ok.length,body:i=>`${fmtN(i)} of ${fmtN(ok.length)}`,done:()=>{ok.filter(p=>p.eur<=1170).forEach(p=>{p.st='ref';p.note='Refunded in bulk'});tv('pay').sel.clear();tv('pay').allSel=false;rerender();
          toastX({title:'Refunds sent',body:`${fmtN(ok.length-big.length)} refunded${big.length?`, ${fmtN(big.length)} waiting in Approvals`:''}.`,sticky:true})}})});return}
  }
  window.onBulk2&&window.onBulk2(id,k);
};
document.addEventListener('click',e=>{const t=e.target.closest('[data-tx-close-nav]');if(t){const el=t.closest('[id]');el&&closeT(el.id)}});


/* =====================================================================
   Overview widgets: three pinned by default, the rest in a library.
   Customise → pin, unpin, drag to reorder. Saved on this device.
   ===================================================================== */
const SV=(w,h,inner,label)=>`<svg viewBox="0 0 ${w} ${h}" class="block h-auto w-full" role="img" aria-label="${esc(label)}">${inner}</svg>`;
const MONO='font-family="IBM Plex Mono,ui-monospace,monospace"';
const hourly=(list,f=()=>1)=>{const H=Array(24).fill(0);list.forEach(p=>H[Math.floor(p.ts/3600)]+=f(p));return H};
const goPay=(f)=>`data-wgo='${JSON.stringify(f)}'`;
document.addEventListener('click',e=>{const t=e.target.closest('[data-wgo]');if(!t)return;const f=JSON.parse(t.dataset.wgo);const s=tv('pay');s.f={};Object.entries(f).forEach(([k,v])=>s.f[k]=Array.isArray(v)&&k!=='amount'?new Set(v):v);s.q='';s.page=1;s.view=null;const r=window.OVR;setTimeFilter('pay','time',r==='t'?'today':r==='7'?'7d':'r:-29:0',()=>{location.hash='#payments'})});
const barRow=(label,val,max,right,attrs='',tone='bg-fg-secondary',sub='')=>`<button type="button" class="group block w-full rounded-md px-2 py-1.5 text-left hover:bg-surface-muted" ${attrs}><span class="mb-1 flex items-baseline gap-2 text-caption"><span class="min-w-0 flex-1 truncate text-fg">${label}</span>${sub?`<span class="text-fg-muted">${sub}</span>`:''}<span class="font-mono text-micro text-fg-secondary">${right}</span></span>${PixelMeter(Math.max(.015,val/max),{cols:44,rows:3,tone:/danger/.test(tone)?"danger":/warning/.test(tone)?"warning":/highlight|success/.test(tone)?"highlight":"accent",seed:String(label).length,label:Math.round(val/max*100)+"% of the top value"})}</button>`;


/* per-day status bars for a rule in the period view */
const hsh=x=>{x=Math.imul(x^0x9e3779b9,2654435761)>>>0;x^=x>>>13;return (Math.imul(x,1274126177)>>>0)/4294967296};
window.DayBars=(r,P,full)=>{const k=[...r.id].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7);
  const v=P.days.map(d=>{if(!r.r.length)return 'ok';if(r.id==='uk-cards'&&dayBad(d))return 'fail';if(r.id==='mc-test'&&d>=-5)return 'attention';return hsh(k+d*97)<.06?'warning':'ok'});
  const HB={ok:'bg-fg-secondary',fail:'bg-danger',attention:'bg-highlight',warning:'bg-warning'};const w=P.N>7?'w-1':'w-2.5';
  return `<span class="${full?'grid':'inline-grid grid-flow-col grid-rows-3 gap-px'}" ${full?`style="grid-template-columns:repeat(${v.length},5px);grid-template-rows:repeat(3,5px);grid-auto-flow:column;gap:1px"`:''} role="img" aria-label="Last ${P.N} days: ${v.filter(x=>x==='fail').length} days with a provider dip">${v.map((x,i)=>[0,1,2].map(()=>`<i class="block ${full?'size-[5px]':P.N>7?'size-1.5':'size-2.5'} rounded-[1px] ${HB[x]}" title="${dayLbl(P.days[i],1)}"></i>`).join('')).join('')}</span>`};
/* the hero chart, by day */
const HWD=Array.from({length:24},(_,h)=>Math.exp(-((h-10)**2)/18)*.9+Math.exp(-((h-19)**2)/10)*.55+.08);
const FRAC=(()=>{const now=11+2/60;let a=0,t=0;HWD.forEach((w,h)=>{t+=w;a+=h+1<=now?w:h<now?w*(now-h):0});return a/t})();
window.drawPeriod=(W,H,v,P)=>{const MONO='IBM Plex Mono,ui-monospace,monospace',SANS='IBM Plex Sans,sans-serif';
  if(v==='pixels'){/* provider rows × days, each day a small block of squares; dip days in red, weekends thinner */
    const L=W<520?8:112,R=12,T=16,Bm=24,cw=W-L-R,ch=H-T-Bm,D=P.days.length,sub=D>7?2:6,cols=D*sub,cs=cw/cols,sz=cs*.82,rows=window.OVP.length,rpr=Math.max(2,Math.floor((ch/rows-6)/cs));
    const hs=a=>{let x=Math.sin(a*12.9898)*43758.5453;return x-Math.floor(x)};let g='';
    window.OVP.forEach(([n,,k],i)=>{const top=T+i*(ch/rows)+3;
      P.days.forEach((d,j)=>{const wd=dayDate(d).getDay(),wk=wd===0||wd===6,bad=k==='adyen'&&dayBad(d),rec=k==='checkout'&&dayBad(d),dens=wk?.45:.85;
        const tone=bad?'var(--color-danger)':rec?'var(--color-highlight)':'var(--color-accent)';
        for(let c=0;c<sub;c++)for(let y=0;y<rpr;y++){const lit=hs(i*991+j*57+c*13+y*7)<dens;const x=L+(j*sub+c)*cs;
          g+=`<rect x="${x.toFixed(1)}" y="${(top+y*cs).toFixed(1)}" width="${sz.toFixed(1)}" height="${sz.toFixed(1)}" rx="${(sz*.18).toFixed(1)}" fill="${tone}" opacity="${lit?(d===0?.6:.95):.12}"/>`}});
      if(L>20)g+=`<text x="0" y="${top+rpr*cs/2+4}" font-size="12" fill="var(--color-fg-secondary)" font-family="${SANS}">${n}</text>`});
    const every=D>7?5:1;P.days.forEach((d,j)=>{if(j%every===0||d===0)g+=`<text x="${L+(j*sub+sub/2)*cs}" y="${H-4}" font-size="11" text-anchor="middle" fill="var(--color-fg-muted)" font-family="${MONO}">${d===0?'today':dayLbl(d)}</text>`});
    return g}
  const L=W<520?8:112,R=W<520?12:(v==='ridge'?110:140),T=16,Bm=24,cw=W-L-R,ch=H-T-Bm,N=P.N;const X=i=>L+i/(N-1)*cw;let g='';
  P.days.forEach((d,i)=>{if(N===7||i%5===4||i===N-1){const dt=dayDate(d);g+=`<text x="${X(i)}" y="${H-4}" font-size="11" text-anchor="middle" fill="var(--color-fg-muted)" font-family="${MONO}">${d===0?'today':N===7?dt.toLocaleDateString('en-GB',{weekday:'short'})+' '+dt.getDate():dt.getDate()+' '+dt.toLocaleDateString('en-GB',{month:'short'})}</text>`}
    if(v!=='ridge'&&(dayDate(d).getDay()===6||dayDate(d).getDay()===0)){g+=`<rect x="${X(i)-cw/(N-1)/2}" y="${T-6}" width="${cw/(N-1)}" height="${ch+6}" fill="var(--color-surface-sunken)" opacity=".55"/>`}});
  /* 5-row rule: the four biggest providers, the rest summed into one row */
  const OV=[['others','Pix, Trustly, BVNK'],['truelayer','TrueLayer'],['nuvei','Nuvei'],['checkout','Checkout.com'],['adyen','Adyen']];
  const pd=(d,k)=>k==='others'?{n:['ebanx','trustly','bvnk'].reduce((a,x)=>a+provDay(d,x).n,0)}:provDay(d,k);
  if(v==='ridge'){const rows=OV.length,rh=ch/rows;const ser=OV.map(([k])=>P.days.map(d=>{const x=pd(d,k);return d===0?x.n/FRAC:x.n}));const mx=Math.max(...ser.flat());
    OV.forEach(([k,n],ri)=>{const base=T+rh*(ri+1)-4,amp=rh*1.05;const sr=ser[ri],lo=Math.min(...sr)*.8,hi=Math.max(...sr);const y=v=>base-(v-lo)/(hi-lo||1)*amp;const pts=ser[ri].map((v,i)=>`${X(i).toFixed(1)},${y(v).toFixed(1)}`);
      const solid=pts.slice(0,-1),last=pts.slice(-2);
      g+=`<path d="M${X(0)},${base} L${pts.join(' L')} L${X(N-1)},${base}Z" fill="var(--color-surface-raised)" opacity=".9"/><polyline points="${solid.join(' ')}" fill="none" stroke="var(--color-fg)" stroke-width="1.2" stroke-linejoin="round"/><polyline points="${last.join(' ')}" fill="none" stroke="var(--color-fg-muted)" stroke-width="1.2" stroke-dasharray="2 3"/>`;
      if(L>20){const tot=sum(P.days,d=>pd(d,k).n);g+=`<text x="0" y="${base-12}" font-size="12" fill="var(--color-fg-secondary)" font-family="${SANS}">${n}</text><text x="0" y="${base+2}" font-size="11" fill="var(--color-fg-muted)" font-family="${MONO}">${fmtN(tot)}</text>`}
      if(k==='adyen')P.days.forEach((d,i)=>{if(dayBad(d))g+=`<circle cx="${X(i)}" cy="${y(ser[ri][i])}" r="3" fill="var(--color-danger)"/>`});
      if(k==='adyen'&&W>=520)g+=`<text x="${X(N-1)+8}" y="${base-6}" font-size="11" fill="var(--color-danger-fg)" font-family="${SANS}">● dip days</text>`;
    });
    if(W>=520)g+=`<text x="${X(N-1)+8}" y="${T+8}" font-size="11" fill="var(--color-fg-muted)" font-family="${SANS}">today, projected</text>`;
  }else{const KS=[['truelayer','var(--color-fg-secondary)',1.1],['checkout','var(--color-highlight)',1.8],['nuvei','var(--color-fg-secondary)',1.1],['adyen','var(--color-danger)',1.8]];
    const ser=KS.map(([k])=>P.days.map(d=>provDay(d,k).rate));const lo=Math.floor((Math.min(...ser.flat())-.01)*50)/50,hi=1;const Y=p=>T+(1-(p-lo)/(hi-lo))*ch;
    for(let p=Math.ceil(lo*20)/20;p<=1.0001;p+=.05)g+=`<line x1="${L}" x2="${W-R}" y1="${Y(p)}" y2="${Y(p)}" stroke="var(--color-line)"/>${L>20?`<text x="${L-8}" y="${Y(p)+4}" font-size="11" text-anchor="end" fill="var(--color-fg-muted)" font-family="${MONO}">${Math.round(p*100)}%</text>`:''}`;
    const used=[];KS.forEach(([k,c,w],j)=>{g+=`<polyline points="${ser[j].map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
      if(W>=520){let ly=Y(ser[j][N-1]);while(used.some(u=>Math.abs(u-ly)<14))ly+=14;used.push(ly);g+=`<text x="${X(N-1)+6}" y="${ly+4}" font-size="12" fill="var(--color-fg-secondary)" font-family="${SANS}">${PV[k].n} · ${(ser[j][N-1]*100).toFixed(1)}%</text>`}});}
  return g};

/* ---------- overview period: Today · 7 days · 30 days ---------- */
window.OVR='t';
const _pc={};
window.ovPeriod=()=>{const r=window.OVR;if(r==='t')return null;if(_pc[r])return _pc[r];const N=r==='7'?7:30;
  const ds=[],pv=[];for(let d=-(N-1);d<=0;d++)ds.push(dayStats(d));for(let d=-(2*N-1);d<=-N;d++)pv.push(dayStats(d));
  const tot={};['n','ok','cas','fail','pend','ref','abn','appr','eur','uk'].forEach(k=>tot[k]=sum(ds,x=>x[k]||0));tot.uk=sum(ds,x=>x.d===0?212:x.d===-1?96:x.uk);tot.rate=tot.appr/tot.n;
  const prevRate=sum(pv,x=>x.appr)/sum(pv,x=>x.n);
  return _pc[r]={N,ds,tot,prevRate,days:ds.map(x=>x.d),prevDays:pv.map(x=>x.d)}};
let POOL=null;
const WC=()=>{const P=ovPeriod();if(!P)return {per:false,L:TODAY,k:1,K:x=>x,lbl:'today',Lbl:'Today',tot:STATS};
  POOL=POOL||TODAY.concat(YDAY);const k=P.tot.n/POOL.length;return {per:true,L:POOL,k,K:x=>Math.round(x*k),lbl:`last ${P.N} days`,Lbl:`${P.N} days`,tot:P.tot,days:P.days,prevDays:P.prevDays,avgDay:P.tot.n/P.N}};
window.WC=WC;
document.addEventListener('click',e=>{const t=e.target.closest('[data-ovrt]');if(!t)return;window.ovRT=t.dataset.ovrt;rerender()});
document.addEventListener('click',e=>{const t=e.target.closest('[data-ovr]');if(!t)return;window.OVR=t.dataset.ovr;rerender()});
/* Widget rule: at most 5 rows. A longer list shows 4 rows and a 5th "N more" row that opens the full page. */
window.LIMIT=5;
const capL=window.capL=l=>l.length>LIMIT?[l.slice(0,LIMIT-1),l.slice(LIMIT-1)]:[l,[]];
const MoreRow=window.MoreRow=(txt,go)=>`<button type="button" class="mt-0.5 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-caption text-fg-secondary hover:bg-surface-muted hover:text-fg" data-go="${go}"><span class="flex-1">${txt}</span>${ic('arrow',13)}</button>`;
const WIDGETS={
 decline:{t:'Decline reasons',d:'Why payments failed, by issuer and bank code. Click a reason to see the payments.',size:'m',r:()=>{const C=WC();const f=C.L.filter(p=>p.st==='fail'||p.st==='cas');const m={};f.forEach(p=>{const k=p.reason||'Unknown';m[k]=m[k]||{n:0,code:p.code,soft:p.soft};m[k].n++});const l=Object.entries(m).sort((a,b)=>b[1].n-a[1].n);const [top,rest]=capL(l);const max=top[0][1].n;
   return top.map(([k,v])=>barRow(`<span class="font-mono text-micro text-fg-muted">${v.code}</span> ${esc(k)}`,v.n,max,fmtN(C.K(v.n)),goPay({reason:[k]}),v.soft?'bg-fg-secondary':'bg-danger',v.soft?'soft':'hard')).join('')+(rest.length?barRow(`Others (${rest.length})`,sum(rest,x=>x[1].n),max,fmtN(C.K(sum(rest,x=>x[1].n))),goPay({st:['fail']}),'bg-fg-muted'):'')+`<p class="mt-2 px-2 text-caption text-fg-muted">${C.per?`${C.Lbl} · estimated from the last two days. `:''}Includes ${fmtN(C.K(C.L.filter(p=>p.st==='cas').length))} first attempts that were recovered.</p>`}},
 status:{t:'Volume by status',d:'Payments per hour, split by outcome.',size:'m',r:()=>{const C=WC();const hs=Array.from({length:24},()=>({ok:0,cas:0,fail:0,other:0}));(C.per?YDAY:TODAY).forEach(p=>{const h=hs[Math.floor(p.ts/3600)];if(p.st==='ok'||p.st==='ref')h.ok++;else if(p.st==='cas')h.cas++;else if(p.st==='fail')h.fail++;else h.other++});const max=Math.max(...hs.map(h=>h.ok+h.cas+h.fail+h.other));
   const W=360,H=150,bw=W/24-3,cell=bw/2,sq=cell-1.1,NR=Math.floor((H-20)/cell),per=max/NR;let g='';hs.forEach((h,i)=>{
     /* squares, 2 per hour across; each square is max/NR payments; a non-zero recovery or failure always gets one */
     const n={ok:Math.round(h.ok/per*2),cas:h.cas?Math.max(1,Math.round(h.cas/per*2)):0,fail:h.fail?Math.max(1,Math.round(h.fail/per*2)):0,other:Math.round(h.other/per*2)};let k0=0;const x0=i*W/24+1.5;
     const future=!C.per&&i*3600>NOWS;
     for(let r=0;r<NR;r++)for(let c=0;c<2;c++){const idx=r*2+c;let col=null,acc=0;for(const [k,cc] of [['ok','var(--color-fg-secondary)'],['cas','var(--color-highlight)'],['fail','var(--color-danger)'],['other','var(--color-line-strong)']]){acc+=n[k];if(idx<acc){col=cc;break}}
       g+=`<rect x="${(x0+c*cell).toFixed(1)}" y="${(H-16-(r+1)*cell).toFixed(1)}" width="${sq.toFixed(1)}" height="${sq.toFixed(1)}" rx=".7" fill="${col||'var(--color-fg-muted)'}" opacity="${col?1:future?.05:.08}"/>`}if(i%3===0)g+=`<text x="${i*W/24+bw/2+1.5}" y="${H-2}" font-size="10" text-anchor="middle" fill="var(--color-fg-muted)" ${MONO}>${String(i).padStart(2,'0')}</text>`});
   const S=C.tot;return (C.per?`<p class="mb-2 text-caption text-fg-muted">An average day in the ${C.lbl}</p>`:'')+SV(W,H,g,'Payments per hour by status')+`<div class="mt-3 flex flex-wrap gap-3 text-caption text-fg-muted">${[['Approved','bg-fg-secondary',S.ok+S.ref],['Recovered','bg-highlight',S.cas],['Failed','bg-danger',S.fail],['Pending or abandoned','bg-line-strong',S.pend+S.abn]].map(([l,c,n])=>`<span class="flex items-center gap-1.5"><i class="size-2 rounded-full ${c}"></i>${l} <b class="font-mono text-micro font-normal text-fg-secondary">${fmtN(n)}</b></span>`).join('')}</div>`}},
 currency:{t:'Currency mix',d:'Approved value by currency, deposits against withdrawals, in EUR.',size:'m',r:()=>{const C=WC();const m={};C.L.filter(p=>p.st==='ok'||p.st==='cas').forEach(p=>{m[p.ccy]=m[p.ccy]||{d:0,w:0,n:0};m[p.ccy][p.type==='Deposit'?'d':'w']+=p.eur;m[p.ccy].n++});const l=Object.entries(m).sort((a,b)=>(b[1].d+b[1].w)-(a[1].d+a[1].w));const tot=sum(l,x=>x[1].d+x[1].w);const max=l[0][1].d+l[0][1].w;
   return `<div class="mb-3 flex items-baseline justify-between"><span class="text-heading">${eurM(C.k*tot)}</span><span class="text-caption text-fg-muted">${l.length} currencies · net in ${eurM(C.k*sum(l,x=>x[1].d-x[1].w))}</span></div>`+capL(l)[0].map(([k,v])=>`<button type="button" class="block w-full rounded-md px-2 py-1.5 text-left hover:bg-surface-muted" ${goPay({ccy:[k]})}><span class="mb-1 flex items-baseline gap-2 text-caption"><b class="w-9 font-mono text-micro font-medium text-fg">${k}</b><span class="flex-1 text-fg-muted">${((v.d+v.w)/tot*100).toFixed(1)}%</span><span class="font-mono text-micro text-fg-secondary">${eurM(C.k*v.d)} in · ${eurM(C.k*v.w)} out</span></span><span class="block">${PixelSplit(v.d,v.w,max,{label:`${k}: deposits and withdrawals`})}</span></button>`).join('')+(l.length>LIMIT?MoreRow(`${l.length-LIMIT+1} more currencies`,'#payments'):'')+`<div class="mt-3 flex gap-3 px-2 text-caption text-fg-muted"><span class="flex items-center gap-1.5"><i class="size-2 rounded-full bg-fg-secondary"></i>Deposits</span><span class="flex items-center gap-1.5"><i class="size-2 rounded-full bg-accent"></i>Withdrawals</span></div>`}},
 peak:{t:'Peak hours',d:'Payments per hour. Shows when to staff the ops desk and schedule maintenance.',size:'m',r:()=>{const C=WC();const a=hourly(TODAY),b=C.per?hourly(YDAY).map(v=>Math.round(v*C.avgDay/YDAY.length)):hourly(YDAY);const max=Math.max(...a,...b);const W=360,H=150;let g='';const X=i=>i*W/24+W/48,Y=v=>H-18-v/max*(H-28);
   a.forEach((v,i)=>{if(v)g+=`<rect x="${i*W/24+2}" y="${Y(v).toFixed(1)}" width="${W/24-4}" height="${(H-18-Y(v)).toFixed(1)}" fill="var(--color-fg-secondary)" rx="1"/>`});
   g+=`<polyline points="${b.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--color-highlight)" stroke-width="1.5" stroke-dasharray="3 3"/>`;
   for(let i=0;i<24;i+=3)g+=`<text x="${X(i)}" y="${H-3}" font-size="10" text-anchor="middle" fill="var(--color-fg-muted)" ${MONO}>${String(i).padStart(2,'0')}</text>`;
   const pk=a.indexOf(Math.max(...a)),ypk=b.indexOf(Math.max(...b));
   return SV(W,H,g,'Payments per hour')+`<div class="mt-3 grid grid-cols-2 gap-3 text-caption"><div><span class="text-fg-muted">Busiest hour today</span><b class="block font-medium">${String(pk).padStart(2,'0')}:00 · ${fmtN(a[pk])}</b></div><div><span class="text-fg-muted">${C.per?`Average day, ${C.lbl}`:'Yesterday’s peak'}</span><b class="block font-medium">${String(ypk).padStart(2,'0')}:00 · ${fmtN(b[ypk])}</b></div></div>`}},
 providers:{t:'Provider performance',d:'Approval rate and volume per provider, against the period before.',size:'m',r:()=>{const C=WC();const ks=['adyen','checkout','nuvei','truelayer','trustly','ebanx','bvnk','wise'];
   return `<div class="grid grid-cols-[minmax(0,1fr)_3.5rem_4rem] gap-x-3 px-2 pb-1 text-caption text-fg-muted"><span>Provider</span><span class="text-right">${C.Lbl}</span><span class="text-right">Approved</span></div>`+capL(ks)[0].map(k=>{let a,d;if(C.per){const cur=C.days.map(x=>provDay(x,k)),prv=C.prevDays.map(x=>provDay(x,k));const n=sum(cur,x=>x.n),r=sum(cur,x=>x.n*x.rate)/n,pr=sum(prv,x=>x.n*x.rate)/sum(prv,x=>x.n);a={n,rate:r};d=(r-pr)*100}else{a=agg(TODAY.filter(p=>p.prov===k));const b=agg(YDAY.filter(p=>p.prov===k));d=(a.rate-b.rate)*100}return `<button type="button" class="grid w-full grid-cols-[minmax(0,1fr)_3.5rem_4rem] items-center gap-x-3 rounded-md px-2 py-1.5 text-left text-caption hover:bg-surface-muted" ${goPay({prov:[k]})}><span class="flex min-w-0 items-center gap-2">${ProviderLogo(k)}<span class="truncate text-fg">${PV[k].n}</span></span><span class="text-right font-mono text-micro text-fg-secondary">${fmtN(a.n)}</span><span class="text-right"><b class="font-medium tabular-nums">${(a.rate*100).toFixed(1)}%</b><span class="block font-mono text-micro ${d<-1?'text-danger-fg':'text-fg-muted'}">${d>=0?'+':''}${d.toFixed(1)} pt</span></span></button>`}).join('')+MoreRow(`${ks.length-LIMIT+1} more providers`,'#providers')}},
 methods:{t:'Method performance',d:'Approval, volume and lost value per payment method.',size:'m',r:()=>{const C=WC();const m={};C.L.forEach(p=>{m[p.mg]=m[p.mg]||[];m[p.mg].push(p)});const l=Object.entries(m).map(([k,v])=>[k,agg(v),sum(v.filter(p=>p.st==='fail'),p=>p.eur),v[0]]).sort((a,b)=>b[1].n-a[1].n);
   return `<div class="grid grid-cols-[minmax(0,1fr)_3.5rem_3.5rem_4rem] gap-x-3 px-2 pb-1 text-caption text-fg-muted"><span>Method</span><span class="text-right">${C.Lbl}</span><span class="text-right">OK</span><span class="text-right">Lost</span></div>`+capL(l)[0].map(([k,a,lost,p])=>`<button type="button" class="grid w-full grid-cols-[minmax(0,1fr)_3.5rem_3.5rem_4rem] items-center gap-x-3 rounded-md px-2 py-1.5 text-left text-caption hover:bg-surface-muted" ${goPay({mg:[k]})}><span class="flex min-w-0 items-center gap-2">${MethodLogo(k==='Card'?'visa':methodKey(p))}<span class="truncate text-fg">${k}</span></span><span class="text-right font-mono text-micro text-fg-secondary">${fmtN(C.K(a.n))}</span><span class="text-right font-medium tabular-nums">${(a.rate*100).toFixed(1)}%</span><span class="text-right font-mono text-micro text-danger-fg">${eurM(C.k*lost)}</span></button>`).join('')+(l.length>LIMIT?MoreRow(`${l.length-LIMIT+1} more methods`,'#checkout'):'')}},
 avgvalue:{t:'Average payment value',d:'Mean approved deposit per hour, in EUR.',size:'m',r:()=>{const f=l=>{const s=hourly(l.filter(p=>p.type==='Deposit'&&(p.st==='ok'||p.st==='cas')),p=>p.eur),n=hourly(l.filter(p=>p.type==='Deposit'&&(p.st==='ok'||p.st==='cas')));return s.map((v,i)=>n[i]?v/n[i]:null)};const a=f(TODAY),b=f(YDAY);const max=Math.max(...a.filter(Boolean),...b.filter(Boolean));const W=360,H=140,X=i=>i*W/23,Y=v=>H-18-v/max*(H-28);
   const line=(l,c,d='')=>`<polyline points="${l.map((v,i)=>v==null?'':`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).filter(Boolean).join(' ')}" fill="none" stroke="${c}" stroke-width="1.6" ${d}/>`;let g=line(b,'var(--color-fg-muted)','stroke-dasharray="3 3"')+line(a,'var(--color-fg)');for(let i=0;i<24;i+=3)g+=`<text x="${X(i)}" y="${H-3}" font-size="10" text-anchor="middle" fill="var(--color-fg-muted)" ${MONO}>${String(i).padStart(2,'0')}</text>`;
   const ta=agg(TODAY.filter(p=>p.type==='Deposit'));const avg=sum(TODAY.filter(p=>p.type==='Deposit'&&(p.st==='ok'||p.st==='cas')),p=>p.eur)/(ta.ok+ta.cas);return `<div class="mb-2 flex items-baseline justify-between"><span class="text-heading">${eur(avg)}</span><span class="text-caption text-fg-muted">today · dashed is ${WC().per?'an average day':'yesterday'}</span></div>`+SV(W,H,g,'Average deposit by hour')}},
 velocity:{t:'Payments per minute',d:'Always live: the last hour, minute by minute. A sudden drop usually means a provider or the cashier is down.',size:'m',r:()=>{const m=Array(60).fill(0);TODAY.filter(p=>p.ts>=NOWS-3600).forEach(p=>{const i=Math.min(59,Math.floor((p.ts-(NOWS-3600))/60));m[i]++});const max=Math.max(...m);const W=360,H=110;let g='';m.forEach((v,i)=>{g+=`<rect x="${i*W/60+.5}" y="${H-14-v/max*(H-20)}" width="${W/60-1.5}" height="${v/max*(H-20)}" fill="${i>=40&&i<=43?'var(--color-highlight)':'var(--color-fg-secondary)'}" rx=".5"/>`});g+=`<text x="0" y="${H-1}" font-size="10" fill="var(--color-fg-muted)" ${MONO}>10:02</text><text x="${W}" y="${H-1}" font-size="10" text-anchor="end" fill="var(--color-fg-muted)" ${MONO}>11:02</text>`;
   const last5=sum(m.slice(-5),x=>x)/5;return `<div class="mb-2 flex items-baseline justify-between"><span class="text-heading">${last5.toFixed(1)}<span class="text-body text-fg-muted"> / min</span></span><span class="text-caption text-fg-muted">peak ${max} · avg ${(sum(m,x=>x)/60).toFixed(1)}</span></div>`+SV(W,H,g,'Payments per minute, last hour')}},
 countries:{t:'Top countries',d:'Where payments come from, with approval rate.',size:'m',r:()=>{const C=WC();const m={};C.L.forEach(p=>{m[p.c]=m[p.c]||[];m[p.c].push(p)});const l=Object.entries(m).map(([k,v])=>[k,agg(v)]).sort((a,b)=>b[1].n-a[1].n);const [top,rest]=capL(l);const max=top[0][1].n;
   return top.map(([k,a])=>barRow(`${COUNTRY[k]} <span class="font-mono text-micro text-fg-muted">${k}</span>`,a.n,max,fmtN(C.K(a.n)),goPay({c:[k]}),'bg-fg-secondary',`${(a.rate*100).toFixed(1)}%`)).join('')+(rest.length?MoreRow(`${rest.length} more countries · ${fmtN(C.K(sum(rest,x=>x[1].n)))} payments`,'#payments'):'')}},
 cascade:{t:'Cascade recovery',d:'Payments a second provider saved after the first declined, by rule.',size:'m',r:()=>{const C=WC();const l=RULES.map(r=>{const c=C.L.filter(p=>p.r===r.id&&p.route.length>1);return [r,c.length,c.filter(p=>p.st==='cas').length]}).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
   return l.length?`<div class="mb-3 flex items-baseline justify-between"><span class="text-heading">${fmtN(C.tot.cas)}<span class="text-body text-fg-muted"> recovered</span></span><span class="text-caption text-fg-muted">${eurM(C.k*sum(C.L.filter(p=>p.st==='cas'),p=>p.eur))} saved</span></div>`+capL(l)[0].map(([r,n,ok])=>barRow(esc(r.name),ok,n,`${fmtN(C.K(ok))} of ${fmtN(C.K(n))}`,`data-go="#rule-${r.id}"`,'bg-highlight')).join('')+(l.length>LIMIT?MoreRow(`${l.length-LIMIT+1} more rules`,'#routing'):''):EmptyState({title:'No cascades today',body:'Every payment was approved or refused by the first provider.',min:'min-h-40'})}},
 authtime:{t:'Authorisation time',d:'How long providers take to answer, median and slowest 5%.',size:'m',r:()=>{const ks=['adyen','checkout','nuvei','truelayer','trustly','ebanx'];const q=(l,x)=>l[Math.floor(l.length*x)]||0;
   return `<div class="grid grid-cols-[minmax(0,1fr)_3.5rem_3.5rem] gap-x-3 px-2 pb-1 text-caption text-fg-muted"><span>Provider</span><span class="text-right">Median</span><span class="text-right">p95</span></div>`+capL(ks)[0].map(k=>{const l=WC().L.filter(p=>p.prov===k).map(p=>p.ms*(k==='adyen'&&true?1:1)).sort((a,b)=>a-b);return `<div class="grid grid-cols-[minmax(0,1fr)_3.5rem_3.5rem] items-center gap-x-3 px-2 py-1.5 text-caption"><span class="flex items-center gap-2">${ProviderLogo(k)}${PV[k].n}</span><span class="text-right font-mono text-micro">${(q(l,.5)/1000).toFixed(2)} s</span><span class="text-right font-mono text-micro">${(q(l,.95)/1000).toFixed(2)} s</span></div>`}).join('')+(ks.length>LIMIT?MoreRow(`${ks.length-LIMIT+1} more providers`,'#providers'):'')}},
};
window.WIDGETS=WIDGETS;
const WDEF=['decline','status','currency'];
let PIN;try{PIN=JSON.parse(localStorage.getItem('sy-widgets')||'null')}catch(e){}if(!Array.isArray(PIN))PIN=WDEF.slice();PIN=PIN.filter(k=>WIDGETS[k]);
const savePin=()=>{try{localStorage.setItem('sy-widgets',JSON.stringify(PIN))}catch(e){}};
window.WEDIT=false;
const wCard=(k,i)=>{const w=WIDGETS[k];return `<section class="${PANEL} col-span-12 md:col-span-6 xl:col-span-4 ${WEDIT?'outline-2 outline-dashed outline-line-strong -outline-offset-2':''}" data-wid="${k}" ${WEDIT?'draggable="true"':''} aria-label="${esc(w.t)}">
  <div class="mb-3 flex items-center gap-2">${WEDIT?`<span class="cursor-grab text-fg-muted" title="Drag to move">${ic('grip',18)}</span>`:''}<h3 class="text-body-lg">${w.t}</h3>
  ${WEDIT?`<span class="ml-auto flex gap-1"><button type="button" class="${btn('ghost','icon-sm')}" data-wmove="${k}|-1" aria-label="Move ${esc(w.t)} earlier" ${i===0?'disabled':''}>${ic('left',16,1,16)}</button><button type="button" class="${btn('ghost','icon-sm')}" data-wmove="${k}|1" aria-label="Move ${esc(w.t)} later" ${i===PIN.length-1?'disabled':''}>${ic('right',16,1,16)}</button><button type="button" class="${btn('ghost','icon-sm')}" data-wpin="${k}" aria-label="Remove ${esc(w.t)}">${ic('hide',16,1,16)}</button></span>`:`<button type="button" class="${btn('ghost','icon-sm')} ml-auto" data-wpin="${k}" aria-label="Hide ${esc(w.t)}" title="Hide">${ic('hide',16,1,16)}</button>`}</div>
  ${w.r()}</section>`};
window.OverviewWidgets=()=>{const lib=Object.keys(WIDGETS).filter(k=>!PIN.includes(k));
  return `<div class="mb-4 mt-8 flex flex-wrap items-center gap-3"><h2 class="text-heading">${(()=>{const P=ovPeriod();return P?`More for the last ${P.N} days`:'More for today'})()}</h2><span class="text-caption text-fg-muted">${PIN.length} of ${Object.keys(WIDGETS).length} widgets</span>${WEDIT?`<span class="ml-auto flex gap-2">${Button({variant:'ghost',size:'sm','data-wreset':true},'Reset to default')}${Button({variant:'primary',size:'sm','data-wcust':true},'Done')}</span>`:`<span class="ml-auto">${Button({variant:'ghost',size:'sm',icon:'layout','data-wcust':true},'Customise')}</span>`}</div>
  ${WEDIT?`<section class="mb-4 rounded-lg bg-surface-sunken p-4" aria-label="Widget library"><div class="mb-3 flex items-baseline gap-2"><h3 class="text-body-lg">Library</h3><span class="text-caption text-fg-muted">Add a widget, then drag it into place. Hidden widgets stay here.</span></div>
    ${lib.length?`<div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">${lib.map(k=>`<div class="flex flex-col gap-2 rounded-lg bg-surface-raised p-4 shadow-raised"><b class="text-body font-medium">${WIDGETS[k].t}</b><p class="text-caption text-fg-muted">${WIDGETS[k].d}</p><div class="mt-auto pt-1">${Button({size:'sm',icon:'plus','data-wpin':k},'Add')}</div></div>`).join('')}</div>`:`<p class="text-caption text-fg-muted">Every widget is on the page.</p>`}</section>`:''}
  <div class="grid grid-cols-12 gap-4" id="wgrid">${PIN.map(wCard).join('')}${!PIN.length?`<div class="col-span-12">${EmptyState({icon:ic('layout',20),title:'No widgets pinned',body:'Add the charts you check every day. They stay on this device.',actions:Button({variant:'primary','data-wcust':true,icon:'plus'},'Open the library'),min:'min-h-60'})}</div>`:''}</div>`};
document.addEventListener('click',e=>{const t=e.target.closest('[data-wcust],[data-wpin],[data-wmove],[data-wreset]');if(!t)return;const d=t.dataset;
  if(d.wcust!==undefined){WEDIT=!WEDIT;rerender();if(WEDIT)setTimeout(()=>document.querySelector('[aria-label="Widget library"]')?.scrollIntoView({behavior:'smooth',block:'center'}),50);return}
  if(d.wpin){const k=d.wpin;const on=PIN.includes(k);PIN=on?PIN.filter(x=>x!==k):[...PIN,k];savePin();rerender();if(!WEDIT)toastX({title:on?`${WIDGETS[k].t} hidden`:`${WIDGETS[k].t} added`,body:on?'Find it again under Customise.':'It’s at the end of the page.',tone:'info',actions:on?`<button type="button" class="${btn('secondary','sm')}" data-wpin="${k}">Undo</button>`:''});return}
  if(d.wmove){const [k,dir]=d.wmove.split('|');const i=PIN.indexOf(k),j=i+ +dir;if(j<0||j>=PIN.length)return;[PIN[i],PIN[j]]=[PIN[j],PIN[i]];savePin();rerender();document.querySelector(`[data-wmove="${k}|${dir}"]`)?.focus();return}
  if(d.wreset!==undefined){PIN=WDEF.slice();savePin();rerender();return}
});
let dragW=null;
document.addEventListener('dragstart',e=>{const w=e.target.closest&&e.target.closest('[data-wid][draggable]');if(!w)return;dragW=w.dataset.wid;e.dataTransfer.effectAllowed='move';w.classList.add('opacity-50')});
document.addEventListener('dragover',e=>{if(!dragW)return;const w=e.target.closest('[data-wid]');if(w){e.preventDefault();document.querySelectorAll('[data-wid]').forEach(x=>x.classList.toggle('ring-2',x===w&&x.dataset.wid!==dragW));document.querySelectorAll('[data-wid]').forEach(x=>x.classList.toggle('ring-accent',x===w&&x.dataset.wid!==dragW))}});
document.addEventListener('drop',e=>{if(!dragW)return;const w=e.target.closest('[data-wid]');if(w&&w.dataset.wid!==dragW){e.preventDefault();const i=PIN.indexOf(dragW),j=PIN.indexOf(w.dataset.wid);PIN.splice(i,1);PIN.splice(j,0,dragW);savePin()}dragW=null;rerender()});
document.addEventListener('dragend',()=>{if(dragW){dragW=null;rerender()}});
window.afterWidgets=()=>{};


/* =====================================================================
   Providers → Balances & settlements (from DES-13 Balance report and
   DES-11 Settlements, turned around: Dovizia is the merchant here).
   ===================================================================== */
let bs=9;const BR=()=>(bs=(bs*16807)%2147483647)/2147483647;
const DAYMS=86400000,TODAYD=new Date(2026,10,25);
const dstr=(d,o={day:'numeric',month:'short'})=>d.toLocaleDateString('en-GB',o);
const yAgg=k=>agg(YDAY.filter(p=>p.prov===k));
/* settlement terms per provider: [lag days, currency, reserve %] */
const TERMS={adyen:[1,'EUR',.05],checkout:[2,'GBP',.03],nuvei:[2,'EUR',.08],trustly:[0,'EUR',0],truelayer:[0,'GBP',0],ebanx:[1,'BRL',.02],bvnk:[0,'USD',0]};
window.BAL={};
Object.entries(TERMS).forEach(([k,[lag,ccy,res]])=>{const d=sum(YDAY.filter(p=>p.prov===k&&(p.st==='ok'||p.st==='cas')&&p.type==='Deposit'),p=>p.eur);const t=sum(TODAY.filter(p=>p.prov===k&&(p.st==='ok'||p.st==='cas')&&p.type==='Deposit'),p=>p.eur);
  BAL[k]={ccy,lag,avail:lag?d*(.92+BR()*.05):d*.08,pend:t+(lag>1?d*.97:0),res:d*res*6,paid:d*22*(.95+BR()*.1),fees:sum(YDAY.filter(p=>p.prov===k),p=>p.fee)*24.6}});
BAL.wise={ccy:'EUR',payout:1,avail:412800,pend:0,res:0,paid:1984000,fees:2140,cover:1.4};
/* settlements: last 21 days per provider */
const SETT=[];let sn=88213;
for(let d=21;d>=1;d--){const day=new Date(TODAYD-d*DAYMS);if(day.getDay()===0)continue;
  Object.entries(TERMS).forEach(([k,[lag,ccy]])=>{const base=yAgg(k).eur*(.75+BR()*.5);const gross=Math.round(base*100)/100;const fees=Math.round(sum(YDAY.filter(p=>p.prov===k),p=>p.fee)*(.8+BR()*.4)*100)/100;const refunds=Math.round(gross*.004*BR()*100)/100;
    const arrive=new Date(day.getTime()+(lag+(day.getDay()===5&&lag?2:0))*DAYMS);
    let st=arrive<=new Date(TODAYD-DAYMS)?'received':arrive<=TODAYD?'expected':'scheduled';let diff=0;
    if(k==='ebanx'&&d===1){st='late'}
    if(k==='nuvei'&&d===4){st='mismatch';diff=-182.4}
    if(k==='adyen'&&d===9){st='mismatch';diff=-35}
    SETT.push({id:'STL-'+(sn++),prov:k,ccy,from:day,to:day,arrive,gross,fees,refunds,net:Math.round((gross-fees-refunds)*100)/100,st,diff,lines:Math.round(yAgg(k).n*(.8+BR()*.4))})})}
SETT.reverse();window.SETT=SETT;
const SST={received:['positive','Received'],expected:['pending','Expected today'],scheduled:['neutral','Scheduled'],late:['warning','Late'],mismatch:['danger','Doesn’t match']};
const PAYOUTS=[];[['adyen','Barclays •••• 2210','EUR'],['checkout','Barclays •••• 2210','GBP'],['nuvei','Deutsche Bank •••• 8841','EUR'],['ebanx','Itaú •••• 0091','BRL'],['bvnk','Barclays •••• 2210','EUR']].forEach(([k,acc,ccy],j)=>{for(let w=0;w<5;w++){const d=new Date(TODAYD-(w*7+j+1)*DAYMS);PAYOUTS.push({id:'PO-'+(4410+w*5+j),prov:k,to:acc,ccy,d,amt:Math.round(BAL[k].paid/4.3*(.8+BR()*.4)),st:w===0&&k==='ebanx'?'pending':'paid'})}});PAYOUTS.sort((a,b)=>b.d-a.d);
const TRF=[
 {id:'TR-031',from:'Adyen pay-in · EUR',to:'Wise payout · EUR',amt:120000,ccy:'EUR',by:'Priya Natarajan',d:'Today 09:02',st:'waiting',why:'Payout balance covers 1.4 days. Target 3 days.'},
 {id:'TR-030',from:'Checkout.com pay-in · GBP',to:'Wise payout · GBP',amt:60000,ccy:'GBP',by:'Priya Natarajan',d:'Mon 23 Nov',st:'done',why:'Weekly top-up'},
 {id:'TR-029',from:'Nuvei pay-in · EUR',to:'Wise payout · EUR',amt:85000,ccy:'EUR',by:'Jonas Becker',d:'Fri 20 Nov',st:'done',why:'Weekend cover'},
 {id:'TR-028',from:'Ebanx · BRL',to:'Ebanx payout · BRL',amt:400000,ccy:'BRL',by:'Priya Natarajan',d:'Wed 18 Nov',st:'rejected',why:'Wrong source balance; redone as TR-029b'},
 {id:'TR-027',from:'Adyen pay-in · EUR',to:'Wise payout · EUR',amt:150000,ccy:'EUR',by:'Priya Natarajan',d:'Mon 16 Nov',st:'done',why:'Weekly top-up'},
];
const TST={waiting:['attention','Waiting for approval'],done:['positive','Completed'],rejected:['neutral','Rejected']};
const SET_FIELDS=[
 {k:'prov',label:'Provider',type:'multi',icon:'plug',get:x=>x.prov,label2:k=>PV[k].n},
 {k:'st',label:'Status',type:'multi',icon:'circle',get:x=>x.st,opts:Object.entries(SST).map(([k,v])=>[k,v[1]])},
 {k:'ccy',label:'Currency',type:'multi',icon:'coins',get:x=>x.ccy},
 {k:'net',label:'Net amount',type:'range',icon:'banknote',unit:'€',get:x=>x.net,presets:[['Under €10k',null,10000],['€10k–100k',10000,100000],['Over €100k',100000,null]]},
];
SET_FIELDS.searchText=x=>`${x.id} ${PV[x.prov].n}`;
registerFilters('set',()=>SETT,SET_FIELDS);
const SET_COLS=[
 {k:'id',label:'Settlement',always:1,cell:x=>IdChip(x.id,'file'),sort:x=>x.id},
 {k:'prov',label:'Provider',cell:x=>`<span class="flex items-center gap-2">${ProviderLogo(x.prov)}${PV[x.prov].n}</span>`,sort:x=>x.prov},
 {k:'period',label:'Sales day',cell:x=>`<span class="whitespace-nowrap">${dstr(x.from,{weekday:'short',day:'numeric',month:'short'})}</span>`,sort:x=>x.from.getTime()},
 {k:'arrive',label:'Paid out',cell:x=>`<span class="whitespace-nowrap ${x.st==='late'?'text-warning-fg':''}">${dstr(x.arrive)}</span>`,sort:x=>x.arrive.getTime()},
 {k:'gross',label:'Gross',num:1,cell:x=>eur(x.gross),sort:x=>x.gross},
 {k:'fees',label:'Fees',num:1,cell:x=>`<span class="text-fg-muted">−${eur(x.fees)}</span>`,sort:x=>x.fees},
 {k:'refunds',label:'Refunds',num:1,hide:1,cell:x=>`<span class="text-fg-muted">−${eur(x.refunds)}</span>`,sort:x=>x.refunds},
 {k:'net',label:'Net',num:1,always:1,cell:x=>`<b class="font-medium">${eur(x.net)}</b>`,sort:x=>x.net},
 {k:'lines',label:'Payments',num:1,hide:1,cell:x=>fmtN(x.lines),sort:x=>x.lines},
 {k:'st',label:'Status',cell:x=>`${StatusBadge(...SST[x.st])}${x.diff?`<span class="mt-1 block font-mono text-micro text-danger-fg">${x.diff<0?'−':''}€${Math.abs(x.diff).toFixed(2)} short</span>`:''}`,sort:x=>x.st},
 {k:'act',label:'',cell:x=>`<span class="flex justify-end gap-1"><button type="button" class="${btn('ghost','icon-sm')}" aria-label="Download ${x.id} report" data-stl-dl="${x.id}">${ic('dl',16,1,16)}</button></span>`},
];
registerCols('set',SET_COLS);
registerViews('set',[{id:'b-attn',builtin:1,name:'Needs a look',sub:'Late or not matching',f:{st:new Set(['late','mismatch'])}},{id:'b-cards',builtin:1,name:'Card acquirers',sub:'Adyen, Checkout.com, Nuvei',f:{prov:new Set(['adyen','checkout','nuvei'])}}]);
/* payout cover: €412.8k covers 1.4 days, so withdrawals run about €295k a day. TR-031 (€120k) is already asked for. */
const BURN=295000;const cov=x=>((BAL.wise.avail+120000+x)/BURN).toFixed(1);

/* ---------- Connect a provider: credentials → test → webhooks → send to routing ---------- */
let CONN=null;
const cnxHost=()=>{let h=document.getElementById('cnxHost');if(!h){h=document.createElement('div');h.id='cnxHost';document.body.appendChild(h)}return h};
function cnxRender(){const h=cnxHost();if(!CONN){h.innerHTML='';return}const p=PV[CONN.k],S=CONN.step;
  const step=(n,t,body,state)=>`<li class="relative pb-6 pl-10 last:pb-0"><span class="absolute left-0 top-0 grid size-7 place-items-center rounded-full text-caption font-medium ${state==='done'?'bg-highlight text-white':state==='now'?'bg-accent text-white':'bg-surface-sunken text-fg-muted'}">${state==='done'?ic('check',13,2.2,13):n}</span><b class="block text-body-lg ${state==='later'?'text-fg-muted':''}">${t}</b>${state!=='later'?`<div class="mt-2">${body}</div>`:''}</li>`;
  const st=n=>S>n?'done':S===n?'now':'later';
  const creds=`<div class="grid gap-3">${Label('Secret key','cnK')}${Input({id:'cnK',value:'sk_live_••••••••••••••••4f2a',readonly:true})}${Label('Webhook signing secret','cnW')}${Input({id:'cnW',value:'whsec_••••••••••••9c1e',readonly:true})}${S===1?Button({variant:'primary',size:'sm','data-cn':'test'},'Test connection'):''}</div>`;
  const test=S===2&&CONN.busy?`<span class="flex items-center gap-2 text-caption text-fg-muted">${ic('refresh',14)}Sending a €1 test authorisation…</span>`:S>=2?`<div class="flex items-center gap-2 text-caption">${StatusBadge('positive','Authorised in 412 ms')}<span class="text-fg-muted">€1 test, voided straight away</span></div>${S===2?Button({variant:'primary',size:'sm',cls:'mt-3','data-cn':'hook'},'Set up webhooks'):''}`:'';
  const hook=S>=3?(CONN.got?`<div class="flex items-center gap-2 text-caption">${StatusBadge('positive','Received')}<span class="font-mono text-micro text-fg-muted">payment.authorised · 11:04</span></div>`:`<div class="flex items-center gap-2 text-caption">${StatusBadge('pending','Waiting for first event')}<span class="text-fg-muted">https://hooks.switchyard.app/dovizia/${CONN.k}</span></div>`):'';
  h.innerHTML=`<div class="fixed inset-0 z-40 bg-black/30" data-cn="close"></div><aside class="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-surface-raised shadow-floating" role="dialog" aria-label="Connect ${p.n}">
  <div class="flex items-center gap-3 border-b border-line px-6 py-4">${ProviderLogo(CONN.k,'lg')}<div><b class="block text-body-lg">Connect ${p.n}</b><span class="text-caption text-fg-muted">${p.t}</span></div><button type="button" class="${btn('ghost','icon-sm')} ml-auto" data-cn="close" aria-label="Close">${ic('x',16)}</button></div>
  <ol class="flex-1 overflow-auto px-6 py-6">${step(1,'Credentials',creds,st(1))}${step(2,'Test',test,st(2))}${step(3,'Webhooks',hook,st(3))}</ol>
  <div class="border-t border-line px-6 pt-4 text-caption"><b class="block font-medium">Send to routing creates a draft rule</b><span class="text-fg-secondary">“${esc(cnTarget(CONN.k).name)}” · ${esc(cnTarget(CONN.k).what)}. It’s off until you publish it, and live rules keep their numbers.</span></div>
  <div class="flex items-center justify-end gap-2 px-6 py-4">${Button({size:'sm','data-cn':'close'},'Cancel')}${Button({variant:'primary',size:'sm',icon:'route','data-cn':'send',disabled:!(S>=3&&CONN.got)},'Send to routing')}</div></aside>`}
/* where a newly connected provider is tried first: only on the traffic it actually handles, as a 5% split of the current route */
const CN_T={
  stripe:{g:'cards',before:'uk-cards',name:'Stripe trial · UK cards',c:[['Issuer country','is','GB']],r:[['adyen','UK',95],['stripe','Default',5]],what:'5% of UK cards to Stripe'},
  worldpay:{g:'cards',before:'uk-cards',name:'Worldpay trial · UK cards',c:[['Issuer country','is','GB']],r:[['adyen','UK',95],['worldpay','Default',5]],what:'5% of UK cards to Worldpay'},
  paysafe:{g:'wallets',before:'ewallet',name:'Paysafe trial · Skrill',c:[['Method','is','Skrill']],r:[['nuvei','APM',95],['paysafe','Default',5]],what:'5% of Skrill deposits to Paysafe'},
  yapily:{g:'bank',before:'ob-uk',name:'Yapily trial · Pay-by-bank UK',c:[['Country','is','GB']],r:[['truelayer','Default',95],['yapily','Default',5]],what:'5% of UK pay-by-bank to Yapily'},
  dlocal:{g:'bank',before:'pix',name:'dLocal trial · Pix',c:[['Currency','is','BRL']],r:[['ebanx','BR',95],['dlocal','Default',5]],what:'5% of Pix deposits to dLocal'}};
const cnTarget=k=>CN_T[k]||{g:'cards',before:'uk-cards',name:`${PV[k].n} trial`,c:[],r:[[k,'Default',100]],what:`payments to ${PV[k].n}`};
window.openConnect=k=>{CONN={k,step:1};cnxRender()};
document.addEventListener('click',e=>{const c=e.target.closest('[data-connect]');if(c){e.preventDefault();e.stopPropagation();openConnect(c.dataset.connect);return}
  const t=e.target.closest('[data-cn]');if(!t||!CONN)return;const a=t.dataset.cn;
  if(a==='close'){CONN=null;cnxRender();return}
  if(a==='test'){CONN.step=2;CONN.busy=1;cnxRender();setTimeout(()=>{if(!CONN)return;CONN.busy=0;cnxRender()},900);return}
  if(a==='hook'){CONN.step=3;CONN.got=0;cnxRender();setTimeout(()=>{if(!CONN)return;CONN.got=1;cnxRender()},1800);return}
  if(a==='send'){const k=CONN.k,n=PV[k].n,T=cnTarget(k);PV[k].st='on';CONN=null;cnxRender();
    const g=rtGroups('deposit').find(x=>x.id===T.g);const pos=g?Math.max(0,g.rules.findIndex(r=>r.id===T.before)):0;
    rtInsert(T.g,pos,{id:k+'-trial',name:T.name,c:T.c,a:{t:'route',s:'Split',r:T.r},v:'—',off:1},'deposit');
    rtLog(`Added “${T.name}” · ${T.what} (off until you turn it on)`);
    pushNote(['routing','plug','accent',`Ben Carter connected ${n}. A draft rule is ready for you.`,`“${T.name}” sends ${T.what}. It’s off until you publish it.`,'11:04',1,'#routing','Open draft']);
    toast(`${n} connected`,`Draft rule “${T.name}” is in Routing. Mara Lind has been told.`);location.hash='#routing'}
},true);
let bsTab='balances';
window.bsTabSet=v=>{bsTab=v;rerender()};
document.addEventListener('click',e=>{const t=e.target.closest('[data-bstab],[data-stl-dl],[data-recalc],[data-newtr]');if(!t)return;const d=t.dataset;
  if(d.bstab){bsTabSet(d.bstab);return}
  if(d.stlDl){e.stopPropagation();const x=SETT.find(y=>y.id===d.stlDl);const l=YDAY.filter(p=>p.prov===x.prov&&p.st!=='fail'&&p.st!=='abn').slice(0,x.lines);
    toastX({title:`${x.id} report ready`,body:`${fmtN(l.length)} payments · ${PV[x.prov].n} · ${dstr(x.from)}`,tone:'dl',sticky:true,actions:downloadCSV(`${x.id}-${x.prov}.csv`,['Payment','Time','Amount EUR','Fee EUR','Net EUR'],l.map(p=>[p.id,p.t,p.eur.toFixed(2),p.fee.toFixed(2),(p.eur-p.fee).toFixed(2)]))});return}
  if(d.recalc!==undefined){runJob({title:'Recalculating balances',steps:8,ms:160,body:i=>`${i} of 8 providers`,done:()=>toastX({title:'Balances up to date',body:'Calculated at 11:02 from provider reports and today’s payments.'})});return}
  if(d.newtr!==undefined){setTimeout(()=>{const i=document.getElementById('trA');i&&i.addEventListener('input',()=>{const o=document.getElementById('trCov');if(o)o.textContent=cov(+i.value.replace(/[^0-9.]/g,'')||0)+' days'})},30);confirmX({title:'Move money between balances',body:'Transfers between provider balances need one Finance admin to approve. Nothing moves until then.',ok:'Send for approval',
    extra:`<div class="mt-4 grid gap-4">${Label('From','trF')}<select id="trF" class="${FIELD}">${Object.entries(BAL).filter(([k,b])=>!b.payout).map(([k,b])=>`<option>${PV[k].n} pay-in · ${b.ccy} · ${eurM(b.avail)} available</option>`).join('')}</select>${Label('To','trT')}<select id="trT" class="${FIELD}"><option>Wise payout · EUR · ${eurM(BAL.wise.avail)}</option><option>Wise payout · GBP</option></select>${Label('Amount','trA')}${Input({id:'trA',value:'352,000',inputmode:'decimal'})}${Hint(`TR-031 (€120,000) is waiting for approval. With it, cover is ${cov(0)} days. €352,000 more brings it to 3 days.`,'mt-0')}<div class="flex items-center justify-between rounded-md bg-surface-panel px-3 py-2 text-caption ring-1 ring-inset ring-line"><span class="text-fg-muted">Cover after this transfer</span><b class="font-medium tabular-nums" id="trCov">${cov(352000)} days</b></div></div>`,
    onOk:()=>{const a=(document.getElementById('trA')?.value||'100,000');TRF.unshift({id:'TR-032',from:(document.getElementById('trF')?.value||'').split(' · ').slice(0,2).join(' · '),to:'Wise payout · EUR',amt:+a.replace(/[^0-9.]/g,''),ccy:'EUR',by:'Mara Lind',d:'Today 11:02',st:'waiting',why:'Top-up for withdrawals'});bsTab='transfers';rerender();toastX({title:'Sent to Priya Natarajan',body:`€${a} moves when Finance approves it.`})}});return}
});
window.pvBalances=()=>{const ks=Object.keys(BAL);const tot=k=>sum(ks.map(x=>BAL[x]),b=>b[k]||0);
  const card=(l,v,sub,tone='')=>`<div class="rounded-lg bg-surface-raised p-5 shadow-raised"><div class="text-caption text-fg-muted">${l}</div><div class="mt-1 text-heading ${tone}">${eurM(v)}</div><div class="mt-1 text-caption text-fg-muted">${sub}</div></div>`;
  const nav=Segmented([['balances','Balances'],['settlements','Settlements'],['payouts','Payouts to bank'],['transfers','Transfers']],bsTab,'data-bstab');
  const head=`<div class="mb-4 flex flex-wrap items-center gap-3">${nav}<span class="ml-auto flex items-center gap-3 text-caption text-fg-muted">Calculated 11:00 · updates hourly${Button({variant:'ghost',size:'sm',icon:'refresh','data-recalc':true},'Recalculate')}</span></div>`;
  let body='';
  if(bsTab==='balances')body=`<div class="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">${card('Available to pay out',tot('avail'),'Settled and free to move')}${card('Pending settlement',tot('pend'),'Approved, not settled yet')}${card('Held in reserve',tot('res'),'Rolling reserves, released after 90 days')}${card('Paid out this month',tot('paid'),'To Dovizia bank accounts')}</div>
    ${BAL.wise.cover<3?Banner({tone:'warning',icon:'alert',title:`The Wise payout balance covers ${BAL.wise.cover} days of withdrawals`,body:'The target is 3 days. A transfer of €120,000 from Adyen is waiting for approval.',actions:`${Button({size:'sm',href:'#approvals'},'Open approval')}${Button({variant:'ghost',size:'sm','data-newtr':true},'New transfer')}`}):''}
    <div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Balance</th><th class="num">Available</th><th class="num">Pending</th><th class="num">Reserve</th><th class="num">Fees this month</th><th>Settles</th></tr></thead><tbody>
    ${ks.map(k=>{const b=BAL[k];return `<tr><td><span class="flex items-center gap-2">${ProviderLogo(k)}<span><b class="block font-medium">${PV[k].n}</b><span class="text-caption text-fg-muted">${b.payout?'Payout balance':'Pay-in balance'} · ${b.ccy}</span></span></span></td><td class="num font-medium">${eur(b.avail)}</td><td class="num">${b.pend?eur(b.pend):'—'}</td><td class="num text-fg-muted">${b.res?eur(b.res):'—'}</td><td class="num text-fg-muted">${eur(b.fees)}</td><td>${b.payout?`<span class="block w-36">${PixelMeter(b.cover/3,{cols:30,rows:3,tone:b.cover<3?"warning":"highlight",label:b.cover+" of 3 days"})}</span><span class="text-caption text-warning-fg">${b.cover} of 3 days of cover</span>`:`<span class="text-caption text-fg-muted">${b.lag?`T+${b.lag} · next ${dstr(new Date(TODAYD.getTime()+b.lag*DAYMS),{weekday:'short',day:'numeric'})}`:'Same day'}</span>`}</td></tr>`}).join('')}
    </tbody></table></div><p class="px-3 pt-3 text-caption text-fg-muted">Balances in EUR at today’s 11:00 rates. TrueLayer pays straight into the Barclays account, so it holds no balance.</p>`;
  if(bsTab==='settlements'){const rows=applyFilters('set',SETT,SET_FIELDS);const bad=SETT.filter(x=>x.st==='late'||x.st==='mismatch');
    body=`${bad.length?Banner({tone:'warning',icon:'alert',title:`${bad.length} settlements need a look`,body:`Ebanx’s report for yesterday is late, and ${bad.filter(x=>x.st==='mismatch').length} settlements don’t match the payments we sent.`,actions:Button({size:'sm','data-sv-pick':'set|b-attn'},'Show them')}):''}
    ${FilterBar({id:'set',fields:SET_FIELDS,placeholder:'Settlement ID or provider',right:`${SavedViews('set',[])}${ColumnPicker('set')}`})}
    ${DataTable({id:'set',rows,cols:SET_COLS,caption:'Settlements',empty:EmptyState({icon:ic('file',20),title:'No settlements match',body:'Clear a filter to see more.',min:'min-h-60'})})}`}
  if(bsTab==='payouts')body=`<div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Payout</th><th>From</th><th>To</th><th>Date</th><th>Status</th><th class="num">Amount</th></tr></thead><tbody>${PAYOUTS.slice(0,18).map(x=>`<tr><td>${IdChip(x.id,'bank')}</td><td><span class="flex items-center gap-2">${ProviderLogo(x.prov)}${PV[x.prov].n}</span></td><td class="font-mono text-micro">${x.to}</td><td>${dstr(x.d,{weekday:'short',day:'numeric',month:'short'})}</td><td>${x.st==='paid'?StatusBadge('positive','Paid'):StatusBadge('pending','In transit')}</td><td class="num font-medium">${eur(x.amt)}</td></tr>`).join('')}</tbody></table></div>`;
  if(bsTab==='transfers')body=`<div class="mb-3 flex items-center gap-2"><p class="text-caption text-fg-muted">Moves between provider balances, usually to keep the Wise payout balance funded. Each one needs a Finance approver.</p><span class="ml-auto">${Button({variant:'primary',size:'sm',icon:'plus','data-newtr':true},'New transfer')}</span></div>
    <div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Transfer</th><th>From → to</th><th>Asked by</th><th>Status</th><th class="num">Amount</th></tr></thead><tbody>${TRF.map(x=>`<tr ${x.st==='waiting'?'data-go="#approvals"':''}><td>${IdChip(x.id,'wallet')}<span class="mt-1 block text-caption text-fg-muted">${x.d}</span></td><td><span class="block">${esc(x.from)}</span><span class="text-caption text-fg-muted">→ ${esc(x.to)}</span></td><td><span class="block">${esc(x.by)}</span><span class="text-caption text-fg-muted">${esc(x.why)}</span></td><td>${StatusBadge(...TST[x.st])}</td><td class="num font-medium">${money(x.amt,{EUR:'€',GBP:'£',BRL:'R$'}[x.ccy])}</td></tr>`).join('')}</tbody></table></div>`;
  return head+body};
/* Costs and fees: what each provider really costs, and whether payments go to the cheapest one that still approves them.
   Month-to-date = yesterday's real payments × 24.6 (the demo keeps two full days of rows). */
const CF_DAYS=24.6,CF_FLOOR=.75;
/* Costs outside the rates, from the signed schedules */
const CF_X={adyen:{fx:.0040,cb:15,rf:.10,min:'€1,000 minimum invoice · met',fix:0,cbn:14},checkout:{fx:.0030,cb:20,rf:0,min:'€250 platform fee',fix:250,cbn:6},nuvei:{fx:.0050,cb:25,rf:.25,min:'€1,500 minimum · met',fix:0,cbn:9},truelayer:{fx:0,cb:0,rf:.20,min:'€500 platform fee',fix:500,cbn:0},trustly:{fx:0,cb:0,rf:.30,min:'€1,000 minimum · €180 short',fix:180,cbn:0},ebanx:{fx:.0110,cb:0,rf:1,min:'None',fix:0,cbn:0},bvnk:{fx:.0020,cb:0,rf:0,min:'€300 monthly fee',fix:300,cbn:0},wise:{fx:0,cb:0,rf:0,min:'None',fix:0,cbn:0}};
/* One fee line per contracted method; `rules` = the routing rules that send payments through it */
window.FEES=[
 {k:'adyen',m:'Visa, Mastercard · UK',pct:.0065,fix:.10,set:'T+1',cp:0,rules:['uk-cards','ftd-uk','vip-cards']},
 {k:'adyen',m:'Visa, Mastercard · EEA',pct:.0060,fix:.10,set:'T+1',cp:0,rules:['eu-cards','mc-test']},
 {k:'adyen',m:'Amex',pct:.0240,fix:.10,set:'T+3',cp:0,rules:['amex']},
 {k:'adyen',m:'Apple Pay, Google Pay',pct:.0060,fix:.10,set:'T+1',cp:0,rules:['uk-cards','eu-cards']},
 {k:'checkout',m:'Visa, Mastercard · UK',pct:.0055,fix:.12,set:'T+2',cp:0,rules:['uk-cards','ftd-uk','vip-cards','declined-before','high-value']},
 {k:'checkout',m:'Visa, Mastercard · EEA',pct:.0070,fix:.12,set:'T+2',cp:0,rules:['high-value','declined-before']},
 {k:'nuvei',m:'Visa, Mastercard · UK',pct:.0095,fix:.15,set:'T+2',cp:0,rules:[]},
 {k:'nuvei',m:'Visa, Mastercard · EEA',pct:.0095,fix:.15,set:'T+2',cp:0,rules:['eu-cards','mc-test','declined-before','default']},
 {k:'nuvei',m:'Skrill, Neteller',pct:.0190,fix:0,set:'T+1',cp:1,rules:['ewallet','wd-wallet']},
 {k:'nuvei',m:'Visa Direct payout',pct:0,fix:.45,set:'Instant',cp:0,rules:['wd-card']},
 {k:'truelayer',m:'Pay-by-bank · UK',pct:0,fix:.20,set:'Instant',cp:0,rules:['ob-uk']},
 {k:'trustly',m:'Pay-by-bank · UK',pct:0,fix:.30,set:'T+0',cp:0,rules:['ob-uk']},
 {k:'trustly',m:'SEPA Instant, iDEAL',pct:0,fix:.30,set:'T+0',cp:0,rules:['ob-eu']},
 {k:'ebanx',m:'Pix',pct:.0080,fix:0,set:'T+1',cp:0,rules:['pix','wd-pix']},
 {k:'bvnk',m:'USDC, USDT',pct:.0050,fix:0,set:'T+0',cp:1,rules:['crypto','wd-crypto']},
 {k:'wise',m:'Bank payouts',pct:.0035,fix:.38,set:'T+0',cp:0,rules:['wd-large','wd-bank','wd-default']}];
const feeTxt=f=>f.k==='wise'?'€0.38 + FX 0.35%':[f.pct?(f.pct*100).toFixed(2)+'%':'',f.fix?'€'+f.fix.toFixed(2):''].filter(Boolean).join(' + ');
const e2=v=>'€'+(+v).toFixed(2);
const pct=(v,d=1)=>(v*100).toFixed(d)+'%';
const APPR=p=>p.st==='ok'||p.st==='cas'||p.st==='ref';
/* attempts on a provider: every payment whose route includes it; approved only where it was the one that approved */
const cfAttempts=(list,k)=>{let n=0,a=0;for(const p of list){if(!p.route||!p.route.includes(k))continue;n++;if(p.prov===k&&APPR(p))a++}return {n,a,rate:n?a/n:0}};
const ruleChip=id=>{const r=RULES.find(x=>x.id===id);if(!r)return'';const lbl=window.ruleLabel?ruleLabel(id):`Rule ${r.no} · ${r.name}`;const pos=r.r.length>1?` <span class="text-fg-muted">· ${r.s}</span>`:'';return `<a href="#rule-${id}" class="inline-flex items-center gap-1 whitespace-nowrap rounded-sm bg-surface-sunken px-1.5 py-0.5 text-micro text-fg-secondary hover:text-fg">${(m=>m?`<span class="font-mono text-fg-muted">${m[1]}</span> ${esc(m[2])}`:esc(lbl))(lbl.match(/^Rule 0?(\d+) · (.*)$/))}${pos}</a>`};
window.costsTab=()=>{
  const ks=['adyen','checkout','nuvei','truelayer','trustly','ebanx','bvnk','wise'];const L=YDAY,ALLD=[...TODAY,...YDAY];
  const P={};ks.forEach(k=>{const l=L.filter(p=>p.prov===k);const ok=l.filter(APPR);const fees=sum(l,p=>p.fee)*CF_DAYS;const vol=sum(ok,p=>p.eur)*CF_DAYS;
    const x=CF_X[k];const fx=sum(ok.filter(p=>p.ccy!=='EUR'),p=>p.eur)*CF_DAYS*x.fx;const cb=x.cbn*x.cb;const rf=L.filter(p=>p.prov===k&&p.st==='ref').length*CF_DAYS*x.rf;
    const att=cfAttempts(ALLD,k);P[k]={n:ok.length*CF_DAYS,fees,vol,fx,cb,rf,fix:x.fix,extra:fx+cb+rf+x.fix,att}});
  ks.forEach(k=>{const o=P[k];o.total=o.fees+o.extra;o.per=o.n?o.total/o.n:0;o.eff=o.vol?o.total/o.vol:0});
  const T={n:sum(ks,k=>P[k].n),fees:sum(ks,k=>P[k].fees),extra:sum(ks,k=>P[k].extra),vol:sum(ks,k=>P[k].vol)};T.total=T.fees+T.extra;
  /* side-by-side groups: the same method on more than one provider */
  const G=[['Visa, Mastercard · UK',['uk-cards','ftd-uk'],'uk-cards'],['Visa, Mastercard · EEA',['eu-cards','mc-test'],'eu-cards'],['Pay-by-bank · UK',['ob-uk'],'ob-uk']].map(([m,rs,rule])=>{
    const pays=ALLD.filter(p=>rs.includes(p.r));const avg=sum(pays,p=>p.eur)/Math.max(1,pays.length);const monthly=YDAY.filter(p=>rs.includes(p.r)).length*CF_DAYS;
    const rows=FEES.filter(f=>f.m===m).map(f=>{const at=cfAttempts(pays,f.k);const rate=at.n>=20?at.rate:(cfAttempts(ALLD.filter(p=>p.mg===pays[0]?.mg),f.k).rate||.9);
      const fee=f.pct*avg+f.fix;const land=f.pct*avg+f.fix/Math.max(rate,.01);return {f,rate,fee,land,live:at.n>=20,first:RULES.find(r=>r.id===rule)?.r[0]===f.k}});
    const cheap=rows.reduce((a,b)=>b.fee<a.fee?b:a);const ok=rows.filter(r=>r.rate>=CF_FLOOR);const best=ok.length?ok.reduce((a,b)=>b.land<a.land?b:a):null;const first=rows.find(r=>r.first);
    const save=best&&first&&best!==first?(first.land-best.land)*monthly:0;return {m,rule,avg,monthly,rows,cheap,best,first,save}});
  const top=G.reduce((a,b)=>b.save>a.save?b:a);
  const stat=(l,v,s)=>`<div class="rounded-lg bg-surface-raised p-4 shadow-raised"><div class="text-caption text-fg-muted">${l}</div><div class="mt-1 text-heading tabular-nums">${v}</div><div class="mt-1 text-caption text-fg-muted">${s}</div></div>`;
  const apprCell=r=>`<span class="${r<CF_FLOOR?'text-danger-fg':''} tabular-nums">${pct(r)}</span>`;
  /* 1 · summary */
  let h=`<p class="mb-4 max-w-3xl text-body text-fg-secondary">What each provider really cost this month, and whether payments go to the cheapest one that still approves them. Worked out from real payments, not just the contract rates.</p>
  <div class="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">${stat('Fees this month',eurM(T.fees),`${(T.fees/T.vol*100).toFixed(2)}% of ${eurM(T.vol)} approved`)}${stat('Costs outside the rates',eurM(T.extra),'FX, chargebacks, refunds, minimums')}${stat('Average cost per payment',e2(T.total/T.n),`all-in, over ${Math.round(T.n).toLocaleString('en-GB')} payments`)}
  ${top.save>0?`<div class="rounded-lg bg-surface-raised p-4 shadow-raised ring-1 ring-inset ring-highlight/40"><div class="text-caption text-fg-muted">Could save</div><div class="mt-1 text-heading tabular-nums text-highlight-fg">${eurM(top.save)} a month</div><div class="mt-1 text-caption text-fg-muted">${PV[top.best.f.k].n} first on ${ruleChip(top.rule)}</div></div>`:stat('Could save','€0','Every rule sends payments to the best value first')}</div>`;
  /* 2 · by provider */
  const rows=ks.slice().sort((a,b)=>P[b].total-P[a].total);
  h+=`<section class="mb-8">${PanelHead('What each provider cost this month')}<div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Provider</th><th class="num">Payments</th><th class="num">Fees</th><th class="num">Outside the rates</th><th class="num">Total</th><th class="num">Per payment</th><th class="num">Effective rate</th><th class="num">Approval</th></tr></thead><tbody>
  ${rows.map(k=>{const o=P[k];return `<tr><td><span class="flex items-center gap-2">${ProviderLogo(k)}${PV[k].n}</span></td><td class="num tabular-nums">${Math.round(o.n).toLocaleString('en-GB')}</td><td class="num tabular-nums">${eurM(o.fees)}</td><td class="num tabular-nums text-fg-secondary">${o.extra>0?eurM(o.extra):'—'}</td><td class="num font-medium tabular-nums">${eurM(o.total)}</td><td class="num tabular-nums">${e2(o.per)}</td><td class="num tabular-nums">${(o.eff*100).toFixed(2)}%</td><td class="num">${k==='wise'?'<span class="text-fg-muted">payouts</span>':apprCell(o.att.rate)}</td></tr>`}).join('')}
  <tr class="font-medium"><td>All providers</td><td class="num tabular-nums">${Math.round(T.n).toLocaleString('en-GB')}</td><td class="num tabular-nums">${eurM(T.fees)}</td><td class="num tabular-nums">${eurM(T.extra)}</td><td class="num tabular-nums">${eurM(T.total)}</td><td class="num tabular-nums">${e2(T.total/T.n)}</td><td class="num tabular-nums">${(T.total/T.vol*100).toFixed(2)}%</td><td></td></tr></tbody></table></div>
  <p class="px-3 pt-2 text-caption text-fg-muted">Approval counts every attempt the provider saw, including soft declines that cascaded to the next provider.</p></section>`;
  /* 3 · side by side */
  h+=`<section class="mb-8">${PanelHead('Same method, side by side')}<p class="-mt-2 mb-4 text-caption text-fg-muted">The per-payment part of a fee is charged on every attempt, so a provider that declines more costs more per approved payment. Best value = the lowest cost per approved payment above the ${pct(CF_FLOOR,0)} approval floor.</p><div class="grid gap-4 xl:grid-cols-3">
  ${G.map(g=>`<div class="rounded-lg bg-surface-raised p-4 shadow-raised"><div class="mb-1 flex items-baseline justify-between gap-2"><b class="text-body font-medium">${g.m}</b><span class="text-caption text-fg-muted">avg ${eur(g.avg)}</span></div><div class="mb-3 text-caption text-fg-muted">${Math.round(g.monthly).toLocaleString('en-GB')} payments a month · ${ruleChip(g.rule)}</div>
    <table class="w-full table-fixed text-caption"><colgroup><col><col class="w-14"><col class="w-[4.5rem]"><col class="w-[5.5rem]"></colgroup><thead><tr class="text-fg-muted"><th class="pb-1.5 text-left font-normal">Provider</th><th class="pb-1.5 pl-3 text-right font-normal">Fee</th><th class="pb-1.5 pl-3 text-right font-normal">Approval</th><th class="pb-1.5 pl-3 text-right font-normal whitespace-nowrap">Per approved</th></tr></thead><tbody>
    ${g.rows.sort((a,b)=>a.land-b.land).map(r=>`<tr class="border-t border-line align-top"><td class="py-2.5"><span class="flex items-start gap-2">${ProviderLogo(r.f.k)}<span class="min-w-0"><span class="block">${PV[r.f.k].n}</span><span class="block font-mono text-micro text-fg-muted">${feeTxt(r.f)}</span>${r.first?'<span class="block text-micro text-fg-muted">first today</span>':''}${r===g.best||r===g.cheap?`<span class="mt-1.5 flex flex-wrap gap-1">${r===g.best&&r===g.cheap?StatusBadge('positive','Best value'):r===g.best?StatusBadge('positive','Best value'):StatusBadge('neutral','Lowest rate')}</span>`:''}</span></span></td><td class="py-2.5 pl-3 text-right tabular-nums">${e2(r.fee)}</td><td class="py-2.5 pl-3 text-right">${apprCell(r.rate)}${r.live?'':'<span class="block text-micro text-fg-muted">not routed</span>'}</td><td class="py-2.5 pl-3 text-right font-medium tabular-nums">${e2(r.land)}</td></tr>`).join('')}</tbody></table>
    ${g.save>0?`<p class="mt-2 border-t border-line pt-2 text-caption">Sending ${PV[g.best.f.k].n} first would save <b class="font-medium">${eurM(g.save)} a month</b>.</p>`:`<p class="mt-2 border-t border-line pt-2 text-caption text-fg-muted">The best value already goes first.</p>`}</div>`).join('')}</div></section>`;
  /* 4 · costs outside the rates */
  h+=`<section class="mb-8">${PanelHead('Costs the rates leave out')}<div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Provider</th><th class="num">FX markup</th><th class="num">Chargeback</th><th class="num">Refund</th><th>Minimum or fixed fee</th><th class="num">This month</th></tr></thead><tbody>
  ${ks.map(k=>{const x=CF_X[k],o=P[k];return `<tr><td><span class="flex items-center gap-2">${ProviderLogo(k)}${PV[k].n}</span></td><td class="num font-mono text-micro">${x.fx?pct(x.fx,2):k==='wise'?'in the rate':'—'}</td><td class="num font-mono text-micro">${x.cb?'€'+x.cb:'—'}${x.cbn?`<span class="block text-caption text-fg-muted">${x.cbn} this month</span>`:''}</td><td class="num font-mono text-micro">${x.rf?'€'+x.rf.toFixed(2):'—'}</td><td class="${/short/.test(x.min)?'text-warning-fg':''}">${x.min}</td><td class="num tabular-nums">${o.extra>0?eurM(o.extra):'—'}</td></tr>`}).join('')}</tbody></table></div></section>`;
  /* 5 · fee schedule + the rules that read it */
  h+=`<section>${PanelHead('Fee schedule',{count:FEES.length})}${Hint('Each fee shows the rules that send payments through it, so you can see what a fee change would touch. A rule on <b class="font-medium">Cheapest</b> re-ranks providers as soon as a fee changes; on Priority or Split only its cost moves. Turn on <b class="font-medium">Client pays</b> to show the fee in checkout and add it to the amount.','mb-3 mt-0')}
  <div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Provider</th><th>Method</th><th class="num">Fee</th><th class="num">Settles</th><th>Used by</th><th class="num">Client pays</th></tr></thead><tbody>
  ${FEES.map(f=>`<tr><td><span class="flex items-center gap-2">${ProviderLogo(f.k)}${PV[f.k].n}</span></td><td class="whitespace-nowrap">${f.m}</td><td class="num whitespace-nowrap font-mono text-micro">${feeTxt(f)}</td><td class="num font-mono text-micro">${f.set}</td><td><span class="flex flex-wrap gap-1">${f.rules.length?f.rules.map(ruleChip).join(''):'<span class="text-caption text-fg-muted">No rule · contracted only</span>'}</span></td><td class="num">${Switch({checked:f.cp,'aria-label':'Client pays fee','data-toast':'Fee allocation saved|Checkout shows the new fee from the next payment.'})}</td></tr>`).join('')}</tbody></table></div>
  <p class="px-3 pt-3 text-caption text-fg-muted">Fees from signed pricing schedules · updated 3 Nov · month to date, 1–25 Nov</p></section>`;
  return h};

/* =====================================================================
   Checkout → Appearance (from the cashier config exploration)
   ===================================================================== */
window.ckTab='methods';
const CK={logo:1,name:1,desc:1,align:'left',theme:'light',spacing:'m',brand:'#1F2A44',accent:'#6C74EE',bg:'#FFFFFF',link:'#3D43A8',font:'IBM Plex Sans',fsize:'m',radius:8,bsize:'m',bradius:12,device:'desktop'};
CK.mode='platform';
const CK0={...CK};
/* Platform style: the cashier as Switchyard ships it, before any custom styling */
const CK_PLAT={logo:1,name:1,desc:1,align:'left',theme:'system',spacing:'m',brand:'#24262B',accent:'#5A61E0',bg:'#FFFFFF',link:'#3D43A8',font:'IBM Plex Sans',fsize:'m',radius:8,bsize:'m',bradius:8};
const ckView=()=>CK.mode==='platform'?{...CK,...CK_PLAT}:CK;
const ckSeg=(k,opts)=>`<div class="inline-flex w-full gap-1 rounded-lg bg-surface-sunken p-1" role="radiogroup">${opts.map(([v,l])=>`<button type="button" role="radio" aria-checked="${CK[k]===v}" data-ck="${k}|${v}" class="h-8 flex-1 rounded-md text-caption text-fg-muted hover:text-fg aria-checked:bg-surface-raised aria-checked:text-fg aria-checked:shadow-raised">${l}</button>`).join('')}</div>`;
const ckRow=(l,el,h='')=>`<div class="py-3"><div class="mb-2 flex items-center justify-between gap-3"><span class="text-label text-fg-secondary">${l}</span>${h}</div>${el}</div>`;
const ckSw=(k,l)=>`<label class="flex items-center justify-between py-2 text-body">${l}${Switch({checked:!!CK[k],'data-ckb':k,'aria-label':'Show '+l.toLowerCase()})}</label>`;
const ckCol=(k,l)=>`<div>${Label(l,'ck-'+k)}<div class="flex h-10 items-center gap-2 rounded-md border border-line-control bg-surface-raised px-2 shadow-xs focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/20"><input type="color" value="${CK[k]}" data-ckc="${k}" aria-label="${l} colour" class="size-6 shrink-0 cursor-pointer rounded-xs border-0 bg-transparent p-0"><input id="ck-${k}" value="${CK[k]}" data-ckh="${k}" class="min-w-0 flex-1 bg-transparent font-mono text-micro uppercase text-fg outline-none" maxlength="7" spellcheck="false"></div></div>`;
const ckRange=(k,max)=>`<div class="flex items-center gap-3"><input type="range" min="0" max="${max}" value="${CK[k]}" data-ckr="${k}" aria-label="Corner radius" class="flex-1 accent-fg"><span class="w-12 text-right font-mono text-micro">${CK[k]} px</span></div>`;
/* Custom preview: the same cashier as the Methods tab, drawn with the custom styles */
const ckPreview=()=>{const V=ckView();const side=cashierSide(),dep=side==='deposit';
  if(CK.mode==='platform')return `<div class="mx-auto transition-all" style="width:${V.device==='mobile'?'340px':'100%'};max-width:384px">${cashierPreview('w-full')}</div>`;
  const fs={s:13,m:14,l:16}[V.fsize],bfs={s:13,m:15,l:17}[V.bsize],gap={s:10,m:14,l:20}[V.spacing];
  const dark=V.theme==='dark'||(V.theme==='system'&&(document.documentElement.dataset.theme==='dark'||(!document.documentElement.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches)));
  const bg=dark?'#16181D':V.bg,fg=dark?'#ECEEF1':'#111214',mut=dark?'#9A9EA6':'#5F646C',line=dark?'#30333A':'#E2E4E7',sunk=dark?'#24262B':'#F1F2F4';
  const r=V.radius,sel=cashierSel();const rows=cashierMeth();
  const head=V.logo||V.name||V.desc?`<div style="background:${V.brand};color:#fff;padding:${gap+4}px ${gap+10}px;text-align:${V.align}"><div style="display:flex;align-items:center;gap:10px;justify-content:${V.align==='center'?'center':V.align==='right'?'flex-end':'flex-start'}">${V.logo?`<span style="display:grid;place-items:center;width:28px;height:28px;border-radius:${Math.min(r,10)}px;background:rgba(255,255,255,.16);font-weight:600">D</span>`:''}${V.name?`<b style="font-weight:600;font-size:${fs+2}px">Dovizia</b>`:''}</div>${V.desc?`<div style="opacity:.8;margin-top:4px;font-size:${fs-1}px">${dep?'Add funds to':'Withdraw from'} account DV-20418</div>`:''}</div>`:'';
  return `<div class="mx-auto overflow-hidden shadow-floating transition-all" style="width:${V.device==='mobile'?'340px':'100%'};max-width:384px;border-radius:${r+6}px;background:${bg};color:${fg};font-family:'${V.font}',system-ui;font-size:${fs}px">${head}
    <div style="padding:${gap+10}px">
      <div style="font-size:${fs+8}px;font-weight:500;line-height:1.2">${dep?'Add funds':'Withdraw'}</div>${V.desc&&head?'':`<div style="color:${mut};font-size:${fs-2}px;margin-top:2px">Dovizia · account DV-20418</div>`}
      <div style="margin:${gap+2}px 0 ${gap-2}px;display:flex;align-items:center;justify-content:space-between;height:48px;padding:0 16px;border-radius:${r}px;background:${sunk};font-size:${fs+8}px;font-weight:300">${dep?'1,000':'750'}<span style="font-size:${fs}px;color:${mut}">GBP</span></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:${gap}px">${(dep?['250','1,000','2,500']:['250','750','1,500']).map(a=>`<span style="display:grid;place-items:center;height:40px;border-radius:${r}px;${a===(dep?'1,000':'750')?`box-shadow:inset 0 0 0 2px ${V.accent}`:`box-shadow:inset 0 0 0 1px ${line}`}">£${a}</span>`).join('')}</div>
      <div style="color:${mut};font-size:${fs-2}px;margin-bottom:8px">${dep?'Pay with':'Send to'}</div>
      ${rows.map(m=>`<div style="display:flex;align-items:center;gap:12px;min-height:48px;padding:8px 12px;margin-bottom:8px;border-radius:${r}px;box-shadow:inset 0 0 0 ${sel===m[0]?`2px ${V.accent}`:`1px ${line}`}">${ic(m[1],16)}<div>${m[2]}<div style="color:${mut};font-size:${fs-2}px">${m[6]}</div></div><span style="margin-left:auto;font-family:'IBM Plex Mono',monospace;font-size:${fs-3}px;color:${mut}">${m[7]}</span></div>`).join('')}
      <span style="display:grid;place-items:center;height:44px;margin-top:8px;border-radius:${V.bradius}px;background:${V.accent};color:#fff;font-weight:600;font-size:${bfs}px">${dep?'Deposit £1,000':'Withdraw £750'}</span>
      <div style="margin-top:12px;display:flex;align-items:center;justify-content:center;gap:4px;color:${V.link};font-size:${fs-2}px">${ic('lock',11)}Payments processed by regulated partners</div>
    </div></div>`};
const ckModePanel=()=>`<section class="${PANEL}">${PanelHead('Style')}<div class="mb-3">${Segmented([['platform','Platform default'],['custom','Custom']],CK.mode,'data-ckmode')}</div>
  ${CK.mode==='platform'?`<p class="text-body text-fg-secondary">Checkout uses the platform style: it follows the client's light or dark mode and updates with the platform, so nothing here needs looking after.</p>
  ${DataList([['Logo and name','From workspace settings · Dovizia'],['Colours','Platform neutrals, indigo buttons'],['Font','IBM Plex Sans'],['Corners','8 px fields and buttons'],['Light or dark','Follows the client']],{cls:'mt-3 border-t border-line',left:true})}
  ${Hint('Switch to <b class="font-medium">Custom</b> to set your own colours, font and corners. You can come back to the platform style at any time.','mt-3')}`
  :Hint('Your styles replace the platform style in checkout. Clients see them from their next visit. Switch back to <b class="font-medium">Platform default</b> to undo them all; your custom styles are kept for later.','mt-0')}</section>`;
window.ckAppearance=()=>`<div class="grid grid-cols-12 gap-4"><div class="col-span-12 grid content-start gap-4 xl:col-span-5">
  ${ckModePanel()}${CK.mode==='platform'?'':`
  <section class="${PANEL}">${PanelHead('Header',{actions:Button({variant:'ghost',size:'sm','data-ckreset':true},'Reset')})}${ckSw('logo','Logo')}${ckSw('name','Name')}${ckSw('desc','Description')}${ckRow('Text align',ckSeg('align',[['left','Left'],['center','Center'],['right','Right']]))}
    <div class="mt-1">${Label('Logo file','ckLogo')}<label class="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-dashed border-line-control bg-surface-sunken px-3 text-caption text-fg-muted hover:text-fg">${ic('upload',16,1,16)}<span class="flex-1">dovizia-mark.svg · 4 KB</span><span class="font-medium text-fg-secondary">Replace</span><input id="ckLogo" type="file" accept=".svg,.png" class="sr-only"></label></div></section>
  <section class="${PANEL}">${PanelHead('Look')}${ckRow('Theme',ckSeg('theme',[['light','Light'],['dark','Dark'],['system','System']]))}${ckRow('Spacing',ckSeg('spacing',[['s','Small'],['m','Medium'],['l','Large']]))}
    <div class="grid grid-cols-2 gap-4 py-3">${ckCol('brand','Brand')}${ckCol('accent','Accent')}${ckCol('bg','Background')}${ckCol('link','Link')}</div>
    ${(()=>{const c=window.contrastOf?contrastOf(CK.accent,'#ffffff'):5;return c<4.5?Hint(`<span class="text-danger-fg">White text on this accent is ${c.toFixed(1)}:1. Buttons need 4.5:1.</span>`,'mt-0'):Hint(`White text on the accent: ${c.toFixed(1)}:1, passes.`,'mt-0')})()}</section>
  <section class="${PANEL}">${PanelHead('Form and buttons')}${ckRow('Font',Dropdown({id:'ck-font',value:CK.font,cls:'w-full justify-between',size:'md',options:[['IBM Plex Sans','IBM Plex Sans','Dovizia brand'],['Inter','Inter'],['system-ui','System default','Fastest to load']],onPick:v=>{CK.font=v;rerender()}}))}${ckRow('Text size',ckSeg('fsize',[['s','Small'],['m','Medium'],['l','Large']]))}${ckRow('Field corners',ckRange('radius',16))}${ckRow('Button text',ckSeg('bsize',[['s','Small'],['m','Medium'],['l','Large']]))}${ckRow('Button corners',ckRange('bradius',24))}</section>`}
</div>
<div class="col-span-12 xl:col-span-7"><section class="${PANEL} sticky top-4">${PanelHead('Preview',{extra:`<span class="text-caption text-fg-muted">${CK.mode==='platform'?'Platform style':'Custom style'} · client view · UK</span>`,actions:Segmented([['deposit','Deposit'],['withdraw','Withdraw']],cashierSide(),'data-mside')+Segmented([['desktop',ic('desktop',16,1,16),'Desktop'],['mobile',ic('mobile',16,1,16),'Mobile']],CK.device,'data-ckdev')})}
  <div class="rounded-lg bg-surface-sunken p-6" id="ckPrev">${ckPreview()}</div></section></div></div>`;
const ckRefresh=()=>{const p=document.getElementById('ckPrev');if(p)p.innerHTML=ckPreview()};
document.addEventListener('click',e=>{const t=e.target.closest('[data-cktab],[data-ck],[data-ckdev],[data-ckreset],[data-ckmode]');if(!t)return;const d=t.dataset;
  if(d.cktab){window.ckTab=d.cktab;rerender();return}
  if(d.ck){const [k,v]=d.ck.split('|');CK[k]=v;rerender();return}
  if(d.ckdev){CK.device=d.ckdev;rerender();return}
  if(d.ckmode){if(CK.mode!==d.ckmode){CK.mode=d.ckmode;rerender();d.ckmode==='platform'?toast('Checkout uses the platform style','Your custom styles are kept for later.',false):toast('Custom style on','Checkout shows your styles from the client\'s next visit.',false)}return}
  if(d.ckreset!==undefined){Object.assign(CK,CK0,{mode:CK.mode,device:CK.device});rerender();return}});
document.addEventListener('input',e=>{const d=e.target.dataset;
  if(d.ckc){CK[d.ckc]=e.target.value;const h=document.querySelector(`[data-ckh="${d.ckc}"]`);if(h)h.value=e.target.value.toUpperCase();ckRefresh();return}
  if(d.ckh){const v=e.target.value.trim();if(/^#[0-9a-f]{6}$/i.test(v)){CK[d.ckh]=v;const c=document.querySelector(`[data-ckc="${d.ckh}"]`);if(c)c.value=v;ckRefresh()}return}
  if(d.ckr){CK[d.ckr]=+e.target.value;e.target.nextElementSibling.textContent=e.target.value+' px';ckRefresh();return}});
document.addEventListener('change',e=>{const d=e.target.dataset;if(d.ckb){CK[d.ckb]=e.target.checked?1:0;ckRefresh();return}if(d.ckc||d.ckh){rerender()}});
window.contrastOf=(a,b)=>{const L=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};


/* =====================================================================
   Invoices — the client cabinet. Dovizia receives invoices from
   Switchyard and from providers that bill monthly instead of netting
   fees from settlements. Read-only, with pay, download and credit notes.
   ===================================================================== */
let is=31;const IR=()=>(is=(is*16807)%2147483647)/2147483647;
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const ISSUERS={
 switchyard:{n:'Switchyard',ccy:'EUR',pre:'SY',addr:'Switchyard Ltd · 4 Hanover Quay, Dublin 2, Ireland · VAT IE3814455KH',terms:30,lines:m=>{const v=380000+Math.round(IR()*60000);const r=5200+Math.round(IR()*2400);return [['Platform subscription · Scale plan',1,4500],['Routed payments',v,.004],['Smart retries and cascades',r,.02],['Extra seats',2,40]]}},
 truelayer:{n:'TrueLayer',ccy:'GBP',pre:'TL-INV-',addr:'TrueLayer Ltd · 1 Bartholomew Close, London EC1A 7BL · VAT GB 223 7618 44',terms:21,lines:m=>[['Payments initiated (Faster Payments)',31000+Math.round(IR()*7000),.2],['Payouts',0,.25],['Account verification calls',2100+Math.round(IR()*800),.05]]},
 trustly:{n:'Trustly',ccy:'EUR',pre:'TRU-',addr:'Trustly Group AB · Rådmansgatan 40, Stockholm, Sweden · VAT SE556754775901',terms:30,lines:m=>[['Pay-by-bank deposits',26000+Math.round(IR()*6000),.3],['Refunds',90+Math.round(IR()*60),.5],['iDEAL / Wero scheme fee',8000+Math.round(IR()*2000),.04]]},
 wise:{n:'Wise',ccy:'EUR',pre:'WB-',addr:'Wise Europe SA · Rue du Trône 100, Brussels · VAT BE0713629988',terms:14,lines:m=>[['Payouts to bank accounts',9200+Math.round(IR()*1600),.38],['Currency conversion, 0.35% of €1.2M',1,4200+Math.round(IR()*800)]]},
 adyen:{n:'Adyen',ccy:'EUR',pre:'ADY-',addr:'Adyen N.V. · Simon Carmiggeltstraat 6-50, Amsterdam · VAT NL818383519B01',terms:30,quarterly:1,lines:m=>[['RevenueProtect risk checks',360000+Math.round(IR()*40000),.005],['Chargeback handling',40+Math.round(IR()*30),15],['Account and reporting fee',1,250]]},
 checkout:{n:'Checkout.com',ccy:'GBP',pre:'CKO-',addr:'Checkout Ltd · Wenlock Works, Shepherdess Walk, London N1 7BQ',terms:30,quarterly:1,lines:m=>[['3-D Secure authentications',210000+Math.round(IR()*30000),.03],['Network tokens',1,450],['Account fee',1,500]]},
};
const INV=[];
const mk=(k,y,m,st,cn)=>{const I=ISSUERS[k];const lines=I.lines(m).map(([d,q,u])=>({d,q,u,a:Math.round(q*u*100)/100}));const sub=sum(lines,l=>l.a);const issued=new Date(y,m+1,k==='switchyard'?1:k==='wise'?2:3);const due=new Date(issued.getTime()+I.terms*DAYMS);
  const no=k==='switchyard'?`SY-${y}-${String(m+1).padStart(2,'0')}`:`${I.pre}${y%100}${String(m+1).padStart(2,'0')}${String(100+Math.floor(IR()*900))}`;
  const inv={id:no,k,ccy:I.ccy,sym:I.ccy==='GBP'?'£':'€',period:`${MON[m]} ${y}`,pm:y*12+m,issued,due,lines,sub,vat:0,total:sub,st,paid:st==='paid'?new Date(due.getTime()-Math.round(IR()*I.terms*.6)*DAYMS):null,cn:[]};INV.push(inv);return inv};
for(let y=2025,m=9;y*12+m<=2026*12+9;m++){if(m>11){m=0;y++}
  ['switchyard','truelayer','trustly','wise'].forEach(k=>mk(k,y,m,'paid'));if(m%3===2){mk('adyen',y,m,'paid');mk('checkout',y,m,'paid')}}
/* the current month: October usage, invoiced in November */
const cur={sw:mk('switchyard',2026,10,'unpaid'),tl:INV.find(i=>i.k==='truelayer'&&i.period==='Oct 2026'),tr:INV.find(i=>i.k==='trustly'&&i.period==='Oct 2026'),wi:INV.find(i=>i.k==='wise'&&i.period==='Oct 2026')};
cur.sw.issued=new Date(2026,10,25,8,0);cur.sw.due=new Date(2026,11,25);cur.sw.period='Nov 2026';cur.sw.isNew=1;
cur.tl.st='overdue';cur.tl.paid=null;cur.tl.due=new Date(2026,10,20);
cur.tr.st='unpaid';cur.tr.paid=null;
/* credit notes */
const CN=[];const cn=(inv,amt,why,date)=>{const c={id:inv.k==='switchyard'?`SY-CN-${inv.id.slice(3)}`:`${inv.id}-CN`,inv:inv.id,k:inv.k,ccy:inv.ccy,sym:inv.sym,amt,why,date};CN.push(c);inv.cn.push(c);return c};
cn(INV.find(i=>i.id==='SY-2026-09'),1350,'SLA credit: 42 minutes of degraded routing on 14 Sep',new Date(2026,9,6));
cn(cur.tl,612.4,'Account verification calls charged twice on 3–5 Oct',new Date(2026,10,12));
INV.forEach(i=>{i.credit=sum(i.cn,c=>c.amt);i.total=Math.round((i.sub-i.credit)*100)/100});
INV.sort((a,b)=>b.issued-a.issued);
window.INVOICES=INV;window.CREDITS=CN;window.INV_DUE=INV.filter(i=>i.st!=='paid').length;
const IST={paid:['positive','Paid'],unpaid:['pending','Unpaid'],overdue:['danger','Overdue'],processing:['attention','Processing']};
const idays=i=>Math.round((i.due-new Date(2026,10,25))/DAYMS);
const ISSUER_LOGO=k=>k==='switchyard'?`<span class="grid size-6 shrink-0 place-items-center rounded-sm bg-surface-inverse text-fg-inverse">${logo(14)}</span>`:ProviderLogo(k);
const INV_FIELDS=[
 {k:'k',label:'From',type:'multi',icon:'invoice',get:i=>i.k,label2:k=>ISSUERS[k].n},
 {k:'st',label:'Status',type:'multi',icon:'circle',get:i=>i.st,opts:[['unpaid','Unpaid'],['overdue','Overdue'],['processing','Processing'],['paid','Paid']]},
 {k:'ccy',label:'Currency',type:'multi',icon:'coins',get:i=>i.ccy},
 {k:'yr',label:'Year',type:'multi',icon:'cal',get:i=>String(i.issued.getFullYear()),numeric:0},
 {k:'total',label:'Amount',type:'range',icon:'banknote',unit:'€',get:i=>i.total*(i.ccy==='GBP'?1.17:1),presets:[['Under €2,000',null,2000],['€2,000–10,000',2000,10000],['Over €10,000',10000,null]]},
];
INV_FIELDS.searchText=i=>`${i.id} ${ISSUERS[i.k].n} ${i.period} ${i.lines.map(l=>l.d).join(' ')}`;
registerFilters('inv',()=>INV,INV_FIELDS);
const INV_COLS=[
 {k:'id',label:'Invoice',always:1,cell:i=>`<span class="flex items-center gap-2">${IdChip(i.id,'invoice')}${i.isNew?`<span class="rounded-full bg-notice-subtle px-1.5 text-micro font-medium text-notice-fg">New</span>`:''}</span>`,sort:i=>i.id},
 {k:'k',label:'From',cell:i=>`<span class="flex items-center gap-2">${ISSUER_LOGO(i.k)}${ISSUERS[i.k].n}</span>`,sort:i=>i.k},
 {k:'period',label:'Period',cell:i=>i.period,sort:i=>i.pm},
 {k:'issued',label:'Issued',cell:i=>`<span class="whitespace-nowrap">${dstr(i.issued,{day:'numeric',month:'short',year:'numeric'})}</span>`,sort:i=>i.issued.getTime()},
 {k:'due',label:'Due',cell:i=>`<span class="whitespace-nowrap ${i.st==='overdue'?'text-danger-fg':''}">${dstr(i.due,{day:'numeric',month:'short',year:'numeric'})}</span>${i.st!=='paid'?`<span class="block text-caption ${i.st==='overdue'?'text-danger-fg':'text-fg-muted'}">${idays(i)<0?`${-idays(i)} days late`:`in ${idays(i)} days`}</span>`:''}`,sort:i=>i.due.getTime()},
 {k:'total',label:'Amount',num:1,always:1,cell:i=>`<b class="font-medium">${money(i.total,i.sym)}</b>${i.credit?`<span class="block text-caption text-fg-muted">after ${money(i.credit,i.sym)} credit</span>`:''}`,sort:i=>i.total*(i.ccy==='GBP'?1.17:1)},
 {k:'st',label:'Status',cell:i=>StatusBadge(...IST[i.st]),sort:i=>i.st},
 {k:'act',label:'',always:1,cell:i=>`<span class="flex justify-end gap-1">${i.st!=='paid'&&i.st!=='processing'?`<button type="button" class="${btn(i.st==='overdue'?'primary':'secondary','sm')}" data-inv-pay="${i.id}">Pay</button>`:''}<button type="button" class="${btn('ghost','icon-sm')}" data-inv-pdf="${i.id}" aria-label="Download ${i.id} as PDF">${ic('dl',16,1,16)}</button></span>`},
];
registerCols('inv',INV_COLS);
registerViews('inv',[{id:'b-due',builtin:1,name:'To pay',sub:'Unpaid and overdue',f:{st:new Set(['unpaid','overdue'])}},{id:'b-prov',builtin:1,name:'Provider invoices',sub:'Everyone except Switchyard',f:{k:new Set(['truelayer','trustly','wise','adyen','checkout'])}},{id:'b-2026',builtin:1,name:'This year',f:{yr:new Set(['2026'])}}]);
let invTab='all',invOpen=null,remindShown=false;
/* a minimal PDF with the invoice as text, so Download gives a real file */
const pdf=(lines)=>{const esc2=t=>t.replace(/[\\()]/g,m=>'\\'+m).replace(/[^\x20-\x7e]/g,c=>({'€':'EUR ','£':'GBP ','·':'-','–':'-','—':'-','’':"'"}[c]||'?'));let y=800;const ops=lines.map(([t,sz=10,b])=>{const o=`BT /F${b?2:1} ${sz} Tf 56 ${y} Td (${esc2(t)}) Tj ET`;y-=sz+8;return o}).join('\n');
  const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>',`<< /Length ${ops.length} >>\nstream\n${ops}\nendstream`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];
  let out='%PDF-1.4\n';const off=[];objs.forEach((o,i)=>{off.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});const x=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n${off.map(o=>String(o).padStart(10,'0')+' 00000 n ').join('\n')}\ntrailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;return new Blob([out],{type:'application/pdf'})};
const invPdf=i=>pdf([[ISSUERS[i.k].n,18,1],[ISSUERS[i.k].addr,8],['',6],[`Invoice ${i.id}`,14,1],[`Period ${i.period} - issued ${dstr(i.issued,{day:'numeric',month:'long',year:'numeric'})} - due ${dstr(i.due,{day:'numeric',month:'long',year:'numeric'})}`,9],['Billed to Dovizia Limited - 12 Arch. Makariou III, Limassol, Cyprus - VAT CY10398442K',9],['',6],
  ...i.lines.filter(l=>l.q).map(l=>[`${l.d}   ${fmtN(l.q)} x ${i.sym}${l.u}   =  ${money(l.a,i.sym)}`,10]),['',6],[`Subtotal ${money(i.sub,i.sym)}`,10],...i.cn.map(c=>[`Credit note ${c.id}  -${money(c.amt,i.sym)}`,10]),['VAT 0% - reverse charge, Article 196 Directive 2006/112/EC',9],[`Total due ${money(i.total,i.sym)}`,12,1],['',6],[`Pay to IBAN ${i.ccy==='GBP'?'GB29 NWBK 6016 1331 9268 19':'IE64 IRCE 9205 0112 3456 78'} - reference ${i.id}`,9]]);
document.addEventListener('click',e=>{const t=e.target.closest('[data-inv-pay],[data-inv-pdf],[data-invtab],[data-inv-close],[data-cn-pdf]');if(!t)return;const d=t.dataset;e.stopPropagation();
  if(d.invtab){invTab=d.invtab;rerender();return}
  if(d.invClose!==undefined){if(INVD){closeInvDrawer();return}location.hash='#invoices';return}
  if(d.invPdf){const i=INV.find(x=>x.id===d.invPdf);saveFile(`${i.id}.pdf`,invPdf(i),()=>toastX({title:`${i.id}.pdf saved`,body:`${ISSUERS[i.k].n} · ${i.period}`,tone:'dl'}));return}
  if(d.cnPdf){const c=CN.find(x=>x.id===d.cnPdf);saveFile(`${c.id}.pdf`,pdf([[ISSUERS[c.k].n,18,1],[`Credit note ${c.id}`,14,1],[`Against invoice ${c.inv}`,10],[c.why,10],[`Credit ${money(c.amt,c.sym)}`,12,1]]),()=>toastX({title:`${c.id}.pdf saved`,tone:'dl'}));return}
  if(d.invPay){payInvoice(INV.find(x=>x.id===d.invPay));return}
},true);
const payInvoice=i=>{confirmX({title:`Pay ${money(i.total,i.sym)} to ${ISSUERS[i.k].n}?`,body:`Invoice ${i.id} for ${i.period}. ${i.st==='overdue'?`It was due on ${dstr(i.due,{day:'numeric',month:'long'})}.`:`It’s due on ${dstr(i.due,{day:'numeric',month:'long'})}.`} Payments over €10,000 need a Finance approver.`,ok:`Pay ${money(i.total,i.sym)}`,
  extra:`<div class="mt-4 grid gap-4"><div>${Label('Pay from','ipF')}<select id="ipF" class="${FIELD}"><option>Barclays · ${i.ccy} •••• 2210 · ${i.ccy==='GBP'?'£184,220':'€612,480'} available</option><option>Wise · ${i.ccy} balance</option></select></div><div>${Label('When','ipW')}<select id="ipW" class="${FIELD}"><option>Today, by SEPA Instant</option><option>On the due date</option></select></div>${Hint(`Reference <span class="font-mono text-micro">${i.id}</span> is added so ${ISSUERS[i.k].n} can match it.`,'mt-0')}</div>`,
  onOk:()=>{i.st='processing';rerender();invRender();setTimeout(()=>{i.st='paid';i.paid=new Date(2026,10,25);window.INV_DUE=INV.filter(x=>x.st!=='paid').length;rerender();invRender();toastX({title:'Invoice paid',body:`${money(i.total,i.sym)} to ${ISSUERS[i.k].n}. The receipt is in the invoice.`,actions:`<button type="button" class="${btn('secondary','sm')}" data-inv-pdf="${i.id}">Download receipt</button>`})},1800)}})};
window.pgInvoices=(openId)=>{const s=tv('inv');invOpen=openId||null;
  const base=applyFilters('inv',INV,INV_FIELDS,'st');const cnt=k=>k==='all'?base.length:k==='credits'?CN.length:base.filter(i=>i.st===k).length;
  let rows=applyFilters('inv',INV,INV_FIELDS);if(invTab!=='all'&&invTab!=='credits')rows=rows.filter(i=>i.st===invTab);
  const out=INV.filter(i=>i.st!=='paid'),od=INV.filter(i=>i.st==='overdue');const toE=i=>i.total*(i.ccy==='GBP'?1.17:1);
  const paidY=INV.filter(i=>i.st==='paid'&&i.issued.getFullYear()===2026);const avgD=Math.round(sum(paidY,i=>(i.paid-i.issued)/DAYMS)/paidY.length);
  const card=(l,v,sub,tone='')=>`<div class="rounded-lg bg-surface-raised p-5 shadow-raised"><div class="text-caption text-fg-muted">${l}</div><div class="mt-1 text-heading ${tone}">${v}</div><div class="mt-1 text-caption text-fg-muted">${sub}</div></div>`;
  const body=invTab==='credits'?`<div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Credit note</th><th>From</th><th>Against invoice</th><th>Reason</th><th>Date</th><th class="num">Credit</th><th></th></tr></thead><tbody>${CN.map(c=>`<tr data-go="#invoice-${c.inv}"><td>${IdChip(c.id,'fileminus')}</td><td><span class="flex items-center gap-2">${ISSUER_LOGO(c.k)}${ISSUERS[c.k].n}</span></td><td class="font-mono text-micro">${c.inv}</td><td class="max-w-80">${esc(c.why)}</td><td class="whitespace-nowrap">${dstr(c.date,{day:'numeric',month:'short',year:'numeric'})}</td><td class="num font-medium">−${money(c.amt,c.sym)}</td><td class="num"><button type="button" class="${btn('ghost','icon-sm')}" data-cn-pdf="${c.id}" aria-label="Download ${c.id}">${ic('dl',16,1,16)}</button></td></tr>`).join('')}</tbody></table></div>`
   :DataTable({id:'inv',rows,cols:INV_COLS,href:i=>'#invoice-'+i.id,caption:'Invoices',empty:EmptyState({icon:ic('invoice',20),title:'No invoices match',body:'Try another tab or clear a filter.',actions:Button({variant:'primary','data-fb-reset':'inv'},'Clear filters'),min:'min-h-60'})});
  return `${PageHeader({crumbs:['Invoices'],title:'Invoices',sub:'From Switchyard and the providers that bill Dovizia monthly',actions:`${SavedViews('inv',[])}${Button({icon:'dl','data-toast':'Statement on its way|A 2026 statement for all issuers is being emailed to finance@dovizia.markets.'},'Year statement')}`})}
  ${od.length?Banner({tone:'danger',icon:'alert',title:`${od.length} invoice is overdue · ${money(od[0].total,od[0].sym)}`,body:`${ISSUERS[od[0].k].n} ${od[0].id} was due on ${dstr(od[0].due,{day:'numeric',month:'long'})}. ${ISSUERS[od[0].k].n} may pause pay-by-bank after 14 days late.`,actions:`${Button({variant:'primary',size:'sm','data-inv-pay':od[0].id},'Pay now')}${Button({variant:'ghost',size:'sm',href:'#invoice-'+od[0].id},'View invoice')}`}):''}
  <div class="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">${card('Outstanding',(out.some(i=>i.ccy==='GBP')?'≈ ':'')+eur(sum(out,toE)),`${out.length} invoices`+(out.some(i=>i.ccy==='GBP')?` · incl. ${money(sum(out.filter(i=>i.ccy==='GBP'),i=>i.total),'£')} converted at 1.17`:''))}${card('Overdue',(od.some(i=>i.ccy==='GBP')?'≈ ':'')+eur(sum(od,toE)),od.length?`${od.length} invoice, ${-idays(od[0])} days late`+(od.some(i=>i.ccy==='GBP')?` · ${money(sum(od.filter(i=>i.ccy==='GBP'),i=>i.total),'£')} converted at 1.17`:''):'None',od.length?'text-danger-fg':'')}${card('Paid in 2026',eurM(sum(paidY,toE)),`${paidY.length} invoices`)}${card('Average time to pay',`${avgD} days`,'From issue to payment')}</div>
  <section class="${PANEL}">${Tabs([['all','All',cnt('all')],['unpaid','Unpaid',cnt('unpaid')],['overdue','Overdue',cnt('overdue')],['paid','Paid',cnt('paid')],['credits','Credit notes',cnt('credits')]],invTab,'data-invtab')}
  ${invTab==='credits'?'':FilterBar({id:'inv',fields:INV_FIELDS,placeholder:'Invoice number, issuer or line item',right:ColumnPicker('inv')})}${body}</section>
  ${invOpen?invDrawer(INV.find(i=>i.id===invOpen)):''}`};
const invDrawer=i=>{if(!i)return'';const I=ISSUERS[i.k];
  return `<div class="fixed inset-0 z-30 bg-surface-inverse/30" data-inv-close aria-hidden="true"></div><aside class="fixed inset-y-2 right-2 z-40 flex w-[min(34rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-lg bg-surface-raised shadow-floating" role="dialog" aria-modal="true" aria-label="Invoice ${i.id}" id="invD">
  <div class="flex items-center gap-3 border-b border-line px-6 py-4">${ISSUER_LOGO(i.k)}<div class="min-w-0 flex-1"><b class="block text-body-lg">${I.n} · ${i.period}</b><span class="font-mono text-micro text-fg-muted">${i.id}</span></div>${StatusBadge(...IST[i.st])}<button type="button" class="${btn('ghost','icon-sm')}" data-inv-close aria-label="Close">${ic('x',16,1,16)}</button></div>
  <div class="flex-1 overflow-auto px-6 py-5">
    <div class="mb-5 flex items-end justify-between"><div><div class="text-caption text-fg-muted">${i.st==='paid'?'Paid':'Amount due'}</div><div class="text-title">${money(i.total,i.sym)}</div></div><div class="text-right text-caption text-fg-muted">${i.st==='paid'?`Paid ${dstr(i.paid,{day:'numeric',month:'short',year:'numeric'})}`:`Due ${dstr(i.due,{day:'numeric',month:'long',year:'numeric'})}<b class="block font-medium ${i.st==='overdue'?'text-danger-fg':'text-fg'}">${idays(i)<0?`${-idays(i)} days late`:`in ${idays(i)} days`}</b>`}</div></div>
    ${DataList([['Issued',dstr(i.issued,{day:'numeric',month:'long',year:'numeric'})],['From',`<span class="text-caption">${esc(I.addr)}</span>`],['Billed to','<span class="text-caption">Dovizia Limited · Limassol, Cyprus · VAT CY10398442K</span>'],['Terms',`Net ${I.terms} days`]],{left:true})}
    ${SectionLabel('Line items','mt-6')}
    <table class="data-table"><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead><tbody>${i.lines.map(l=>`<tr><td>${esc(l.d)}</td><td class="num font-mono text-micro">${fmtN(l.q)}</td><td class="num font-mono text-micro">${l.u<1?i.sym+l.u.toFixed(3):money(l.u,i.sym)}</td><td class="num">${money(l.a,i.sym)}</td></tr>`).join('')}</tbody></table>
    ${DataList([['Subtotal',money(i.sub,i.sym)],...i.cn.map(c=>[`Credit note <span class="font-mono text-micro">${c.id}</span>`,`−${money(c.amt,i.sym)}`]),['VAT · reverse charge','0.00'],[`<b class="font-medium text-fg">Total</b>`,`<b class="font-medium">${money(i.total,i.sym)}</b>`]],{cls:'mt-2'})}
    ${i.cn.length?`<div class="mt-4 rounded-md bg-surface-panel p-3 text-caption ring-1 ring-inset ring-line">${i.cn.map(c=>`<div class="flex items-center gap-2">${ic('fileminus',16,1,16)}<span class="flex-1">${esc(c.why)}</span><button type="button" class="font-medium text-fg-secondary hover:text-fg" data-cn-pdf="${c.id}">Credit note PDF</button></div>`).join('')}</div>`:''}
    ${i.st!=='paid'?`${SectionLabel('Pay by bank transfer','mt-6')}${DataList([['IBAN',mono(i.ccy==='GBP'?'GB29 NWBK 6016 1331 9268 19':'IE64 IRCE 9205 0112 3456 78')],['Reference',mono(i.id)]],{left:true})}`:''}
  </div>
  <div class="flex gap-2 border-t border-line px-6 py-4">${Button({icon:'dl','data-inv-pdf':i.id},'Download PDF')}${i.st!=='paid'&&i.st!=='processing'?Button({variant:'primary',icon:'send','data-inv-pay':i.id,cls:'ml-auto'},`Pay ${money(i.total,i.sym)}`):''}</div></aside>`};
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||document.querySelector('#modS[data-open]'))return;if(INVD){e.preventDefault();closeInvDrawer();return}if(location.hash.startsWith('#invoice-'))location.hash='#invoices'});
/* invoice drawer over the list, like payments: no route change, no re-render */
let INVD=null,invHost,invOpener=null;
function invRender(){invHost=invHost||Object.assign(document.body.appendChild(document.createElement('div')),{id:'invHost'});
  document.querySelectorAll('#main tr[data-pd-active]').forEach(r=>r.removeAttribute('data-pd-active'));
  const i=INVD&&INV.find(x=>x.id===INVD);if(!i){INVD=null;invHost.innerHTML='';return}
  invHost.innerHTML=invDrawer(i);document.querySelector(`#main tr[data-go="#invoice-${INVD}"]`)?.setAttribute('data-pd-active','');
  invHost.querySelector('#invD button[data-inv-close]')?.focus({preventScroll:true})}
window.openInvDrawer=id=>{if(!INVD)invOpener=document.activeElement;INVD=id;invRender()};
window.closeInvDrawer=()=>{if(!INVD)return;const id=INVD;INVD=null;invRender();const row=document.querySelector(`#main tr[data-go="#invoice-${id}"]`);(row||invOpener)?.focus?.({preventScroll:true})};
document.addEventListener('click',e=>{const tr=e.target.closest('#main tr[data-go^="#invoice-"]');if(!tr||e.target.closest('input,button,a,label')||e.metaKey||e.ctrlKey)return;e.preventDefault();e.stopImmediatePropagation();openInvDrawer(tr.dataset.go.slice(9))},true);
document.addEventListener('keydown',e=>{const tr=e.target.closest&&e.target.closest('#main tr[data-go^="#invoice-"]');if(tr&&e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();openInvDrawer(tr.dataset.go.slice(9))}},true);
window.addEventListener('hashchange',()=>{if(INVD){INVD=null;invRender()}});
window.invReminder=()=>{if(remindShown)return;const od=INV.find(i=>i.st==='overdue');if(!od)return;remindShown=true;setTimeout(()=>{if(!location.hash.startsWith('#invoice'))return;confirmX({title:'This invoice hasn’t been paid yet',body:`${ISSUERS[od.k].n} ${od.id} for ${money(od.total,od.sym)} was due on ${dstr(od.due,{day:'numeric',month:'long'})}. Pay it now to keep pay-by-bank running.`,ok:'Pay now',cancel:'Later',onOk:()=>payInvoice(od)})},600)};


/* =====================================================================
   Notifications: more history, the inbox page, preferences
   ===================================================================== */
const N=window.NOTES;
/* the newest: Switchyard's November invoice (DES-12 merchant pattern) */
N.splice(2,0,['finance','invoice','accent','New invoice from Switchyard',`SY-2026-11 for November, €${INV.find(i=>i.id==='SY-2026-11').total.toLocaleString('en-GB',{minimumFractionDigits:2})}, due 25 December.`,'08:00',1,'#invoice-SY-2026-11','View invoice']);
N.splice(4,0,['finance','alert','danger','TrueLayer invoice is 5 days overdue',`TL invoice for October, £${fmtN(Math.round(INV.find(i=>i.st==='overdue').total))}. Pay it to keep pay-by-bank running.`,'08:00',1,'#invoice-'+INV.find(i=>i.st==='overdue').id,'Pay now']);
N.push(
 ['finance','wallet','warning','Wise payout balance is low','Covers 1.4 days of withdrawals. The target is 3 days.','Mon',0,'#providers','Open balances'],
 ['security','key','','API key regenerated','Ben Carter replaced the “backoffice-prod” key. The old key stopped working at 16:20.','Mon',0,'#settings-security','View keys'],
 ['system','check','accent','Connection to Nuvei restored','Payments queued for 3 minutes were sent. Nothing was lost.','Sun',0,'',''],
 ['system','wifi','danger','Connection to Nuvei lost','Switchyard can’t reach Nuvei. Its rules fall back to Global fallback.','Sun',0,'#routing','View fallback'],
 ['security','user','','Permission changed','Sofia Moreau is now a Viewer. Approved by Mara Lind.','Sun',0,'',''],
 ['payments','check','accent','Bulk refund finished','20 refunds sent, €8,420 in total.','Sat',0,'#payments-refunded','See refunds'],
 ['releases','spark','accent','Saved views on Payments','Save a set of filters and come back to it in one click.','Fri',0,'#payments','Try it'],
 ['finance','file','','Adyen settlement report ready','Settlement STL-88301 for Thursday, €1.21M net.','Fri',0,'#providers','Open settlements'],
 ['system','cal','','Scheduled maintenance: Switchyard','Sunday 29 Nov, 02:00–02:20 UTC. Routing keeps running; the dashboard is read-only.','Thu',0,'',''],
 ['security','lock','','Password changed','Your password was changed from Chrome on macOS, Kyiv.','Wed',0,'',''],
);
const NCAT={payments:'Payments',finance:'Finance',security:'Security',system:'System',releases:'Releases'};
const NTONE2={danger:'bg-danger-subtle text-danger-fg',accent:'bg-notice-subtle text-notice-fg',warning:'bg-warning-subtle text-warning-fg','':'bg-surface-sunken text-fg-secondary'};
let ibTab='all',ibCat='',ibSel=new Set();
const dayOf=t=>/^\d/.test(t)?'Today':t==='Yesterday'?'Yesterday':{Mon:'Monday 23 Nov',Sun:'Sunday 22 Nov',Sat:'Saturday 21 Nov',Fri:'Friday 20 Nov',Thu:'Thursday 19 Nov',Wed:'Wednesday 18 Nov'}[t]||t;
window.pgInbox=()=>{const all=N.filter(n=>!n[9]);const l=all.filter(n=>(ibTab==='all'||n[6])&&(!ibCat||n[0]===ibCat));const un=all.filter(n=>n[6]).length;
  let last='';const rows=l.map(n=>{const i=N.indexOf(n);const g=dayOf(n[5]);const h=g!==last?`<li class="px-4 pb-1 pt-5 text-label text-fg-muted">${g}</li>`:'';last=g;
    return h+`<li class="group flex items-start gap-3 rounded-md px-4 py-3 hover:bg-surface-muted ${n[6]?'':'opacity-85'}"><input type="checkbox" class="checkbox mt-2.5" aria-label="Select: ${esc(n[3])}" data-ib-sel="${i}" ${ibSel.has(i)?'checked':''}><span class="grid size-9 shrink-0 place-items-center rounded-md ${NTONE2[n[2]]}">${ic(n[1],16,1,16)}</span>
      <div class="min-w-0 flex-1"><div class="flex flex-wrap items-center gap-2">${n[6]?'<span class="size-1.5 rounded-full bg-notice" aria-label="Unread"></span>':''}<b class="text-body ${n[6]?'font-medium':'font-normal'}">${esc(n[3])}</b><span class="rounded-xs bg-surface-sunken px-1.5 text-micro text-fg-muted">${NCAT[n[0]]}</span></div><p class="mt-0.5 text-caption text-fg-muted">${esc(n[4])}</p>${n[7]?`<div class="mt-2">${Button({size:'sm',href:n[7],'data-ib-read':i},esc(n[8]))}</div>`:''}</div>
      <span class="whitespace-nowrap font-mono text-micro text-fg-muted">${/^\d/.test(n[5])?n[5]:''}</span><button type="button" class="${btn('ghost','icon-sm')} opacity-0 group-hover:opacity-100 focus:opacity-100" data-ib-toggle="${i}" aria-label="${n[6]?'Mark as read':'Mark as unread'}" title="${n[6]?'Mark as read':'Mark as unread'}">${ic(n[6]?'check':'circle',16,1,16)}</button></li>`}).join('');
  return `${PageHeader({crumbs:['Notifications'],title:'Notifications',sub:`${un} unread · kept for 90 days`,actions:`${Button({variant:'ghost',href:'#settings-notifications',icon:'sliders'},'Preferences')}${Button({icon:'checkall','data-ib-allread':true},'Mark all as read')}`})}
  <section class="${PANEL}">${Tabs([['all','All',all.length],['unread','Unread',un]],ibTab,'data-ibtab')}
    <div class="mb-3 flex flex-wrap items-center gap-2"><span class="text-caption text-fg-muted">Show</span>${[['','Everything'],...Object.entries(NCAT)].map(([k,l])=>`<button type="button" aria-pressed="${ibCat===k}" data-ibcat="${k}" class="h-8 rounded-full px-3 text-caption ring-1 ring-inset ring-line hover:bg-surface-muted aria-pressed:bg-primary aria-pressed:text-primary-fg aria-pressed:ring-transparent">${l}${k?` <span class="font-mono text-micro opacity-70">${all.filter(n=>n[0]===k).length}</span>`:''}</button>`).join('')}</div>
    ${ibSel.size?`<div class="mb-2 flex items-center gap-3 rounded-md bg-bar ring-1 ring-inset ring-bar-line px-3 py-2 text-body text-bar-fg"><b class="font-medium">${ibSel.size} selected</b><span class="ml-auto flex gap-1"><button type="button" class="${btn('inverse-ghost','sm','','leading')}" data-ib-bulk="read">${ic('check',16,1.2,16)}Mark as read</button><button type="button" class="${btn('inverse-ghost','sm','','leading')}" data-ib-bulk="unread">${ic('circle',16,1.2,16)}Mark as unread</button><button type="button" class="${btn('inverse-ghost','sm','','leading')}" data-ib-bulk="archive">${ic('inbox',16,1.2,16)}Archive</button><button type="button" class="${btn('inverse-ghost','sm')}" data-ib-bulk="clear">Clear</button></span></div>`:''}
    ${l.length?`<ul class="-mx-2">${rows}</ul>`:EmptyState({icon:ic('bell',20),title:ibTab==='unread'?'You’re all caught up':'Nothing here',body:ibTab==='unread'?'New alerts, approvals and invoices show up here first.':'No notifications in this category yet.',min:'min-h-60'})}</section>`};
document.addEventListener('click',e=>{const t=e.target.closest('[data-ibtab],[data-ibcat],[data-ib-toggle],[data-ib-allread],[data-ib-bulk],[data-ib-read]');if(!t)return;const d=t.dataset;
  if(d.ibtab){ibTab=d.ibtab;rerender();return}
  if(d.ibcat!==undefined){ibCat=d.ibcat;rerender();return}
  if(d.ibToggle){const n=N[+d.ibToggle];n[6]=n[6]?0:1;rerender();return}
  if(d.ibRead){N[+d.ibRead][6]=0;return}
  if(d.ibAllread!==undefined){const k=N.filter(n=>n[6]).length;N.forEach(n=>n[6]=0);rerender();toastX({title:`${k} marked as read`,tone:'info'});return}
  if(d.ibBulk){const ids=[...ibSel];if(d.ibBulk==='read')ids.forEach(i=>N[i][6]=0);if(d.ibBulk==='unread')ids.forEach(i=>N[i][6]=1);if(d.ibBulk==='archive'){ids.forEach(i=>N[i][9]=1);toastX({title:`${ids.length} archived`,tone:'info',actions:`<button type="button" class="${btn('secondary','sm')}" data-ib-unarch="${ids.join(',')}">Undo</button>`})}ibSel.clear();rerender();return}
});
document.addEventListener('click',e=>{const t=e.target.closest('[data-ib-unarch]');if(!t)return;t.dataset.ibUnarch.split(',').forEach(i=>N[+i][9]=0);closeT(t.closest('[id]').id);rerender()});
document.addEventListener('change',e=>{const d=e.target.dataset;if(d.ibSel!==undefined){const i=+d.ibSel;e.target.checked?ibSel.add(i):ibSel.delete(i);rerender()}});
window.onNotes=()=>{if(location.hash==='#inbox')rerender()};

/* =====================================================================
   Settings: General · Members · Profile · Security · Notifications
   (DES-27 account restructure, DES-26 preferences matrix)
   ===================================================================== */
const PREFS=[
 ['Operational','Something is degraded, failing or needs action now.',[['Provider drops below the approval floor','Any provider, any rule',1,1,1,'adyen-floor'],['Circuit breaker trips','A provider is taken out of routing',1,1,1],['Settlement report is late','Expected report hasn’t arrived by 06:00',1,1,0],['Connection to a provider lost or restored','',1,0,0]]],
 ['Approvals','Requests waiting on you, and what happens to yours.',[['A withdrawal or transfer is waiting on you','',1,1,1],['Someone declines your request','',1,1,0],['A rule change is requested','',1,0,0]]],
 ['Finance','Invoices, balances and settlements you can see.',[['New invoice','From Switchyard and providers',1,1,0],['Invoice due in 3 days or overdue','',1,1,1],['Payout balance below its cover target','',1,1,0]]],
 ['Security','Changes to who can do what. Email can’t be turned off.',[['New sign-in to your account','',1,2,0],['API key created, regenerated or expiring','',1,2,0],['Someone’s role changes','',1,1,0]]],
 ['Releases','New features and scheduled maintenance.',[['Product releases','',1,0,0],['Scheduled maintenance','Announced 72 hours ahead',1,1,0]]],
];
const PREF0=JSON.stringify(PREFS);
const KEYS=[{id:'k1',name:'backoffice-prod',scope:'Payments · read, write',last:'2 min ago',created:'23 Nov 2026 by Ben Carter',pre:'sk_live_7Qh2'},{id:'k2',name:'reconciliation-job',scope:'Settlements · read',last:'Today 06:00',created:'2 Mar 2026 by Priya Natarajan',pre:'sk_live_m9Ra'},{id:'k3',name:'looker-reporting',scope:'Payments · read',last:'Yesterday',created:'11 Jan 2026 by Ben Carter',pre:'sk_live_x4Tf'},{id:'k4',name:'old-cashier',scope:'Payments · read, write',last:'84 days ago',created:'4 Jun 2025 by Jonas Becker',pre:'sk_live_b1Kd',stale:1}];
const SESS=[['MacBook Pro · Chrome','Kyiv, Ukraine · this device','Now',1],['iPhone 15 · Switchyard app','Kyiv, Ukraine','2 hours ago'],['Windows · Edge','London, United Kingdom','3 days ago']];
window.pgSettings=(sub)=>{let tab=sub||window._sTab||'general';window._sTab=tab;
  const SRow=(t,p,body)=>`<section class="mb-4 grid gap-8 rounded-lg bg-surface-raised p-6 shadow-raised lg:grid-cols-[15rem_minmax(0,1fr)]"><div><h3 class="mb-1 text-body-lg">${t}</h3><p class="text-caption text-fg-muted">${p}</p></div><div>${body}</div></section>`;
  const F=(l,el,h='')=>`<div>${Label(l)}${el}${h?Hint(h):''}</div>`;
  const S=(v,icon)=>SelectButton(v,icon,'w-full');
  let b='';
  if(tab==='general')b=SRow('Workspace','Name, settlement currency and time zone. Cut-offs and digests run in this time zone.',`<div class="grid gap-5 sm:grid-cols-2">${F('Workspace name',Input({value:'Dovizia'}))}${F('Environment',S('Live'))}${F('Settlement currency',S('EUR'))}${F('Time zone',S('UTC+00:00 · London','clock'))}</div>`)
    +SRow('Routing defaults','What Switchyard does when a provider struggles. Each rule can override these.',`${Checkbox({checked:true,label:'Retry soft declines on the next provider',hint:'Once, with a fresh idempotency key.'})}${Checkbox({checked:true,disabled:true,label:'Never retry hard declines',hint:'Stolen, lost, pickup and fraud codes stop the cascade. Locked on.'})}${Checkbox({label:'Retry insufficient funds after 24 hours',hint:'For saved cards only.'})}
      <div class="mt-4 grid gap-4 sm:grid-cols-2">${F('Health window',S('15 minutes'),'Needs 50 payments before it steers routing.')}${F('Skip a provider below',S('75% approved'))}${F('Circuit breaker',S('25% errors over 5 min'))}${F('Cool-down',S('10 minutes'))}</div>`)
    +SRow('Approvals','What needs a person before it happens, and who that person is.',`<div class="flex flex-wrap items-center gap-3"><span class="text-body">5 rules · 15 requests caught today</span>${Button({size:'sm',href:'#settings-approvals',iconRight:'arrow'},'Edit approval rules')}</div>`)
    +SRow('Danger zone','Switching to Test stops live routing for everyone in the workspace.',`<div class="flex flex-wrap items-center gap-3">${Button({variant:'danger',icon:'pause','data-pause-live':true},'Pause live routing')}<span class="text-caption text-fg-muted">Needs Owner. Asks you to type PAUSE.</span></div>`);
  else if(tab==='profile')b=SRow('Your details','How teammates see you in approvals, comments and the audit log.',`<div class="mb-5 flex items-center gap-4"><span class="grid size-14 place-items-center rounded-full bg-surface-sunken text-body-lg font-medium">ML</span>${Button({size:'sm',icon:'upload'},'Upload photo')}<span class="text-caption text-fg-muted">Square, at least 200 px</span></div>
      <div class="grid gap-5 sm:grid-cols-2">${F('Full name',Input({value:'Mara Lind'}))}${F('Work email',Input({value:'mara@dovizia.markets'}),'Changing it sends a confirmation link.')}${F('Role',`<div class="flex h-10 items-center gap-2 rounded-md bg-surface-sunken px-3 text-body text-fg-muted">${ic('lock',16,1,16)}Owner · Payments ops lead</div>`,'Only another Owner can change it.')}${F('Phone for SMS alerts',Input({value:'+380 67 214 8810'}))}</div>`)
    +SRow('Preferences','Only for you. The workspace keeps its own time zone.',`<div class="grid gap-5 sm:grid-cols-2">${F('Language',S('English (UK)','globe'))}${F('Your time zone',S('UTC+02:00 · Kyiv','clock'))}${F('Number format',S('12,480.50'))}${F('Date format',S('25 Nov 2026','cal'))}</div><div class="mt-5">${Label('Theme')}${Segmented([['system','System'],['light','Light'],['dark','Dark']],(()=>{try{return localStorage.getItem('sy-theme')||'system'}catch(e){return 'system'}})(),'data-set-theme')}</div>`);
  else if(tab==='security')b=SRow('Password','Last changed on 18 Nov from Chrome on macOS.',`<div class="grid max-w-md gap-4">${F('Current password',Input({type:'password',value:'••••••••••••••'}))}${F('New password',Input({type:'password',placeholder:'At least 12 characters'}),'Use a passphrase. We check it against known leaks.')}<div>${Button({'data-toast':'Password updated|You stay signed in here. Other devices are signed out.'},'Update password')}</div></div>`)
    +SRow('Two-step verification','Required for everyone who can approve money out.',`<div class="flex flex-wrap items-center gap-3 rounded-md p-4 ring-1 ring-inset ring-line"><span class="grid size-9 place-items-center rounded-md bg-notice-subtle text-notice-fg">${ic('mobile',16,1,16)}</span><div class="flex-1"><b class="block font-medium">Authenticator app</b><span class="text-caption text-fg-muted">On since 12 Feb 2024 · 8 of 10 backup codes left</span></div>${StatusBadge('positive','On')}${Button({size:'sm'},'Backup codes')}</div>`)
    +SRow('Where you’re signed in','Sign out anywhere you don’t recognise.',`<ul>${SESS.map(([d,w,t,cur],i)=>`<li class="flex items-center gap-3 border-b border-line py-3 last:border-0"><span class="text-fg-muted">${ic(d.includes('iPhone')?'mobile':'desktop',18)}</span><div class="flex-1"><b class="block font-medium">${d}</b><span class="text-caption text-fg-muted">${w} · ${t}</span></div>${cur?StatusBadge('positive','This device'):Button({variant:'ghost',size:'sm','data-signout':i},'Sign out')}</li>`).join('')}</ul>`)
    +SRow('API keys','Keys your systems use to call Switchyard. Revoking one stops it at once.',`<div class="mb-3 flex justify-end">${Button({size:'sm',icon:'plus','data-toast':'Key created|Copy “ci-tests” now. You won’t see the secret again.'},'Create key')}</div><div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Key</th><th>Access</th><th>Last used</th><th></th></tr></thead><tbody>${KEYS.map(k=>`<tr><td><b class="block font-medium">${k.name}</b><span class="font-mono text-micro text-fg-muted">${k.pre}••••</span></td><td>${k.scope}</td><td class="whitespace-nowrap ${k.stale?'text-warning-fg':''}">${k.last}${k.stale?'<span class="block text-caption">Not used in 84 days</span>':''}</td><td class="num"><button type="button" class="${btn('danger','sm')}" data-revoke="${k.id}">Revoke</button></td></tr>`).join('')}</tbody></table></div>`);
  else if(tab==='notifications'){const col=(v,i,j,k)=>v===2?`<input type="checkbox" class="checkbox mx-auto" checked disabled aria-label="Always on">`:`<input type="checkbox" class="checkbox mx-auto" ${v?'checked':''} data-pref="${i}|${j}|${k}" aria-label="${['In app','Email','SMS'][k-2]}">`;
    b=`<p class="mb-4 text-body text-fg-muted">Choose what reaches you and where. This only changes what <b class="font-medium text-fg">you</b> get, not your teammates.</p>`+PREFS.map(([t,p,rows],i)=>`<section class="mb-4 overflow-hidden rounded-lg bg-surface-raised shadow-raised"><div class="px-6 pb-2 pt-5"><h3 class="text-body-lg">${t}</h3><p class="text-caption text-fg-muted">${p}</p></div><table class="data-table"><thead><tr><th class="pl-6!">Notification</th><th class="w-20 text-center!">In app</th><th class="w-20 text-center!">Email</th><th class="w-20 text-center!">SMS</th></tr></thead><tbody>${rows.map((r,j)=>`<tr><td class="pl-6!"><span class="block">${r[0]}</span>${r[1]?`<span class="text-caption text-fg-muted">${r[1]}</span>`:''}</td>${[2,3,4].map(k=>`<td class="text-center">${col(r[k],i,j,k)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`).join('')
      +SRow('Quiet hours','Hold routine alerts overnight. Outages and withdrawals waiting on you still come through.',`<div class="grid gap-5 sm:grid-cols-2">${F('From',Input({value:'22:00'}))}${F('To',Input({value:'07:00'}))}</div>`)
      +`<div class="flex items-center gap-3"><button type="button" class="lnk text-body" data-pref-reset>Reset to defaults</button><span class="text-caption text-fg-muted">SMS goes to +380 67 214 8810</span></div>`}
  else if(tab==='approvals')b=window.apRulesSettings();
  else b=`<section class="${PANEL}">${PanelHead('Members',{count:6,actions:Button({variant:'primary',size:'sm',icon:'plus'},'Invite')})}<div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Person</th><th>Role</th><th class="max-sm:hidden">Approves</th><th class="num">Two-step</th></tr></thead><tbody>${[['Mara Lind','Payments ops lead','Owner','Money out, rules',1],['Jonas Becker','Payments ops','Admin','Money out, rules',1],['Priya Natarajan','Finance','Admin','Money out, transfers, invoices',1],['Daniel Kowalski','Risk','Editor','—',1],['Sofia Moreau','Support lead','Viewer','Refunds under £1,000',0],['Ben Carter','Engineering','Developer','—',1]].map(m=>`<tr><td><span class="block font-medium">${m[0]}</span><span class="text-caption text-fg-muted">${m[1]}</span></td><td>${m[2]}</td><td class="max-sm:hidden">${m[3]}</td><td class="num">${m[4]?StatusBadge('positive','On'):StatusBadge('danger','Off')}</td></tr>`).join('')}</tbody></table></div></section>`;
  const T=[['general','Workspace'],['members','Members',6],['approvals','Approvals',5],['profile','Profile'],['security','Security'],['notifications','Notifications']];
  return `${PageHeader({crumbs:['Settings'],title:'Settings',sub:tab==='profile'||tab==='security'||tab==='notifications'?'Your account · only you see these':'Workspace · everyone in Dovizia',actions:tab==='approvals'?'':`${Button({variant:'ghost'},'Discard')}${Button({variant:'primary',icon:'check','data-toast':'Settings saved|Changes apply from now on.'},'Save changes')}`})}
  <div class="mb-6 flex items-center gap-8 overflow-x-auto border-b border-line" role="tablist">${T.map(([k,l,n],i)=>`${i===3?'<span class="h-5 w-px shrink-0 bg-line-strong" aria-hidden="true"></span>':''}<a role="tab" aria-selected="${tab===k}" href="#settings-${k}" class="-mb-px flex h-10 shrink-0 items-center gap-2 border-b-2 border-transparent text-body text-fg-muted hover:text-fg aria-selected:border-fg aria-selected:font-medium aria-selected:text-fg">${l}${n?`<span class="font-mono text-micro text-fg-muted">${n}</span>`:''}</a>`).join('')}</div>${b}`};
window.sTabSet=v=>{location.hash='#settings-'+v};
document.addEventListener('click',e=>{const t=e.target.closest('[data-revoke],[data-signout],[data-pref-reset],[data-pause-live]');if(!t)return;const d=t.dataset;
  if(d.revoke){const k=KEYS.find(x=>x.id===d.revoke);confirmX({title:`Revoke “${k.name}”?`,danger:true,typeToConfirm:k.name,body:`Anything using ${k.pre}•••• stops working immediately. Last used ${k.last}. This can’t be undone; create a new key instead.`,ok:'Revoke key',onOk:()=>{KEYS.splice(KEYS.indexOf(k),1);rerender();toastX({title:'Key revoked',body:`${k.name} no longer works. Logged in the audit trail.`})}});return}
  if(d.signout){const i=+d.signout;const x=SESS[i];confirmX({title:`Sign out ${x[0]}?`,body:'That device has to sign in again with two-step verification.',ok:'Sign out',onOk:()=>{SESS.splice(i,1);rerender();toastX({title:'Signed out',body:x[0]})}});return}
  if(d.prefReset!==undefined){JSON.parse(PREF0).forEach((g,i)=>PREFS[i]=g);rerender();toastX({title:'Back to defaults',body:'Save to keep them.',tone:'info'});return}
  if(d.pauseLive!==undefined){confirmX({title:'Pause live routing?',danger:true,typeToConfirm:'PAUSE',body:'Every new payment will be declined with “temporarily unavailable” until you resume. Clients see an error in the cashier.',ok:'Pause routing',onOk:()=>{toastX({title:'Live routing paused',body:'New payments are declined. Resume from this page.',tone:'err',sticky:true});window.setBanner&&setBanner('paused')}});return}
});
document.addEventListener('change',e=>{const d=e.target.dataset;if(d.pref){const [i,j,k]=d.pref.split('|').map(Number);PREFS[i][2][j][k]=e.target.checked?1:0}});


/* =====================================================================
   System states (DES-19): banners, connection, session timeout.
   The account menu has a "Demo states" section to trigger them.
   ===================================================================== */
let BANNER=null;
window.setBanner=k=>{BANNER=k;window.renderBanner()};
const BN={
 maint:()=>Banner({tone:'accent',icon:'cal',title:'Scheduled maintenance · Sunday 29 Nov, 02:00–02:20 UTC',body:'Routing keeps running. The dashboard is read-only for 20 minutes and rule changes wait until it’s over.',actions:`${Button({size:'sm','data-toast':'Added to your calendar|Switchyard maintenance, Sunday 02:00 UTC.'},'Add to calendar')}<button type="button" class="${btn('ghost','icon-sm')}" data-banner-x aria-label="Dismiss">${ic('x',16,1,16)}</button>`}),
 maintNow:()=>Banner({tone:'warning',icon:'wrench',title:'Maintenance in progress · until 02:20 UTC',body:'You can look, but changes won’t save. Payments are routing normally.',actions:`<span class="font-mono text-micro text-fg-muted">12 min left</span>`}),
 offline:()=>Banner({tone:'danger',icon:'wifi',title:'Connection lost',body:'Switchyard can’t reach its servers from this browser. Numbers on this page are from 11:02. Routing isn’t affected.',actions:`<span class="font-mono text-micro text-fg-muted" id="retryIn">Retrying in 8 s</span>${Button({size:'sm','data-reconnect':true,icon:'refresh'},'Retry now')}`}),
 paused:()=>Banner({tone:'danger',icon:'pause',title:'Live routing is paused',body:'New payments are declined as temporarily unavailable. Clients see an error in the cashier.',actions:Button({variant:'primary',size:'sm','data-resume':true,icon:'play'},'Resume routing')}),
};
window.renderBanner=()=>{const m=document.querySelector('#main');if(!m)return;m.querySelector('[data-sysbanner]')?.remove();if(!BANNER||!BN[BANNER])return;m.insertAdjacentHTML('afterbegin',`<div data-sysbanner>${BN[BANNER]()}</div>`)};
let rt;
const reconnect=()=>{clearInterval(rt);setBanner(null);toastX({title:'Connection restored',body:'Numbers are live again. Nothing you did was lost.'})};
document.addEventListener('click',e=>{const t=e.target.closest('[data-banner-x],[data-reconnect],[data-resume],[data-acc],[data-demo]');if(!t)return;const d=t.dataset;
  if(d.bannerX!==undefined){setBanner(null);return}
  if(d.reconnect!==undefined){const b=t;b.disabled=true;b.innerHTML=ic('refresh',16,1.2,16)+'Retrying…';setTimeout(reconnect,900);return}
  if(d.resume!==undefined){setBanner(null);toastX({title:'Routing resumed',body:'New payments are being routed again.'});return}
  if(d.acc!==undefined){if(popKey()==='acc'){closePop();return}openPop('#sb-acc','acc',()=>`<div class="flex items-center gap-3 border-b border-line p-3"><span class="grid size-9 place-items-center rounded-full bg-surface-sunken text-caption font-medium">ML</span><div><b class="block text-body font-medium">Mara Lind</b><span class="text-caption text-fg-muted">mara@dovizia.markets · Owner</span></div></div>
    <div class="p-1">${[['#settings-profile','user','Profile'],['#settings-security','lock','Security'],['#settings-notifications','bell','Notification preferences'],['#inbox','inbox','All notifications']].map(([h,i,l])=>`<a href="${h}" class="flex h-9 items-center gap-2.5 rounded-md px-2.5 text-body hover:bg-surface-muted" data-close-pop>${ic(i,18)}${l}</a>`).join('')}</div>
    <div class="border-t border-line p-1"><div class="px-2.5 pb-1 pt-2 text-label text-fg-muted">Demo states</div>${[['maint','cal','Maintenance announced'],['maintNow','wrench','Maintenance in progress'],['offline','wifi','Connection lost'],['timeout','clock','Session about to expire'],['invoice','invoice','Overdue invoice reminder'],['pay-error','alert','Payments failed to load']].map(([k,i,l])=>`<button type="button" class="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-body hover:bg-surface-muted" data-demo="${k}">${ic(i,18)}${l}</button>`).join('')}</div>
    <div class="border-t border-line p-1"><a href="#signin" class="flex h-9 items-center gap-2.5 rounded-md px-2.5 text-body hover:bg-surface-muted" data-close-pop>${ic('logout',18)}Sign out</a></div>`,{width:Math.max(240,document.getElementById('sb-acc').offsetWidth)+'px',maxH:'calc(100vh - 6rem)'});return}
  if(d.demo){closePop();const k=d.demo;
    if(k==='maint'||k==='maintNow'){setBanner(k);return}
    if(k==='offline'){setBanner('offline');let n=8;clearInterval(rt);rt=setInterval(()=>{n--;const el=document.getElementById('retryIn');if(el)el.textContent=n>0?`Retrying in ${n} s`:'Retrying…';if(n<=0){clearInterval(rt);setTimeout(reconnect,700)}},1000);return}
    if(k==='timeout'){let n=120;const fmt=x=>`${Math.floor(x/60)}:${String(x%60).padStart(2,'0')}`;confirmX({title:'You’ll be signed out soon',body:'For security, Switchyard signs you out after 30 minutes without activity.',ok:'Stay signed in',cancel:'Sign out now',extra:`<div class="mt-4 rounded-md bg-surface-panel p-4 text-center ring-1 ring-inset ring-line"><div class="text-title tabular-nums" id="toLeft">${fmt(n)}</div><div class="text-caption text-fg-muted">until you’re signed out</div></div>`,onOk:()=>{clearInterval(rt);toastX({title:'Still signed in',body:'Your session was extended by 30 minutes.',tone:'info'})}});
      clearInterval(rt);rt=setInterval(()=>{n--;const el=document.getElementById('toLeft');if(!el){clearInterval(rt);return}el.textContent=fmt(n);if(n<=0){clearInterval(rt);location.hash='#signin'}},1000);return}
    if(k==='invoice'){location.hash='#invoices';setTimeout(()=>{remindShown=false;window.invReminder()},50);return}
    if(k==='pay-error'){location.hash='#payments-error';return}
  }
});
document.addEventListener('click',e=>{if(e.target.closest('[data-close-pop]'))closePop()});
/* the modal Cancel button of the timeout dialog signs out */
document.addEventListener('click',e=>{const c=e.target.closest('#modS [data-close]');if(c&&c.textContent==='Sign out now'){clearInterval(rt);setTimeout(()=>location.hash='#signin',50)}},true);


/* =====================================================================
   Payment detail as a right drawer (v5). Rows in payment tables open it;
   the full page stays at #pay-<id> and is linked from the drawer.
   ===================================================================== */
let PD=null,pdOpener=null;
const pdRows=()=>[...document.querySelectorAll('#main tr[data-go^="#pay-"]')];
window.payDrawerHTML=(p,{ACTS,BANNERS,ROUTEBLK,logs,lines})=>{const id=p.id.slice(4);const rows=pdRows().map(r=>r.dataset.go.slice(5));const k=rows.indexOf(id);
  const nav=(dir,icon,lbl)=>{const to=rows[k+dir];return `<button type="button" class="${btn('ghost','icon-sm')}" ${to?`data-pd-open="${to}"`:'disabled'} aria-label="${lbl}" title="${lbl}">${ic(icon,16,1,16)}</button>`};
  return `<div class="fixed inset-0 z-30 bg-surface-inverse/30" data-pd-close aria-hidden="true"></div>
  <aside class="fixed inset-y-2 right-2 z-40 flex w-[min(44rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-lg bg-surface-raised shadow-floating" role="dialog" aria-modal="true" aria-labelledby="pdTitle" id="pdD">
    <div class="flex items-center gap-1 border-b border-line px-4 py-2.5">
      ${k>=0?`${nav(-1,'up','Previous payment')}${nav(1,'down','Next payment')}<span class="ml-1 font-mono text-micro text-fg-muted">${k+1} of ${rows.length}</span>`:''}
      <a href="#pay-${id}" class="${btn('ghost','sm','','trailing')} ml-auto" data-pd-full>Open full page${ic('ext',16,1.2,16)}</a>
      <button type="button" class="${btn('ghost','icon-sm')}" data-pd-close aria-label="Close" title="Close · Esc">${ic('x',16,1,16)}</button>
    </div>
    <div class="flex-1 overflow-auto px-6 pb-6 pt-5">
      <div class="mb-1 font-mono text-micro text-fg-muted">${p.id}</div>
      <div class="mb-1 flex flex-wrap items-center gap-3"><h2 class="text-title" id="pdTitle">${p.type==='Withdrawal'?'−':''}${money(p.a,p.cur)}</h2>${StatusBadge(...ST[p.st])}</div>
      <p class="mb-4 text-caption text-fg-muted">${esc(p.cu)} · ${p.type.toLowerCase()} by ${esc(p.m)} · <span class="font-mono text-micro">${p.day?dayLbl(p.day,1)+' ':''}${p.t}</span></p>
      <div class="mb-5 flex flex-wrap gap-2">${ACTS}</div>
      ${BANNERS}
      ${SectionLabel('Route','mb-2')}
      ${ROUTEBLK.replace('bg-surface-raised p-4 shadow-raised','bg-surface-panel p-4 ring-1 ring-inset ring-line')}
      <details class="group mt-5 rounded-md ring-1 ring-inset ring-line"><summary class="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-body font-medium">${ic('right',16,1.2,16).replace('<svg','<svg class="transition-transform group-open:rotate-90"')}Log<span class="font-mono text-micro text-fg-muted">${lines} lines</span></summary>
        <div class="max-h-80 overflow-auto border-t border-line bg-surface-sunken p-3 font-mono text-micro leading-6">${logs}</div></details>
    </div>
  </aside>`};
let pdHost;
const pdRender=()=>{pdHost=pdHost||Object.assign(document.body.appendChild(document.createElement('div')),{id:'pdHost'});
  document.querySelectorAll('#main tr[data-pd-active]').forEach(r=>r.removeAttribute('data-pd-active'));
  if(!PD){pdHost.innerHTML='';return}
  const html=pgPayment(PD,'drawer');if(!html){PD=null;pdHost.innerHTML='';return}
  pdHost.innerHTML=html;document.querySelector(`#main tr[data-go="#pay-${PD}"]`)?.setAttribute('data-pd-active','');
  pdHost.querySelector('[data-pd-close].btn, #pdD [data-pd-close]')?.focus({preventScroll:true})};
window.openPayDrawer=id=>{if(!PD)pdOpener=document.activeElement;PD=id;pdRender()};
window.closePayDrawer=()=>{if(!PD)return;const id=PD;PD=null;pdRender();const row=document.querySelector(`#main tr[data-go="#pay-${id}"]`);(row||pdOpener)?.focus?.({preventScroll:true})};
/* rows: capture before the generic [data-go] handler */
document.addEventListener('click',e=>{const tr=e.target.closest('#main tr[data-go^="#pay-"]');if(!tr)return;if(e.target.closest('input,button,a,label'))return;
  if(e.metaKey||e.ctrlKey){return}e.preventDefault();e.stopImmediatePropagation();openPayDrawer(tr.dataset.go.slice(5))},true);
document.addEventListener('keydown',e=>{const tr=e.target.closest&&e.target.closest('#main tr[data-go^="#pay-"]');if(tr&&e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();openPayDrawer(tr.dataset.go.slice(5))}},true);
document.addEventListener('click',e=>{const t=e.target.closest('[data-pd-close],[data-pd-open],[data-pd-full],#pdD a[href]');if(!t)return;
  if(t.dataset.pdOpen){openPayDrawer(t.dataset.pdOpen);return}
  if(t.matches('[data-pd-close]')){closePayDrawer();return}
  PD=null;pdRender()});/* any link inside (full page, open rule) leaves the drawer */
document.addEventListener('keydown',e=>{if(!PD)return;if(e.key==='Escape'&&!document.querySelector('#modS[data-open]')){e.preventDefault();closePayDrawer();return}
  if((e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='j'||e.key==='k')&&!e.target.closest('input,textarea,select')){const rows=pdRows().map(r=>r.dataset.go.slice(5));const i=rows.indexOf(PD);const to=rows[i+((e.key==='ArrowDown'||e.key==='j')?1:-1)];if(to){e.preventDefault();openPayDrawer(to)}}});
window.addEventListener('hashchange',()=>{if(PD){PD=null;pdRender()}});

/* first render once every file is loaded */
window.route();
}

