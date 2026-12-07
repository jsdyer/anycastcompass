export function median(values){
 const x=[...values].sort((a,b)=>a-b),n=x.length;
 return n?(x[Math.floor(n/2)]+x[Math.floor((n-1)/2)])/2:null;
}
export function pairs(rows,city,day,a,b){
 const sample=rows.filter(([c,,d,m])=>c===city&&(day==='all'||d===Number(day))&&(m[a]||m[b]));
 const matched=sample.filter(([,,,m])=>m[a]&&m[b]);
 const both=matched.filter(([,,,m])=>m[a][1]&&m[b][1]);
 const good=both.filter(([,,,m])=>m[a][1][2]&&m[b][1][2]);
 const stats=[a,b].map(id=>{
  const values=matched.map(([,,,m])=>m[id][1]);
  return {answers:values.filter(v=>v?.[2]).length,refused:values.filter(v=>v?.[1]===5).length,
    other:values.filter(v=>v&&!v[2]&&v[1]!==5).length,missing:values.filter(v=>!v).length,
    replyTime:median(both.map(([,,,m])=>m[id][1][0])),answerTime:median(good.map(([,,,m])=>m[id][1][0]))};
 });
 return {n:matched.length,probes:new Set(matched.map(row=>row[1])).size,excluded:sample.length-matched.length,
   gap:median(matched.map(([,,,m])=>Math.abs(m[a][0]-m[b][0]))),both:both.length,good:good.length,stats};
}
