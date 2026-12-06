import {regionalResults} from './replay-model.mjs';

const $=id=>document.getElementById(id);
const make=(tag,text,cls)=>{
  const el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  if(cls)el.className=cls;
  return el;
};
const colours=['#72e7ce','#ffbf79','#bcb1ff','#86c9ff','#ff9db0','#dfdf75','#99db92','#eda2ed'];
const duration=ms=>Number.isFinite(ms)?Number(ms.toFixed(2))+' ms':null;

export function regional(data,select) {
  let region,controls=[],expanded=false,display;
  const link=make('a',undefined,'selected-reading');
  link.href='#single-test';
  const city=code=>code?data.cities[code].split(',')[0]:'No identified city';
  function build(probe) {
    region=probe.region;
    const {devices,codes,changing,incomplete}=regionalResults(data.probes,region);
    const colour=code=>code?colours[codes.indexOf(code)%colours.length]:'#8996a7';
    const n=devices.length;
    const total=devices.reduce((sum,d)=>sum+d.probe.samples.length,0);
    $('region-title').textContent=region+' · '+n+' test device'+(n===1?'':'s')+' · '+total+' test'+(total===1?'':'s');
    let lesson;
    if(!codes.length) lesson='None of these tests identified a city.';
    else if(n===1) lesson='Only one device was sampled here. We can check its replies over time, but we cannot compare networks here.';
    else if(codes.length===1) lesson='Every identifiable reply here named '+city(codes[0])+'. Different devices can reach the same copy.';
    else if(!changing&&!incomplete) {
      const stable=devices.every(d=>d.probe.samples.length>1);
      lesson=(stable?'Each device got the same city every time. ':'')+
        'Yet different devices reached different cities. Knowing the region alone cannot tell you which copy will answer.';
    }
    else lesson='The same address produced '+codes.length+' different city codes here. Compare the rows to see which devices got each answer.';
    if(changing)lesson+=' '+changing+' device'+(changing===1?' saw':'s saw')+' more than one city during the hour.';
    if(incomplete&&codes.length)lesson+=' Grey marks tests without an identifiable city.';
    $('region-lesson').textContent=lesson;
    controls=[];
    const list=$('region-results');
    list.replaceChildren();
    // Put a contrasting device beside the initial selection when possible.
    const first=devices.find(d=>d.probe.id===probe.id);
    const other=devices.find(d=>d!==first&&d.groups.some(g=>g.code&&!first.groups.some(f=>f.code===g.code)));
    const ordered=[first,...(other?[other]:[]),...devices.filter(d=>d!==first&&d!==other)];
    for(const d of ordered){
      const p=d.probe,card=make('div',undefined,'device-history');
      const head=make('div',undefined,'history-head');
      head.append(make('strong','Device '+p.id),make('span',p.asn?'Network AS'+p.asn:'Network unknown'));
      const strip=make('div',undefined,'test-strip');
      strip.setAttribute('aria-hidden','true');
      for(const s of p.samples){
        const mark=make('i');
        mark.style.backgroundColor=colour(s.code);
        mark.title=s.time.slice(11,19)+' UTC · '+city(s.code);
        strip.append(mark);
      }
      card.append(head,strip);
      for(const g of d.groups){
        const b=make('button',undefined,'history-choice');
        b.type='button';
        b.style.setProperty('--city-colour',colour(g.code));
        b.append(make('strong',city(g.code)),make('span',g.count+' of '+p.samples.length));
        b.setAttribute('aria-label','Replay device '+p.id+' · '+b.firstChild.textContent+' · '+b.lastChild.textContent+' tests');
        b.onclick=()=>select(g.row);
        card.append(b);
        controls.push({b,card,id:p.id,code:g.code,count:g.count});
      }
      list.append(card);
    }
    expanded=false;
    $('all-devices').hidden=n<=2;
    $('all-devices').onclick=()=>{expanded=!expanded;display()};
    display=()=>{
      [...list.children].forEach((card,i)=>{card.hidden=!expanded&&i>=2&&!card.querySelector('[aria-pressed=true]')});
      $('all-devices').textContent=expanded?'Show fewer devices':'Show all '+n+' devices';
      $('all-devices').setAttribute('aria-expanded',String(expanded));
    };
  }
  return ({probe,sample,index})=>{
    if(region!==probe.region)build(probe);
    $('region-results').querySelector('.chosen')?.classList.remove('chosen');
    for(const c of controls){
      const selected=c.id===probe.id&&c.code===(sample.code||null);
      c.b.setAttribute('aria-pressed',String(selected));
      if(selected){
        if(c.card.hidden)$('all-devices').click();
        $('map-result').textContent=probe.region+' · Device '+probe.id+' · '+city(sample.code)+' in '+c.count+' of '+probe.samples.length+' tests.';
        c.card.querySelector('.test-strip').children[index].classList.add('chosen');
        link.textContent=sample.time.slice(11,19)+' UTC · '+(duration(sample.ms)||'Time unavailable')+' · Read this test ↓';
        c.b.after(link);
      }
    }
    display();
    const name=city(sample.code),time=duration(sample.ms);
    $('one-question').textContent='Device '+probe.id+' (estimated location, '+probe.region+') asked 193.0.14.129, “Which server are you?”';
    $('one-answer').textContent=sample.code
      ? 'The server called itself '+sample.name+'. That’s where we found “'+sample.code+'”, the code for '+name+'.'
      : sample.name?'The reply did not identify a single known city.':'There was no recorded server name for this test.';
    $('one-time').textContent=time?'The device waited '+time+' from sending the question until the reply came back.':'This test has no recorded round-trip time.';
  };
}
