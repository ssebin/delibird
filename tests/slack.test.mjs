import {createSlackNotifier} from '../scripts/slack/notifications.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTrialStore} from '../scripts/trials.mjs';
import {armSlackTrials, createRequestHandler, readSlackModeratorIds} from '../scripts/slack/index.mjs';
import {clockLabel} from '../dist/simulation/scenarios.js';

const startedAtMs = Date.parse('2026-11-20T23:58:40+09:00');

test('Slack acknowledges first, restricts access, and returns the shared trial URL privately', async () => {
  let now = 0;
  const store = createTrialStore(() => now, () => startedAtMs);
  const trialIds = armSlackTrials(store, {SLACK_TEST_USER_IDS: 'U01, U03', DELIBIRD_CONDITION: 'baseline', DELIBIRD_STUDY_ROOM: 'D205'});
  const trialId = trialIds.get('U01');
  const documentId=store.arm({scenarioId:'urgency',scriptId:'B',condition:'baseline',participantId:'P03'});
  trialIds.set('U04',documentId);
  const handle = createRequestHandler({
    store, trialIds, teamId: 'T01', mapOrigin: 'https://delibird.example'
  });

  async function request(fields = {}) {
    const calls = [];
    await handle({
      command: {team_id: 'T01', user_id: 'U01', text: 'request snack sample', ...fields},
      ack: async () => { calls.push('ack'); },
      respond: async payload => { calls.push(payload); }
    });
    assert.equal(calls.length, 2);
    assert.equal(calls[0], 'ack');
    assert.equal(calls[1].response_type, 'ephemeral');
    return calls[1].text;
  }

  assert.match(await request({user_id: 'U02'}), /reserved/);
  assert.match(await request({team_id: 'T02'}), /reserved/);
  assert.match(await request({text: 'request confidential document'}), /request snack sample/);
  assert.equal(store.read(trialId).snapshot, null);

  const first = await request();
  assert.ok(first.includes('snack sample request to D205 is confirmed'));
  assert.ok(first.includes(`Estimated arrival: ${clockLabel(store.read(trialId).snapshot.forecast.you, {ceil: true, startedAtMs})}`));
  assert.ok(first.includes(`<https://delibird.example/?trial=${trialId}|Open live map>`));

  now = 301000;
  const repeat = await request();
  assert.match(repeat, /already registered/);
  assert.ok(repeat.includes(clockLabel(store.read(trialId).snapshot.forecast.you, {ceil: true, startedAtMs})));
  assert.ok(Math.abs(store.read(trialId).snapshot.time - 301) < 1e-8);

  now = 421000;
  const delayed = await request();
  assert.match(delayed, /Check the live map for the updated arrival time/);
  assert.doesNotMatch(delayed, /KST/);

  const secondId = trialIds.get('U03');
  assert.equal(store.read(secondId).snapshot, null);
  assert.ok((await request({user_id: 'U03'})).includes(secondId));
  assert.equal(store.read(secondId).snapshot.time, 0);
  assert.equal(store.read(secondId).config.participantId, 'P02');

  assert.match(await request({user_id:'U04',text:'request confidential document'}), /confidential document request/);
  assert.ok(store.read(documentId).snapshot);
  now = 1501000;
  assert.match(await request(), /Confirm pickup on the map/);
  assert.ok(store.confirmHandoff(trialId));
  assert.match(await request(), /was delivered at/);
});

