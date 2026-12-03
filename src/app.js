// Screens and interactions: sell flow, seating map, sales, settings, navigation.
import { CATS, META, cfg } from './config.js';
import { NS, $, esc, money, digits, fmtPhone } from './utils.js';
import { SEATS, st, tickets, txs, volunteers, live, findSold, seatTicket, txOf, soldCount } from './store.js';

export function startApp(){
// ---------- sale state
let sale, view='sell';
function newSale(){sale={step:1,name:'',phone:'',q:{adult:0,kid:0,chair:0},nums:{adult:[],kid:[],chair:[]},seats:[],active:0,cash:'',keep:false,pay:'paid',note:'',done:null};}
newSale();
const needChairs=()=>sale.q.chair>0;
const total=()=>CATS.reduce((s,c)=>s+sale.q[c]*cfg.price[c],0);

// ---------- chairs on map
const els={};SEATS.forEach(s=>{const g=document.createElementNS(NS,'g');g.setAttribute('class','chair');g.dataset.n=s.n;g.setAttribute('transform',`translate(${s.x} ${s.y})`);g.innerHTML=`<rect x="-10" y="-10" width="20" height="20" rx="2.5"/><text y="3.4">${s.n}</text>`;$('chairs').appendChild(g);els[s.n]=g});
let filter='all';
function paint(){const c={av:0,so:0,he:0,me:0};
 for(const s of SEATS){const x=st[s.n].s;c[x]++;els[s.n].setAttribute('class','chair '+x+((filter==='av'&&x!=='av'&&x!=='me')||(filter==='so'&&x!=='so')?' dim':''));
  els[s.n].setAttribute('aria-label',`Seat ${s.n}, ${({av:'available',so:'sold',he:'held',me:'in this sale'})[x]}`)}
 $('cAv').textContent=c.av;$('cSo').textContent=c.so;$('cHe').textContent=c.he;$('cMe').textContent=c.me}

// ---------- pan / zoom
const svg=$('map');const FULL={x:0,y:0,w:863,h:1034};let vb={...FULL};
const setVB=()=>svg.setAttribute('viewBox',`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
function scale(){const r=svg.getBoundingClientRect();return Math.min(r.width/vb.w,r.height/vb.h)||1}
function toSvg(cx,cy){const r=svg.getBoundingClientRect(),k=scale();return{x:vb.x+(cx-r.left-(r.width-vb.w*k)/2)/k,y:vb.y+(cy-r.top-(r.height-vb.h*k)/2)/k}}
function zoomAt(f,cx,cy){const p=toSvg(cx,cy);const nw=Math.min(Math.max(vb.w/f,60),FULL.w*1.3);const ff=vb.w/nw;vb={x:p.x-(p.x-vb.x)/ff,y:p.y-(p.y-vb.y)/ff,w:nw,h:vb.h/ff};setVB()}
function centerOn(x,y,px){const r=svg.getBoundingClientRect();const k=px/20;vb={x:x-r.width/k/2,y:y-r.height/k/2,w:r.width/k,h:r.height/k};setVB()}
function fit(){const r=svg.getBoundingClientRect();if(!r.width)return;const a=r.width/r.height,b=FULL.w/FULL.h;vb=a>b?{x:-(FULL.h*a-FULL.w)/2,y:0,w:FULL.h*a,h:FULL.h}:{x:0,y:-(FULL.w/a-FULL.h)/2,w:FULL.w,h:FULL.w/a};setVB()}
const ptrs=new Map();let start=null,moved=false,pinch=null;
const coarse=matchMedia('(pointer:coarse)').matches;
const HINT=coarse?'Two fingers to move or zoom · tap a seat':'Drag to move · Ctrl/⌘ + scroll to zoom · click a seat';
let hintT;function flashHint(m){const h=$('hint');h.textContent=m;h.classList.add('flash');clearTimeout(hintT);hintT=setTimeout(()=>{h.classList.remove('flash');h.textContent=HINT},2200)}
svg.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')svg.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,type:e.pointerType});
 if(ptrs.size===1){start={x:e.clientX,y:e.clientY,t:e.target,type:e.pointerType};moved=false}
 if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};moved=true}});
svg.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;const prev=ptrs.get(e.pointerId);ptrs.set(e.pointerId,{...prev,x:e.clientX,y:e.clientY});
 if(ptrs.size===2&&pinch){const[a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
  zoomAt(d/pinch.d,mx,my);const k=scale();vb.x-=(mx-pinch.mx)/k;vb.y-=(my-pinch.my)/k;setVB();pinch={d,mx,my};return}
 if(ptrs.size===1&&start){if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)moved=true;
  if(moved&&start.type!=='touch'){svg.classList.add('drag');const k=scale();vb.x-=(e.clientX-prev.x)/k;vb.y-=(e.clientY-prev.y)/k;setVB()}}});
svg.addEventListener('pointerup',e=>{const was=ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;svg.classList.remove('drag');
 if(was&&ptrs.size===0&&start&&!moved){const g=start.t.closest&&start.t.closest('.chair');if(g)tapChair(+g.dataset.n)}
 if(ptrs.size===0)start=null});
// the browser took over a one-finger drag to scroll the page: that's intended, just remind how to move the map
svg.addEventListener('pointercancel',e=>{const one=ptrs.size===1&&e.pointerType==='touch';ptrs.delete(e.pointerId);start=null;pinch=null;if(one)flashHint('Use two fingers to move the map')});
svg.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
svg.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zoomAt(e.deltaY<0?1.2:1/1.2,e.clientX,e.clientY)}else if(!coarse)flashHint('Hold Ctrl (⌘ on Mac) and scroll to zoom')},{passive:false});
$('hint').textContent=HINT;
const mid=()=>{const r=svg.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
$('zin').onclick=()=>zoomAt(1.4,...mid());$('zout').onclick=()=>zoomAt(1/1.4,...mid());$('zfit').onclick=fit;
function focusChair(n,soft){const s=SEATS[n-1];const r=$('wrap').getBoundingClientRect();if(r.top<0||r.bottom>innerHeight-150)$('wrap').scrollIntoView({block:'nearest'});if(!soft||20*scale()<26)centerOn(s.x,s.y,38);
 const c=document.createElementNS(NS,'circle');c.setAttribute('cx',s.x);c.setAttribute('cy',s.y);c.setAttribute('r',14);c.setAttribute('class','pulse');$('fx').appendChild(c);setTimeout(()=>c.remove(),3800)}
$('sf').onsubmit=e=>{e.preventDefault();const n=parseInt($('q').value,10);if(!(n>=1&&n<=200)){$('qerr').textContent='Seats are numbered 1 to 200.';return}
 $('qerr').textContent='';focusChair(n);flashHint(`Seat ${n}: ${({av:'available',so:'sold',he:'held at another counter',me:'in this sale'})[st[n].s]}`)};
document.querySelectorAll('.filt button').forEach(b=>b.onclick=()=>{filter=b.dataset.f;document.querySelectorAll('.filt button').forEach(x=>x.setAttribute('aria-pressed',x===b));paint()});
function placeMap(slot){const box=$('mapbox');const moved=box.parentNode!==$(slot)||box.style.display==='none';if(box.parentNode!==$(slot))$(slot).appendChild(box);box.style.display='';if(moved)fit()}

// ---------- sheet & toast
let sheetAt=0;
function sheet(h){sheetAt=Date.now();$('shBody').innerHTML=h;$('sheet').classList.add('open');$('back').classList.add('open');const b=$('shBody').querySelector('.primary')||$('shBody').querySelector('button');b&&b.focus()}
function closeSheet(){cform=null;pform=null;$('sheet').classList.remove('open');$('back').classList.remove('open')}
$('back').onclick=()=>{if(Date.now()-sheetAt>450)closeSheet()};document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
let tt;function toast(m){$('toast').textContent=m;$('toast').classList.add('show');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('show'),2800)}

// ---------- tapping a chair
function tapChair(n){$('q').value=n;$('qerr').textContent='';if(20*scale()<26){const s=SEATS[n-1];centerOn(s.x,s.y,40);flashHint('Zoomed in so each seat is easy to tap. Tap the seat again.');return}
 const x=st[n].s,selling=view==='sell'&&sale.step===1&&needChairs();
 if(x==='so'){const t=seatTicket(n),tx=t&&txOf(t.tx);
  sheet(`<p class="sub" style="margin:0">Sold seat</p><h3>Seat ${n}</h3><dl><dt>Buyer</dt><dd>${esc(tx.name)}</dd><dt>Phone</dt><dd>${esc(fmtPhone(tx.phone))}</dd><dt>Chair ticket</dt><dd>#${esc(t.num)}</dd><dt>Status</dt><dd style="color:var(--sold)">Sold · paid cash</dd><dt>Sold by</dt><dd>${esc(tx.by)}</dd></dl>
   <div class="btns"><button data-a="close">Close</button><button data-a="opentx" data-id="${esc(tx.id)}">Open sale</button></div>`);return}
 if(x==='he'){sheet(`<h3>Seat ${n}</h3><p>Another volunteer is selecting this chair right now. It frees up after 90 seconds if they don't sell it.</p><div class="btns"><button data-a="close" style="grid-column:1/-1">OK</button></div>`);return}
 if(!selling){sheet(`<h3>Seat ${n} is available</h3><p>${esc(SEATS[n-1].section)} section. To sell it, start a sale in the Sell tab and add a Chair ticket.</p><div class="btns"><button data-a="close">Close</button><button class="primary" data-a="gosell">Go to Sell</button></div>`);return}
 if(x==='me'){const i=sale.seats.indexOf(n);sheet(`<h3>Seat ${n}</h3><p>Assigned to ${esc(tlabel(i))}.</p><div class="btns"><button data-a="close">Keep</button><button data-a="unpick" data-n="${n}">Remove</button></div>`);return}
 const i=sale.active;if(i>=sale.q.chair){sheet(`<h3>Seat ${n} is available</h3><p>Every Chair ticket in this sale has a seat. To change one, tap its seat on the map and choose Remove, then tap the new seat.</p><div class="btns"><button data-a="close" style="grid-column:1/-1">OK</button></div>`);return}
 sheet(`<p style="margin:0;color:var(--muted)">Assign to ${esc(tlabel(i))}</p><div class="big">Seat ${n}</div><p style="color:var(--muted);margin:6px 0 16px">${esc(SEATS[n-1].section)} section · available</p><div class="btns"><button data-a="close">Cancel</button><button class="primary" data-a="pick" data-n="${n}">Assign seat ${n}</button></div>`)}
function nextActive(){const i=[...Array(sale.q.chair).keys()].find(j=>!sale.seats[j]);sale.active=i==null?sale.q.chair:i}
$('shBody').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a,n=+b.dataset.n;
 if(a==='close')return closeSheet();
 if(a==='gosell'){closeSheet();return go('sell')}
 if(a==='pick'){closeSheet();if(st[n].s!=='av'){toast(`Seat ${n} was just taken. Pick another.`);return paint()}
  const i=sale.active,old=sale.seats[i];if(old)st[old]={s:'av'};sale.seats[i]=n;st[n]={s:'me'};nextActive();paint();renderTk();renderBar();toast(`Seat ${n} → ${tlabel(i)}`);return}
 if(a==='unpick'){const i=sale.seats.indexOf(n);sale.seats[i]=null;st[n]={s:'av'};sale.active=i;closeSheet();paint();renderTk();renderBar();return}
 if(a==='opentx'){return openTx(b.dataset.id)}
 if(a==='payask'){pform={id:b.dataset.id,cash:''};openTx(pform.id);const i=$('pcash');if(i)i.focus();return}
 if(a==='pback'){const id=pform.id;pform=null;return openTx(id)}
 if(a==='pexact'){const tx=txOf(pform.id);pform.cash=String(owed(tx));return openTx(tx.id)}
 if(a==='pgo'){const tx=txOf(b.dataset.id),o=owed(tx),c=parseFloat(pform.cash);if(isNaN(c)||c<=0)return toast('Enter the cash received');
  const prev=payOf(tx)==='partial'?tx.paidAmt:0,got=Math.min(c,o),pform0keep=pform.keep;pform=null;
  if(c>=o){tx.total=liveTotal(tx);tx.pay='paid';delete tx.paidAmt}else{tx.pay='partial';tx.paidAmt=prev+got}
  if(c>o&&pform0keep)tx.extra=(tx.extra||0)+c-o;tx.cash=(tx.cash||0)+c;tx.paidAt=new Date();tx.paidBy=who();renderSales();openTx(tx.id);return toast(c>o?(pform0keep?`Paid in full · ${money(c-o)} kept as extra`:`Paid in full · give ${money(c-o)} change`):c===o?`Sale ${tx.id} paid in full`:`${money(c)} received · ${money(o-c)} still owing`)}
 if(a==='release'){const tx=txOf(b.dataset.id);tickets.filter(t=>t.tx===tx.id&&live(t)).forEach(t=>{t.status='cancelled';t.cancelledAt=new Date();t.cancelledBy=who();t.refund=0;t.reason='Hold released';if(t.seat&&st[t.seat].s==='so')st[t.seat]={s:'av'}});tx.pay='released';paint();renderSales();openTx(tx.id);return toast('Hold released · tickets and seats are available again')}
 if(a==='cancelask'){cform={t:+b.dataset.t,mode:'full',amt:'',reason:''};return openTx(tickets[cform.t].tx)}
 if(a==='cancelback'){const tx=tickets[cform.t].tx;cform=null;return openTx(tx)}
 if(a==='rf'){cform.mode=b.dataset.v;return openTx(tickets[cform.t].tx)}
 if(a==='cancelgo'){const t=tickets[cform.t];const r=refundAmt();if(r==null)return toast('Enter the refund amount');
  t.status='cancelled';t.cancelledAt=new Date();t.cancelledBy=who();t.refund=r;t.reason=cform.reason.trim();cform=null;
  if(t.seat&&st[t.seat].s==='so')st[t.seat]={s:'av'};toast(payOf(txOf(t.tx))!=='paid'?`${META[t.cat].l} ticket #${t.num} cancelled${t.seat?` · seat ${t.seat} released`:''}`:r?`Cancelled · give ${money(r)} cash back to the buyer${t.seat?` · seat ${t.seat} released`:''}`:`${META[t.cat].l} ticket #${t.num} cancelled, no refund${t.seat?` · seat ${t.seat} released`:''}`);paint();renderSales();openTx(t.tx);return}});
