import {pairs,median} from './stats.mjs';
const modes={
 4:[43869257,44040749,'Google','Quad9','Same A query, recursion off. Look at refusals before comparing times.'],
 6:[156155996,156156173,'Cloudflare · id.server','Quad9 · hostname.bind','Different CHAOS TXT queries. Compare diagnostic responses only.'],
 rd:[44040749,44137248,'Quad9 · recursion off','Quad9 · recursion on','Same IPv4 address and name. The second measurement requests recursion.']
};
const $=id=>document.getElementById(id);
const el=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
const ms=n=>n===null?'No paired estimate':n.toFixed(1)+' ms';
function show(rows){
 const [a,b,left,right,note]=modes[$('family').value];
 $('scope').textContent=note;
 $('results').replaceChildren();
 for(const city of ['Halifax','Vancouver']){
  const {n,probes,gap,both,good,stats,excluded}=pairs(rows,city,$('day').value,a,b);
  const section=el('section','');
  section.append(el('h2',city),el('p',probes+' probes · '+n+' paired probe-days · '+excluded+' with only one measurement'+(n?' · median separation '+Math.round(gap/60)+' min':'')));
  if(n){
   if(!good) section.append(el('p','No pair returned answers on both sides. The reply times below include errors, so this sample cannot tell you which returned an answer faster.'));
   if($('family').value==='rd') section.append(el('p','Requesting recursion asks the resolver to look up an answer if necessary. These tests took place at different times, so cache contents and routes could also differ.'));
   const group=el('div','');group.className='grid';
   for(const [i,s] of stats.entries()){
    const card=el('article',''),meter=el('meter','');
    meter.min=0;meter.max=n;meter.value=s.answers;meter.setAttribute('aria-label','Answers for '+[left,right][i]);
    card.append(el('h3',[left,right][i]),el('strong',s.answers+' of '+n+' answered'),meter,
     el('p',s.refused+' refused · '+s.other+' other replies · '+s.missing+' without a timed reply'),
     el('p','Both replied ('+both+' pairs) · '+ms(s.replyTime)),
     el('p','Both answered ('+good+' pairs) · '+ms(s.answerTime)));
    group.append(card);
   }
   section.append(group);
   const more=el('details','');more.append(el('summary','Review individual pairs in UTC'));
   const list=el('ul','');
   for(const [c,id,day,m] of rows){
    if(c!==city||($('day').value!=='all'&&day!==+$('day').value)||!m[a]||!m[b])continue;
    const desc=([t,v])=>new Date(t*1000).toISOString().slice(5,19).replace('T',' ')+' · '+(v?ms(v[0])+' (RCODE '+v[1]+(v[2]?', answered':'')+')':'no timed reply');
    list.append(el('li','Probe '+id+' · '+left+' '+desc(m[a])+' · '+right+' '+desc(m[b])));
   }
   more.append(list);section.append(more);
  }else section.append(el('p','No matched observations for this selection.'));
  $('results').append(section);
 }
}
fetch('./observations.json').then(r=>r.json()).then(rows=>{
 for(const id of ['family','day'])$(id).addEventListener('change',()=>show(rows));
 show(rows);
}).catch(()=>{$('results').textContent='The saved comparison could not load. Try again or open the source links below.';});
