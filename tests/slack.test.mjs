import {createSlackNotifier} from '../scripts/slack/notifications.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTrialStore} from '../scripts/trials.mjs';
import {armSlackTrials, createRequestHandler} from '../scripts/slack/index.mjs';
import {clockLabel} from '../dist/simulation/scenarios.js';

test('Slack acknowledges first, restricts access, and returns the shared trial URL privately', async () => {
  let now = 0;
  const store = createTrialStore(() => now);
  const trialIds = armSlackTrials(store, {SLACK_TEST_USER_IDS: 'U01, U03', DELIBIRD_CONDITION: 'baseline'});
  const trialId = trialIds.get('U01');
  const handle = createRequestHandler({
    store, trialIds, teamId: 'T01', mapOrigin: 'https://delibird.example'
  });

  async function request(fields = {}) {
    const calls = [];
    await handle({
      command: {team_id: 'T01', user_id: 'U01', text: 'request pen', ...fields},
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
  assert.match(await request({text: 'request charger'}), /Use/);
  assert.equal(store.read(trialId).snapshot, null);

  const first = await request();
  assert.ok(first.includes('confirmed'));
  assert.ok(first.includes(`Estimated arrival: ${clockLabel(store.read(trialId).snapshot.forecast.you, {ceil: true})}`));
  assert.ok(first.includes(`<https://delibird.example/?trial=${trialId}|Open live map>`));

  now = 61000;
  const repeat = await request();
  assert.match(repeat, /already registered/);
  assert.ok(repeat.includes(clockLabel(store.read(trialId).snapshot.forecast.you, {ceil: true})));
  assert.equal(store.read(trialId).snapshot.time, 61);

  const secondId = trialIds.get('U03');
  assert.equal(store.read(secondId).snapshot, null);
  assert.ok((await request({user_id: 'U03'})).includes(secondId));
  assert.equal(store.read(secondId).snapshot.time, 0);
  assert.equal(store.read(secondId).config.participantId, 'P02');

  now = 900000;
  assert.match(await request(), /was delivered at/);
});

test('Slack DMs follow server events, preserve condition, and retry without replaying acknowledged events', async () => {
  let now = 0;
  const store = createTrialStore(() => now);
  const config = {scenarioId: 'urgency', scriptId: 'A', participantId: 'P01'};
  const baseline = store.arm({...config, condition: 'baseline'});
  const enhanced = store.arm({...config, condition: 'enhanced', participantId: 'P02'});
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
  const notify = createSlackNotifier({
    store, trialIds: new Map([['U01', baseline], ['U02', enhanced]]),
    mapOrigin: 'https://delibird.example', client, now: () => now,
    onError: error => errors.push(error)
  });

  await notify();
  assert.deepEqual(opened, []);
  store.start(baseline);
  store.start(enhanced);
  now = 61000;
  await Promise.all([notify(), notify()]);
  assert.equal(errors.length, 1);
  assert.equal(posted.length, 1);
  assert.doesNotMatch(posted[0].text, /meeting|current delivery/);
  assert.match(posted[0].text, /changed to 11:39/);
  assert.ok(posted[0].text.includes(baseline));

  now += 10000;
  await notify();
  assert.equal(posted.length, 2);
  assert.match(posted[1].text, /meeting/);
  assert.ok(posted[1].text.includes(enhanced));

  now = 900000;
  await notify();
  await notify();
  assert.deepEqual(opened, ['U01', 'U02']);
  for (const channel of ['DU01', 'DU02']) {
    const messages = posted.filter(message => message.channel === channel);
    assert.equal(messages.length, 3);
    assert.match(messages[1].text, /estimated arrival has changed/);
    assert.match(messages[2].text, /has arrived at your desk/);
  }
});
