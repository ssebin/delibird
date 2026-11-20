import test from 'node:test';
import assert from 'node:assert/strict';
import {DeliverySimulation} from '../dist/simulation/engine.js';
import {LOCATIONS,routeBetween,pathLength} from '../dist/simulation/scenarios.js';
test('urgent request keeps the active delivery and pushes the user back once',()=>{
  const sim=new DeliverySimulation();sim.advance(61);
  const s=sim.getSnapshot();
  assert.deepEqual(s.queue,['maya','alex','nina','sam','you','leo','noah','ivy']);assert.equal(s.activeOrderId,'maya');
  assert.equal(s.change.previousPosition,4);assert.equal(s.change.newPosition,5);
  assert.ok(s.change.newEta>s.change.previousEta);assert.equal(s.incidentCount,1);
});
test('efficiency scenario reduces total travel and records the individual wait cost',()=>{
  const sim=new DeliverySimulation({scenarioId:'efficiency'});sim.advance(61);
  const s=sim.getSnapshot();assert.deepEqual(s.queue,['maya','nina','sam','ivy','you','leo','noah']);
  assert.ok(s.change.travelSavedPixels>0);assert.ok(s.change.additionalSeconds>0);
});
test('different frame sizes produce the same state and event sequence',()=>{
  const a=new DeliverySimulation(),b=new DeliverySimulation();a.advance(200);
  for(let i=0;i<2000;i++)b.advance(.1);
  const x=a.getSnapshot(),y=b.getSnapshot();
  assert.deepEqual(x.queue,y.queue);assert.deepEqual(x.completed,y.completed);
  assert.ok(Math.abs(x.robot.x-y.robot.x)<1e-5);assert.ok(Math.abs(x.robot.y-y.robot.y)<1e-5);
  assert.deepEqual(a.drainEvents().map(e=>e.type),b.drainEvents().map(e=>e.type));
});
test('both scenarios complete every request exactly once',()=>{
  for(const scenarioId of ['urgency','efficiency']){
    const sim=new DeliverySimulation({scenarioId});sim.advance(10000);const s=sim.getSnapshot();
    assert.equal(s.finished,true);assert.equal(s.queue.length,0);
    assert.equal(new Set(s.completed).size,s.completed.length);assert.ok(s.completed.includes('you'));
  }
});
test('every planned route uses only orthogonal segments and reaches the correct desk',()=>{
  for(const from of Object.keys(LOCATIONS))for(const to of Object.keys(LOCATIONS).filter(id=>id!=='home')){
    const path=routeBetween(from,to);assert.deepEqual(path.at(-1),LOCATIONS[to].position);
    for(let i=1;i<path.length;i++)assert.ok(path[i].x===path[i-1].x||path[i].y===path[i-1].y,`${from} to ${to} crosses a wall diagonally`);
    assert.ok(pathLength(path)>=0);
  }
});
test('invalid clocks and unknown scenarios are rejected',()=>{
  assert.throws(()=>new DeliverySimulation({scenarioId:'missing'}));
  const sim=new DeliverySimulation();for(const t of [-1,NaN,Infinity])assert.throws(()=>sim.advance(t));
});

test('each session has two genuine delays without interrupting the current delivery',()=>{
  for(const scenarioId of ['urgency','efficiency'])for(const scriptId of ['A','B']){
    const sim=new DeliverySimulation({scenarioId,scriptId});
    for(const at of (scriptId==='A'?[60,180]:[45,150])){
      sim.advance(at-sim.state.time-.01);const active=sim.state.activeOrderId;
      sim.advance(.02);assert.equal(sim.state.activeOrderId,active);
      assert.ok(sim.state.change.newEta>sim.state.change.previousEta);
      if(scenarioId==='efficiency')assert.ok(sim.state.change.travelSavedPixels>0);
    }
    assert.equal(sim.getSnapshot().incidentCount,2);assert.equal(sim.applyPriorityEvent(),false);
    sim.advance(1200);assert.ok(sim.state.finished);
    const events=sim.drainEvents();assert.equal(events.filter(e=>e.type==='queue_reordered').length,2);
    for(const id of sim.state.completed){
      const pickup=events.findIndex(e=>e.type==='item_collected'&&e.orderId===id);
      const arrival=events.findIndex(e=>e.type==='delivery_arrived'&&e.orderId===id);
      assert.ok(pickup>=0&&pickup<arrival,`${id} collected before arrival`);
    }
  }
});
test('delivery routes avoid furniture and wall interiors',async()=>{
  const {deliveryRoute}=await import('../dist/simulation/scenarios.js');
  const furniture=[];
  for(const x of [88,232,376])for(const y of [144,256])furniture.push([x,y-11,88,64]);
  for(const x of [624,744,864,984,1104])for(const y of [492,628])furniture.push([x,y-11,80,64]);
  furniture.push([648,145,168,100],[976,145,184,100],[74,450,78,45],[74,648,116,30],[214,660,52,24],[344,514,64,86],[426,626,64,86]);
  for(const x of [1272,1432])for(const y of [146,650])furniture.push([x,y,112,38]);
  const walls=[[504,72,8,280],[584,72,8,280],[880,72,8,280],[304,440,8,304],[504,440,8,304],[584,440,8,304],
    ...[[56,208],[312,200],[592,120],[760,120],[896,136],[1080,144],[1240,56],[1344,112],[1504,72]].map(([x,w])=>[x,344,w,8]),
    ...[[56,96],[200,104],[320,72],[440,72],[592,104],[744,480],[1240,56],[1344,112],[1504,72]].map(([x,w])=>[x,432,w,8])];
  for(const from of Object.keys(LOCATIONS))for(const to of ['maya','nina','sam','you','leo','ivy','noah','alex','erin']){
    const path=deliveryRoute(from,to);
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],n=Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y));
      for(let step=0;step<=n;step+=4){const t=n?step/n:0,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
        for(const [rx,ry,w,h] of [...furniture,...walls])assert.ok(!(x>rx&&x<rx+w&&y>ry&&y<ry+h),`${from} to ${to}: ${x},${y} crosses furniture/wall`);
      }
    }
  }
});
