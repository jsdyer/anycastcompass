// Replay two independent measurements on one illustrative timeline.
// Moving the envelope is decorative. The caption and both lanes retain the result.
import {comparison} from './replay-model.mjs';

const $=id=>document.getElementById(id);
const times=[0,1,5,9];
const stepAt=t=>t>=9?3:t>=5?2:t>=1?1:0;

export function recordLink(sample,captured) {
  const url=new URL('./',location.href);
  url.searchParams.set('record',sample.id);
  url.searchParams.set('capture',captured);
  url.hash='explorer';
  return url;
}

export function duet(data,onRegion,preferredRegion) {
  const initial=comparison(data.probes);
  if (!initial) return null;
  const groups=new Map();
  for (const probe of data.probes) {
    if (!groups.has(probe.region)) groups.set(probe.region,[]);
    groups.get(probe.region).push(probe);
  }
  const pairs=new Map();
  for (const region of [...groups.keys()].sort((a,b)=>a.localeCompare(b,'en'))) {
    const pair=comparison(groups.get(region));
    if (!pair) continue;
    pairs.set(region,pair);
    $('compare-region').add(new Option(region,region));
  }
  $('compare-region-label').hidden=pairs.size<2;
  const steps=[...document.querySelectorAll('.duet-steps button')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const play=$('play-both'),next=$('next-step');
  let lanes=[],elapsed=0,stage=-1,frame=null,last=0;
  const city=row=>data.cities[row.sample.code].split(',')[0];
  const duration=row=>Number.isFinite(row.sample.ms)?Number(row.sample.ms.toFixed(2))+' ms':'Time unavailable';

  function paint() {
    const index=stepAt(elapsed);
    const running=frame!==null;
    if (stage!==index) {
      stage=index;
      next.textContent=index===3?'Start over':'Next step →';
      const [a,b]=lanes.map(l=>city(l.row));
      const captions=[
        ['Will they reach the same copy?', 'Press Play to follow both messages, or use Next step to move at your own pace. The AS numbers identify the two networks.'],
        ['Both questions go out', 'Networks connect to different neighbours and prefer different routes. A question can reach a more distant copy even when there’s one closer on the map.'],
        ['Two copies send their names back', 'The replies include city codes. '+lanes[0].row.sample.code+' means '+a+' and '+lanes[1].row.sample.code+' means '+b+'.'],
        ['A heard from '+a+'. B heard from '+b+'.', 'Neither device chose a city. Different network routes can lead to different copies of K-root at the same address. Each time shows how long the device waited for its reply, in milliseconds.']
      ];
      $('stage-title').textContent=captions[index][0];
      $('stage-text').textContent=captions[index][1];
      $('example-pair').dataset.step=index;
      steps.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
      for (const {row,node} of lanes) {
        node.querySelector('.copy').textContent=index>=2?city(row):'Which copy?';
        node.querySelector('.timing').textContent=index===3?duration(row):'K-root';
        node.querySelector('.message').textContent=['Ready','Question →','← '+row.sample.code,'Reply received'][index];
      }
    }
    // A paused manual step displays its envelope mid-flight. Reduced motion
    // uses the same fixed position and preserves every caption and result.
    const progress=reduced.matches ? .5 : Math.min(1,(elapsed-times[index])/3.4);
    const x=index===1?progress:index===2?1-progress:0;
    $('example-pair').style.setProperty('--distance',(100*x)+'%');
    const label=running?'Ⅱ Pause':index===3?'↻ Replay both':elapsed?'▶ Continue':'▶ Play both tests';
    if (play.textContent!==label) play.textContent=label;
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame=null;
  }
  function tick(now) {
    elapsed=Math.min(9,elapsed+Math.max(0,Math.min(.1,(now-last)/1000)));
    last=now;
    frame=elapsed<9?requestAnimationFrame(tick):null;
    paint();
  }
  function seek(index) {
    pause();
    elapsed=times[index]+(index===1||index===2?1.7:0);
    paint();
  }
  play.onclick=()=>{
    if (frame!==null) pause();
    else {
      if (!elapsed || stage===3) elapsed=times[1];
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
    paint();
  };
  steps.forEach((button,i)=>button.onclick=()=>seek(i));
  next.onclick=()=>seek((stage+1)%4);
  function select(region) {
    pause();
    stage=-1;
    $('compare-region').value=region;
    $('example-story').textContent='Two devices in '+region+' use different networks. Both ask 193.0.14.129 the same question, “Which server are you?”';
    $('example-pair').replaceChildren();
    $('pair-evidence').open=false;
    $('pair-records').replaceChildren();
    lanes=pairs.get(region).map((row,i)=>{
      const letter=i?'B':'A';
      const node=$('lane-template').content.firstElementChild.cloneNode(true);
      node.querySelector('.device').textContent='Device '+letter;
      node.querySelector('.network').textContent='AS'+row.probe.asn;
      $('example-pair').append(node);
      const record=document.createElement('p'),link=document.createElement('a');
      link.href=recordLink(row.sample,data.captured);
      link.target='_top';
      link.textContent='Inspect test '+letter;
      record.append(link,' · Probe '+row.probe.id+' · '+row.sample.time.slice(11,19)+' UTC · '+row.sample.name+' · '+duration(row));
      $('pair-records').append(record);
      return {row,node};
    });
    seek(0);
  }
  $('compare-region').onchange=event=>{
    select(event.target.value);
    onRegion(lanes[0].row);
  };
  $('example').hidden=false;
  select(pairs.has(preferredRegion)?preferredRegion:initial[0].probe.region);
  return lanes[0].row;
}
