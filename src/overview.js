/* Overview v5.1: Needs attention card (four looks) and the Live payments feed. */
const q=s=>document.querySelector(s);

/* ---------- Needs attention ---------- */
const ATTN_LOOKS=[['plain','Plain'],['ink','Ink'],['indigo','Indigo'],['aurora','Aurora']];
window.attnLook=()=>'ink';
window.fxMode=()=>'pixels';
const mins=a=>/h$/.test(a)?parseFloat(a)*60:parseFloat(a);
const KIND={wd:['withdrawal','withdrawals','wallet'],rule:['rule change','rule changes','route'],tr:['transfer','transfers','wallet'],rf:['refund','refunds','retry']};
window.AttnCard=()=>{
  const L=MINE(),inc=UKS.s!=='ok';
  /* the incident tile follows the same states as the rule page banner */
  const tile=inc?(()=>{const S=UKS.s,you=UKS.by==='you';
    const head=S==='live'?`Checkout.com primary for UK cards`:`Adyen below floor · UK Visa debit at 61% since 09:40`;
    const sub=S==='dip'?'Cascade recovered 188 of 212 on Checkout.com':S==='waiting'?(you?'You asked to make Checkout.com primary for 1 h · waiting for Jonas Becker':'Jonas Becker asked to make Checkout.com primary for 1 h · waiting for approval'):`Until ${UKS.until} · ${UKS.left||58} min left · then back to Adyen first`;
    const acts=S==='dip'?`<button type="button" class="a-b1" data-shift>${ic('route',14)}Make Checkout.com primary · 1 h</button><a class="a-b2" href="#rule-uk-cards">Trace</a>`:S==='waiting'?`<button type="button" class="a-b1" data-apgo="${UKS.req}">${you?'View request':'Review'}</button><a class="a-b2" href="#rule-uk-cards">Trace</a>`:`<button type="button" class="a-b1" data-uks-end>End now</button><button type="button" class="a-b2" data-uks-ext>Extend 1 h</button>`;
    return `<div class="a-card mt-auto"><div class="flex items-center justify-between text-caption"><span class="a-chip">${ic(S==='live'?'route':'alert',13.5,1,13.5)}${S==='live'?'Temporary route':'Incident'}</span><span class="a-mut">${S==='live'?'live':'since 09:40'}</span></div>
    <h4 class="mt-3 text-body-lg">${head}</h4>${S==='dip'?'':`<p class="mt-0.5 text-caption">Cascade recovered 188 of 212 on Checkout.com</p>`}<p class="a-mut mt-0.5 text-caption">${sub}</p><div class="mt-4 flex flex-wrap gap-2">${acts}</div></div>`})():'';
  const top=inc?null:L[0],rest=inc?L.filter(x=>x.id!==UKS.req):L.slice(1);
  const card=top?(()=>{const why=(top.why||'').split(/(?<=\.)\s/)[0];return `<div class="a-card mt-auto" data-ap="${top.id}" role="button" tabindex="0">
    <div class="flex items-center justify-between text-caption"><span class="a-chip">${ic('wallet',13.5,1,13.5)}${esc(top.id)}</span><span class="a-mut">${top.ago} ago</span></div>
    <h4 class="mt-3 text-body-lg">${esc(top.ttl)}</h4>
    <p class="a-mut mt-0.5 text-caption">${esc(top.sub)}${why?` · ${esc(why)}`:''}</p>
    <div class="mt-4 flex gap-2"><button type="button" class="a-b1" data-apgo="${top.id}">Review${ic('arrow',14)}</button></div></div>`})():'';
  const cnt={};rest.forEach(x=>cnt[x.k]=(cnt[x.k]||0)+1);
  const mix=Object.entries(cnt).map(([k,n])=>`${n} ${KIND[k][n>1?1:0]}`).join(', ');
  return `<section class="attn col-span-12 xl:col-span-4" data-v="${attnLook()}" data-fx="${fxMode()}" aria-label="Needs attention">
  <div class="a-fx" aria-hidden="true"><span class="fx-o fx-o1" style="--k:0.3"><i></i></span><span class="fx-o fx-o2" style="--k:0.5"><i></i></span><span class="fx-o fx-o3" style="--k:0.7"><i></i></span><span class="fx-o fx-o4" style="--k:0.18"><i></i></span><span class="fx-o fx-o5" style="--k:0.12"><i></i></span><span class="fx-o fx-core-w" style="--k:.25"><i class="fx-core"></i></span><canvas class="fx-px"></canvas><i class="a-grain"></i></div>
  <div class="flex items-center gap-2"><span class="a-ico">${ic('shield',15)}</span><h3 class="text-body-lg">Needs attention</h3><a href="#approvals" class="a-link ml-auto">Approvals ${ic('arrow',13)}</a></div>
  <div class="mt-4 flex items-baseline gap-3"><span class="text-display leading-none">${L.length+(inc?1:0)}</span><span class="a-mut text-caption">${inc?'1 incident · ':''}${L.length} waiting on you</span></div>
  ${tile||card}
  ${rest.length?`<a href="#approvals" class="a-more mt-3"><span class="flex -space-x-1">${rest.slice(0,4).map(x=>`<i class="a-av">${ic(KIND[x.k][2],11)}</i>`).join('')}</span><span class="min-w-0 flex-1 truncate" title="${mix}">${inc?`${rest.length} approvals waiting`:`${rest.length} more waiting`}</span>${ic('arrow',14)}</a>`:''}
</section>`};

