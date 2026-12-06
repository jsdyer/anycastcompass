import {estimate,route} from './model.mjs';
const get=id=>document.getElementById(id);
const buttons=[...document.querySelectorAll('[data-mode]')];
function show(mode){
 const {host,destination}=route(mode);
 for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
 get('route').dataset.to=destination||'none';
 get('cache').textContent=destination?'Needs directions for .ca':'Already knows where to ask about .ca';
 get('address').textContent=destination?'Ask 193.0.14.129':'No root query';
 get('local').textContent=host?'K-root copy':'No local copy';
 get('near').textContent=destination==='local'?'Answers this query':host?'Idle for this query':'';
 get('far').textContent=destination==='remote'?'Answers this query':'Idle for this query';
 get('answer').textContent={
  remote:'The resolver asks 193.0.14.129. Another network’s copy replies with directions for .ca. Now try “Host a copy”.',
  local:'Same question, same 193.0.14.129. In this example routing selects the local copy. Your provider pays its running costs while RIPE manages it.',
  other:'Your provider still hosts a copy, but routing sends the query for 193.0.14.129 elsewhere. A nearby copy does not guarantee a local reply.',
  cached:'Both copies sit this one out. The resolver already has valid directions for .ca and can continue without asking a root server.'
 }[mode];
}
for(const b of buttons)b.onclick=()=>show(b.dataset.mode);
const money=cents=>(cents/100).toLocaleString('en-CA',{style:'currency',currency:'CAD'});
const prompt=get('cost').textContent;
function update(){
 const result=estimate(get('once').value,get('monthly').value);
 get('cost').textContent=result?'First year '+money(result.first)+' CAD · Each later year '+money(result.ongoing)+' CAD if monthly costs stay fixed and equipment lasts.':
  [get('once'),get('monthly')].some(el=>!el.validity.valid)?'Use amounts from $0 to $100 million with up to two decimal places.':prompt;
}
get('once').oninput=get('monthly').oninput=update;
show('remote');update();
get('demo').hidden=get('calculator').hidden=false;
