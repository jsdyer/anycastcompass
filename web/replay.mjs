import {choices,next,nextCity,comparison} from './replay-model.mjs';
const $ = id => document.getElementById(id);
const put = (id,text) => { $(id).textContent=text; };
const button = text => {
  const node=document.createElement('button');
  node.type='button';
  node.textContent=text;
  return node;
};
async function load(name) {
  const response=await fetch('./data/'+name+'.json');
  if (!response.ok) throw new Error('Missing replay data');
  return response.json();
}

// Separate the small Atlantic regions at phone widths. Positions are region
// labels on a schematic map, never locations of individual probes.
const labels = {BC:[96,250],AB:[162,299],SK:[226,324],MB:[283,277],ON:[354,353],
  QC:[423,277],NB:[483,346],NS:[562,363],PE:[556,293],NL:[500,218]};
const pins=new Map(),areas=new Map(),nodes=new Map();
const board=document.querySelector('.switchboard'),wire=$('cable'),packet=$('packet');
let selected,frame,phase=0;

function draw() {
  const a=pins.get(selected.probe.region),b=nodes.get(selected.sample.code);
  if (!a || !b) {
    wire.removeAttribute('d');
    packet.setAttribute('visibility','hidden');
    return;
  }
  const bounds=board.getBoundingClientRect(),start=a.getBoundingClientRect(),end=b.getBoundingClientRect();
  const x=start.left+start.width/2-bounds.left,y=start.top+start.height/2-bounds.top;
  const stacked=end.top>=$('origin-map').getBoundingClientRect().bottom;
  const tx=(stacked ? end.left+end.width/2 : end.left)-bounds.left;
  const ty=(stacked ? end.top : end.top+end.height/2)-bounds.top;
  const bend=Math.min(95,Math.hypot(tx-x,ty-y)*.28);
  const cx=(x+tx)/2+(stacked ? bend : 0),cy=(y+ty)/2-(stacked ? 0 : bend);
  wire.setAttribute('d',`M${x},${y} Q${cx},${cy} ${tx},${ty}`);
}
function animate() {
  cancelAnimationFrame(frame);
  packet.setAttribute('visibility','hidden');
  if (!selected.sample.code || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const start=performance.now(),duration=1650;
  const tick=now=>{
    phase=Math.max(0,(now-start)/duration);
    if (phase>=1 || !wire.hasAttribute('d')) {
      packet.setAttribute('visibility','hidden');
      return;
    }
    const distance=1-Math.abs(2*phase-1);
    const point=wire.getPointAtLength(wire.getTotalLength()*distance);
    packet.setAttribute('cx',point.x);
    packet.setAttribute('cy',point.y);
    packet.classList.toggle('back',phase>.5);
    packet.setAttribute('visibility','visible');
    frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);
}

function setup(data,regions) {
  const probes=data.probes,model=choices(probes);
  if (!model.first) throw new Error('No regional samples');
  const city=code=>data.cities[code].split(',')[0];
  const pair=comparison(probes);
  if (pair) {
    const [a,b]=pair;
    put('example-story',`Two test devices in ${a.probe.region} sent the same question to that address. Which server answered? Try both networks.`);
    for (const [i,row] of pair.entries()) {
      const node=button(`Network ${i+1}`);
      const answer=document.createElement('span');
      answer.textContent=city(row.sample.code)+(Number.isFinite(row.sample.ms)?' · '+Number(row.sample.ms.toFixed(2))+' ms':'');
      node.append(answer);
      node.onclick=()=>show(row);
      $('example-pair').append(node);
    }
    $('example').hidden=false;
  }
  function show(row,play=true) {
    selected=row;
    const {probe,sample,index}=row;
    for (const [i,node] of Array.from($('example-pair').children).entries())
      node.setAttribute('aria-pressed',String(pair[i].sample.id===sample.id));
    for(const [name,pin] of pins) {
      pin.setAttribute('aria-pressed',String(name===probe.region));
      areas.get(name).classList.toggle('on',name===probe.region);
    }
    for(const [code,node] of nodes) node.setAttribute('aria-pressed',String(code===sample.code));
    $('probe').value=String(probe.id);
    $('sample').max=probe.samples.length-1;
    $('sample').value=index;
    $('sample').disabled=probe.samples.length===1;
    $('sample').setAttribute('aria-valuetext',sample.time.slice(11,19)+' UTC');
    put('position',(index+1)+' of '+probe.samples.length);
    put('from-region',probe.region);
    put('from-network','Probe '+probe.id+' · AS'+probe.asn);
    put('to-city',sample.code ? data.cities[sample.code] : sample.name ? 'Unmapped reply' : 'No city code');
    put('host-name',sample.name || 'No TXT answer recorded');
    put('latency',Number.isFinite(sample.ms) ? Number(sample.ms.toFixed(2))+' ms' : 'Unavailable');
    put('sample-time',sample.time.slice(11,19)+' UTC');
    const peers=model.region(probe.region);
    const cities=new Set(peers.map(r=>r.sample.code).filter(Boolean));
    const n=new Set(peers.map(r=>r.probe.id)).size;
    const explanation=sample.code
      ? `The ${probe.region} device got a reply with “${sample.code}”, the code for ${city(sample.code)}.`
      : sample.name ? 'The reply has no single city code we can identify.' : 'This test recorded no server name, so we cannot draw a connection.';
    const spread=cities.size>1 ? ` Across the hour, ${n} test device${n===1?'':'s'} in this region saw ${cities.size} different city codes at that same address.` : '';
    put('insight',explanation+spread+(peers.length>1?' Tap '+regions[probe.region].short+' again for another example.':''));
    const url=new URL('./',location.href);
    url.searchParams.set('record',sample.id);
    url.searchParams.set('capture',data.captured);
    url.hash='explorer';
    $('see-record').href=url;
    $('see-record').target='_top';
    $('send').disabled=!sample.code;
    $('different').disabled=!model.cities.length || (model.cities.length===1 && Boolean(sample.code));
    draw();
    if (play) animate();
  }

  for(const [name,r] of Object.entries(regions)) {
    const area=document.createElementNS('http://www.w3.org/2000/svg','path');
    area.setAttribute('d',r.path);
    $('canada').append(area);
    areas.set(name,area);
    const available=model.region(name);
    if (!available.length) continue;
    const pin=button(r.short),[x,y]=labels[r.short] || [r.x,r.y];
    pin.className='pin';
    pin.title=name;
    pin.setAttribute('aria-label',r.short+' · '+name);
    pin.style.left=x/6.3+'%';
    pin.style.top=y/4.3+'%';
    pin.onclick=()=>show(next(available,selected));
    area.classList.add('available');
    area.addEventListener('click',()=>pin.click());
    pins.set(name,pin);
    $('origin-map').append(pin);
  }
  for (const {sample:{code}} of model.cities.slice().sort((a,b)=>city(a.sample.code).localeCompare(city(b.sample.code),'en'))) {
    const node=button(city(code));
    node.className='node';
    node.title=data.cities[code]+' · '+code;
    node.onclick=()=>show(next(model.city(code),selected));
    nodes.set(code,node);
    $('servers').append(node);
  }
  for(const p of probes.slice().sort((a,b)=>a.region.localeCompare(b.region,'en') || a.id-b.id))
    $('probe').add(new Option(`${p.region} · AS${p.asn} · #${p.id}`,p.id));
  $('probe').onchange=()=>show(model.latest(Number($('probe').value)));
  $('sample').oninput=()=>{
    const probe=selected.probe,index=Number($('sample').value);
    show({probe,index,sample:probe.samples[index]});
  };
  $('send').onclick=animate;
  $('different').onclick=()=>show(nextCity(model,selected));
  put('sample-date',data.start.slice(0,10)+' · '+data.start.slice(11,16)+'–'+data.end.slice(11,16)+' UTC');
  $('dial-hint').hidden=true;
  if (document.documentElement.classList.contains('embedded')) document.querySelector('.fine-tune').open=false;
  $('dial').hidden=false;
  show(pair?.[0] || model.first,false);
  new ResizeObserver(draw).observe(board);
  document.fonts.ready.then(draw);
}
try {
  setup(...await Promise.all([load('replay'),load('regions')]));
} catch {
  $('dial').hidden=true;
  $('dial-hint').hidden=false;
  put('dial-hint','The regional replay is unavailable. Try the full measurement explorer.');
  const link=document.createElement('a');
  link.href='./#explorer';link.target='_top';link.textContent=' Open explorer';
  $('dial-hint').append(link);
}