/* ---------- Live payments ---------- */
window.LF=window.LF||{mode:'notable',items:null,clock:0,timer:null,paused:false,seq:0};
const lfNotable=p=>p.st==='cas'||p.st==='fail'||p.eur>=5000;
const lfRel=s=>s<5?'now':s<60?`${s} s`:`${Math.floor(s/60)} min`;
const lfWhy=p=>p.st==='cas'?`Recovered on ${PV[p.prov].n}`:p.st==='fail'?(p.reason||'Declined'):p.eur>=5000?'Over €5,000':p.st==='pend'?'Waiting for the bank':PV[p.prov]?PV[p.prov].n:'';
const LFDOT={ok:'border-2 border-highlight',cas:'bg-highlight',fail:'bg-danger',pend:'border-2 border-dashed border-fg-muted',ref:'bg-fg-muted',abn:'bg-fg-muted'};
const lfRow=(p,fresh)=>{const age=Math.max(0,LF.clock-p._at);
  return `<tr data-go="#pay-${p.id.slice(4)}" tabindex="0" class="${fresh?'lf-new':''}" data-tone="${p.st==='fail'?'danger':p.st==='pend'?'warning':'ok'}">
  <td class="w-0 pr-0"><i class="block size-2 rounded-full ${LFDOT[p.st]||LFDOT.ok}" title="${ST[p.st][1]}"></i></td>
  <td><span class="block truncate font-medium">${esc(p.cu)}</span><span class="block truncate text-caption ${p.st==='fail'?'text-danger-fg':p.st==='cas'?'text-highlight-fg':'text-fg-muted'}">${esc(lfWhy(p))}</span></td>
  <td class="max-2xl:hidden">${p.route.length?chain(p.route,{short:true}):'<span class="text-caption text-fg-muted">Blocked by rule</span>'}</td>
  <td class="num"><span class="block font-medium ${p.type==='Withdrawal'?'':''}">${p.type==='Withdrawal'?'−':''}${money(p.a,p.cur)}</span><span class="block font-mono text-micro text-fg-muted" data-lf-age="${p._at}">${lfRel(age)}</span></td></tr>`};
