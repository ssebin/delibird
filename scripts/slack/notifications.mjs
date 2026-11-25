import {clockLabel, SESSION_SCRIPTS} from '../../dist/simulation/scenarios.js';

function notificationText(event, {condition, startedAtMs, studyRoom, scriptId, scenarioId}) {
  if (event.orderId !== 'you') return null;
  const item = SESSION_SCRIPTS[scriptId].requestName;
  if (event.type === 'queue_reordered') {
    if (scriptId === 'A' && scenarioId === 'urgency') {
      return 'Your snack delivery is delayed. Check the live map for the updated arrival time.';
    }
    const eta = clockLabel(event.newEta, {ceil: true, startedAtMs});
    const explanation = condition === 'enhanced' ? ` ${event.summary}` : '';
    return `Your ${item}'s estimated arrival has changed to ${eta} KST.${explanation}`;
  }
  if (event.type === 'delivery_arrived') {
    return `Delibird has arrived outside ${studyRoom} with your ${item} at ${clockLabel(event.simulationSeconds, {startedAtMs})} KST. Confirm pickup on the map once you have it.`;
  }
  return null;
}

function handoffText({participantId, studyRoom, scriptId}) {
  const item = SESSION_SCRIPTS[scriptId].requestName;
  return `Ready for handoff · ${participantId} · ${studyRoom}. Delibird has arrived. Enter the room now and hand over the ${item}.`;
}

export function createSlackNotifier({store, trialIds, handoffModerators = new Map(), mapOrigin, client, now = Date.now,
  onError = error => console.warn('Delibird Slack notification failed:', error.data?.error ?? error.code ?? 'unknown_error')}) {
  const deliveries = new Map();
  const handoffs = new Map();

  async function post(delivery, text) {
    if (!delivery.channel) {
      const dm = await client.conversations.open({users: delivery.userId});
      if (!dm.channel?.id) throw new Error('Slack returned no DM channel');
      delivery.channel = dm.channel.id;
    }
    if (trialIds.get(delivery.participant) !== delivery.trialId) return false;
    const mapUrl = new URL('/', mapOrigin);
    mapUrl.searchParams.set('trial', delivery.trialId);
    await client.chat.postMessage({
      channel: delivery.channel,
      text: delivery.handoff ? text : `${text} <${mapUrl.href}|Open live map>`,
      unfurl_links: false,
      unfurl_media: false
    });
    return true;
  }

  async function flush(delivery) {
    if (delivery.done || delivery.sending || now() < delivery.retryAt) return;
    delivery.sending = true;
    try {
      const {config, snapshot, events} = store.read(delivery.trialId, delivery.revision);
      for (const event of events) {
        const arrived = event.type === 'delivery_arrived' && event.orderId === 'you';
        const text = delivery.handoff ? (arrived ? handoffText(config) : null) : notificationText(event, config);
        if (text) {
          if (!await post(delivery, text)) return;
          if (!delivery.handoff) store.recordNotificationAccepted(delivery.trialId, event);
        }
        delivery.revision = event.revision;
        if (arrived) {
          delivery.done = true;
          break;
        }
      }
      if (delivery.handoff && !delivery.done && !delivery.headsUpSent &&
          config.scriptId === 'A' && config.scenarioId === 'urgency' &&
          snapshot?.nextIncidentAt === null) {
        const secondsToArrival = snapshot.forecast.you - snapshot.time;
        if (secondsToArrival > 0 && secondsToArrival <= 60 + 1e-7) {
          delivery.headsUpSent = await post(delivery,
            `Snack handoff soon · ${config.participantId} · ${config.studyRoom}. Delibird is due within one minute. Please collect the snack and get ready outside the room.`);
        }
      }
    } catch (error) {
      // Retry from the last acknowledged revision without replaying earlier messages.
      delivery.retryAt = now() + 10000;
      onError(error);
    } finally {
      delivery.sending = false;
    }
  }

  function sendForTrial(states, participant, trialId, userId, handoff = false) {
    let delivery = states.get(participant);
    if (delivery?.trialId !== trialId || delivery.userId !== userId) {
      const channel = delivery?.userId === userId ? delivery.channel : undefined;
      delivery = {participant, userId, trialId, handoff, headsUpSent: false, revision: 0, channel, sending: false, done: false, retryAt: 0};
      states.set(participant, delivery);
    }
    return flush(delivery);
  }

  return () => Promise.all([...trialIds].flatMap(([participant, trialId]) => {
    const pending = [sendForTrial(deliveries, participant, trialId, participant)];
    const assignment = handoffModerators.get(participant);
    if (assignment?.trialId === trialId) {
      pending.push(sendForTrial(handoffs, participant, trialId, assignment.moderatorId, true));
    }
    return pending;
  }));
}
