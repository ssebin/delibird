export function listTrialLogs(records) {
  const trials = new Map();
  for (const entry of records) {
    if (!entry.sessionId) continue;
    let trial = trials.get(entry.sessionId);
    if (!trial) {
      trial = {sessionId: entry.sessionId, records: [], eventIds: new Set(), notificationIds: new Set()};
      trials.set(entry.sessionId, trial);
    }
    const eventId = entry.event?.eventId;
    if (eventId && trial.eventIds.has(eventId)) continue;
    if (entry.notificationId && trial.notificationIds.has(entry.notificationId)) continue;
    if (eventId) trial.eventIds.add(eventId);
    if (entry.notificationId) trial.notificationIds.add(entry.notificationId);
    trial.records.push(entry);
  }
  return [...trials.values()].map(({sessionId, records}) => {
    const first = records[0];
    const {scenarioId, scriptId, studyRoom, condition} = first;
    const participantId = records.find(record => record.participantId)?.participantId || '';
    const shared = records.some(record => record.type === 'trial_map_opened');
    return {sessionId, participantId, scenarioId, scriptId, studyRoom, condition, shared, records};
  }).sort((a,b) => Number(b.shared)-Number(a.shared) ||
    (b.records.at(-1).recordedAt ?? '').localeCompare(a.records.at(-1).recordedAt ?? ''));
}

export function trialLogFilename({participantId, scriptId, condition, studyRoom, sessionId}) {
  const safe = value => String(value || 'unknown').replace(/[^a-z0-9_-]/gi, '-');
  return [safe(participantId || 'demo'), `session-${safe(scriptId)}`, safe(condition), safe(studyRoom), safe(sessionId.slice(0,8))].join('-') + '.json';
}