window.LiveFeed=()=>`<section class="${PANEL} col-span-12 xl:col-span-6" id="liveFeed">
  ${PanelHead('Live payments',{extra:'<span class="lf-dot" title="Live"></span>',actions:`${Segmented([['notable','Notable'],['all','All']],LF.mode,'data-lfm','','sm')}${Button({variant:'secondary',size:'sm',href:'#payments',iconRight:'arrow'},'All payments')}`})}
  <table class="data-table lf-table"><tbody id="lfBody"></tbody></table>
  ${MoreRow(`${fmtN(STATS.n)} payments today · ${LF.mode==='notable'?'about 1 notable a minute':'about 19 a minute'}`,'#payments')}
</section>`;
function lfSeed(){const src=TODAY.filter(p=>LF.mode==='all'||lfNotable(p)).slice(0,4);
  LF.items=src.map(p=>(p._at=-(NOWS-p.ts)+(LF.clock),p))}
function lfSpawn(){
  const pool=TODAY.filter(p=>p.day===0&&(LF.mode==='all'||lfNotable(p)));
  const b=pool[(Math.random()*Math.min(pool.length,400))|0];
  LF.seq++;const maxId=Math.max(...PAYS.slice(0,40).map(p=>+p.id.slice(4)));
  const sec=NOWS+2+LF.clock;const t=new Date(sec*1000).toISOString().slice(11,19);
  const p={...b,id:'PAY-'+(maxId+1),ts:sec,t,_at:LF.clock,_live:1};
  PAYS.unshift(p);LF.items.unshift(p);LF.items=LF.items.slice(0,4);return p}
/* New row: existing rows slide down by its height (FLIP), the last one fades out under the "more" row. */
function lfPaint(fresh){const tb=q('#lfBody');if(!tb)return false;
  const before=new Map();if(fresh)tb.querySelectorAll('tr').forEach(r=>before.set(r.dataset.go,r.getBoundingClientRect().top));
  tb.innerHTML=LF.items.map(p=>lfRow(p,p===fresh)).join('');
  if(fresh&&before.size&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const moved=[];tb.querySelectorAll('tr').forEach(r=>{const t=before.get(r.dataset.go);if(t!=null){const dy=t-r.getBoundingClientRect().top;if(dy){r.style.transform=`translateY(${dy}px)`;r.style.transition='none';moved.push(r)}}});
    tb.offsetHeight;
    requestAnimationFrame(()=>moved.forEach(r=>{r.style.transition='transform 1.1s cubic-bezier(.22,1,.36,1)';r.style.transform=''}));
  }
  return true}
window.initLiveFeed=()=>{
  if(LF.timer){clearInterval(LF.timer);LF.timer=null}
  const host=q('#liveFeed');if(!host)return;
  if(!LF.items||LF.items._mode!==LF.mode){lfSeed();LF.items._mode=LF.mode}
  lfPaint();
  host.onmouseenter=()=>LF.paused=true;host.onmouseleave=()=>LF.paused=false;
  host.addEventListener('focusin',()=>LF.paused=true);host.addEventListener('focusout',()=>LF.paused=false);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let next=0;
  LF.timer=setInterval(()=>{
    if(!document.body.contains(host)){clearInterval(LF.timer);LF.timer=null;return}
    LF.clock++;
    document.querySelectorAll('[data-lf-age]').forEach(el=>el.textContent=lfRel(LF.clock-(+el.dataset.lfAge)));
    if(LF.paused||reduce&&LF.mode==='all')return;
    if(LF.clock>=next){const p=lfSpawn();LF.items._mode=LF.mode;lfPaint(p);
      next=LF.clock+(LF.mode==='all'?2+((Math.random()*3)|0):6+((Math.random()*6)|0))}
  },1000);
};
document.addEventListener('click',e=>{
  const m=e.target.closest('[data-lfm]');
  if(m){LF.mode=m.dataset.lfm;LF.items=null;const old=document.getElementById('liveFeed');
    if(old){const t=document.createElement('div');t.innerHTML=LiveFeed();old.replaceWith(t.firstElementChild)}initLiveFeed()}
});

/* Ink effects. Glow: leans gently toward the pointer (30% of the offset, 3 s ease). Pixels: canvas field lit by the pointer. */
(()=>{let raf=0,last=null;
  const set=(el,x,y)=>{el.style.setProperty('--fx-x',x+'px');el.style.setProperty('--fx-y',y+'px')};
  document.addEventListener('pointermove',e=>{const c=e.target.closest&&e.target.closest('.attn[data-v=ink]');
    if(last&&last!==c){set(last,0,0)}
    last=c;if(!c)return;
    PX.point(c,e)},{passive:true});
})();

