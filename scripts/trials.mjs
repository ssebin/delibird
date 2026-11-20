import {randomUUID} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {DEFAULT_STUDY_ROOM, STUDY_ROOMS} from '../dist/simulation/floor.js';
import {DeliverySimulation} from '../dist/simulation/engine.js';

export function createTrialStore(now = () => performance.now(), wallNow = Date.now) {
  const trials = new Map();
  return {
    arm({scenarioId, scriptId, condition, participantId, studyRoom = DEFAULT_STUDY_ROOM} = {}) {
      if (!['urgency', 'efficiency'].includes(scenarioId)
        || !['A', 'B'].includes(scriptId)
        || !['baseline', 'enhanced'].includes(condition)
        || !STUDY_ROOMS.includes(studyRoom)
        || typeof participantId !== 'string' || !/^[a-z0-9_-]{1,40}$/i.test(participantId)) {
        throw new Error('Expected a valid scenario, script, condition, participant code, and optional study room.');
      }
      const id = randomUUID();
      trials.set(id, {scenarioId, scriptId, condition, participantId, studyRoom, startedAt: null, startedAtMs: null, events: [], notifications: []});
      return id;
    },
    start(id) {
      const trial = trials.get(id);
      if (!trial) return false;
      if (trial.startedAt === null) {
        trial.simulation = new DeliverySimulation({
          sessionId: id, scenarioId: trial.scenarioId, scriptId: trial.scriptId, studyRoom: trial.studyRoom
        });
        trial.startedAt = now();
        trial.startedAtMs = wallNow();
      }
      return true;
    },
    confirmHandoff(id) {
      const trial = trials.get(id);
      if (!trial) return null;
      this.read(id);
      return trial.simulation?.confirmHandoff() ?? false;
    },
    recordNotificationAccepted(id, event) {
      const trial = trials.get(id);
      if (!trial?.simulation || trial.notifications.some(entry => entry.eventId === event.eventId)) return;
      trial.notifications.push({
        eventId: event.eventId,
        kind: event.type === 'queue_reordered' ? 'eta_update' : 'arrival',
        acceptedAt: new Date(wallNow()).toISOString(),
        elapsedSeconds: (now() - trial.startedAt) / 1000
      });
    },
    read(id, afterRevision = 0) {
      const trial = trials.get(id);
      if (!trial) return null;
      const {condition, participantId, scenarioId, scriptId, studyRoom, simulation} = trial;
      const config = {condition, participantId, scenarioId, scriptId, studyRoom, startedAtMs: trial.startedAtMs};
      if (!simulation) return {config, snapshot: null, events: []};
      const elapsed = (now() - trial.startedAt) / 1000;
      const snapshot = simulation.advance(Math.max(0, elapsed - simulation.state.time));
      trial.events.push(...simulation.drainEvents());
      return {config, snapshot, events: trial.events.filter(event => event.revision > afterRevision), notifications: [...trial.notifications]};
    }
  };
}

function json(res, status, data) {
  res.writeHead(status, {'Content-Type': 'application/json', 'Cache-Control': 'no-store'});
  res.end(JSON.stringify(data));
}

function baselineView({config, snapshot, events, notifications}) {
  if (!snapshot) return {config, snapshot, events};
  const {time, robot, activeOrderId, itemCollected, finished, awaitingConfirmation, forecast, completed} = snapshot;
  return {
    config,
    notifications,
    snapshot: {
      studyRoom: config.studyRoom, time, robot, finished, awaitingConfirmation,
      activeOrderId: activeOrderId === 'you' ? 'you' : null,
      itemCollected: activeOrderId === 'you' && itemCollected,
      forecast: {you: forecast.you}, completed: completed.includes('you') ? ['you'] : [],
      queue: [], change: null, nextIncidentAt: null
    },
    events: events.map(({eventId, sessionId, revision, type, simulationSeconds, orderId, newEta}) => {
      const event = {eventId, sessionId, revision, simulationSeconds};
      if (type === 'queue_reordered') return {...event, type: 'arrival_updated', newEta};
      if (type === 'session_completed' ||
          (orderId === 'you' && ['delivery_arrived', 'handoff_confirmed', 'delivery_completed'].includes(type))) {
        return {...event, type, orderId};
      }
      // Preserve the cursor while withholding other deliveries and their scheduling data.
      return {...event, type: 'trial_progress'};
    })
  };
}

