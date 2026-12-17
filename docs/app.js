'use strict';
const $ = id=>document.getElementById(id);
const money = n=>Number(n.toFixed(7)).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const count = n=>Math.round(Number(n.toFixed(7))).toLocaleString('en-US');
const pct = n=>n===null?'—':n.toFixed(1)+'%';
const month = n=>n?'Month '+n:'Over 1 year';
const fields = [
  ['budget','Setup budget',0,105000,1000,money],
  ['adoption','Target adoption',0,100,5,v=>v+'%'],
  ['labor','Loaded labor cost',15,90,1,v=>'$'+v+'/hr'],
  ['capture','Reusable capacity',0,100,5,v=>v+'%']
];
const states = {
  invoice:['AP specialist','The specialist checks the order and receipt before paying an invoice and needs to catch duplicates.',
    'Open the invoice in the AP inbox','Find the order and receipt','Compare quantities and unit prices','Post or request a correction',
    'Read invoice fields','Check invoice ID and supplier','Match order, receipt and invoice','Route clean matches for approval',
    'A new invoice matches all three records','Stage it for approval once','The invoice ID repeats or the receipt differs','Hold the invoice for AP review and prevent payment'],
  order:['Order desk','The team needs to enter each order once at the price the customer agreed to.',
    'Read purchase request','Find customer and SKU','Enter lines and compare rates','Confirm the order',
    'Parse request','Look up active account and SKU','Check prices against contract','Send the order for approval',
    'An active customer orders a known SKU at the contract price','Create one pending order with the original quantity','A price differs or the contract expired','Flag the line for sales review before confirmation'],
  returns:['Returns coordinator','The coordinator checks whether the customer can still return the item and how many units are eligible.',
    'Open customer email','Find shipment date','Check policy and quantity','Issue return authorization',
    'Capture order number','Verify shipment and item','Check the return window and quantity','Send a label for an eligible return',
    'An unreturned item falls inside the policy window','Record one authorization against the original item','Requested quantity exceeds remaining units','Pause the return and assign a coordinator'],
  supplier:['Procurement analyst','The analyst wants to spend less time copying vendor details while keeping both approvals.',
    'Collect vendor forms','Transcribe required fields','Check existing vendor list','Request approval',
    'Read submitted form','Validate mandatory fields','Check for matching vendor IDs','Queue a draft for dual approval',
    'Required fields are present and the vendor ID is new','Create a draft awaiting two approvals','The identifier matches an existing vendor','Hold the draft and notify procurement'],
  freight:['Freight auditor','The auditor checks each charge against the carrier’s rate for that route.',
    'Open carrier statement','Find shipment and lane','Calculate contracted charge','Approve or dispute the charge',
    'Import statement lines','Link shipment identifiers','Apply dated rate and approved fees','Send matches for approval',
    'A unique shipment has the correct lane rate and fees','Mark as matched with the applicable rate reference','A fee is missing its authorization','Stop the line and route to the freight auditor'],
  shipping:['Shipping clerk','The clerk needs to print one label per shipment without retyping the address.',
    'Find a released shipment','Copy the delivery address','Choose service and weight','Print and save tracking number',
    'Read the release event','Verify address, weight and service','Check for an existing tracking ID','Create label and store tracking ID',
    'A released shipment has valid fields and no tracking ID','Issue exactly one label and save the ID','A release is retried for an existing shipment','Return the prior ID without buying another label']
};
let policy={...defaults},plan,ranked,minutes=7;
const precise=n=>Number(n.toFixed(7)).toLocaleString('en-US',{style:'currency',currency:'USD'});
const returns=workflows.find(r=>r.id==='returns');
const options=document.querySelectorAll('[name="minutes"]');
options.forEach(input=>input.onchange=()=>{
  closeBid();
  minutes=Number(input.value);
  update();
});
$('test60').onclick=()=>{
  closeBid();
  policy.adoption=policy.adoption===60?80:60;
  update();
};
const presets=[55,60,80,95];
const icon='<svg aria-hidden="true"><use href="#chev"/></svg>';
for(const [id,label,min,max,step] of fields){
  $('sliders').insertAdjacentHTML('beforeend','<div class="field"><div class="row"><label for="'+id+'">'+label+'</label><output id="'+id+'Value" for="'+id+'"></output></div><input type="range" name="'+id+'" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'"></div>');
  $(id).oninput=()=>{closeBid();policy[id]=Number($(id).value);update()};
}
function preset(adoption){closeBid();policy={...defaults,adoption};minutes=7;update()}
$('resetBtn').onclick=()=>preset(80);
document.querySelectorAll('[data-adopt]').forEach(b=>b.onclick=()=>preset(Number(b.dataset.adopt)));
function renderChart(){
  $('tooltip').hidden=true;
  const box=$('chart'),w=box.clientWidth,h=box.clientHeight;
  if(!w||!h||!plan) return;
  if(!plan.rows.length){
    box.innerHTML='<div style="text-align:center;padding:74px 0"><b>Defer investment</b><p>With these settings, I’d keep the money.</p></div>';return;
  }
  const {value,cost,series,payback}=plan;
  const max=Math.ceil(Math.max(value,cost)/20000)*20000;
  const x=t=>49+(w-66)*t/12, y=n=>18+(h-49)*(1-n/max);
  let svg='<svg role="img" aria-label="Monthly capacity value and total cost. '+(payback?'Payback by month '+payback:'No payback within a year')+'." class="plot" viewBox="0 0 '+w+' '+h+'"><defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#156960" stop-opacity=".16"/><stop offset="1" stop-color="#156960" stop-opacity=".015"/></linearGradient></defs>';
  for(let i=0;i<=4;i++){
    const n=i*max/4;
    svg+='<path d="M49 '+y(n)+' H'+x(12)+'" stroke="#b6c5bd" stroke-dasharray="'+(i?'3 4':'none')+'"/><text x="39" y="'+(y(n)+4)+'" text-anchor="end">$'+(i?n/1000+'k':'0')+'</text>';
  }
  const points=k=>series.map(r=>x(r.month)+','+y(r[k])).join(' ');
  svg+='<polygon fill="url(#shade)" points="'+points('value')+' '+x(12)+','+y(0)+'"/>';
  for(const [k,c] of [['cost','#ab2243'],['value','#00614e']]){
    svg+='<polyline points="'+points(k)+'" stroke="'+c+'" stroke-width="3" fill="none" stroke-linejoin="round" '+(k==='cost'?'stroke-dasharray="7 5"':'')+'/>';
    for(const r of series)svg+='<circle cx="'+x(r.month)+'" cy="'+y(r[k])+'" r="'+(r.month===12?4:2.5)+'" fill="'+c+'"/>';
  }
  if(payback){
    const tx=x(payback),labelX=Math.min(Math.max(tx,110),w-66);
    svg+='<path d="M'+tx+' 26 V'+y(0)+'" stroke="#48685c" stroke-dasharray="3 4"/><rect x="'+(labelX-56)+'" y="3" rx="2" width="112" height="24" fill="#1c312c"/><text class="tag" x="'+labelX+'" y="19" text-anchor="middle">Payback · M'+payback+'</text><circle fill="#00614e" stroke="white" stroke-width="2" cx="'+tx+'" cy="'+y(series[payback].value)+'" r="5"/>';
  }
  for(const r of series){
    const t=r.month;
    if(t%(w<440?3:2)===0)svg+='<text text-anchor="middle" x="'+x(t)+'" y="'+(h-6)+'">'+(t?'M'+t:'Start')+'</text>';
    svg+='<rect x="'+(x(t)-(w-66)/24)+'" y="30" width="'+(w-66)/12+'" height="'+(h-55)+'" fill="transparent"></rect>';
  }
  box.innerHTML=svg+'</svg>';
}
document.querySelector('.skip').onclick=e=>{
  e.preventDefault();
  $('content').focus();
  $('content').scrollIntoView();
};
new ResizeObserver(renderChart).observe($('chart'));
function update(){
  const cases=[7,6].map(m=>returnsCase(returns,m,policy));
  const active=cases.find(item=>item.minutes===minutes);
  const inputs=workflows.map(r=>r===returns ? active.row : r);
  plan=optimize(inputs,policy);
  const [high,low]=cases;
  // Use a common scale and keep zero in frame, including all-loss scenarios.
  const min=Math.min(0,low.net),max=Math.max(0,high.net);
  const span=max-min || 1,zero=(-min/span)*100;
  for(const [i,input] of options.entries()){
    const c=cases[i], bar=input.parentElement.querySelector('.bar');
    input.checked=minutes===c.minutes;
    bar.style.setProperty('--zero',zero+'%');
    bar.style.setProperty('--start',(Math.min(c.net,0)-min)/span*100+'%');
    bar.style.setProperty('--length',Math.abs(c.net)/span*100+'%');
    bar.classList.toggle('negative',c.net<0);
    $('net'+c.minutes).textContent=(c.net>1e-7?'+':'')+precise(c.net);
  }
  $('rate').textContent=policy.adoption+'%';
  $('test60').textContent=policy.adoption===60?'Try 80% adoption':'Try 60% adoption';
  const economics=active.threshold===null||active.threshold>100
    ? 'Even at full adoption, returns wouldn’t cover costs.'
    : 'Returns break even at '+active.threshold.toFixed(2)+'% adoption with '+minutes+' minutes saved.';
  const shift=high.net>1e-7 && low.net<0 ?
    'One more minute per return cuts first-year value by '+precise(high.net-low.net)+'.' :
    'The estimate includes $2,400 in annual support.';
  $('insight').textContent=economics+' '+shift;
  ranked=inputs.map(r=>({...evaluate([r],policy),r,chosen:plan.rows.includes(r)})).sort((a,b)=>b.net-a.net);
  for(const [id,,,,,format] of fields){
    const input=$(id),v=policy[id];
    input.value=v;
    $(id+'Value').value=format(v);input.setAttribute('aria-valuetext',format(v));
  }
  document.querySelectorAll('[data-adopt]').forEach(b=>b.setAttribute('aria-pressed',policy.adoption===Number(b.dataset.adopt)));
  if(location.protocol.startsWith('http') && $('bid').hidden) {
    const parameters = new URLSearchParams(location.search);
    const original={...defaults,minutes:7};
    for(const [key,value] of Object.entries({...policy,minutes})) {
      if(value===original[key])parameters.delete(key);
      else parameters.set(key,value);
    }
    const query=parameters.toString();
    const url=location.pathname+(query?'?'+query:'')+location.hash;
    if(url!==location.pathname+location.search+location.hash)history.replaceState(null,'',url);
  }
  const selected=ranked.filter(r=>r.chosen);
  const stats=[
    ['Year 1 net value',money(plan.net),money(plan.value)+' capacity value'],
    ['Return on investment',pct(plan.roi),money(plan.cost)+' total cost'],
    ['Hours freed',count(plan.hours),policy.capture+'% available for reuse'],
    ['Payback',plan.rows.length?month(plan.payback):'—',plan.rows.length?'Costs covered':'No investment']
  ];
  $('stats').innerHTML=stats.map(([l,v,t])=>'<div class="metric"><p>'+l+'</p><strong>'+v+'</strong><small>'+t+'</small></div>').join('');
  $('decision').innerHTML=selected.length?'<div>I’d fund <b>'+new Intl.ListFormat('en').format(selected.map(x=>x.r.workflow.toLowerCase()))+'</b>.</div>':'<div><b>Hold off for now.</b> None of the projects within budget would save more than it costs this year.</div>';
  const baseline = ['budget','capture','labor'].every(k=>policy[k]===defaults[k]);
  const note = baseline && policy.adoption===60
    ? (minutes===7 ? 'Returns add '+precise(active.net)+' after costs.' : 'I’d keep the $13,000. The value of the time saved on returns falls '+precise(-active.net)+' short of the cost.')
    : baseline && minutes===7 && policy.adoption===55
    ? 'Adding returns would cost $13,000 to set up and reduce first-year net value by $241.'
    : baseline && policy.adoption===80
    ? 'Spending the last $13,000 on returns adds an estimated '+money(active.net)+' after costs.'
    : selected.length ? (plan.setup===policy.budget?'Setup would use the full '+money(policy.budget)+' budget.':'After setup, we’d still have '+money(policy.budget-plan.setup)+' available.') : '';
  if (note) $('decision').append(' '+note);
  $('budgetLine').textContent=money(plan.setup)+' of '+money(policy.budget)+' spent on setup. '+money(policy.budget-plan.setup)+' left.';
  $('ranking').innerHTML=ranked.map(({r,net,roi,hours,payback,chosen})=>'<tr><td><a href="#workflows/'+r.id+'">'+r.workflow+icon+'</a></td><td><span class="badge '+(chosen?'yes':'')+'">'+(chosen?'Fund':net<=0?'No gain':'Defer')+'</span></td><td>'+money(r.setup)+'</td><td>'+count(hours)+'</td><td class="'+(net<0?'loss':'')+'"><b>'+money(net)+'</b></td><td>'+pct(roi)+'</td><td>'+month(payback)+'</td></tr>').join('');
  const labels=Array.from(document.querySelectorAll('.table th'),h=>h.textContent);
  for(const row of $('ranking').rows){
    for(const cell of row.cells)cell.dataset.label = labels[cell.cellIndex];
  }
  const deferred=ranked.find(p=>!p.chosen&&p.net>1e-7);
  let explanation='Each funded workflow has a positive first-year net value and fits within the setup budget.';
  if(!selected.length)explanation='Try increasing the budget or changing how often the team uses the automation.';
  else if(deferred){
    if(deferred.setup>policy.budget)explanation='Setting up '+deferred.r.workflow.toLowerCase()+' alone would cost '+money(deferred.setup)+', which exceeds the budget.';
    else{
      const forced=optimize(inputs.filter(r=>r!==deferred.r),{...policy,budget:policy.budget-deferred.setup});
      const gap=plan.net-forced.net-deferred.net;
      explanation='Including '+deferred.r.workflow.toLowerCase()+' would leave '+money(policy.budget-deferred.setup)+' for other projects. The best option that includes it is worth '+money(deferred.net+forced.net)+' in first-year net value. '+(gap<0.01?'When two choices have the same net value, the model checks setup cost first and then uses the original workflow order.':'That is '+money(gap)+' less than the selected mix.');
    }
  }
  $('trade').textContent=explanation;
  renderChart();
}
function renderMap(id){
  const item=ranked.find(x=>x.r.id===id)||ranked.find(x=>x.r.id==='invoice');
  const {r,net,chosen,hours}=item,a=states[r.id];
  $('choice').value=r.id;
  function lane(index,title){
    return '<div class="lanes '+(index===6?'after':'')+'"><b>'+title+'</b>'+a.slice(index,index+4).map((s,i)=>'<div><small>Step '+(i+1)+'</small>'+s+'</div>').join('')+'</div>';
  }
  const summary=[['Annual cases',count(r.cases)],['Eligible after exceptions',count(r.eligible)],['Handling time',r.manual_minutes+' to '+r.assisted_minutes+' min'],['Setup + monthly support',money(r.setup)+' + '+money(r.monthly_support)+'/mo'],['Year 1 hours freed',count(hours)],['Year 1 net value',money(net)]];
  $('map').innerHTML='<a href="#overview">Back to funding</a><article class="panel"><div class="row"><h2>'+r.workflow+'</h2><span class="badge '+(chosen?'yes':'')+'">'+(chosen?'Fund':'Defer')+'</span></div><p><b>'+a[0]+'</b></p><p>'+a[1]+'</p>'+lane(2,'Current')+lane(6,'Proposed')+'<div class="formula"><strong>Exception</strong> '+a[12]+'. '+a[13]+'.</div></article><div class="two"><div class="panel"><h2>Workflow economics</h2>'+summary.map(([l,v])=>'<div class="srow"><span>'+l+'</span><b>'+v+'</b></div>').join('')+'</div><div class="panel"><h2>Acceptance tests</h2>'+[10,12].map((n,i)=>'<div class="test"><b>'+r.id.toUpperCase()+'-0'+(i+1)+'</b><p>'+a[n]+'.</p><b>Expected result</b><p>'+a[n+1]+'.</p></div>').join('')+'</div></div>';
}
$('choice').innerHTML=workflows.map(r=>'<option value="'+r.id+'">'+r.workflow+'</option>').join('');
$('choice').onchange=()=>location.hash='workflows/'+$('choice').value;
$('sensitivity').innerHTML=presets.map(adoption=>{
  const p=optimize(workflows,{...defaults,adoption});
  return '<div class="srow"><span>'+adoption+'% adoption ('+p.rows.length+' funded)</span><b>'+money(p.net)+'</b></div>';
}).join('');
function route(){
  const [hash,id]=location.hash.slice(1).split('/');
  const view=['model','workflows'].includes(hash)?hash:'overview';
  document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!==view);
  document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(view==='workflows')renderMap(id);else if(view==='overview')renderChart();
  window.scrollTo(0,0);
}
$('export').onclick=()=>{
  const lines=[['workflow','funded','setup_usd','monthly_support_usd','eligible_cases','hours_freed','capacity_value_usd','year_cost_usd','net_value_usd','roi_pct','payback_month','budget_usd','adoption_pct','hourly_usd','reuse_pct','minutes_saved_per_case','assisted_minutes_per_case']];
  for(const p of ranked)lines.push([p.r.workflow,p.chosen,p.setup,p.support,p.r.eligible,p.hours.toFixed(3),p.value.toFixed(2),p.cost,p.net.toFixed(2),p.roi.toFixed(2),p.payback||'beyond year 1',policy.budget,policy.adoption,policy.labor,policy.capture,p.r.manual_minutes-p.r.assisted_minutes,p.r.assisted_minutes]);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([lines.map(row=>row.join(',')).join('\r\n')],{type:'text/csv'}));
  a.download='automation-scenario.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