$('shBody').addEventListener('input',e=>{if(e.target.id==='pkeep'&&pform){pform.keep=e.target.checked;return}if(e.target.id==='pcash'&&pform){pform.cash=e.target.value.replace(/[^\d.]/g,'');e.target.value=pform.cash;return}if(!cform)return;if(e.target.id==='ramt'){cform.amt=e.target.value.replace(/[^\d.]/g,'');e.target.value=cform.amt;updCancelBtn()}if(e.target.id==='rreason')cform.reason=e.target.value});
let cform=null;
const PAY={paid:'Paid',partial:'Partial',unpaid:'Unpaid',hold:'Hold',free:'Free',released:'Released'},PAYOPT=['paid','unpaid','hold','free'];
let pform=null;
const payOf=tx=>tx.pay||'paid',collected=tx=>{const p=payOf(tx);return (tx.extra||0)+(p==='paid'?tx.total:p==='partial'?tx.paidAmt:0)},liveTotal=tx=>tx.total-tickets.filter(t=>t.tx===tx.id&&!live(t)).reduce((s,t)=>s+tPrice(t),0),owed=tx=>{const p=payOf(tx);return p==='unpaid'||p==='hold'?liveTotal(tx):p==='partial'?Math.max(0,liveTotal(tx)-tx.paidAmt):0};
const payBadge=tx=>{const p=payOf(tx);return p==='paid'?'':`<span class="pst ${p}">${PAY[p]}</span>`};
const tPrice=t=>t.price!=null?t.price:cfg.price[t.cat];
function refundAmt(){if(!cform)return 0;if(payOf(txOf(tickets[cform.t].tx))!=='paid')return 0;const p=tPrice(tickets[cform.t]);if(cform.mode==='full')return p;if(cform.mode==='none')return 0;const v=parseFloat(cform.amt);return isNaN(v)||v<0||v>p?null:v}
function updCancelBtn(){const b=document.querySelector('[data-a=cancelgo]');if(!b)return;const r=refundAmt();b.disabled=r==null;b.textContent=cform&&payOf(txOf(tickets[cform.t].tx))!=='paid'?'Cancel ticket':r==null?'Enter refund amount':r?`Cancel & refund ${money(r)}`:'Cancel, no refund'}