function participantView(state) {
  return state?.config.condition === 'baseline' ? baselineView(state) : state;
}

function streamTrial(res, store, id, after) {
  let state = participantView(store.read(id, after));
  if (!state) {
    json(res, 404, {error: 'Trial not found.'});
    return;
  }
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'X-Accel-Buffering': 'no'
  });

  function send(current) {
    after = current.events.at(-1)?.revision ?? after;
    // End a stalled stream rather than queueing stale robot positions.
    if (!res.write(`id: ${after}\ndata: ${JSON.stringify(current)}\n\n`)) res.end();
  }

  const timer = setInterval(() => {
    state = participantView(store.read(id, after));
    send(state);
    if (state.snapshot?.finished) res.end();
  }, 100);
  res.once('close', () => clearInterval(timer));
  res.once('finish', () => clearInterval(timer));
  send(state);
  if (state.snapshot?.finished) res.end();
}

export function createTrialHandler(store = createTrialStore(), {hosted = false} = {}) {
  return async (req, res, url) => {
    const handoff = /^\/api\/trials\/([a-f0-9-]+)\/confirm-handoff$/.exec(url.pathname);
    if (handoff && req.method === 'POST') {
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
        json(res, 415, {error: 'Send application/json.'});
        return true;
      }
      const confirmed = store.confirmHandoff(handoff[1]);
      if (confirmed === null) json(res, 404, {error: 'Trial not found.'});
      else if (!confirmed) json(res, 409, {error: 'Your delivery has not arrived yet.'});
      else json(res, 200, {confirmed: true});
      return true;
    }
    if (hosted && (url.pathname === '/api/trials' || url.pathname.startsWith('/api/trials/'))
        && req.method !== 'GET') {
      json(res, 405, {error: 'Trial write endpoints are disabled on this host.'});
      return true;
    }
    if (url.pathname === '/api/trials' && req.method === 'POST') {
      try {
        if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
          json(res, 415, {error: 'Send application/json.'});
          return true;
        }
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 4096) {
            json(res, 413, {error: 'Trial configuration is too large.'});
            return true;
          }
        }
        const id = store.arm(JSON.parse(body));
        json(res, 201, {id, mapPath: '/?trial=' + id});
      } catch {
        json(res, 400, {error: 'Expected scenarioId, scriptId, condition, participantId, and optional studyRoom.'});
      }
      return true;
    }
    const match = /^\/api\/trials\/([a-f0-9-]+)(?:\/(start|stream))?$/.exec(url.pathname);
    if (!match) return false;
    const [, id, action] = match;
    if (action === 'start' && req.method === 'POST') {
      const found = store.start(id);
      json(res, found ? 200 : 404, found ? {id} : {error: 'Trial not found.'});
    } else if (action !== 'start' && req.method === 'GET') {
      const after = Number((action === 'stream' ? req.headers['last-event-id'] : null)
        ?? url.searchParams.get('after') ?? 0);
      if (!Number.isSafeInteger(after) || after < 0) {
        json(res, 400, {error: 'Invalid revision.'});
        return true;
      }
      if (action === 'stream') {
        streamTrial(res, store, id, after);
        return true;
      }
      const state = participantView(store.read(id, after));
      json(res, state ? 200 : 404, state ?? {error: 'Trial not found.'});
    } else {
      json(res, 405, {error: 'Method not allowed.'});
    }
    return true;
  };
}
