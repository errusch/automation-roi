// Forecast the first year from a normalized month of demand. Costs begin at launch.
const defaults = { budget:45000, adoption:80, labor:40, capture:70 };
function evaluate(rows, policy) {
  const setup = rows.reduce((s,r)=>s+r.setup,0);
  const support = rows.reduce((s,r)=>s+r.monthly_support,0);
  const potential = rows.reduce((s,r)=>s+r.addressable_hours,0);
  let hours=0, payback=null;
  const series=[{month:0, value:0, cost:setup, net:-setup}];
  for(let month=1;month<=12;month++){
    const ramp = month===1 ? 0.5 : month===2 ? 0.75 : 1;
    hours += potential/12 * ramp * policy.adoption/100;
    const value = hours*policy.labor*policy.capture/100;
    const cost = setup + month*support;
    const net = value-cost;
    if(rows.length && payback===null && net>=-1e-7) payback=month;
    series.push({month,value,cost,net});
  }
  const {value,cost,net}=series[12];
  return {rows,setup,support,hours,value,cost,net,payback,series,roi:cost?net/cost*100:null};
}

function optimize(data, policy) {
  let best=evaluate([],policy);
  // Six independent workflows allow exhaustive comparison, including defer-all.
  for(let mask=1;mask<2**data.length;mask++){
    const rows=data.filter((r,i)=>mask & (1<<i));
    const candidate=evaluate(rows,policy);
    if(candidate.setup>policy.budget) continue;
    if(candidate.net>best.net+1e-7 ||
      (Math.abs(candidate.net-best.net)<1e-7 && candidate.setup<best.setup)) best=candidate;
  }
  return best;
}

// Only the assisted handling time changes. Exceptions and setup costs stay fixed.
function returnsCase(row, minutes, policy) {
  const adjusted = {
    ...row, assisted_minutes: row.manual_minutes - minutes,
    addressable_hours: row.eligible * minutes / 60
  };
  const year = evaluate([adjusted], policy);
  const full = evaluate([adjusted], {...policy, adoption:100});
  return {row:adjusted, minutes, net:year.net,
    threshold:full.value ? 100 * year.cost / full.value : null};
}