// ---------- sell flow: 1 Tickets (customer + tickets + chairs) · 2 Payment · 3 Done
const tlabel=i=>sale.nums.chair[i]?'#'+sale.nums.chair[i]:`Chair ticket ${i+1}`;
function stepList(){return['Tickets','Payment','Done'].map((x,i)=>{const k=i+1;return`<span class="${k===sale.step?'cur':k<sale.step?'done':''}">${k}<i>. ${x}</i></span>`}).join('')}
const tagH=c=>`<span class="tag ${c}">${c==='chair'?CHI:''}${META[c].l.toUpperCase()}</span>`,seatH=n=>`<span class="seatn">${CHI}<span class="vh-only">Seat </span>${n}</span>`;
const CHI='<svg class="ci" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v6"/><path d="M5 11h14v4H5z"/><path d="M7 15v5M17 15v5"/></svg>';
function sbHTML(i){const n=sale.seats[i],a=i===sale.active;return`<button type="button" class="sbtn${a?' active':''}${n?' has':''}" data-tk="${i}" aria-label="${n?'Seat '+n+' for '+esc(tlabel(i))+'. Tap to change':'Pick a seat for '+esc(tlabel(i))}">${CHI}${n?n:`<span class="sbl">${a?'Tap map':'Seat'}</span>`}</button>`}
function renderTk(){for(let i=0;i<sale.q.chair;i++){const el=document.querySelector(`.sbtn[data-tk="${i}"]`);if(el)el.outerHTML=sbHTML(i)}}
function renderSell(){$('steps').innerHTML=stepList();const B=$('sellBody');let h='';
 if(sale.step===1){
  h=`<div class="card" style="margin-bottom:12px"><h2 style="margin-bottom:12px">Ticket Buyer’s Name</h2><div class="cust">
  <div class="f"><label for="nm">Full name</label><input id="nm" autocomplete="off" value="${esc(sale.name)}" placeholder="First and last name"></div>
  <div class="f"><label for="ph">Phone number <span style="font-weight:400;color:var(--muted)">(optional)</span></label><input id="ph" type="tel" inputmode="tel" autocomplete="off" value="${esc(sale.phone)}"><div class="msg" id="phm"></div></div></div></div>
  <div class="cats${needChairs()?' haschair':''}">`+CATS.map(c=>{const left=cfg.limit[c]-soldCount(c);const wide=c==='chair'&&needChairs();
  return`<div class="card cat${c==='chair'?' chair-c':''}${wide?' wide':''}" style="--c:${META[c].c}"><div class="cl"><div class="cath"><div class="ti"><div class="tt">${tagH(c)}<span class="price">${money(cfg.price[c])}</span></div><div class="tm"><span class="lft${left<=cfg.limit[c]*0.1?' low':''}"><b>${left}</b> tickets left<i class="meter" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,left/cfg.limit[c]*100)).toFixed(0)}%"></i></i></span></div></div>
  <div class="stepper"><button data-q="${c}" data-d="-1" aria-label="One less ${META[c].l}" ${sale.q[c]?'':'disabled'}>−</button><output aria-live="polite">${sale.q[c]}</output><button data-q="${c}" data-d="1" aria-label="One more ${META[c].l}" ${sale.q[c]>=left?'disabled':''}>+</button></div></div>
  <div class="nums">${sale.nums[c].map((v,i)=>`<div class="row"><span>#${i+1}</span><div><input data-c="${c}" data-i="${i}" inputmode="numeric" value="${esc(v)}" placeholder="Ticket No. ${cfg.range[c][0]}–${cfg.range[c][1]}" aria-label="${META[c].l} ticket ${i+1} printed number"><div class="msg" id="m-${c}-${i}"></div></div></div>`).join('')}</div></div>${wide?'<div class="mapslot" id="slotSell"></div>':''}</div>`}).join('')+`</div>`}
 if(sale.step===2){const t=total();h=`<div class="grid2"><div class="card"><h2>Payment</h2><p class="sub">Cash only.</p><div class="sum">`+
  CATS.filter(c=>sale.q[c]).map(c=>`<div class="line"><span>${sale.q[c]} × ${META[c].l} @ ${money(cfg.price[c])}</span><span>${money(sale.q[c]*cfg.price[c])}</span></div>`).join('')+
  `<div class="line total"><span>Total</span><span>${money(t)}</span></div></div>
  <div class="f" style="margin-top:14px"><label id="payl">Payment</label><div class="seg pay" role="group" aria-labelledby="payl">${PAYOPT.map(k=>`<button data-pay="${k}" aria-pressed="${sale.pay===k}">${PAY[k]}</button>`).join('')}</div></div>
  ${sale.pay==='paid'?`<div class="f"><label for="cash">Cash received</label><input id="cash" inputmode="decimal" value="${esc(sale.cash)}" placeholder="0"><div class="quick">${[t,20].filter((v,i,a)=>v>=t&&a.indexOf(v)===i).map(v=>`<button data-cash="${v}">${v===t?'Exact '+money(v):money(v)}</button>`).join('')}</div><div class="change" id="chg"></div></div>`:`<p class="paynote">${sale.pay==='unpaid'?`The buyer takes the tickets now and pays later. The sale shows <b>${money(t)} owing</b> until someone marks it paid.`:sale.pay==='hold'?`The tickets and seats are set aside and not handed over yet. Collect <b>${money(t)}</b> when they pick up, or release the hold.`:`No charge. The tickets are recorded as free and don't count towards cash collected.`}</p><div class="f"><label for="pnote">Note <span class="opt">(optional)</span></label><input id="pnote" value="${esc(sale.note)}" placeholder="${sale.pay==='free'?'Who approved it':sale.pay==='hold'?'When they’ll pick up':'When they’ll pay'}"></div>`}</div>
  <div class="card">${summaryHTML()}</div></div>`}
 if(sale.step===3){const d=sale.done;h=`<div class="card" style="max-width:640px"><div class="ok"><div class="okic">✓</div><div><h2 style="margin:0">Sale saved</h2><p class="sub" style="margin:0">Sale ${esc(d.id)} · ${d.at.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})} · ${esc(d.by)}</p></div></div>${summaryHTML(d)}
  ${payOf(d)==='partial'?`<div class="line" style="margin-top:8px"><span>Payment</span><span>${payBadge(d)}</span></div><div class="line"><span>Cash received</span><span>${money(d.paidAmt)}</span></div><div class="line"><span>Still owing</span><span>${money(d.total-d.paidAmt)}</span></div>`:payOf(d)==='paid'?`<div class="line" style="margin-top:8px"><span>Cash received</span><span>${money(d.cash)}</span></div>${d.extra?`<div class="line"><span>Kept as extra</span><span>${money(d.extra)}</span></div>`:`<div class="line"><span>Change given</span><span>${money(d.cash-d.total)}</span></div>`}`:`<div class="line" style="margin-top:8px"><span>Payment</span><span>${payBadge(d)}</span></div>${payOf(d)!=='free'?`<div class="line"><span>Still owing</span><span>${money(d.total)}</span></div>`:''}${d.note?`<div class="line"><span>Note</span><span>${esc(d.note)}</span></div>`:''}`}</div>`}
 const box=$('mapbox'),keep=B.contains(box)&&box.style.display!=='none',kept={...vb};
 if(B.contains(box)){document.body.appendChild(box);box.style.display='none'}
 B.innerHTML=h;
 if(sale.step===1&&needChairs()){placeMap('slotSell');if(keep){vb=kept;setVB()}}
 else if(view==='sell')box.style.display='none';
 renderBar();if(sale.step===1){vStep1();CATS.forEach(c=>sale.nums[c].forEach((_,i)=>vNum(c,i)))}if(sale.step===2)vCash()}
function summaryHTML(d){const nm=d?d.name:sale.name,ph=d?d.phone:sale.phone;const items=d?d.items:CATS.flatMap(c=>sale.nums[c].map((num,i)=>({cat:c,num,seat:c==='chair'?sale.seats[i]:null})));
 return`<h3 style="margin:0 0 4px;font-size:18px">${esc(nm)}</h3><p class="sub" style="margin:0 0 10px">${esc(fmtPhone(ph))}</p>`+items.map(t=>`<div class="line"><span>${tagH(t.cat)} #${esc(t.num)}</span><span>${t.seat?seatH(t.seat):''}</span></div>`).join('')+
 `<div class="line total" style="font-size:18px"><span>Total</span><span>${money(d?d.total:total())}</span></div>`}
// validation
function vStep1(){const ph=digits(sale.phone),nm=sale.name.trim();let pm='';const el=$('phm');if(!el)return;
 const prev=txs.find(t=>digits(t.phone)===ph&&ph.length>=10);
 if(ph.length&&ph.length<10)pm='<span class="e">Enter all 10 digits.</span>';
 else if(prev){const n=tickets.filter(t=>txs.some(x=>x.id===t.tx&&digits(x.phone)===ph)&&live(t)).length;pm=`<span class="i">Returning buyer: ${esc(prev.name)} · ${n} ticket${n===1?'':'s'} already</span>`;if(!nm){sale.name=prev.name;const e2=$('nm');if(e2)e2.value=prev.name}}
 el.className='msg';el.innerHTML=pm}
function numState(c,i){const v=sale.nums[c][i].trim();if(!v)return['','Enter the printed number'];
 {const n=+v,[a,b]=cfg.range[c];if(n<a||n>b){const o=CATS.find(x=>n>=cfg.range[x][0]&&n<=cfg.range[x][1]);return['e',o?`#${n} is a ${META[o].l} ticket number. ${META[c].l} tickets are ${a}–${b}.`:`${META[c].l} tickets are numbered ${a}–${b}.`]}}
 const s=findSold(c,v);if(s){const tx=txOf(s.tx);return['e',`Already sold to ${tx.name} (sale ${tx.id})`]}
 if(sale.nums[c].some((x,j)=>j!==i&&x.trim()===v))return['e','Entered twice in this sale'];return['ok','']}
function vNum(c,i){const [k,m]=numState(c,i);const el=document.querySelector(`input[data-c="${c}"][data-i="${i}"]`);if(!el)return;el.classList.toggle('bad',k==='e');el.classList.toggle('good',k==='ok');const mm=$(`m-${c}-${i}`);mm.className='msg'+(k==='e'?' e':'');mm.textContent=k==='e'?m:''}
function vCash(){const t=total(),cash=parseFloat(sale.cash);const el=$('chg');if(!el)return;
 el.innerHTML=isNaN(cash)?'':cash<t?(cash>0?`<span class="partl">Partial payment · <b>${money(t-cash)}</b> still owing</span>`:''):cash===t?'No change due':`<div>${sale.keep?`No change given · <b>${money(cash-t)}</b> kept as extra`:`Change due: ${money(cash-t)}`}</div><label class="keepx"><input type="checkbox" id="keepx"${sale.keep?' checked':''}> Buyer doesn’t want change: keep it as extra</label>`}
function problem(){if(sale.step===1){if(sale.name.trim().length<2)return'Enter the buyer’s name';{const d=digits(sale.phone).length;if(d&&d<10)return'Phone number needs 10 digits, or leave it blank'}
  const n=CATS.reduce((s,c)=>s+sale.q[c],0);if(!n)return'Add at least one ticket';
  for(const c of CATS)for(let i=0;i<sale.q[c];i++){const[k,m]=numState(c,i);if(k!=='ok')return k===''?'Enter every ticket number':`${META[c].l} #${i+1}: ${m}`}
  const m=sale.seats.filter(Boolean).length;if(m<sale.q.chair)return`Pick ${sale.q.chair-m===1?'a seat':sale.q.chair-m+' seats'} on the map`;return''}
 if(sale.step===2){if(sale.pay!=='paid')return'';const c=parseFloat(sale.cash);if(isNaN(c)||c<=0)return'Enter the cash received';return''}return''}
function renderBar(){const p0=problem(),p=p0==='Enter the buyer’s name'?'':p0;const s=sale.step;
 const sc=parseFloat(sale.cash),part=sale.pay==='paid'&&sc>0&&sc<total();const nextLbl=s===1?'Next: payment':s===2?(part?'Save as partial':sale.pay==='paid'?'Mark paid & save':`Save as ${PAY[sale.pay].toLowerCase()}`):'New sale';
 $('bar').innerHTML=`${s===2?'<button id="bk">Back</button>':'<span></span>'}<span class="why">${s<3&&p?esc(p):s<3&&total()?'<span class="tot">Total '+money(total())+'</span>':''}</span><button class="primary" id="nx" ${s<3&&p0?'disabled':''}>${nextLbl}</button>`;
 $('nx').onclick=next;if($('bk'))$('bk').onclick=back}
function next(){if(sale.step<3&&problem())return;
 if(sale.step===1)sale.step=2;else if(sale.step===2)return save();else newSale();
 renderSell();window.scrollTo({top:0})}
function back(){sale.step=1;renderSell()}
function save(){// atomic in the real app: all checks, then all writes
 for(const c of CATS)for(const num of sale.nums[c])if(findSold(c,num.trim())){toast(`${META[c].l} ticket #${num} was just sold at another counter. Fix it and save again.`);sale.step=1;return renderSell()}
 for(const n of sale.seats)if(st[n].s!=='me'){toast(`Seat ${n} was just sold at another counter. Pick another.`);sale.seats[sale.seats.indexOf(n)]=null;nextActive();sale.step=1;return renderSell()}
 const id='S'+String(txs.length+1).padStart(3,'0');const at=new Date();const tx={id,name:sale.name.trim(),phone:digits(sale.phone),at,by:who(),total:total(),pay:sale.pay==='paid'&&parseFloat(sale.cash)<total()?'partial':sale.pay,cash:sale.pay==='paid'?parseFloat(sale.cash):0,note:sale.pay==='paid'?'':sale.note.trim()};if(tx.pay==='partial')tx.paidAmt=tx.cash;if(tx.pay==='paid'&&sale.keep&&tx.cash>tx.total)tx.extra=tx.cash-tx.total;txs.push(tx);
 const items=[];CATS.forEach(c=>sale.nums[c].forEach((num,i)=>{const t={cat:c,num:num.trim(),seat:c==='chair'?sale.seats[i]:null,tx:id,status:'sold',price:cfg.price[c]};tickets.push(t);items.push(t);if(t.seat)st[t.seat]={s:'so'}}));
 sale.done={...tx,items};sale.step=3;paint();renderSales();renderSell();window.scrollTo({top:0});toast(tx.pay==='paid'?`Sale ${id} saved · ${money(tx.total)} cash${tx.extra?` + ${money(tx.extra)} extra`:''}`:tx.pay==='partial'?`Sale ${id} saved · ${money(tx.paidAmt)} paid, ${money(tx.total-tx.paidAmt)} owing`:`Sale ${id} saved as ${PAY[tx.pay].toLowerCase()}`)}
// sell inputs
$('sellBody').addEventListener('input',e=>{const t=e.target;
 if(t.id==='ph'){sale.phone=t.value;vStep1()}if(t.id==='nm'){sale.name=t.value}
 if(t.dataset.c){const c=t.dataset.c,i=+t.dataset.i;t.value=digits(t.value);sale.nums[c][i]=t.value;sale.nums[c].forEach((_,j)=>vNum(c,j));if(c==='chair')renderTk()}
 if(t.id==='pnote'){sale.note=t.value}if(t.id==='cash'){sale.cash=t.value.replace(/[^\d.]/g,'');t.value=sale.cash;vCash()}renderBar()});
$('sellBody').addEventListener('change',e=>{if(e.target.id==='keepx'){sale.keep=e.target.checked;vCash();renderBar()}});
$('sellBody').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();const ins=[...$('sellBody').querySelectorAll('input')];const i=ins.indexOf(e.target);if(ins[i+1])ins[i+1].focus();else if(!$('nx').disabled)next()}});
$('sellBody').addEventListener('click',e=>{const b=e.target.closest('button,[data-tk]');if(!b)return;
 if(b.dataset.q){const c=b.dataset.q,d=+b.dataset.d;sale.q[c]=Math.max(0,sale.q[c]+d);
  if(d>0)sale.nums[c].push('');else{sale.nums[c].pop();if(c==='chair'){const n=sale.seats.splice(sale.q.chair)[0];if(n&&st[n].s==='me')st[n]={s:'av'};paint()}}
  if(c==='chair')nextActive();
  renderSell();const ins=document.querySelectorAll(`input[data-c="${c}"]`);if(d>0&&ins.length)ins[ins.length-1].focus();return}
 if(b.dataset.pay){sale.pay=b.dataset.pay;renderSell();return}if(b.dataset.cash){sale.cash=String(b.dataset.cash);$('cash').value=sale.cash;vCash();renderBar();return}
 if(b.dataset.tk!=null){sale.active=+b.dataset.tk;renderTk();toast(`Tap a green seat for ${tlabel(sale.active)}`);if(sale.seats[sale.active])focusChair(sale.seats[sale.active],true);else $('wrap').scrollIntoView({block:'nearest',behavior:'smooth'})}});

