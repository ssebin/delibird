import {LOCATIONS, DEFAULT_STUDY_ROOM} from './floor.js';
export {WORLD, LOCATIONS, STUDY_ROOMS, DEFAULT_STUDY_ROOM} from './floor.js';
export const PICKUPS = Object.freeze({maya:'printer',nina:'stationery',sam:'storage',you:'stationery',leo:'pantry',ivy:'storage',noah:'stationery',alex:'printer',erin:'storage'});
export const PEOPLE = Object.freeze({
  maya: {id:'maya',name:'Maya',shortName:'Maya',item:'Research documents',room:'A230',color:'#bd774e',shirt:'#ce8863',skin:'#f0c397',hair:'#55483f'},
  you: {id:'you',name:'You',shortName:'You',room:'D206',color:'#8168a5',shirt:'#9c85be',skin:'#f1c49e',hair:'#49413e'},
  leo: {id:'leo',name:'Leo',shortName:'Leo',item:'Meeting supplies',room:'A266',color:'#667e57',shirt:'#8eaa72',skin:'#c99674',hair:'#4e3b32'},
  nina: {id:'nina',name:'Hana',shortName:'Hana',item:'Lab notebooks',room:'A251',color:'#698c92',shirt:'#8db4b5',skin:'#a96f50',hair:'#302e32'},
  sam: {id:'sam',name:'Jisoo',shortName:'Jisoo',item:'Equipment parts',room:'A263',color:'#a28b50',shirt:'#d0b776',skin:'#efd0ac',hair:'#ad724c'},
  ivy: {id:'ivy',name:'Claire',shortName:'Claire',item:'Workshop materials',room:'A203',color:'#a2677e',shirt:'#cf96ab',skin:'#cf9974',hair:'#403337'},
  noah: {id:'noah',name:'Junho',shortName:'Junho',item:'Office supplies',room:'D202',color:'#687eaa',shirt:'#92a8cd',skin:'#81543e',hair:'#302c29'},
  erin: {id:'erin',name:'Erin',shortName:'Erin',item:'Presentation adapter',room:'A213',color:'#a28b50',shirt:'#d0b776',skin:'#efd0ac',hair:'#55483f'},
  alex: {id:'alex',name:'Alex',shortName:'Alex',item:'Meeting printouts',room:'A215',color:'#567d96',shirt:'#84adc2',skin:'#e3b28b',hair:'#624b3e'}
});
export const SCENARIOS = Object.freeze({
  urgency: {id:'urgency',name:'Urgency-first',shortName:'Urgency',reasonCode:'URGENT_REQUEST',title:'An urgent delivery moved ahead',summary:'Alex needs printouts for a meeting starting soon. Their request goes next; the current delivery continues.',initialQueue:['maya','nina','sam','you'],reorderedQueue:['alex','maya','nina','sam','you','leo','noah','ivy']},
  efficiency: {id:'efficiency',name:'Efficiency-first',shortName:'Efficiency',reasonCode:'ROUTE_EFFICIENCY',title:'Pending deliveries were reordered',summary:'Claire just requested workshop materials. After the current delivery, Delibird can pick them up at A201 and drop them off at nearby A203 before heading to your pickup counter. That avoids a separate trip back east later.',initialQueue:['maya','nina','sam','you'],reorderedQueue:['maya','nina','sam','ivy','you','leo','noah']}
});
export const FOLLOW_UP_REQUESTS = Object.freeze([
  {orderId:'leo',at:45}, {orderId:'noah',at:75}
]);
// Both items are staged at the D202 pickup counter.
export const SESSION_SCRIPTS=Object.freeze({
  A:{
    id:'A',incidentAt:300,item:'Snack sample',requestName:'snack sample',
    urgencyTiming:{
      initialEta:840,
      initialQueue:['sam','nina','maya','you'],
      pixelsPerSecond:9.7,
      pickupSeconds:30,
      handoffSeconds:30,
      orders:{
        alex:{pickup:'pantry',destination:'leo',item:'Boxed coffee order'},
        erin:{pickup:'storage',destination:'maya',item:'Presentation adapter'}
      },
      delays:[
        {at:420,orderId:'alex',eta:1200,summary:'Alex needs a boxed coffee order in A266 for a meeting starting soon. Their request goes next after the current delivery.'},
        {at:960,orderId:'erin',eta:1500,summary:'Erin needs a presentation adapter in A230 for a workshop starting soon. Their request goes next after the current delivery.'}
      ]
    }
  },
  B:{
    id:'B',incidentAt:180,item:'Confidential risk briefing',requestName:'confidential document',
    urgentRecipient:{name:'Robin',shortName:'Robin',item:'Boxed coffee order',pickupLabel:'Pickup point · A219'},
    urgencySummary:'Robin needs a boxed coffee order before an event opens in A215. Their request goes next; the current delivery continues.'
  }
});
export function deliveryPerson(id,scriptId) {
  const person=PEOPLE[id];
  const snackOrder=SESSION_SCRIPTS[scriptId]?.urgencyTiming?.orders[id];
  if(snackOrder)return {...person,item:snackOrder.item,room:LOCATIONS[snackOrder.destination].name.split(' · ')[0]};
  const urgentRecipient=id==='alex'&&SESSION_SCRIPTS[scriptId]?.urgentRecipient;
  return urgentRecipient?{...person,...urgentRecipient}:person;
}
export function priorityEvents(scenarioId,scriptId='A') {
  const scenario=SCENARIOS[scenarioId];
  const script=SESSION_SCRIPTS[scriptId];
  const summary=scenarioId==='urgency'?script.urgencySummary??scenario.summary:scenario.summary;
  if(scenarioId==='urgency'&&script.urgencyTiming){
    return script.urgencyTiming.delays.map(delay=>({...scenario,summary,...delay}));
  }
  return [{...scenario,at:script.incidentAt,summary}];
}
export const SIMULATION_CONFIG = Object.freeze({pixelsPerSecond:20,handoffSeconds:24,collectionSeconds:8,baseClockMinutes:11*60+30,secondsPerRealSecond:0.75});
export function routeBetween(fromId,toId,studyRoom=DEFAULT_STUDY_ROOM) {
  const from=LOCATIONS[fromId==='you'?studyRoom:fromId];
  const to=LOCATIONS[toId==='you'?studyRoom:toId];
  if(!from||!to)throw new Error('Unknown delivery location');
  const points=[];
  for(const point of [...from.entry].reverse().concat(to.entry)){
    if(points.length&&points.at(-1).x===point.x&&points.at(-1).y===point.y)continue;
    while(points.length>=2){
      const [a,b]=points.slice(-2);
      if(!((a.x===b.x&&b.x===point.x)||(a.y===b.y&&b.y===point.y)))break;
      points.pop();
      if(a.x===point.x&&a.y===point.y)break;
    }
    if(!points.length||points.at(-1).x!==point.x||points.at(-1).y!==point.y)points.push({...point});
  }
  return points;
}
export function deliveryPickup(id,scriptId) {
  return SESSION_SCRIPTS[scriptId]?.urgencyTiming?.orders[id]?.pickup??PICKUPS[id];
}
export function deliveryDestination(id,scriptId) {
  return SESSION_SCRIPTS[scriptId]?.urgencyTiming?.orders[id]?.destination??id;
}
export function deliveryRoute(fromId,orderId,studyRoom,scriptId) {
  const pickup=deliveryPickup(orderId,scriptId);
  const from=deliveryDestination(fromId,scriptId);
  const destination=deliveryDestination(orderId,scriptId);
  return [...routeBetween(from,pickup,studyRoom),...routeBetween(pickup,destination,studyRoom).slice(1)];
}
export function pathLength(path) {return path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-path[i].x,p.y-path[i].y),0);}
export function routeLengthForQueue(fromId,queue,studyRoom,scriptId) {
  return queue.reduce((sum,id,i)=>sum+pathLength(deliveryRoute(i?queue[i-1]:fromId,id,studyRoom,scriptId)),0);
}
const studyClock = new Intl.DateTimeFormat('en-GB', {
  timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
});
export function clockMinutes(simulationSeconds,{ceil=false,startedAtMs=null}={}) {
  const startMinutes=startedAtMs===null?SIMULATION_CONFIG.baseClockMinutes:startedAtMs/60000;
  const absolute=startMinutes+simulationSeconds/60;
  return ceil?Math.ceil(absolute-1e-8):Math.floor(absolute+1e-8);
}
export function clockLabel(simulationSeconds,options={}) {
  const minutes=clockMinutes(simulationSeconds,options);
  if(options.startedAtMs!=null)return studyClock.format(minutes*60000);
  return `${String(Math.floor(minutes/60)%24).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
}
