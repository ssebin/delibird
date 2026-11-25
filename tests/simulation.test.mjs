import test from 'node:test';
import assert from 'node:assert/strict';
import {DeliverySimulation} from '../dist/simulation/engine.js';
import {HALLS,ROOMS,STUDY_ROOMS} from '../dist/simulation/floor.js';
import {LOCATIONS,routeBetween,pathLength,deliveryRoute,deliveryDestination,deliveryPickup} from '../dist/simulation/scenarios.js';
test('urgent request keeps the active delivery and pushes the user back twice on the snack schedule',()=>{
  for(const studyRoom of STUDY_ROOMS){
    const trial=new DeliverySimulation({studyRoom});
    const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7);
    near(trial.getSnapshot().forecast.you,840);
    for(const [at,active,urgent,eta] of [
      [420,'nina','alex',1200],
      [960,'maya','erin',1500]
    ]){
      const before=trial.advance(at-trial.state.time-1);
      assert.equal(before.activeOrderId,active);
      const changed=trial.advance(1);
      assert.equal(changed.activeOrderId,active);
      assert.deepEqual(changed.queue,[active,urgent,...before.queue.slice(1)]);
      near(changed.change.at,at);
      near(changed.change.previousEta,before.forecast.you);
      near(changed.forecast.you,eta);
    }
    assert.equal(trial.advance(1499-trial.state.time).awaitingConfirmation,false);
    assert.equal(trial.advance(1).awaitingConfirmation,true);
    const motion=new DeliverySimulation({studyRoom});
    for(const at of [20,470,1100]){
      const before=motion.advance(at-motion.state.time).robot;
      const after=motion.advance(1).robot;
      assert.equal(before.mode,'moving');
      assert.equal(after.mode,'moving');
      near(Math.hypot(after.x-before.x,after.y-before.y),9.7);
    }
    const events=trial.drainEvents();
    for(const id of ['alex','erin']){
      const start=events.find(event=>event.type==='delivery_started'&&event.orderId===id);
      assert.equal(start.pickupId,deliveryPickup(id,'A'));
      assert.deepEqual(start.route.at(-1),LOCATIONS[deliveryDestination(id,'A')].position);
    }
    assert.equal(events.filter(event=>event.type==='queue_reordered').length,2);
    near(events.find(event=>event.type==='delivery_arrived'&&event.orderId==='you').simulationSeconds,1500);
  }
});
test('efficiency scenario reduces total travel and records the individual wait cost',()=>{
  const sim=new DeliverySimulation({scenarioId:'efficiency'});sim.advance(301);
  const s=sim.getSnapshot();assert.deepEqual(s.queue,['sam','ivy','you','leo','noah']);
  assert.ok(s.change.travelSavedPixels>0);assert.ok(s.change.additionalSeconds>0);
});
test('different frame sizes produce the same state and event sequence',()=>{
  const a=new DeliverySimulation(),b=new DeliverySimulation();a.advance(1501);
  for(let i=0;i<15010;i++)b.advance(.1);
  const x=a.getSnapshot(),y=b.getSnapshot();
  assert.deepEqual(x.queue,y.queue);assert.deepEqual(x.completed,y.completed);
  assert.ok(Math.abs(x.robot.x-y.robot.x)<1e-5);assert.ok(Math.abs(x.robot.y-y.robot.y)<1e-5);
  assert.deepEqual(a.drainEvents().map(e=>e.type),b.drainEvents().map(e=>e.type));
});
test('both scenarios complete every request exactly once',()=>{
  for(const scenarioId of ['urgency','efficiency']){
    const sim=new DeliverySimulation({scenarioId});
    assert.equal(sim.confirmHandoff(),false);
    const arrival=sim.advance(1600);
    assert.equal(arrival.awaitingConfirmation,true);
    assert.equal(arrival.activeOrderId,'you');
    assert.ok(!arrival.completed.includes('you'));
    assert.deepEqual(sim.advance(120).robot,arrival.robot);
    assert.equal(sim.confirmHandoff(),true);
    assert.equal(sim.confirmHandoff(),true);
    const s=sim.advance(10000);
    assert.equal(s.finished,true);assert.equal(s.queue.length,0);
    assert.equal(new Set(s.completed).size,s.completed.length);assert.ok(s.completed.includes('you'));
    assert.equal(sim.drainEvents().filter(e=>e.type==='handoff_confirmed').length,1);
  }
});
test('every planned route uses only orthogonal segments and reaches the correct desk',()=>{
  for(const scriptId of ['A','B'])for(const from of Object.keys(LOCATIONS))for(const to of Object.keys(LOCATIONS).filter(id=>id!=='home')){
    const path=routeBetween(from,to);assert.deepEqual(path.at(-1),LOCATIONS[to].position);
    for(let i=1;i<path.length;i++)assert.ok(path[i].x===path[i-1].x||path[i].y===path[i-1].y,`${from} to ${to} crosses a wall diagonally`);
    assert.ok(pathLength(path)>=0);
  }
});
test('invalid clocks and unknown scenarios are rejected',()=>{
  assert.throws(()=>new DeliverySimulation({scenarioId:'missing'}));
  const sim=new DeliverySimulation();for(const t of [-1,NaN,Infinity])assert.throws(()=>sim.advance(t));
});