window.onhashchange=route;
function closeBid(){
  if(!$('bid').hidden){
    $('bid').hidden=true;
    if(location.protocol.startsWith('http')) history.replaceState(null,'',location.pathname+location.hash);
  }
}
function proposal(id){
  const order=id==='order';
  const r=workflows.find(r=>r.id===id);
  const fixed=workflows.filter(r=>['invoice','shipping'].includes(r.id));
  const gap=evaluate([...fixed,r],defaults).setup-defaults.budget;
  const other=workflows.find(r=>r.id===(order?'returns':'order'));
  const best=optimize(workflows,defaults);
  const optional=workflows.filter(x=>x!==r);
  const forced=optimize(optional,{...defaults,budget:defaults.budget-r.setup});
  const delta=best.net-(forced.net+evaluate([r],defaults).net);
  $('verdict').textContent=order?'Order entry puts you '+money(gap)+' over budget.':'Automating returns uses exactly what’s left.';
  $('reason').textContent=order
    ?'Order entry costs '+money(r.setup)+' up front. I’d have to drop shipping labels to fit it in. That would leave us with '+money(delta)+' less in first-year net value than if we funded returns instead.'
    :'I’d put the remaining '+money(r.setup)+' toward returns. Order entry would cost '+money(other.setup)+'. With returns, we can keep invoice matching and shipping labels and get an estimated '+money(best.net)+' in net value the first year.';
  $('compare').href='?pick='+other.id;
  $('compare').textContent=order?'Try returns':'Try order entry';
  $('dismiss').onclick=()=>{closeBid();$('budget').focus()};
  $('bid').hidden=false;
}
const query=new URLSearchParams(location.search);
const pick=query.get('pick');

