const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {workflows,defaults,optimize,evaluate,returnsCase}=vm.runInNewContext(
  ['baseline','model'].map(n=>fs.readFileSync(__dirname+'/../docs/'+n+'.js','utf8')).join('\n')+
  '\n;({workflows,defaults,optimize,evaluate,returnsCase})'
);
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' vs '+y);
const ids=p=>p.rows.map(r=>r.id).join(',');
test('reconcile synthetic monthly intake to SQL and cost assumptions',()=>{
 const csv=file=>fs.readFileSync(__dirname+'/../'+file,'utf8').trim().split('\n').slice(1).map(s=>s.split(','));
 const actual=csv('docs/monthly-intake.csv'),input=csv('analysis/workflows.csv');
 assert.equal(actual.length,72);
 assert.equal(workflows.length,6);
 for(const r of workflows){
   const m=actual.filter(x=>x[0]===r.id);
   assert.equal(new Set(m.map(x=>x[1])).size,12);
   const [,name,cases,pct,before,after,setup,monthly]=input.find(x=>x[0]===r.id);
   assert.equal(name,r.workflow);
   assert.equal(m.reduce((a,x)=>a+Number(x[2]),0),Number(cases));
   assert.equal(m.reduce((a,x)=>a+Number(x[3]),0),r.exceptions);
   near(r.eligible,cases*pct/100);
   near(r.addressable_hours,r.eligible*(before-after)/60);
   near(r.setup,+setup);near(r.monthly_support,+monthly);
 }
});
test('base case and month-end break-even boundary',()=>{
 const p=optimize(workflows,defaults);
 assert.equal(ids(p),'invoice,returns,shipping');
 near(p.setup,45000);near(p.support,650);near(p.hours,3181.5);near(p.value,89082);
 near(p.cost,52800);near(p.net,36282);near(p.roi,36282/528);
 near(p.series[7].net,-60);near(p.series[8].net,7208.4);assert.equal(p.payback,8);
});
test('compare the existing plan with a new selection when adoption falls',()=>{
 const low={...defaults,adoption:55};
 const p=optimize(workflows,low);
 near(evaluate(optimize(workflows,defaults).rows,low).net,8443.875);
 assert.equal(ids(p),'invoice,shipping');near(p.net,8684.5);
 near(optimize(workflows,{...defaults,adoption:95}).net,52984.875);
});
test('zero upside or insufficient funds allows deferral',()=>{
 for(const patch of [{budget:9999},{capture:0},{adoption:0}]){
   const p=optimize(workflows,{...defaults,...patch});
   assert.equal(p.rows.length,0);assert.equal(p.roi,null);assert.equal(p.payback,null);
 }
});
test('tie selects less setup, even when the other project is first',()=>{
 const rows=[{setup:22,monthly_support:0,addressable_hours:12},{setup:10,monthly_support:1,addressable_hours:12}];
 near(optimize(rows,{...defaults,budget:22}).setup,10);
});
test('independent closed form and include/exclude recursion agree across budgets',()=>{
 for(let budget=0;budget<=105000;budget+=1000)for(const adoption of [35,55,80,95]){
   const gain=r=>r.addressable_hours*(11.25/12)*(adoption/100)*28-r.setup-12*r.monthly_support;
   function solve(i,left){
     if(!i)return 0;
     const r=workflows[i-1],skip=solve(i-1,left);
     return r.setup>left?skip:Math.max(skip,gain(r)+solve(i-1,left-r.setup));
   }
   const p=optimize(workflows,{...defaults,budget,adoption});
   assert.ok(p.setup<=budget);near(p.net,solve(workflows.length,budget));
 }
});
test('an extra minute reverses the returns decision without changing other workflows',()=>{
  const row=workflows.find(r=>r.id==='returns'), policy={...defaults,adoption:60};
  for(const [minutes,net,total,breakEven,selection] of [
    [7,1137.5,14011.5,15400/27562.5*100,'invoice,returns,shipping'],
    [6,-1225,12874,15400/23625*100,'invoice,shipping']
  ]){
    const scenario=returnsCase(row,minutes,policy);
    near(scenario.net,net);
    near(scenario.threshold,breakEven);
    near(scenario.row.assisted_minutes,10-minutes);
    const rows=workflows.map(r=>r===row ? scenario.row : r);
    const choice=optimize(rows,policy);
    assert.equal(ids(choice),selection);
    near(choice.net,total);
    assert.equal(optimize(rows,{...defaults,adoption:breakEven}).rows.includes(scenario.row),false);
    assert.equal(optimize(rows,{...defaults,adoption:breakEven+0.01}).rows.includes(scenario.row),true);
  }
  assert.equal(row.assisted_minutes,3);
  assert.equal(returnsCase(row,6,{...defaults,capture:0}).threshold,null);
  assert.equal(returnsCase(row,7,{...defaults,labor:15}).threshold>100,true);
});
test('returns comparison matches a direct calculation across adoption targets',()=>{
  const row=workflows.find(r=>r.id==='returns');
  for(let adoption=0;adoption<=100;adoption++)for(const minutes of [7,6]){
    const {net}=returnsCase(row,minutes,{...defaults,adoption});
    near(net,9000*minutes/60 * 11.25/12 * adoption/100 * 40 * 0.7 - 15400);
  }
});