test('scripted changes preserve the current delivery and collect each request before arrival',()=>{
  for(const studyRoom of STUDY_ROOMS)for(const scenarioId of ['urgency','efficiency'])for(const scriptId of ['A','B']){
    const sim=new DeliverySimulation({scenarioId,scriptId,studyRoom});
    const initial=sim.getSnapshot();
    const initialPosition=initial.robot;
    const snackUrgency=scriptId==='A'&&scenarioId==='urgency';
    const firstPickup=snackUrgency?246/9.7:40;
    assert.deepEqual(initial.queue,snackUrgency?['sam','nina','maya','you']:['maya','nina','sam','you']);
    const lateOpen=sim.advance(firstPickup-1);
    assert.equal(lateOpen.robot.mode,'moving');
    assert.equal(lateOpen.activeOrderId,initial.queue[0]);
    assert.notDeepEqual(lateOpen.robot,initialPosition);
    assert.equal(sim.advance(1).robot.mode,'collecting');
    for(const [time,behind] of [[45,['leo']],[75,['leo','noah']]]){
      const snapshot=sim.advance(time-sim.state.time);
      assert.deepEqual(snapshot.queue.slice(snapshot.queue.indexOf('you')+1),behind);
      assert.ok(Math.abs(snapshot.forecast.you-initial.forecast.you)<1e-7);
    }
    const at=snackUrgency?420:scriptId==='A'?300:180;
    sim.advance(at-sim.state.time-.01);const active=sim.state.activeOrderId;
    assert.equal(sim.state.change,null);
    assert.equal(sim.state.queue.includes('ivy'),scenarioId==='urgency');
    sim.advance(at-sim.state.time);
    assert.equal(sim.state.activeOrderId,active);
    assert.ok(sim.state.queue.includes('ivy'));
    assert.ok(sim.state.change.newEta>sim.state.change.previousEta);
    if(scenarioId==='efficiency'){
      assert.equal(sim.state.change.travelSavedPixels,247);
      assert.deepEqual(sim.state.change.afterQueue.filter(id=>id!=='ivy'),
        sim.state.change.beforeQueue.filter(id=>id!=='ivy'));
      assert.ok(sim.state.queue.indexOf('ivy')<sim.state.queue.indexOf('you'));
    }else assert.ok(sim.state.queue.indexOf('ivy')>sim.state.queue.indexOf('you'));
    if(scenarioId==='urgency')assert.match(sim.state.change.summary,scriptId==='A'?/meeting starting soon/:/Robin needs a boxed coffee order/);
    assert.ok(Math.abs(sim.state.change.at-at)<1e-7);
    assert.equal(sim.getSnapshot().incidentCount,1);if(!snackUrgency)assert.equal(sim.applyPriorityEvent(),false);
    sim.advance(1501);assert.ok(sim.confirmHandoff());
    sim.advance(1200);assert.ok(sim.state.finished);
    const events=sim.drainEvents();assert.equal(events.filter(e=>e.type==='queue_reordered').length,snackUrgency?2:1);
    for(const id of sim.state.completed){
      const pickup=events.findIndex(e=>e.type==='item_collected'&&e.orderId===id);
      const arrival=events.findIndex(e=>e.type==='delivery_arrived'&&e.orderId===id);
      assert.ok(pickup>=0&&pickup<arrival,`${id} collected before arrival`);
      if(id!=='you'){
        const completed=events.find(e=>e.type==='delivery_completed'&&e.orderId===id);
        assert.ok(Math.abs(completed.simulationSeconds-events[arrival].simulationSeconds-(snackUrgency?30:24))<=3);
      }
      const collection=events.find(e=>e.type==='collection_started'&&e.orderId===id);
      assert.ok(Math.abs(events[pickup].simulationSeconds-collection.simulationSeconds-(snackUrgency?30:8))<1e-7);
    }
  }
});
test('delivery routes stay in the second-floor corridors and reach both study doors',()=>{
  const contains=(x,y,[left,top,width,height])=>x>=left&&x<=left+width&&y>=top&&y<=top+height;
  const interiors=ROOMS.map(([,x,y,w,h])=>[x+1,y+1,w-2,h-2]);
  for(const studyRoom of STUDY_ROOMS){
    assert.deepEqual(deliveryRoute('home','you',studyRoom).at(-1),LOCATIONS[studyRoom].position);
    for(const scriptId of ['A','B'])for(const from of Object.keys(LOCATIONS))for(const to of ['maya','nina','sam','you','leo','ivy','noah','alex','erin']){
      const path=deliveryRoute(from,to,studyRoom,scriptId);
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],steps=Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y),1);
        for(let step=0;step<=steps;step++){
          const x=a.x+(b.x-a.x)*step/steps,y=a.y+(b.y-a.y)*step/steps;
          assert.ok(HALLS.some(hall=>contains(x,y,hall)),`${from} to ${to}: ${x},${y} leaves the corridor`);
          assert.ok(!interiors.some(room=>contains(x,y,room)),`${from} to ${to}: ${x},${y} enters a room`);
        }
      }
    }
  }
});
