import {duet,recordLink} from './duet.mjs';
import {regional} from './regional.mjs';
import {choices,next} from './replay-model.mjs';
const lesson=new URLSearchParams(location.search).get('example')==='manitoba';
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
  if (!selected || !board.offsetWidth) return;
  const pin=pins.get(selected.probe.region).getBoundingClientRect();
  const tag=$('map-address').getBoundingClientRect();
  const reply=$('map-reply').getBoundingClientRect();
  const bounds=board.getBoundingClientRect();
  const x=pin.left+pin.width/2-bounds.left,y=pin.top+pin.height/2-bounds.top;
  const mid=tag.left+tag.width/2-bounds.left;
  const top=tag.top-bounds.top,bottom=tag.bottom-bounds.top;
  // Break the line at the printed address so the moving dot skips the text.
  const inbound=`M${x},${y} C${x},${y+(top-y)*.55} ${mid},${top-40} ${mid},${top}`;
  const outbound=selected.sample.code?` M${mid},${bottom} V${reply.top-bounds.top}`:'';
  wire.setAttribute('d',inbound+outbound);
}
function animate() {
  cancelAnimationFrame(frame);
  packet.setAttribute('visibility','hidden');
  const answer=selected.sample.code?'Reply received · '+$('to-city').textContent:'';
  put('flight',answer);
  if (!selected.sample.code || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const start=performance.now(),duration=3600;
  const tick=now=>{
    phase=Math.max(0,(now-start)/duration);
    if (phase>=1 || !wire.hasAttribute('d')) {
      packet.setAttribute('visibility','hidden');
      put('flight',answer);
      return;
    }
    const caption=phase<.5?'Asking 193.0.14.129 →':'← Reply names '+$('to-city').textContent;
    if($('flight').textContent!==caption)put('flight',caption);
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
  const report=regional(data,row=>show(row));
  function show(row,play=true) {
    selected=row;
    const {probe,sample,index}=row;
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
    put('map-origin',probe.region+' · Device '+probe.id);
    put('reply-city',sample.code ? data.cities[sample.code] : sample.name ? 'City unknown' : 'No server name recorded');
    $('map-reply').classList.toggle('unmapped',!sample.code);
    put('from-region',probe.region);
    put('from-network','Probe '+probe.id+' · AS'+probe.asn);
    put('to-city',sample.code ? data.cities[sample.code] : sample.name ? 'Unmapped reply' : 'No city code');
    put('host-name',sample.name || 'No TXT answer recorded');
    put('latency',Number.isFinite(sample.ms) ? Number(sample.ms.toFixed(2))+' ms' : 'Unavailable');
    put('sample-time',sample.time.slice(11,19)+' UTC');
    report(row);
    cancelAnimationFrame(frame);
    packet.setAttribute('visibility','hidden');
    put('flight','');
    $('see-record').href=recordLink(sample,data.captured);
    $('see-record').target='_top';
    $('send').disabled=!sample.code;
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
  $('send').onclick=()=>{
    // Keep the address and the answering city in view on shorter screens.
    if($('origin-map').getBoundingClientRect().top<0)$('map-address').scrollIntoView({block:'center'});
    animate();
  };
  put('sample-date',data.start.slice(0,10)+' · '+data.start.slice(11,16)+'–'+data.end.slice(11,16)+' UTC');
  put('map-hour',(lesson?'Saved Manitoba example · ':'')+$('sample-date').textContent);
  if(lesson){
    put('sample-date',$('map-hour').textContent+' · The explorer below opens on the latest capture.');
    const link=$('lesson-link').querySelector('a');
    link.href='./#map-panel';
    link.textContent='Return to the latest hour across Canada →';
  }
  $('dial-hint').hidden=true;
  if (document.documentElement.classList.contains('embedded')) document.querySelector('#map-panel .fine-tune').open=false;
  $('dial').hidden=false;
  const first=duet(data,row=>show(row,false),lesson?'Manitoba':null);
  const toggle=$('map-toggle'),panel=$('map-panel');
  function openMap(open) {
    panel.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.textContent=open?'Hide the Canada map ↑':'Explore the Canada map ↓';
    if (open && selected) draw();
  }
  toggle.hidden=!first;
  toggle.onclick=()=>openMap(panel.hidden);
  const direct=location.hash==='#map-panel';
  openMap(direct || lesson || !first || !document.documentElement.classList.contains('embedded'));
  if (!first) put('replay-title','Which K-root copy answered?');
  show((lesson&&model.latest(13685)) || first || model.first,false);
  if(direct)panel.scrollIntoView({block:'start'});
  new ResizeObserver(draw).observe(board);
  document.fonts.ready.then(draw);
}
try {
  setup(...await Promise.all([load(lesson?'manitoba-example':'replay'),load('regions')]));
} catch {
  $('dial').hidden=true;
  $('dial-hint').hidden=false;
  put('dial-hint','The regional replay is unavailable. Try the full measurement explorer.');
  const link=document.createElement('a');
  link.href='./#explorer';link.target='_top';link.textContent=' Open explorer';
  $('dial-hint').append(link);
}
