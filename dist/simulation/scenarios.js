export const WORLD = Object.freeze({width:1600,height:800,corridorY:392,tableCount:26,openOfficeDesks:10});
export const LOCATIONS = Object.freeze({
  printer:{id:'printer',name:'Print room',position:{x:1320,y:224},entry:[{x:1320,y:392},{x:1320,y:224}]},
  storage:{id:'storage',name:'Storage',position:{x:1480,y:224},entry:[{x:1480,y:392},{x:1480,y:224}]},
  stationery:{id:'stationery',name:'Stationery',position:{x:1320,y:616},entry:[{x:1320,y:392},{x:1320,y:616}]},
  pantry:{id:'pantry',name:'Pantry',position:{x:1480,y:616},entry:[{x:1480,y:392},{x:1480,y:616}]},
  home: {id:'home',name:'Central corridor',position:{x:544,y:392},entry:[]},
  maya: {id:'maya',name:'Research lab',position:{x:288,y:312},entry:[{x:288,y:392},{x:288,y:312}]},
  leo: {id:'leo',name:'Meeting room',position:{x:736,y:304},entry:[{x:736,y:392},{x:736,y:304}]},
  erin: {id:'erin',name:'Reception',position:{x:176,y:560},entry:[{x:176,y:392},{x:176,y:560}]},
  alex: {id:'alex',name:'Reception',position:{x:176,y:560},entry:[{x:176,y:392},{x:176,y:560}]},
  nina: {id:'nina',name:'Research lab',position:{x:144,y:320},entry:[{x:288,y:392},{x:288,y:320},{x:144,y:320}]},
  sam: {id:'sam',name:'Research lab',position:{x:432,y:320},entry:[{x:288,y:392},{x:288,y:320},{x:432,y:320}]},
  ivy: {id:'ivy',name:'Meeting B',position:{x:1056,y:304},entry:[{x:1056,y:392},{x:1056,y:304}]},
  noah: {id:'noah',name:'Open office',position:{x:844,y:704},entry:[{x:720,y:392},{x:720,y:576},{x:844,y:576},{x:844,y:704}]},
  you: {id:'you',name:'Open office',position:{x:1088,y:704},entry:[{x:720,y:392},{x:720,y:576},{x:1088,y:576},{x:1088,y:704}]}
});
export const PICKUPS = Object.freeze({maya:'printer',nina:'stationery',sam:'storage',you:'stationery',leo:'pantry',ivy:'storage',noah:'stationery',alex:'printer',erin:'storage'});
export const PEOPLE = Object.freeze({
  maya: {id:'maya',name:'Maya',shortName:'Maya',item:'Research documents',room:'Research lab',color:'#bd774e',shirt:'#ce8863',skin:'#f0c397',hair:'#55483f'},
  you: {id:'you',name:'You',shortName:'You',item:'Pen',room:'Open office',color:'#8168a5',shirt:'#9c85be',skin:'#f1c49e',hair:'#49413e'},
  leo: {id:'leo',name:'Leo',shortName:'Leo',item:'Meeting supplies',room:'Meeting room',color:'#667e57',shirt:'#8eaa72',skin:'#c99674',hair:'#4e3b32'},
  nina: {id:'nina',name:'Hana',shortName:'Hana',item:'Lab notebooks',room:'Research lab',color:'#698c92',shirt:'#8db4b5',skin:'#a96f50',hair:'#302e32'},
  sam: {id:'sam',name:'Jisoo',shortName:'Jisoo',item:'Equipment parts',room:'Research lab',color:'#a28b50',shirt:'#d0b776',skin:'#efd0ac',hair:'#ad724c'},
  ivy: {id:'ivy',name:'Yuna',shortName:'Yuna',item:'Workshop materials',room:'Meeting B',color:'#a2677e',shirt:'#cf96ab',skin:'#cf9974',hair:'#403337'},
  noah: {id:'noah',name:'Junho',shortName:'Junho',item:'Office supplies',room:'Open office',color:'#687eaa',shirt:'#92a8cd',skin:'#81543e',hair:'#302c29'},
  erin: {id:'erin',name:'Erin',shortName:'Erin',item:'Presentation adapter',room:'Reception',color:'#a28b50',shirt:'#d0b776',skin:'#efd0ac',hair:'#55483f'},
  alex: {id:'alex',name:'Alex',shortName:'Alex',item:'Meeting printouts',room:'Reception',color:'#567d96',shirt:'#84adc2',skin:'#e3b28b',hair:'#624b3e'}
});
export const SCENARIOS = Object.freeze({
  urgency: {id:'urgency',name:'Urgency-first',shortName:'Urgency',eventAt:60,reasonCode:'URGENT_REQUEST',title:'An urgent delivery moved ahead',summary:'Alex needs printouts for a meeting starting soon. Their request goes next; the current delivery continues.',initialQueue:['maya','nina','sam','you','leo','noah','ivy'],reorderedQueue:['maya','alex','nina','sam','you','leo','noah','ivy']},
  efficiency: {id:'efficiency',name:'Efficiency-first',shortName:'Efficiency',eventAt:60,reasonCode:'ROUTE_EFFICIENCY',title:'Nearby deliveries were grouped',summary:'Leo, Yuna, and Junho are grouped before you to shorten the shared collection route. Your pen will arrive later.',initialQueue:['maya','nina','sam','you','leo','noah','ivy'],reorderedQueue:['maya','nina','sam','leo','ivy','noah','you']}
});
// Both scripts use the same policy; only incident timestamps differ.
export const SESSION_SCRIPTS=Object.freeze({A:{id:'A',incidentTimes:[60,180]},B:{id:'B',incidentTimes:[45,150]}});
export function priorityEvents(scenarioId,scriptId='A') {
  const times=SESSION_SCRIPTS[scriptId].incidentTimes;
  const base=SCENARIOS[scenarioId];
  return times.map((at,index)=>({at,...(index===0?{
    ...base,reorderedQueue:scenarioId==='efficiency'?['maya','nina','sam','ivy','you','leo','noah']:base.reorderedQueue,
    summary:scenarioId==='efficiency'?'Yuna’s storage collection is grouped before your pen to shorten the shared route. Your delivery will arrive later.':base.summary
  }:{...base,
    reorderedQueue:scenarioId==='urgency'?['maya','alex','erin','nina','sam','you','leo','noah','ivy']:base.reorderedQueue,
    summary:scenarioId==='urgency'?'Erin needs an adapter for a presentation starting soon. Their request goes before yours; the current delivery continues.':base.summary
  })}));
}
export const SIMULATION_CONFIG = Object.freeze({pixelsPerSecond:36,handoffSeconds:24,collectionSeconds:8,baseClockMinutes:11*60+30,secondsPerRealSecond:0.75});
export function routeBetween(fromId,toId) {
  const from=LOCATIONS[fromId],to=LOCATIONS[toId];
  if(!from||!to)throw new Error('Unknown delivery location');
  if(fromId===toId)return [{...from.position}];
  const points=[{...from.position}];
  if(from.entry.length)points.push(...from.entry.slice(0,-1).reverse().map(p=>({...p})));
  if(!from.entry.length && from.position.y!==WORLD.corridorY)points.push({x:from.position.x,y:WORLD.corridorY});
  points.push(...to.entry.map(p=>({...p})));
  return points.filter((p,i,a)=>i===0||p.x!==a[i-1].x||p.y!==a[i-1].y);
}
export function deliveryRoute(fromId,orderId) {
  const pickup=PICKUPS[orderId];
  return [...routeBetween(fromId,pickup),...routeBetween(pickup,orderId).slice(1)];
}
export function pathLength(path) {return path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-path[i].x,p.y-path[i].y),0);}
export function routeLengthForQueue(fromId,queue) {
  return queue.reduce((sum,id,i)=>sum+pathLength(deliveryRoute(i?queue[i-1]:fromId,id)),0);
}
export function clockLabel(simulationSeconds,{ceil=false}={}) {
  const absolute=SIMULATION_CONFIG.baseClockMinutes+simulationSeconds/60;
  const minutes=ceil?Math.ceil(absolute-1e-8):Math.floor(absolute+1e-8);
  return `${String(Math.floor(minutes/60)%24).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
}