test('configured moderators can arm the next session for an approved participant', async () => {
  let now = 0;
  const store = createTrialStore(() => now, () => startedAtMs + now);
  const trialIds = armSlackTrials(store, {SLACK_TEST_USER_IDS:'U01'});
  const originalId = trialIds.get('U01');
  const handoffModerators = new Map();
  const handle = createRequestHandler({
    store, trialIds, teamId:'T01', mapOrigin:'https://delibird.example',
    handoffModerators,
    moderatorIds: readSlackModeratorIds({SLACK_MODERATOR_USER_IDS:'U99, W98, U99'})
  });
  async function send(user, text, team = 'T01') {
    let response;
    await handle({
      command:{user_id:user, team_id:team, text},
      ack:async()=>{},
      respond:async value=>{response=value;}
    });
    assert.equal(response.response_type,'ephemeral');
    return response.text;
  }
  assert.match(await send('U01','arm U01 B baseline'), /moderator/);
  assert.match(await send('U99','arm U01 B baseline','T02'), /moderator/);
  assert.match(await send('W98','arm U02 B baseline'), /outside.*roster/);
  assert.match(await send('W98','request snack sample'), /reserved/);
  assert.match(await send('W98','arm U01 A enhanced'), /Armed/);
  assert.match(await send('U99','arm U01 X baseline'), /Use/);
  assert.match(await send('U01','request snack sample'), /confirmed/);
  assert.match(await send('W98','arm U01 B baseline'), /running trial/);
  assert.equal(trialIds.get('U01'),originalId);

  now = 1501000;
  assert.ok(store.confirmHandoff(originalId));
  assert.match(await send('U99','arm <@U01> B baseline efficiency D205'), /Session B · baseline · efficiency · D205/);
  const nextId = trialIds.get('U01');
  assert.notEqual(nextId,originalId);
  assert.equal(store.read(nextId).snapshot,null);
  assert.match(await send('U99','arm U01 B baseline'), /Armed/);
  assert.equal(trialIds.get('U01'),nextId);
  assert.match(await send('U01','request snack sample'), /request confidential document/);
  assert.match(await send('U01','request confidential document'), new RegExp(nextId));
  assert.ok(store.read(originalId).snapshot.completed.includes('you'));

  const posted = [];
  const notify = createSlackNotifier({
    store, trialIds, handoffModerators, mapOrigin: 'https://delibird.example', now: () => now,
    client: {
      conversations: {open: async ({users}) => ({channel: {id: users}})},
      chat: {postMessage: async payload => posted.push(payload)}
    }
  });
  now += 181000;
  await notify();
  assert.deepEqual(posted.map(message => message.channel), ['U01']);
  now += 720000;
  await Promise.all([notify(), notify()]);
  const handoffMessages = posted.filter(message => message.channel !== 'U01');
  assert.deepEqual(handoffMessages.map(message => message.channel), ['U99']);
  assert.match(handoffMessages[0].text, /Ready for handoff · P01 · D205.*confidential document/);
  assert.doesNotMatch(handoffMessages[0].text, /https:|baseline|efficiency/);
  assert.deepEqual(store.read(nextId).notifications.map(({kind}) => kind), ['eta_update', 'arrival']);
});

test('Slack moderator configuration supports the legacy ID and validates the new list', () => {
  assert.deepEqual(readSlackModeratorIds({}), new Set());
  assert.deepEqual(readSlackModeratorIds({SLACK_MODERATOR_USER_ID:' U99 '}), new Set(['U99']));
  assert.deepEqual(readSlackModeratorIds({
    SLACK_MODERATOR_USER_ID:'U99', SLACK_MODERATOR_USER_IDS:' W98, U01 '
  }), new Set(['W98', 'U01']));
  assert.throws(() => readSlackModeratorIds({SLACK_MODERATOR_USER_IDS:'U99, invalid'}),
    /SLACK_MODERATOR_USER_IDS/);
});