// ---------- sales list
let sfil=new Set();const SF={paid:['Paid',tx=>payOf(tx)==='paid'],unpaid:['Unpaid',tx=>payOf(tx)==='unpaid'||payOf(tx)==='partial'],hold:['Hold',tx=>payOf(tx)==='hold'],free:['Free',tx=>payOf(tx)==='free'],extra:['Paid extra',tx=>(tx.extra||0)>0],cancelled:['Cancelled',tx=>tickets.some(t=>t.tx===tx.id&&!live(t))]};
const PAYF=['paid','unpaid','hold','free'],OTHF=['extra','cancelled'];
const fMatch=tx=>{const p=PAYF.filter(k=>sfil.has(k)),o=OTHF.filter(k=>sfil.has(k));return(!p.length||p.some(k=>SF[k][1](tx)))&&(!o.length||o.some(k=>SF[k][1](tx)))};
function renderSales(){const it=k=>`<button role="menuitemcheckbox" aria-checked="${sfil.has(k)}" data-sf="${k}"><span class="ck" aria-hidden="true"></span><span class="fl">${SF[k][0]}</span><span class="n">${txs.filter(SF[k][1]).length}</span></button>`;
 $('sfilt').innerHTML=`<div class="fmh">Payment</div>${PAYF.map(it).join('')}<div class="fmh">Other</div>${OTHF.map(it).join('')}<div class="fmf"><button data-fclr ${sfil.size?'':'disabled'}>Clear all</button><button class="primary" data-fdone>Done</button></div>`;
 const on=sfil.size>0;$('fbtn').classList.toggle('on',on);$('fbtn').querySelector('.fdot').hidden=!on;$('fbtn').setAttribute('aria-label',on?`Filter sales, ${sfil.size} on`:'Filter sales');
 $('fchip').innerHTML=on?[...PAYF,...OTHF].filter(k=>sfil.has(k)).map(k=>`<span class="chipf">${SF[k][0]}<button data-clr="${k}" aria-label="Remove ${SF[k][0]} filter">×</button></span>`).join('')+(sfil.size>1?`<button class="clrall" data-clr="*">Clear all</button>`:''):'';const q=$('sq').value.trim().toLowerCase(),qd=digits(q);
 const st2=CATS.map(c=>{const n=soldCount(c),L=cfg.limit[c],pc=L?Math.min(100,Math.round(n/L*100)):0;return`<div class="stat cat-s" style="--c:${META[c].c}"><div class="sh">${tagH(c)}</div><b>${n}<span> / ${L}</span></b><i class="sbar" role="img" aria-label="${n} of ${L} ${META[c].l} tickets sold"><i style="width:${pc}%"></i></i><small>${L-n} left</small></div>`}).join('');
 const refunded=tickets.reduce((s,t)=>s+(t.refund||0),0),nc=tickets.filter(t=>!live(t)).length;
 $('stats').innerHTML=(isAdmin()?`<div class="kpis"><div class="kpi cash"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/></svg></span><span class="txt"><span class="lbl">Cash collected</span>${refunded?`<span class="sm">after ${money(refunded)} refunded</span>`:''}${(()=>{const x=txs.reduce((s,t)=>s+(t.extra||0),0);return x?`<span class="sm">incl. ${money(x)} extra</span>`:''})()}${(()=>{const o=txs.reduce((s,t)=>s+owed(t),0);return o?`<span class="sm owe">${money(o)} still owing</span>`:''})()}</span><span class="val">${money(txs.reduce((s,t)=>s+collected(t),0)-refunded)}<span class="vsub"><b>${txs.filter(t=>payOf(t)==='paid').length}</b> paid ${txs.filter(t=>payOf(t)==='paid').length===1?'sale':'sales'}</span></span></div><div class="kpi canc"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/></svg></span><span class="txt"><span class="lbl">Cancelled</span><span class="sm">${nc===1?'ticket':'tickets'} · ${refunded?money(refunded)+' refunded':'kept on record'}</span></span><span class="val">${nc}</span></div></div>`:'')+`<div class="tiles">${st2}</div>`;
 const list=txs.slice().reverse().filter(fMatch).filter(tx=>{if(!q)return true;const ts=tickets.filter(t=>t.tx===tx.id);
  return tx.name.toLowerCase().includes(q)||(payOf(tx)!=='paid'&&PAY[payOf(tx)].toLowerCase()===q)||(qd&&(digits(tx.phone).includes(qd)||ts.some(t=>t.num===qd||String(t.seat)===qd)))});
 const tm=d=>d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
 const grp=(c,g)=>`<span class="grp">${tagH(c)}<span class="its">${g.map(t=>`<span class="it${live(t)?'':' x'}${t.seat?' pair':''}">#${esc(t.num)}${t.seat?`<span class="lk" aria-hidden="true"></span><small class="st">${seatH(t.seat)}</small>`:''}</span>`).join('')}</span></span>`;
 const line=(ts,meta)=>{const gs=CATS.map(c=>[c,ts.filter(t=>t.cat===c)]).filter(([,g])=>g.length);const last=gs.pop();
  return gs.map(([c,g])=>grp(c,g)).join('')+`<div class="lastrow">${last?grp(...last):''}${meta}</div>`};
 $('txs').innerHTML=list.length?`<div class="lhead"><span>${q?'Found':sfil.size?'Filtered sales':'Sales'}</span><span>${list.length} ${list.length===1?'sale':'sales'} · ${(n=>`<b>${n}</b> ticket${n===1?'':'s'}`)(list.reduce((n,tx)=>n+tickets.filter(t=>t.tx===tx.id&&live(t)).length,0))}</span></div>`+list.map(tx=>{const ts=tickets.filter(t=>t.tx===tx.id),nc=ts.filter(t=>!live(t)).length;
  return`<button class="tx" data-tx="${esc(tx.id)}"><span class="no" aria-label="Sale ${+tx.id.slice(1)}">${+tx.id.slice(1)}</span><div class="bd"><div class="top"><span class="who"><span>${esc(tx.name)}</span><span class="ph">${esc(fmtPhone(tx.phone))}</span>${payBadge(tx)}${nc?`<span class="cxm">${nc} cancelled</span>`:''}</span><span class="amt"><small>${ts.length-nc} ticket${ts.length-nc===1?'':'s'}</small>${payOf(tx)==='paid'?`<span class="dv" aria-hidden="true"></span>${money(tx.total-ts.reduce((r,t)=>r+(t.refund||0),0))}`:payOf(tx)==='partial'?`<span class="dv" aria-hidden="true"></span>${money(tx.paidAmt)}`:''}${tx.extra?`<span class="xtra">+ extra ${money(tx.extra)}</span>`:''}</span></div><div class="tl">${line(ts,`<span class="meta"><span>${tm(tx.at)}</span><span class="by">${esc(tx.by)}</span></span>`)}</div></div></button>`}).join(''):`<p class="sub" style="padding:14px 16px;margin:0">${q?`No ${sfil.size?'filtered ':''}sale matches “${esc(q)}”.`:sfil.size?'No sales match these filters.':'No sales yet.'}</p>`}
