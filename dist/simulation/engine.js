import {LOCATIONS,SCENARIOS,FOLLOW_UP_REQUESTS,SIMULATION_CONFIG,pathLength,routeLengthForQueue,deliveryRoute,deliveryPickup,priorityEvents,SESSION_SCRIPTS,DEFAULT_STUDY_ROOM,STUDY_ROOMS} from './scenarios.js';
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
    this.urgencyTiming=scenarioId==='urgency'?SESSION_SCRIPTS[scriptId].urgencyTiming:null;
    this.state={sessionId,scenarioId,scriptId,studyRoom,time:0,revision:0,queue:[...(this.urgencyTiming?.initialQueue??this.scenario.initialQueue)],completed:[],activeOrderId:null,robot:{...LOCATIONS.home.position,heading:'down',mode:'moving'},path:[],pathIndex:1,handoffRemaining:0,awaitingConfirmation:false,change:null,eventApplied:false,finished:false};
    this.events=[];this.lastLocation='home';this.nextRequestIndex=0;
    this.followUpRequests=scenarioId==='urgency'?[...FOLLOW_UP_REQUESTS,{orderId:'ivy',at:105}]:FOLLOW_UP_REQUESTS;
    this.handoffDurations={};
    this.pixelsPerSecond=this.urgencyTiming?.pixelsPerSecond??SIMULATION_CONFIG.pixelsPerSecond;
    this.pickupSeconds=this.urgencyTiming?.pickupSeconds??SIMULATION_CONFIG.collectionSeconds;
    this.emit('session_started',{scenarioId,scriptId});
    this.beginNext();
    if(this.urgencyTiming)this.setHandoffsForEta(this.state.queue.slice(0,-1),this.urgencyTiming.initialEta);
  }
  handoffDuration(id) {
    return this.handoffDurations[id]??this.urgencyTiming?.handoffSeconds??SIMULATION_CONFIG.handoffSeconds;
  }
  setHandoffsForEta(orderIds,eta) {
    // Share small timing adjustments among coworker handoffs, capped at one minute each.
    const adjustment=(eta-this.forecast().you)/orderIds.length;
    for(const id of orderIds){
      this.handoffDurations[id]=Math.max(0,Math.min(60,this.handoffDuration(id)+adjustment));
    }
  }
  emit(type,payload={}) {
    const s=this.state;
    s.revision++;
    this.events.push({eventId:`${s.sessionId}:${s.revision}`,sessionId:s.sessionId,revision:s.revision,type,simulationSeconds:s.time,...clone(payload)});
  }
  beginNext() {
    const s=this.state;
    if(!s.queue.length){s.finished=true;s.activeOrderId=null;s.robot.mode='idle';s.path=[];this.emit('session_completed');return;}
    s.itemCollected=false;s.activeOrderId=s.queue[0];s.path=deliveryRoute(this.lastLocation,s.activeOrderId,this.studyRoom,s.scriptId);s.pathIndex=1;s.robot.mode='moving';
    this.emit('delivery_started',{orderId:s.activeOrderId,pickupId:deliveryPickup(s.activeOrderId,s.scriptId),route:s.path});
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
    if(['moving','collecting'].includes(s.robot.mode))time+=pathLength(this.remainingPath())/this.pixelsPerSecond;
    if(!s.itemCollected)time+=s.robot.mode==='collecting'?s.collectionRemaining:this.pickupSeconds;
    result[from]=time;
    if(s.awaitingConfirmation)return result;
    time+=s.robot.mode==='handoff'?s.handoffRemaining:this.handoffDuration(from);
    for(const id of s.queue.slice(1)){
      time+=pathLength(deliveryRoute(from,id,this.studyRoom,s.scriptId))/this.pixelsPerSecond+this.pickupSeconds;
      result[id]=time;time+=this.handoffDuration(id);from=id;
    }
    return result;
  }
  enqueueDueRequests() {
    while(this.followUpRequests[this.nextRequestIndex]?.at<=this.state.time+EPS){
      const {orderId}=this.followUpRequests[this.nextRequestIndex++];
      this.state.queue.push(orderId);
      this.emit('request_queued',{orderId});
    }
  }
  applyPriorityEvent() {
    const s=this.state;
    if(this.eventIndex>=this.priorityEvents.length||s.finished||s.completed.includes('you')||s.activeOrderId==='you')return false;
    const incident=this.priorityEvents[this.eventIndex];
    if(this.urgencyTiming&&s.time<incident.at-EPS)return false;
    const optimizing=incident.id==='efficiency';
    if(optimizing&&this.nextRequestIndex<this.followUpRequests.length)return false;
    // Compare the proposed route with serving the new request at the back.
    const beforeQueue=optimizing?[...s.queue,'ivy']:[...s.queue];
    const previousEta=this.forecast().you;
    const desired=incident.orderId?[incident.orderId,...beforeQueue.slice(1)]:
      incident.reorderedQueue.filter(id=>id==='alex'||beforeQueue.includes(id));
    const afterQueue=[s.activeOrderId,...desired.filter(id=>id!==s.activeOrderId)];
    const beforeDistance=routeLengthForQueue(s.activeOrderId,beforeQueue.slice(1),this.studyRoom,s.scriptId);
    const afterDistance=routeLengthForQueue(s.activeOrderId,afterQueue.slice(1),this.studyRoom,s.scriptId);
    if(optimizing&&afterDistance>=beforeDistance)return false;
    s.queue=afterQueue;
    if(incident.orderId)this.setHandoffsForEta([incident.orderId],incident.eta);
    if(optimizing)this.emit('request_queued',{orderId:'ivy'});
    const newEta=this.forecast().you;
    this.eventIndex++;s.eventApplied=this.eventIndex>=this.priorityEvents.length;
    s.change={at:s.time,orderId:'you',previousPosition:beforeQueue.indexOf('you')+1,newPosition:s.queue.indexOf('you')+1,previousEta,newEta,additionalSeconds:Math.max(0,newEta-previousEta),reasonCode:incident.reasonCode,title:incident.title,summary:incident.summary,beforeQueue,afterQueue:[...s.queue],travelSavedPixels:Math.max(0,beforeDistance-afterDistance)};
    this.emit('queue_reordered',{...s.change,queue:[...s.queue]});
    return true;
  }
  advance(seconds) {
    if(!Number.isFinite(seconds)||seconds<0)throw new Error('Simulation time must be a finite nonnegative number');
    let remaining=seconds,guard=0;
    const s=this.state;
    while(!s.finished){
      if(++guard>100000)throw new Error('Simulation boundary loop');
      this.enqueueDueRequests();
      const next=this.priorityEvents[this.eventIndex];
      if(next&&s.time>=next.at-EPS){
        if(!this.applyPriorityEvent()){this.eventIndex++;s.eventApplied=this.eventIndex>=this.priorityEvents.length;}
        continue;
      }
      if(s.robot.mode==='moving'&&!s.path[s.pathIndex]){
        s.robot.mode='handoff';
        s.awaitingConfirmation=s.activeOrderId==='you';
        s.handoffRemaining=s.awaitingConfirmation?0:this.handoffDuration(s.activeOrderId);
        this.emit('delivery_arrived',{orderId:s.activeOrderId});continue;
      }
      if(remaining<=EPS)break;
      const nextRequestAt=this.followUpRequests[this.nextRequestIndex]?.at??Infinity;
      const untilEvent=Math.max(0,Math.min(next?.at??Infinity,nextRequestAt)-s.time);
      if(s.robot.mode==='collecting'){
        const step=Math.min(remaining,s.collectionRemaining,untilEvent);
        s.time+=step;s.collectionRemaining-=step;remaining-=step;
        if(s.collectionRemaining<=EPS){s.itemCollected=true;s.robot.mode='moving';this.emit('item_collected',{orderId:s.activeOrderId,pickupId:deliveryPickup(s.activeOrderId,s.scriptId)});}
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
      const dx=target.x-s.robot.x,dy=target.y-s.robot.y,distance=Math.hypot(dx,dy);
      if(distance<=EPS){s.robot.x=target.x;s.robot.y=target.y;s.pathIndex++;continue;}
      s.robot.heading=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
      const speed=this.pixelsPerSecond;
      const step=Math.min(remaining,distance/speed,untilEvent);
      const fraction=step*speed/distance;
      s.robot.x+=dx*fraction;s.robot.y+=dy*fraction;s.time+=step;remaining-=step;
      if(distance-step*speed<=EPS){s.robot.x=target.x;s.robot.y=target.y;s.pathIndex++;
        const pickup=LOCATIONS[deliveryPickup(s.activeOrderId,s.scriptId)];
        if(!s.itemCollected&&target.x===pickup.position.x&&target.y===pickup.position.y){s.robot.mode='collecting';s.collectionRemaining=this.pickupSeconds;this.emit('collection_started',{orderId:s.activeOrderId,pickupId:pickup.id});}
      }
    }
    return this.getSnapshot();
  }
  getSnapshot() {
    return {...clone(this.state),incidentCount:this.eventIndex,canTriggerIncident:!this.urgencyTiming&&(this.scenario.id!=='efficiency'||this.nextRequestIndex===this.followUpRequests.length),nextIncidentAt:this.priorityEvents[this.eventIndex]?.at??null,forecast:this.forecast(),remainingPath:this.remainingPath(),scenario:clone(this.scenario)};
  }
  drainEvents(){const events=this.events;this.events=[];return events;}
}
