import {clockLabel, SESSION_SCRIPTS} from '../../dist/simulation/scenarios.js';

function notificationText(event, {condition, startedAtMs, studyRoom, scriptId}) {
  if (event.orderId !== 'you') return null;
  const item = SESSION_SCRIPTS[scriptId].requestName;
  if (event.type === 'queue_reordered') {
    const eta = clockLabel(event.newEta, {ceil: true, startedAtMs});
    const explanation = condition === 'enhanced' ? ` ${event.summary}` : '';
    return `Your ${item}'s estimated arrival has changed to ${eta} KST.${explanation}`;
  }
  if (event.type === 'delivery_arrived') {
    return `Delibird has arrived outside ${studyRoom} with your ${item} at ${clockLabel(event.simulationSeconds, {startedAtMs})} KST. Confirm pickup on the map once you have it.`;
  }
  return null;
}

export function createSlackNotifier({store, trialIds, mapOrigin, client, now = Date.now,
  onError = error => console.warn('Delibird Slack notification failed:', error.data?.error ?? error.code ?? 'unknown_error')}) {
  const deliveries = new Map();

  async function flush(delivery) {
    if (delivery.done || delivery.sending || now() < delivery.retryAt) return;
    delivery.sending = true;
    try {
      const {config, events} = store.read(delivery.trialId, delivery.revision);
      for (const event of events) {
        const text = notificationText(event, config);
        if (text) {
          if (!delivery.channel) {
            const dm = await client.conversations.open({users: delivery.userId});
            if (!dm.channel?.id) throw new Error('Slack returned no DM channel');
            delivery.channel = dm.channel.id;
          }
          if (trialIds.get(delivery.userId) !== delivery.trialId) return;
          const mapUrl = new URL('/', mapOrigin);
          mapUrl.searchParams.set('trial', delivery.trialId);
          await client.chat.postMessage({
            channel: delivery.channel,
            text: `${text} <${mapUrl.href}|Open live map>`,
            unfurl_links: false,
            unfurl_media: false
          });
          store.recordNotificationAccepted(delivery.trialId, event);
        }
        delivery.revision = event.revision;
        if (event.type === 'delivery_arrived' && event.orderId === 'you') {
          delivery.done = true;
          break;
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

  return () => Promise.all([...trialIds].map(([userId, trialId]) => {
    let delivery = deliveries.get(userId);
    if (delivery?.trialId !== trialId) {
      delivery = {userId, trialId, revision: 0, channel: delivery?.channel, sending: false, done: false, retryAt: 0};
      deliveries.set(userId, delivery);
    }
    return flush(delivery);
  }));
}
