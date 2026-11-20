import {createSlackNotifier} from './notifications.mjs';
import {clockLabel} from '../../dist/simulation/scenarios.js';

export function createRequestHandler({store, trialIds, teamId, mapOrigin}) {
  return async ({command, ack, respond}) => {
    await ack();
    const reply = text => respond({response_type: 'ephemeral', text});
    const trialId = trialIds.get(command.user_id);
    if (command.team_id !== teamId || !trialId) {
      return reply('Delibird testing is reserved for approved accounts.');
    }
    if (!/^request\s+pen$/i.test(command.text.trim())) {
      return reply('Use `/delibird request pen` to request a pen for the trial.');
    }

    const previous = store.read(trialId);
    if (!previous) return reply('The Delibird trial is unavailable.');
    store.start(trialId);
    const {snapshot, events} = previous.snapshot ? previous : store.read(trialId);
    const arrival = events.find(event => event.type === 'delivery_arrived' && event.orderId === 'you');
    const status = snapshot.completed.includes('you')
      ? `Your pen was delivered at ${clockLabel(arrival.simulationSeconds)}.`
      : arrival
        ? 'Delibird is at your desk with your pen.'
        : `Estimated arrival: ${clockLabel(snapshot.forecast.you, {ceil: true})} (simulation time).`;
    const mapUrl = new URL('/', mapOrigin);
    mapUrl.searchParams.set('trial', trialId);
    const confirmation = previous.snapshot ? 'Your pen request is already registered.' : 'Your pen request is confirmed.';
    return reply(`${confirmation} ${status} <${mapUrl.href}|Open live map>`);
  };
}

export function armSlackTrials(store, env) {
  const userIds = [...new Set((env.SLACK_TEST_USER_IDS ?? env.SLACK_TEST_USER_ID ?? '')
    .split(',').map(id => id.trim()).filter(Boolean))];
  if (!userIds.length || !userIds.every(id => /^[UW][A-Z0-9]+$/.test(id))) {
    throw new Error('Set SLACK_TEST_USER_IDS to a comma-separated list of Slack member IDs.');
  }
  return new Map(userIds.map((userId, index) => [userId, store.arm({
    scenarioId: env.DELIBIRD_SCENARIO ?? 'urgency',
    scriptId: env.DELIBIRD_SCRIPT ?? 'A',
    condition: env.DELIBIRD_CONDITION ?? 'enhanced',
    participantId: userIds.length === 1
      ? env.DELIBIRD_PARTICIPANT ?? 'P01'
      : `P${String(index + 1).padStart(2, '0')}`
  })]));
}

export async function connectSlack({store, mapOrigin, env = process.env}) {
  const names = ['SLACK_BOT_TOKEN', 'SLACK_APP_TOKEN', 'SLACK_TEAM_ID'];
  const missing = names.filter(name => !env[name]?.trim());
  if (missing.length) throw new Error('Missing ' + missing.join(', '));
  const trialIds = armSlackTrials(store, env);
  let App;
  try {
    ({App} = (await import('@slack/bolt')).default);
  } catch {
    throw new Error('Install the Slack adapter with npm install --prefix scripts/slack.');
  }
  const app = new App({token: env.SLACK_BOT_TOKEN, appToken: env.SLACK_APP_TOKEN, socketMode: true});
  app.command('/delibird', createRequestHandler({
    store, trialIds, mapOrigin, teamId: env.SLACK_TEAM_ID
  }));
  try {
    await app.start();
  } catch {
    await app.stop().catch(() => {});
    throw new Error('Slack Socket Mode startup failed. Check the app installation, tokens, and network.');
  }
  const notify = createSlackNotifier({store, trialIds, mapOrigin, client: app.client});
  setInterval(notify, 1000).unref();
}
