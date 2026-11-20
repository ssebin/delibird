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