if(['order','returns'].includes(pick))proposal(pick);
else {
  for(const [key,,min,max,step] of fields){
    if(!query.get(key))continue;
    const value=Number(query.get(key));
    if(Number.isInteger(value)&&value>=min&&value<=max&&(value-min)%step===0)policy[key]=value;
  }
  if (query.get('minutes')==='6')minutes=6;
}
update();route();
const chart=$('chart'),tooltip=$('tooltip');
function reveal(month){
  if(!plan.rows.length)return;
  const d=plan.series[month];
  tooltip.innerHTML='<b>'+(month?'Month '+month:'At launch')+'</b><span>Value <b>'+money(d.value)+'</b></span><span>Cost <b>'+money(d.cost)+'</b></span><span>Net <b>'+money(d.net)+'</b></span>';
  tooltip.hidden=false;
  tooltip.style.left=Math.min(chart.clientWidth-tooltip.offsetWidth+16,Math.max(12,49+(chart.clientWidth-66)*month/12-49))+'px';
  tooltip.style.top=chart.offsetTop+30+'px';
}
chart.addEventListener('pointermove',event=>{
  const x=event.clientX-chart.getBoundingClientRect().left;
  reveal(Math.min(12,Math.max(0,Math.round(12*(x-49)/(chart.clientWidth-66)))));
});
chart.addEventListener('pointerleave',()=>tooltip.hidden=true);
chart.tabIndex=0;
chart.setAttribute('aria-label','Monthly forecast. Use left and right arrow keys to inspect a month and Escape to dismiss.');
tooltip.setAttribute('aria-live','polite');
let currentMonth=0;
chart.onkeydown=e=>{
  if(e.key==='Escape')tooltip.hidden=true;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();
    currentMonth=Math.max(0,Math.min(12,currentMonth+(e.key==='ArrowLeft'?-1:1)));
    reveal(currentMonth);
  }
};
chart.onblur=()=>tooltip.hidden=true;