$('sq').addEventListener('input',renderSales);
function fMenu(open){$('sfilt').hidden=!open;$('fbtn').setAttribute('aria-expanded',open);if(open){const c=$('sfilt').querySelector('[data-sf]');c&&c.focus()}}
$('fbtn').addEventListener('click',e=>{e.stopPropagation();fMenu($('sfilt').hidden)});
$('sfilt').addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('[data-fdone]')){fMenu(false);return $('fbtn').focus()}if(e.target.closest('[data-fclr]')){sfil.clear();renderSales();return}const b=e.target.closest('[data-sf]');if(!b)return;const k=b.dataset.sf;sfil.has(k)?sfil.delete(k):sfil.add(k);renderSales();const nb=$('sfilt').querySelector(`[data-sf="${k}"]`);nb&&nb.focus()});
$('fchip').addEventListener('click',e=>{const b=e.target.closest('[data-clr]');if(!b)return;b.dataset.clr==='*'?sfil.clear():sfil.delete(b.dataset.clr);renderSales()});
document.addEventListener('click',e=>{if(!$('sfilt').hidden&&!e.target.closest('.fwrap'))fMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('sfilt').hidden){fMenu(false);$('fbtn').focus()}});
$('txs').addEventListener('click',e=>{const b=e.target.closest('[data-tx]');if(b)openTx(b.dataset.tx)});
function openTx(id){const tx=txOf(id);const rows=tickets.map((t,i)=>[t,i]).filter(([t])=>t.tx===id);const tm=d=>d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
 const ref=rows.reduce((s,[t])=>s+(t.refund||0),0);
 sheet(`<h3>${esc(tx.name)}</h3><p class="sub" style="margin:0 0 8px">${esc(fmtPhone(tx.phone))} · sale ${esc(tx.id)} · ${tm(tx.at)} · ${esc(tx.by)}${payOf(tx)==='paid'?` · paid ${money(tx.total)} cash${tx.extra?` + extra ${money(tx.extra)}`:''}${tx.paidBy?` (collected by ${esc(tx.paidBy)})`:''}${ref?` · refunded ${money(ref)}`:''}`:''}</p>${payOf(tx)!=='paid'?`<div class="paybox">${payBadge(tx)}<span>${payOf(tx)==='free'?'No charge':payOf(tx)==='partial'?`${money(tx.paidAmt)} paid · ${money(owed(tx))} owing`:payOf(tx)==='released'?'Hold released · tickets are available again':`${money(owed(tx))} owing`}${tx.note?` · ${esc(tx.note)}`:''}</span></div>`:''}${['unpaid','hold','partial'].includes(payOf(tx))&&owed(tx)>0?(pform&&pform.id===id?`<div class="cform"><label for="pcash" style="font-weight:600">Cash received</label><input id="pcash" inputmode="decimal" placeholder="0" value="${esc(pform.cash)}" style="margin-top:6px"><div class="quick"><button data-a="pexact">Exact ${money(owed(tx))}</button></div><label class="keepx"><input type="checkbox" id="pkeep"${pform.keep?' checked':''}> Keep any change as extra</label><div class="btns" style="margin-top:10px"><button data-a="pback">Back</button><button class="primary" data-a="pgo" data-id="${esc(id)}">Record payment</button></div></div>`:`<div class="btns" style="margin:0 0 6px">${payOf(tx)==='hold'?`<button data-a="release" data-id="${esc(id)}">Release hold</button>`:''}<button class="primary" data-a="payask" data-id="${esc(id)}"${payOf(tx)==='hold'?'':' style="grid-column:1/-1"'}>${payOf(tx)==='partial'?'Collect the rest':'Mark paid'} · ${money(owed(tx))}</button></div>`):''}`+
 rows.map(([t,i])=>{const lbl=`<span>${tagH(t.cat)} #${esc(t.num)}${t.seat?' · '+seatH(t.seat):''}</span>`;
  if(!live(t))return`<div class="trow">${lbl}<span class="cx">Cancelled ${tm(t.cancelledAt)} · ${t.refund?'refunded '+money(t.refund):'no refund'}${t.reason?' · '+esc(t.reason):''}</span></div>`;
  if(cform&&cform.t===i){const p=tPrice(t);return`<div class="trow" style="border-bottom:0">${lbl}</div><div class="cform"><p style="margin:0 0 8px;font-weight:600">${payOf(tx)==='paid'?'Cancel this ticket. Refund?':'Cancel this ticket?'}</p>${payOf(tx)==='paid'?`
   <div class="seg" role="group" aria-label="Refund"><button data-a="rf" data-v="full" aria-pressed="${cform.mode==='full'}">Full ${money(p)}</button><button data-a="rf" data-v="none" aria-pressed="${cform.mode==='none'}">No refund</button><button data-a="rf" data-v="part" aria-pressed="${cform.mode==='part'}">Other amount</button></div>
   ${cform.mode==='part'?`<input id="ramt" inputmode="decimal" placeholder="Amount, up to ${money(p)}" value="${esc(cform.amt)}" style="margin-top:8px">`:''}`:''}
   <input id="rreason" placeholder="Reason (optional)" value="${esc(cform.reason)}" style="margin-top:8px">
   <div class="btns" style="margin-top:10px"><button data-a="cancelback">Keep ticket</button><button class="primary danger" data-a="cancelgo">Cancel</button></div></div>`}
  return`<div class="trow">${lbl}<button data-a="cancelask" data-t="${i}">Cancel ticket</button></div>`}).join('')+
 `<p class="sub" style="margin-top:10px">Cancelled tickets stay on record, refunds are subtracted from cash collected, and seats return to available.</p><div class="btns"><button data-a="close" style="grid-column:1/-1">Close</button></div>`);updCancelBtn()}