test('Slack DMs follow server events, preserve condition, and retry without replaying acknowledged events', async () => {
  let now = 0;
  const store = createTrialStore(() => now, () => startedAtMs + now);
  const config = {scenarioId: 'urgency', scriptId: 'A', participantId: 'P01'};
  const baseline = store.arm({...config, condition: 'baseline'});
  const enhanced = store.arm({...config, condition: 'enhanced', participantId: 'P02', scriptId: 'B'});
  const posted = [];
  const opened = [];
  const errors = [];
  let failEnhanced = true;
  const client = {
    conversations: {
      async open({users}) {
        opened.push(users);
        return {channel: {id: 'D' + users}};
      }
    },
    chat: {
      async postMessage(payload) {
        if (payload.channel === 'DU02' && failEnhanced) {
          failEnhanced = false;
          throw new Error('Slack temporarily unavailable');
        }
        posted.push(payload);
      }
    }
  };
  const trialIds=new Map([['U01', baseline], ['U02', enhanced]]);
  const notify = createSlackNotifier({
    store, trialIds,
    mapOrigin: 'https://delibird.example', client, now: () => now,
    onError: error => errors.push(error)
  });

  await notify();
  assert.deepEqual(opened, []);
  store.start(baseline);
  store.start(enhanced);
  now = 421000;
  await Promise.all([notify(), notify()]);
  assert.equal(errors.length, 1);
  assert.equal(posted.length, 1);
  assert.equal(store.read(enhanced).notifications.length, 0);
  assert.deepEqual(store.read(baseline).notifications.map(({kind,acceptedAt,elapsedSeconds})=>({kind,acceptedAt,elapsedSeconds})),
    [{kind:'eta_update',acceptedAt:new Date(startedAtMs+now).toISOString(),elapsedSeconds:421}]);
  assert.doesNotMatch(posted[0].text, /meeting|coffee|current delivery/);
  assert.match(posted[0].text, /Your snack delivery is delayed/);
  assert.ok(posted[0].text.includes(baseline));

  now += 10000;
  await notify();
  assert.equal(posted.length, 2);
  assert.match(posted[1].text, /Robin needs a boxed coffee order/);
  assert.match(posted[1].text, /confidential document/);
  assert.ok(posted[1].text.includes(enhanced));

  now = 961000;
  await notify();
  const snackUpdates = posted.filter(message => message.channel === 'DU01');
  assert.equal(snackUpdates.length, 2);
  assert.match(snackUpdates[1].text, /Your snack delivery is delayed/);

  now = 1501000;
  await notify();
  await notify();
  assert.deepEqual(opened, ['U01', 'U02']);
  for(const id of [baseline,enhanced]){
    assert.deepEqual(store.read(id).notifications.map(entry=>entry.kind), id===baseline?['eta_update','eta_update','arrival']:['eta_update','arrival']);
  }
  for (const channel of ['DU01', 'DU02']) {
    const messages = posted.filter(message => message.channel === channel);
    assert.equal(messages.length, channel==='DU01'?3:2);
    assert.match(messages[0].text, channel==='DU01'? /snack delivery is delayed/ : /estimated arrival has changed/);
    assert.match(messages.at(-1).text, /has arrived outside D206/);
    assert.match(messages.at(-1).text, /Confirm pickup on the map/);
    assert.ok(messages.at(-1).text.includes(channel === 'DU01' ? 'snack sample' : 'confidential document'));
  }
  const next=store.arm({...config,scriptId:'B',condition:'baseline'});
  trialIds.set('U01',next);
  store.start(next);
  now+=181000;
  await notify();
  assert.equal(posted.length,6);
  assert.equal(posted.at(-1).channel,'DU01');
  assert.ok(posted.at(-1).text.includes(next));
  assert.deepEqual(opened,['U01','U02']);

});


test('snack delay DMs match across conditions and the arming moderator gets one advance cue and one arrival cue', async () => {
  let now = 0;
  const store = createTrialStore(() => now, () => startedAtMs + now);
  const config = {scenarioId:'urgency', scriptId:'A', studyRoom:'D205'};
  const baseline = store.arm({...config, condition:'baseline', participantId:'P01'});
  const enhanced = store.arm({...config, condition:'enhanced', participantId:'P02'});
  const messages = [];
  const notify = createSlackNotifier({
    store, trialIds: new Map([['U01',baseline],['U02',enhanced]]),
    handoffModerators: new Map([['U02',{trialId:enhanced,moderatorId:'U99'}]]),
    now: () => now, mapOrigin:'https://delibird.example',
    client: {
      conversations: {open: async ({users}) => ({channel:{id:users}})},
      chat: {postMessage: async payload => messages.push(payload)}
    }
  });
  store.start(baseline);
  store.start(enhanced);
  for(const time of [420000,960000,1439999]){
    now = time;
    await notify();
  }
  assert.equal(messages.length,4);
  for (const {text} of messages) {
    assert.equal(text.split(' <')[0],
      'Your snack delivery is delayed. Check the live map for the updated arrival time.');
    assert.match(text, /Open live map/);
  }
  now = 1440000;
  await Promise.all([notify(),notify()]);
  await notify();
  assert.equal(messages.length,5);
  assert.equal(messages.at(-1).channel,'U99');
  assert.match(messages.at(-1).text, /Snack handoff soon · P02 · D205.*within one minute/);
  now = 1500000;
  await notify();
  await notify();
  const moderator = messages.filter(({channel}) => channel==='U99');
  assert.equal(moderator.length,2);
  assert.match(moderator[1].text, /Ready for handoff · P02 · D205/);
});
