export function estimate(once,monthly){
 if(![once,monthly].every(v=>/^\d{1,9}(\.\d{1,2})?$/.test(v)&&Number(v)<=100000000))return null;
 const ongoing=Math.round(Number(monthly)*100)*12;
 return {first:Math.round(Number(once)*100)+ongoing,ongoing};
}
export function route(mode){
 if(!['remote','local','other','cached'].includes(mode))throw new RangeError('Unknown scenario');
 return {host:mode!=='remote',destination:mode==='cached'?null:mode==='local'?'local':'remote'};
}
