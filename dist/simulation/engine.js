import {LOCATIONS,SCENARIOS,SIMULATION_CONFIG,pathLength,routeLengthForQueue,deliveryRoute,PICKUPS,priorityEvents,SESSION_SCRIPTS,DEFAULT_STUDY_ROOM,STUDY_ROOMS} from './scenarios.js';
const EPS=1e-7;
const clone=value=>JSON.parse(JSON.stringify(value));

/** Pure simulation. UI, PixiJS, wall-clock time, and Slack never decide service order. */
export class DeliverySimulation {
  constructor({scenarioId='urgency',sessionId='local-demo',scriptId='A',studyRoom=DEFAULT_STUDY_ROOM}={}) {
    if(!SCENARIOS[scenarioId])throw new Error('Unknown scenario');
    if(!SESSION_SCRIPTS[scriptId])throw new Error('Unknown session script');
    if(!STUDY_ROOMS.includes(studyRoom))throw new Error('Unknown study room');
    this.studyRoom=studyRoom;
    this.scenario=SCENARIOS[scenarioId];this.priorityEvents=priorityEvents(scenarioId,scriptId);this.eventIndex=0;
    this.state={sessionId,scenarioId,scriptId,studyRoom,time:0,revision:0,queue:[...this.scenario.initialQueue],completed:[],activeOrderId:null,robot:{...LOCATIONS.home.position,heading:'down',mode:'moving'},path:[],pathIndex:1,handoffRemaining:0,awaitingConfirmation:false,change:null,eventApplied:false,finished:false};
    this.events=[];this.lastLocation='home';
    this.emit('session_started',{scenarioId,scriptId});
    this.beginNext();
  }
  emit(type,payload={}) {
    const s=this.state;
    s.revision++;
    this.events.push({eventId:`${s.sessionId}:${s.revision}`,sessionId:s.sessionId,revision:s.revision,type,simulationSeconds:s.time,...clone(payload)});
  }
  beginNext() {
    const s=this.state;
    if(!s.queue.length){s.finished=true;s.activeOrderId=null;s.robot.mode='idle';s.path=[];this.emit('session_completed');return;}
    s.itemCollected=false;s.activeOrderId=s.queue[0];s.path=deliveryRoute(this.lastLocation,s.activeOrderId,this.studyRoom);s.pathIndex=1;s.robot.mode='moving';
    this.emit('delivery_started',{orderId:s.activeOrderId,pickupId:PICKUPS[s.activeOrderId],route:s.path});
  }
  completeDelivery() {
    const s=this.state,orderId=s.activeOrderId;
    s.awaitingConfirmation=false;
    s.completed.push(orderId);
    s.queue=s.queue.filter(id=>id!==orderId);
    this.lastLocation=orderId;
    this.emit('delivery_completed',{orderId});
    this.beginNext();
  }
  confirmHandoff() {
    const s=this.state;
    if(s.completed.includes('you'))return true;
    if(!s.awaitingConfirmation)return false;
    this.emit('handoff_confirmed',{orderId:'you'});
    this.completeDelivery();
    return true;
  }
  remainingPath() {
    const s=this.state;
    return ['moving','collecting'].includes(s.robot.mode)?[{x:s.robot.x,y:s.robot.y},...s.path.slice(s.pathIndex)]:[];
  }
  forecast() {
    const s=this.state,result={};
    let time=s.time,from=s.activeOrderId;
    if(!from)return result;
    if(['moving','collecting'].includes(s.robot.mode))time+=pathLength(this.remainingPath())/SIMULATION_CONFIG.pixelsPerSecond;
    if(!s.itemCollected)time+=s.robot.mode==='collecting'?s.collectionRemaining:SIMULATION_CONFIG.collectionSeconds;
    result[from]=time;
    if(s.awaitingConfirmation)return result;
    time+=s.robot.mode==='handoff'?s.handoffRemaining:SIMULATION_CONFIG.handoffSeconds;
    for(const id of s.queue.slice(1)){
      time+=pathLength(deliveryRoute(from,id,this.studyRoom))/SIMULATION_CONFIG.pixelsPerSecond+SIMULATION_CONFIG.collectionSeconds;
      result[id]=time;time+=SIMULATION_CONFIG.handoffSeconds;from=id;
    }
    return result;
  }
  applyPriorityEvent() {
    const s=this.state;
    if(this.eventIndex>=this.priorityEvents.length||s.finished||s.completed.includes('you')||s.activeOrderId==='you')return false;
    const incident=this.priorityEvents[this.eventIndex];
    const beforeQueue=[...s.queue],previousEta=this.forecast().you;
    const desired=incident.reorderedQueue.filter(id=>!s.completed.includes(id));
    s.queue=[s.activeOrderId,...desired.filter(id=>id!==s.activeOrderId)];
    const newEta=this.forecast().you;
    const beforeDistance=routeLengthForQueue(s.activeOrderId,beforeQueue.slice(1),this.studyRoom);
    const afterDistance=routeLengthForQueue(s.activeOrderId,s.queue.slice(1),this.studyRoom);
    this.eventIndex++;s.eventApplied=this.eventIndex>=this.priorityEvents.length;
    s.change={at:s.time,orderId:'you',previousPosition:beforeQueue.indexOf('you')+1,newPosition:s.queue.indexOf('you')+1,previousEta,newEta,additionalSeconds:Math.max(0,newEta-previousEta),reasonCode:incident.reasonCode,title:incident.title,summary:incident.summary,beforeQueue,afterQueue:[...s.queue],travelSavedPixels:Math.max(0,beforeDistance-afterDistance)};
    this.emit('queue_reordered',{...s.change,queue:[...s.queue]});
    return true;
  }
  advance(seconds) {
    if(!Number.isFinite(seconds)||seconds<0)throw new Error('Simulation time must be a finite nonnegative number');
    let remaining=seconds,guard=0;
    const s=this.state;
    while(remaining>EPS&&!s.finished){
      if(++guard>100000)throw new Error('Simulation boundary loop');
      const next=this.priorityEvents[this.eventIndex];
      if(next&&s.time>=next.at-EPS){
        if(!this.applyPriorityEvent()){this.eventIndex++;s.eventApplied=this.eventIndex>=this.priorityEvents.length;}
        continue;
      }
      const untilEvent=next?Math.max(0,next.at-s.time):Infinity;
      if(s.robot.mode==='collecting'){
        const step=Math.min(remaining,s.collectionRemaining,untilEvent);
        s.time+=step;s.collectionRemaining-=step;remaining-=step;
        if(s.collectionRemaining<=EPS){s.itemCollected=true;s.robot.mode='moving';this.emit('item_collected',{orderId:s.activeOrderId,pickupId:PICKUPS[s.activeOrderId]});}
        continue;
      }
      if(s.robot.mode==='handoff'){
        if(s.awaitingConfirmation){
          const step=Math.min(remaining,untilEvent);
          s.time+=step;remaining-=step;
          continue;
        }
        const step=Math.min(remaining,s.handoffRemaining,untilEvent);
        s.time+=step;s.handoffRemaining-=step;remaining-=step;
        if(s.handoffRemaining<=EPS)this.completeDelivery();
        continue;
      }
      const target=s.path[s.pathIndex];
      if(!target){
        s.robot.mode='handoff';
        s.awaitingConfirmation=s.activeOrderId==='you';
        s.handoffRemaining=s.awaitingConfirmation?0:SIMULATION_CONFIG.handoffSeconds;
        this.emit('delivery_arrived',{orderId:s.activeOrderId});continue;
      }
      const dx=target.x-s.robot.x,dy=target.y-s.robot.y,distance=Math.hypot(dx,dy);
      if(distance<=EPS){s.robot.x=target.x;s.robot.y=target.y;s.pathIndex++;continue;}
      s.robot.heading=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
      const step=Math.min(remaining,distance/SIMULATION_CONFIG.pixelsPerSecond,untilEvent);
      const fraction=step*SIMULATION_CONFIG.pixelsPerSecond/distance;
      s.robot.x+=dx*fraction;s.robot.y+=dy*fraction;s.time+=step;remaining-=step;
      if(distance-step*SIMULATION_CONFIG.pixelsPerSecond<=EPS){s.robot.x=target.x;s.robot.y=target.y;s.pathIndex++;
        const pickup=LOCATIONS[PICKUPS[s.activeOrderId]];
        if(!s.itemCollected&&target.x===pickup.position.x&&target.y===pickup.position.y){s.robot.mode='collecting';s.collectionRemaining=SIMULATION_CONFIG.collectionSeconds;this.emit('collection_started',{orderId:s.activeOrderId,pickupId:pickup.id});}
      }
    }
    return this.getSnapshot();
  }
  getSnapshot() {
    return {...clone(this.state),incidentCount:this.eventIndex,nextIncidentAt:this.priorityEvents[this.eventIndex]?.at??null,forecast:this.forecast(),remainingPath:this.remainingPath(),scenario:clone(this.scenario)};
  }
  drainEvents(){const events=this.events;this.events=[];return events;}
}
