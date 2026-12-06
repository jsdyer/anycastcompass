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
  const at = items.findIndex(r=>r.probe.id===selection.probe.id && r.sample.code===selection.sample.code &&
    (r.sample.code || Boolean(r.sample.name)===Boolean(selection.sample.name)));
  return items[(at+1)%items.length];
}
export function nextCity(model,selection) {
  const at = model.cities.findIndex(r=>r.sample.code===selection.sample.code);
  return model.cities[(at+1)%model.cities.length] || selection;
}