// ---------- settings (admins: tickets + volunteers; volunteers: their own details)
function renderSet(){const admin=isAdmin();
 $('setSub').textContent=admin?'Ticket quantities are sample values until you confirm them.':'Only an administrator can change ticket prices, numbers and volunteer access.';
 const you=`<div class="card"><h3 class="sh3">You</h3><div class="line"><span>${esc(me.name)}</span><span class="role">${me.role==='admin'?'Admin':'Volunteer'}</span></div><p class="sub" style="margin:4px 0 12px">${esc(fmtPhone(me.phone))} · recorded on every sale and cancellation you make</p><button data-x="signout">Sign out of this phone</button></div>`;
 const ro=`<div class="card"><h3 class="sh3">Tickets</h3><p class="sub" style="margin:0 0 6px">Set by an admin. Ask an admin to change these.</p>${['chair','adult','kid'].map(c=>`<div class="line rol">${tagH(c)}<span>No. ${cfg.range[c][0]}–${cfg.range[c][1]}</span><b>${money(cfg.price[c])}</b></div>`).join('')}</div>`;
 $('set').innerHTML=admin?`<div class="card" style="grid-column:1/-1">${volHTML()}</div>`+`<div class="card" style="grid-column:1/-1"><h3 style="margin:0 0 8px;font-size:17px">Ticket numbering sequence</h3>${['chair','adult','kid'].map(c=>`<div class="line"><span>${tagH(c)}</span><span style="font-weight:700">${cfg.range[c][0]}–${cfg.range[c][1]}</span></div>`).join('')}<p class="sub" style="margin:8px 0 0">A number outside its type's range is refused at the counter, and the volunteer is told which type it belongs to.</p></div>`+['chair','adult','kid'].map(c=>`<div class="card">${tagH(c)}<div class="f" style="margin-top:10px"><label>Ticket numbers</label><div style="display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center"><input data-ra="${c}" inputmode="numeric" value="${cfg.range[c][0]}" aria-label="${META[c].l} first ticket number"><span>to</span><input data-rb="${c}" inputmode="numeric" value="${cfg.range[c][1]}" aria-label="${META[c].l} last ticket number"></div></div><div class="f"><label for="p-${c}">Price ($)</label><input id="p-${c}" data-p="${c}" inputmode="decimal" value="${cfg.price[c]}"></div><div class="f"><label for="l-${c}">Tickets available</label><input id="l-${c}" data-l="${c}" inputmode="numeric" value="${cfg.limit[c]}"></div></div>`).join('')+you:you+ro}