/* Pixel field: 8 px pitch, 5 px squares. Each cell keeps a level that the pointer raises and time lowers.
   Colour runs cyan → blue → indigo across the card. A few cells twinkle on their own so it feels alive at rest. */
const PX=window.PX={cv:null,ctx:null,cols:0,rows:0,lv:null,pitch:8,sq:5.5,dpr:1,raf:0,lx:null,ly:null,host:null,
  setup(host){const cv=host.querySelector('.fx-px');if(!cv)return;this.host=host;this.cv=cv;this.ctx=cv.getContext('2d');
    const r=host.getBoundingClientRect();this.dpr=Math.min(devicePixelRatio||1,2);cv.width=r.width*this.dpr;cv.height=r.height*this.dpr;
    this.cols=Math.ceil(r.width/this.pitch);this.rows=Math.ceil(r.height/this.pitch);this.lv=new Float32Array(this.cols*this.rows);this.tw=new Float32Array(this.cols*this.rows);this.td=new Int8Array(this.cols*this.rows);
    this.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;this.loop()},
  col(t){const s=[[56,214,255],[72,118,255],[124,104,255]],k=t*2,i=Math.min(1,Math.floor(k)),f=k-i,a=s[i],b=s[i+1];
    return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]},
  lift(x,y){const R=78,p=this.pitch,c0=Math.max(0,Math.floor((x-R)/p)),c1=Math.min(this.cols-1,Math.ceil((x+R)/p)),r0=Math.max(0,Math.floor((y-R)/p)),r1=Math.min(this.rows-1,Math.ceil((y+R)/p));
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const d=Math.hypot(c*p+p/2-x,r*p+p/2-y);if(d<R){const v=Math.pow(1-d/R,1.6)*(.75+Math.random()*.25),i=r*this.cols+c;if(v>this.lv[i])this.lv[i]=v}}},
  point(host,e){if(host!==this.host)this.setup(host);if(!this.lv||this.reduce)return;const r=host.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    if(this.lx!=null){const n=Math.ceil(Math.hypot(x-this.lx,y-this.ly)/10);for(let k=1;k<=n;k++)this.lift(this.lx+(x-this.lx)*k/n,this.ly+(y-this.ly)*k/n)}else this.lift(x,y);
    this.lx=x;this.ly=y;clearTimeout(this.t);this.t=setTimeout(()=>{this.lx=this.ly=null},120)},
  /* Same five orbs as the Glow, as a field: x in card widths, y in card heights, r = radius on each axis. */
  orbs:[{x:.52,y:-.02,rx:.5,ry:.2,c:[37,82,255],a:.95,w:.7},{x:.96,y:.06,rx:.42,ry:.2,c:[110,70,255],a:1,w:.5},{x:1.02,y:.44,rx:.34,ry:.24,c:[0,190,245],a:.8,w:.4},
        {x:.56,y:.52,rx:.42,ry:.16,c:[51,90,255],a:.38,w:.3},{x:.22,y:-.03,rx:.28,ry:.09,c:[0,190,245],a:.8,w:.9}],
  loop(){cancelAnimationFrame(this.raf);const t0=performance.now();const tick=()=>{
      if(!this.host||!document.body.contains(this.host)||this.host.dataset.fx!=='pixels'){this.host=null;return}
      const {ctx,cols,rows,lv,tw,td,pitch:p,sq,dpr,orbs}=this;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,cols*p,rows*p);
      const t=this.reduce?0:(performance.now()-t0)/1000;
      const O=orbs.map((o,k)=>({...o,x:o.x+Math.sin(t*o.w*.35+k)*.05,y:o.y+Math.cos(t*o.w*.3+k*2)*.03}));
      for(let r=0;r<rows;r++){const y=(r+.5)/rows;
        for(let c=0;c<cols;c++){const x=(c+.5)/cols,i=r*cols+c;
          let S=0,R=0,G=0,B=0;
          for(const o of O){const dx=(x-o.x)/o.rx,dy=(y-o.y)/o.ry,w=o.a*Math.exp(-(dx*dx+dy*dy)*1.7);S+=w;R+=o.c[0]*w;G+=o.c[1]*w;B+=o.c[2]*w}
          /* twinkle: rare, eases in over ~0.8 s and out over ~2 s */
          if(!this.reduce&&!tw[i]&&Math.random()<.00003){tw[i]=.001;td[i]=1}
          if(tw[i]){if(td[i]>0){tw[i]+=.012;if(tw[i]>=.45)td[i]=-1}else{tw[i]-=.0045;if(tw[i]<=0)tw[i]=0}}
          const v=lv[i];const I=Math.min(1,S+tw[i]);
          const q=Math.round(Math.min(1,I*.9+v)*6)/6;  /* six steps: reads as pixels, not a blur */
          if(S>0){R/=S;G/=S;B/=S}else{R=37;G=82;B=255}
          if(v>.01){const m=this.col(x),k=Math.min(1,v*1.2);R=R+(m[0]-R)*k;G=G+(m[1]-G)*k;B=B+(m[2]-B)*k;lv[i]=v*.972}else lv[i]=0;
          const s=q>0?1.6+sq*q:1.6, a=.05+q*.85+(v>.01?v*.3:0);
          const off=(p-s)/2;
          ctx.fillStyle=q>0||v>.01?`rgba(${R|0},${G|0},${B|0},${Math.min(1,a)})`:'rgba(255,255,255,.045)';
          ctx.fillRect(c*p+off,r*p+off,s,s)}}
      this.raf=requestAnimationFrame(tick)};this.raf=requestAnimationFrame(tick)}
};
window.initFx=()=>{const h=document.querySelector('.attn[data-v=ink]');if(h&&h.dataset.fx==='pixels')PX.setup(h)};
addEventListener('resize',()=>window.initFx&&initFx());


