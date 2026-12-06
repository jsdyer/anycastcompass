// Prefer a different city on repeat taps, while keeping every sample selectable.
export function choices(probes) {
  const rows = probes.flatMap(probe => probe.samples.map((sample,index) => ({probe,sample,index})));
  const latest = [...rows].reverse();
  const distinct = (items,key) => [...new Map(items.map(item=>[key(item),item])).values()];
  const pairs = distinct(rows.filter(r=>r.sample.code),r=>r.probe.id+'|'+r.sample.code);
  const missing = distinct(rows.filter(r=>!r.sample.code),r=>r.probe.id+'|'+Boolean(r.sample.name));
  const region = name => {
    const matches = pairs.filter(r=>r.probe.region===name);
    const first = distinct(matches,r=>r.sample.code);
    return [...first,...matches.filter(r=>!first.includes(r)),...missing.filter(r=>r.probe.region===name)];
  };
  const city = code => distinct(pairs.filter(r=>r.sample.code===code),r=>r.probe.id);
  const cities = distinct(pairs,r=>r.sample.code);
  return {
    region,city,cities,first:region('British Columbia').find(r=>r.sample.code) || pairs[0] || missing[0],
    latest:id=>latest.find(r=>r.probe.id===id)
  };
}
export function next(items,selection) {
  if (!selection) return items[0];
  const at = items.findIndex(r=>r.probe.id===selection.probe.id && r.sample.code===selection.sample.code &&
    (r.sample.code || Boolean(r.sample.name)===Boolean(selection.sample.name)));
  return items[(at+1)%items.length];
}
export function nextCity(model,selection) {
  const at = model.cities.findIndex(r=>r.sample.code===selection.sample.code);
  return model.cities[(at+1)%model.cities.length] || selection;
}

// Pick two real observations. Prefer a Canadian and an international code in
// the same region, then the observations nearest in time. Keep the exact times.
export function comparison(probes) {
  let best=null,rank=Infinity;
  for (const [i,a] of probes.entries()) {
    for (const b of probes.slice(i+1)) {
      if (a.region!==b.region || !a.asn || !b.asn || String(a.asn)===String(b.asn) || a.id===b.id) continue;
      for (const [ai,x] of a.samples.entries()) {
        for (const [bi,y] of b.samples.entries()) {
          if (!x.code || !y.code || x.code===y.code) continue;
          const home=x.code.startsWith('ca-'),secondHome=y.code.startsWith('ca-');
          // Captures span a single hour. A day of penalty keeps a cross-border
          // example first, without suggesting that packets crossed a border.
          const score=(home===secondHome ? 86400000 : 0)+Math.abs(Date.parse(x.time)-Date.parse(y.time));
          if (!Number.isFinite(score) || score>=rank) continue;
          rank=score;
          best=[{probe:a,sample:x,index:ai},{probe:b,sample:y,index:bi}];
          if (secondHome && !home) best.reverse();
        }
      }
    }
  }
  return best;
}

// Count every test, including missing answers. A device may report several
// cities, so keep the sequence as well as the most recent test for each code.
export function regionalResults(probes,region) {
  const devices=probes.filter(p=>p.region===region&&p.samples.length).map(probe=>{
    const groups=new Map();
    probe.samples.forEach((sample,index)=>{
      const code=sample.code||null;
      const count=(groups.get(code)?.count||0)+1;
      groups.set(code,{code,count,row:{probe,sample,index}});
    });
    return {probe,groups:[...groups.values()].sort((a,b)=>b.count-a.count)};
  });
  const codes=[...new Set(devices.flatMap(d=>d.groups.map(g=>g.code)).filter(Boolean))];
  const changing=devices.filter(d=>d.groups.filter(g=>g.code).length>1).length;
  const incomplete=devices.some(d=>d.groups.some(g=>!g.code));
  return {devices,codes,changing,incomplete};
}