function volHTML(){const pend=volunteers.filter(v=>v.status==='pending'),ok=volunteers.filter(v=>v.status==='approved');
 const ago=d=>{const m=Math.round((Date.now()-d)/6e4);return m<1?'just now':m<60?m+' min ago':Math.round(m/60)+' h ago'};
 return`<h3 class="sh3">Volunteers</h3><p class="sub" style="margin:0 0 10px">Volunteers register on their own phone. They can sell only after you approve them.</p>
 <div class="vh">Waiting for approval <b>${pend.length}</b></div>${pend.length?pend.map(v=>`<div class="vrow"><span class="vn"><b>${esc(v.name)}</b><small>${esc(fmtPhone(v.phone))} · asked ${ago(v.at)}</small></span><span class="vb"><button data-x="decline" data-id="${esc(v.id)}">Decline</button><button class="primary" data-x="approve" data-id="${esc(v.id)}">Approve</button></span></div>`).join(''):'<p class="sub" style="margin:6px 0 12px">No one is waiting.</p>'}
 <div class="vh">Can sell <b>${ok.length}</b></div>${ok.map(v=>`<div class="vrow"><span class="vn"><b>${esc(v.name)}${v.id===me.id?' (you)':''}</b><small>${esc(fmtPhone(v.phone))}</small></span><span class="vb"><span class="role">${v.role==='admin'?'Admin':'Volunteer'}</span>${v.id===me.id?'':`<button data-x="role" data-id="${esc(v.id)}">${v.role==='admin'?'Make volunteer':'Make admin'}</button><button data-x="remove" data-id="${esc(v.id)}">Remove</button>`}</span></div>`).join('')}`}
