import {duet,recordLink} from './duet.mjs?v=28';
import {regional} from './regional.mjs';
import {choices,next} from './replay-model.mjs';
const params=new URLSearchParams(location.search);
const lesson=params.get('example')==='manitoba';
const requestedRegion=params.get('region')?.toUpperCase();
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
const labels = {YT:[70,113],NT:[155,146],BC:[62,254],AB:[143,300],SK:[223,335],MB:[303,269],ON:[372,354],
  QC:[422,260],NB:[480,344],NS:[565,368],PE:[573,277],NL:[502,194]};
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
  const city=code=>data.cities[code].split(',')[0];
  const report=regional(data,row=>show(row));
  function selectRegion(region,row) {
    selected=row;
    cancelAnimationFrame(frame);
    packet.setAttribute('visibility','hidden');
    put('flight','');
    for(const [name,pin] of pins) {
      pin.setAttribute('aria-pressed',String(name===region));
      areas.get(name).classList.toggle('on',name===region);
    }
    for(const [code,node] of nodes) node.setAttribute('aria-pressed',String(code===row?.sample.code));
    $('map-panel').classList.toggle('without-tests',!row);
    $('coverage-note').hidden=$('coverage-summary').hidden=Boolean(row);
    put('origin-label',row?'1 / Asked from':'Selected region');
  }
  function noTests(region) {
    selectRegion(region,null);
    wire.removeAttribute('d');
    put('map-origin',region);
    put('coverage-summary',region+' has no recorded K-root test in this hour. Select another region to try a replay.');
    put('coverage-title','Why is there a gap in '+region+'?');
    const selectedHere=data.selectedRegions?.includes(region);
    put('coverage-reason',selectedHere===undefined
      ? 'This sample has no K-root measurements assigned to this region.'
      : selectedHere
        ? 'The sample included a device here, but we have no K-root measurements from this region for the selected hour.'
        : 'None of the devices selected for this sample mapped to '+region+'.');
    $('latest-region').hidden=!lesson;
    $('latest-region').href='?region='+regions[region].short+'#map-panel';
  }
  function show(row,play=true) {
    const {probe,sample,index}=row;
    selectRegion(probe.region,row);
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
    const pin=button(r.short==='PE'?'PEI':r.short),[x,y]=labels[r.short] || [r.x,r.y];
    pin.className=available.length?'pin':'pin no-tests';
    pin.title=name;
    pin.setAttribute('aria-label',pin.textContent+' · '+name+(available.length?'':' · No tests this hour'));
    if(!available.length)$('coverage-key').hidden=false;
    pin.style.left=x/6.3+'%';
    pin.style.top=y/4.3+'%';
    pin.onclick=()=>available.length?show(next(available,selected)):noTests(name);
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
  const requested=[...pins].find(([name,pin])=>[regions[name].short,pin.textContent].includes(requestedRegion));
  openMap(direct || requested || lesson || !first || !document.documentElement.classList.contains('embedded'));
  if (!first) put('replay-title','Which K-root copy answered?');
  if(requested) {
    const region=requested[0],row=model.region(region)[0];
    if(row)show(row,false);
    else noTests(region);
  } else if(model.first)show((lesson&&model.latest(13685)) || first || model.first,false);
  else noTests(pins.keys().next().value);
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
