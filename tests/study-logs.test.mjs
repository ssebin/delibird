import {test} from 'node:test';
import assert from 'node:assert/strict';
import {listTrialLogs,trialLogFilename} from '../dist/study-logs.js';

test('trial exports select one run and deduplicate replayed server events', () => {
  const base={participantId:'P01',condition:'baseline',scenarioId:'urgency',scriptId:'A',studyRoom:'D206'};
  const first={...base,sessionId:'aabbccdd-test',recordedAt:'2026-11-21T00:00:00Z',type:'trial_map_opened'};
  const sim={...first,type:'simulation_event',event:{eventId:'event-1'}};
  const notification={...first,type:'slack_notification_accepted',notificationId:'event-1'};
  const second={...first,sessionId:'eeffgg00-test',recordedAt:'2026-11-21T01:00:00Z',scriptId:'B',condition:'enhanced'};
  const demo={...first,sessionId:'local-demo',recordedAt:'2026-11-21T02:00:00Z',type:'simulation_event'};
  const trials=listTrialLogs([first,sim,notification,sim,notification,second,demo]);
  assert.deepEqual(trials.map(trial=>trial.sessionId), [second.sessionId,first.sessionId,demo.sessionId]);
  assert.deepEqual(trials[1].records,[first,sim,notification]);
  assert.equal(trialLogFilename(trials[1]), 'P01-session-A-baseline-D206-aabbccdd.json');
});