$('set').addEventListener('change',e=>{const t=e.target;if(t.dataset.ra||t.dataset.rb){const c=t.dataset.ra||t.dataset.rb,v=parseInt(t.value,10);if(v>=0)cfg.range[c][t.dataset.ra?0:1]=v;renderSet()}});
$('set').addEventListener('input',e=>{const t=e.target;if(t.dataset.p){const v=parseFloat(t.value);if(v>=0)cfg.price[t.dataset.p]=v}
 if(t.dataset.l){const v=parseInt(t.value,10);if(v>=0)cfg.limit[t.dataset.l]=v}});
$('set').addEventListener('click',e=>{const b=e.target.closest('button[data-x]');if(!b)return;const v=volunteers.find(x=>x.id===b.dataset.id);
 if(b.dataset.x==='approve'){v.status='approved';toast(`${v.name} can now sell tickets`)}
 if(b.dataset.x==='decline'){v.status='removed';toast(`${v.name}'s request declined`)}
 if(b.dataset.x==='role'){v.role=v.role==='admin'?'volunteer':'admin';toast(`${v.name} is now ${v.role==='admin'?'an admin':'a volunteer'}`)}
 if(b.dataset.x==='remove'){if(b.dataset.sure){v.status='removed';toast(`${v.name} can no longer sell`)}else{b.dataset.sure='1';b.textContent='Confirm remove';b.classList.add('danger','primary');return}}
 if(b.dataset.x==='signout'){if(b.dataset.sure){signOut();return}b.dataset.sure='1';b.textContent='Tap again to sign out';return}
 renderSet()});

// ---------- volunteer access: register on first open, wait for an admin, then sell
let me=null;
const KEY='dmjk-volunteer';
try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved&&saved.id){me=volunteers.find(v=>v.id===saved.id)||saved;if(!volunteers.includes(me))volunteers.push(me)}}catch(e){}
function saveMe(){try{me?localStorage.setItem(KEY,JSON.stringify(me)):localStorage.removeItem(KEY)}catch(e){}}
function who(){return me?me.name:'Volunteer'}
function isAdmin(){return !!me&&me.status==='approved'&&me.role==='admin'}
function signOut(){me=null;saveMe();newSale();renderGate()}
function renderGate(){const g=$('gate'),ok=me&&me.status==='approved';
 document.body.classList.toggle('locked',!ok);g.hidden=ok;
 $('meChip').hidden=!ok;if(ok){$('meChip').innerHTML=`${esc(me.name)}<span class="rl"> · ${me.role==='admin'?'Admin':'Volunteer'}</span>`;$('meChip').title=`${me.name} · ${me.role==='admin'?'Admin':'Volunteer'}`}
 if(ok){go(view);return}
 if(!me){g.innerHTML=`<div class="card gcard"><h2>Volunteer sign-up</h2><p class="sub">Register once on this phone. An admin approves you, then you can sell tickets.</p>
  <form id="reg" novalidate><div class="f"><label for="rn">Full name</label><input id="rn" autocomplete="name" required></div>
  <div class="f"><label for="rp">Phone number</label><input id="rp" type="tel" inputmode="tel" autocomplete="tel" required><div class="msg e" id="rerr" role="alert"></div></div>
  <button class="primary" style="width:100%">Request access</button></form></div>`;
  $('reg').onsubmit=e=>{e.preventDefault();const n=$('rn').value.trim(),p=digits($('rp').value);
   if(n.length<2){$('rerr').textContent='Enter your full name.';return}if(p.length!==10){$('rerr').textContent='Enter a 10-digit phone number.';return}
   const dup=volunteers.find(v=>digits(v.phone)===p&&v.status!=='removed');
   me=dup||{id:'v'+Date.now(),name:n,phone:p,status:'pending',role:'volunteer',at:new Date()};if(!dup)volunteers.push(me);saveMe();renderGate()};
  setTimeout(()=>$('rn').focus(),50);return}
 if(me.status==='pending'){g.innerHTML=`<div class="card gcard"><div class="wait" aria-hidden="true"></div><h2>Waiting for approval</h2><p class="sub">Thanks, ${esc(me.name.split(' ')[0])}. An admin has your request. This screen opens the app as soon as you're approved.</p>
  <div class="line"><span>Name</span><b>${esc(me.name)}</b></div><div class="line"><span>Phone</span><b>${esc(fmtPhone(me.phone))}</b></div>
  <div class="demobox"><p>Prototype only: approve yourself to try the app.</p><div class="btns"><button data-g="vol">Approve as volunteer</button><button data-g="admin">Approve as admin</button></div></div>
  <button class="linkish" data-g="reset">Not you? Start again</button></div>`;return}
 g.innerHTML=`<div class="card gcard"><h2>No access</h2><p class="sub">An admin declined or removed access for ${esc(me.name)}. Ask the event admin if this is a mistake.</p><button data-g="reset">Start again</button></div>`}
$('gate').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;
 if(b.dataset.g==='reset'){me.status==='pending'&&(me.status='removed');signOut();return}
 me.status='approved';me.role=b.dataset.g==='admin'?'admin':'volunteer';saveMe();renderGate()});

// ---------- navigation & simulate
function go(v){view=v;
 document.querySelectorAll('nav.tabs button').forEach(b=>b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
 if(v==='seats')placeMap('slotSeats');if(v==='sell')renderSell();if(v==='sales')renderSales();if(v==='settings')renderSet();window.scrollTo({top:0})}
document.querySelectorAll('nav.tabs button').forEach(b=>b.onclick=()=>go(b.dataset.v));
$('sim').onclick=()=>{const av=SEATS.filter(s=>st[s.n].s==='av');if(!av.length)return;const n=av[Math.floor(Math.random()*av.length)].n;
 const id='S'+String(txs.length+1).padStart(3,'0');txs.push({id,name:'Walk-in at counter 2',phone:'4165550142',at:new Date(),by:'Farah Rajan',total:cfg.price.chair,cash:cfg.price.chair});
 let cn=cfg.range.chair[0];while(findSold('chair',String(cn))&&cn<cfg.range.chair[1])cn++;tickets.push({cat:'chair',num:String(cn),seat:n,tx:id,status:'sold'});st[n]={s:'so'};paint();focusChair(n,true);toast(`Seat ${n} just sold at another counter`)};

window.addEventListener('resize',()=>{if(vb.w>=FULL.w)fit()});
paint();renderSell();renderSales();renderGate();
}
