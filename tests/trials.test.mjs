import {test} from 'node:test';
import {EventEmitter} from 'node:events';
import assert from 'node:assert/strict';
import {createTrialHandler, createTrialStore} from '../scripts/trials.mjs';

test('armed trials wait for start and repeated starts preserve the clock and event revisions', () => {
  let now = 1000;
  const store = createTrialStore(() => now, () => 123456789);
  const config = {scenarioId: 'urgency', scriptId: 'A', condition: 'baseline', participantId: 'P01', studyRoom: 'D205'};
  const id = store.arm(config);
  const other = store.arm({...config, condition: 'enhanced'});
  assert.deepEqual(store.read(id), {config: {...config, startedAtMs: null}, snapshot: null, events: []});

  now += 10000;
  store.start(id);
  const first = store.read(id);
  assert.equal(first.snapshot.time, 0);

  now += 421000;
  store.start(id);
  const next = store.read(id, first.snapshot.revision);
  assert.equal(next.config.startedAtMs, 123456789);
  assert.ok(Math.abs(next.snapshot.time - 421) < 1e-8);
  assert.equal(next.snapshot.studyRoom, 'D205');
  assert.equal(next.events.filter(event => event.type === 'queue_reordered').length, 1);
  assert.deepEqual(store.read(id).snapshot, next.snapshot);
  assert.deepEqual(store.read(id, next.snapshot.revision).events, []);
  assert.equal(store.read(other).snapshot, null);

  now += 1100000;
  const late = store.read(id);
  assert.ok(late.snapshot.awaitingConfirmation);
  assert.ok(!late.snapshot.completed.includes('you'));
  assert.equal(late.events.filter(event => event.type === 'delivery_arrived' && event.orderId === 'you').length, 1);
});

test('trial HTTP handler returns a map link and resumes from an event cursor', async () => {
  let now = 0;
  const store = createTrialStore(() => now, () => 123456789);
  const handle = createTrialHandler(store);
  const hosted = createTrialHandler(store, {hosted: true});
  async function request(path, method = 'GET', body, handler = handle) {
    const req = {
      method,
      headers: {'content-type': 'application/json'},
      async *[Symbol.asyncIterator]() {
        if (body) yield JSON.stringify(body);
      }
    };
    let status;
    let payload;
    const res = {
      writeHead(value) { status = value; },
      end(value) { payload = JSON.parse(value); }
    };
    assert.equal(await handler(req, res, new URL(path, 'http://localhost')), true);
    return {status, payload};
  }

  const created = await request('/api/trials', 'POST', {
    scenarioId: 'efficiency', scriptId: 'B', condition: 'enhanced', participantId: 'P02'
  });
  assert.equal(created.status, 201);
  const {id, mapPath} = created.payload;
  assert.equal(mapPath, '/?trial=' + id);
  const path = '/api/trials/' + id;
  assert.equal((await request(path)).payload.snapshot, null);
  assert.equal((await request(path + '/start', 'POST')).status, 200);
  const initial = (await request(path)).payload;
  now = 181000;
  const resumed = (await request(path + '?after=' + initial.snapshot.revision)).payload;
  assert.ok(Math.abs(resumed.snapshot.time - 181) < 1e-8);
  assert.ok(resumed.events.every(event => event.revision > initial.snapshot.revision));
  assert.equal(resumed.events.filter(event => event.type === 'queue_reordered').length, 1);
  assert.equal((await request(path + '?after=-1')).status, 400);
  assert.equal((await request('/api/trials/0000')).status, 404);

  const baseline = store.arm({
    scenarioId: 'efficiency', scriptId: 'B', condition: 'baseline', participantId: 'P03'
  });
  const baselinePath = '/api/trials/' + baseline;
  assert.equal((await request('/api/trials', 'POST', {}, hosted)).status, 405);
  assert.equal((await request(baselinePath + '/start', 'POST', undefined, hosted)).status, 405);
  assert.equal(store.read(baseline).snapshot, null);
  store.start(baseline);
  now += 181000;
  const preview = (await request(baselinePath, 'GET', undefined, hosted)).payload;
  const complete = store.read(baseline);
  assert.deepEqual(preview.snapshot.robot, complete.snapshot.robot);
  assert.equal(preview.snapshot.studyRoom, 'D206');
  assert.equal(preview.snapshot.activeOrderId, null);
  assert.equal(preview.snapshot.remainingPath, undefined);
  assert.equal(preview.snapshot.itemCollected, false);
  assert.deepEqual(preview.snapshot.queue, []);
  assert.equal(preview.snapshot.change, null);
  assert.deepEqual(preview.snapshot.forecast, {you: complete.snapshot.forecast.you});
  const incident = preview.events.find(event => event.type === 'arrival_updated');
  assert.equal(incident.newEta, complete.snapshot.change.newEta);
  assert.equal(incident.reasonCode, undefined);
  assert.equal(incident.afterQueue, undefined);
  assert.equal((await request(baselinePath + '?after=' + incident.revision, 'GET', undefined, hosted)).payload.events.length, 0);
  const confirmPath=baselinePath + '/confirm-handoff';
  assert.equal((await request(confirmPath, 'POST', undefined, hosted)).status, 409);
  now += 600000;
  const waiting = (await request(baselinePath, 'GET', undefined, hosted)).payload;
  assert.equal(waiting.snapshot.awaitingConfirmation, true);
  assert.equal(waiting.snapshot.activeOrderId, 'you');
  assert.equal((await request(confirmPath, 'POST', undefined, hosted)).payload.confirmed, true);
  assert.equal((await request(confirmPath, 'POST', undefined, hosted)).payload.confirmed, true);
  const delivered = (await request(baselinePath, 'GET', undefined, hosted)).payload;
  assert.equal(delivered.snapshot.awaitingConfirmation, false);
  assert.deepEqual(delivered.snapshot.completed, ['you']);
  assert.equal(delivered.events.filter(event => event.type === 'handoff_confirmed').length, 1);

});

test('shared trial stream pushes redacted snapshots and resumes at the last event revision', {timeout: 1500}, async () => {
  let now = 0;
  const store = createTrialStore(() => now, () => 123456789);
  const id = store.arm({scenarioId: 'urgency', scriptId: 'A', condition: 'baseline', participantId: 'P01'});
  store.start(id);
  const initialRevision = store.read(id).snapshot.revision;
  const handle = createTrialHandler(store, {hosted: true});

  const res = new EventEmitter();
  let headers, status;
  res.writeHead = (code, values) => { status = code; headers = values; };
  const messages = [];
  let streamed;
  const received = new Promise(resolve => { streamed = resolve; });
  res.write = chunk => {
    messages.push(JSON.parse(chunk.split('\n')[1].slice('data: '.length)));
    if (messages.length === 1) now = 421000;
    else streamed();
    return true;
  };
  res.end = () => res.emit('finish');
  try {
    const url = new URL(`http://localhost/api/trials/${id}/stream?after=0`);
    await handle({method: 'GET', headers: {'last-event-id': String(initialRevision)}}, res, url);
    assert.equal(status, 200);
    assert.match(headers['Content-Type'], /^text\/event-stream/);
    assert.equal(messages[0].events.length, 0);
    await received;
    assert.deepEqual(messages[1].snapshot.robot, store.read(id).snapshot.robot);
    assert.equal(messages[1].snapshot.remainingPath, undefined);
    assert.ok(messages[1].events.some(event => event.type === 'arrival_updated'));
  } finally {
    res.emit('close');
  }
});