/* ---------- Approval rate, live ----------
   Counts up when you arrive on the Overview, then every minute new payments land:
   the count, volume and rate ease to their new values over 1.2 s. Today only; 7 and 30 days stay still. */
window.ovLive=()=>window.OVL||(window.OVL={rate:STATS.rate*100,n:STATS.n,eur:STATS.eur});
const OVF={rate:v=>v.toFixed(1),n:v=>fmtN(Math.round(v)),eur:v=>eurM(v)};
const easeIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, easeO=t=>1-Math.pow(1-t,4);
function ovTween(from,to,dur,ease){const t0=performance.now();const els=k=>document.querySelectorAll(`[data-ovc="${k}"]`);
  const step=now=>{const t=Math.min(1,(now-t0)/dur),e=ease(t);
    for(const k in to){const v=from[k]+(to[k]-from[k])*e;els(k).forEach(el=>el.textContent=OVF[k](v))}
    if(t<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
window.initOvCount=fresh=>{
  if(window._ovTick){clearInterval(window._ovTick);window._ovTick=null}
  if(!document.querySelector('[data-ovc="rate"]'))return;
  const L=ovLive(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(fresh&&!reduce)ovTween({rate:0,n:0,eur:0},{rate:L.rate,n:L.n,eur:L.eur},1400,easeO);
  window._ovTick=setInterval(()=>{
    if(!document.querySelector('[data-ovc="rate"]')){clearInterval(window._ovTick);window._ovTick=null;return}
    const from={...L},dn=14+((Math.random()*11)|0);
    L.n+=dn;L.eur+=dn*(260+Math.random()*120);L.rate=Math.min(94.6,Math.max(93.8,L.rate+(Math.random()-.5)*.2));
    if(reduce){ovTween(from,{rate:L.rate,n:L.n,eur:L.eur},1,easeIO);return}
    ovTween(from,{rate:L.rate,n:L.n,eur:L.eur},1200,easeIO);
  },60000);
};
