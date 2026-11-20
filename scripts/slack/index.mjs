import {createSlackNotifier} from './notifications.mjs';
import {clockLabel, SESSION_SCRIPTS} from '../../dist/simulation/scenarios.js';

export function createRequestHandler({store, trialIds, teamId, mapOrigin}) {
  return async ({command, ack, respond}) => {
    await ack();
    const reply = text => respond({response_type: 'ephemeral', text});
    const trialId = trialIds.get(command.user_id);
    if (command.team_id !== teamId || !trialId) {
      return reply('Delibird testing is reserved for approved accounts.');
    }
    const previous = store.read(trialId);
    if (!previous) return reply('The Delibird trial is unavailable.');
    const {item: itemLabel, requestName} = SESSION_SCRIPTS[previous.config.scriptId];
    const item = itemLabel.toLowerCase();
    const text = command.text.trim().toLowerCase().replace(/\s+/g, ' ');
    if (text !== `request ${requestName}` && text !== `request ${item}`) {
      return reply(`Use \`/delibird request ${requestName}\` to request the item assigned to your trial.`);
    }

    store.start(trialId);
    const {config, snapshot, events} = previous.snapshot ? previous : store.read(trialId);
    const delivered = events.find(event => event.type === 'delivery_completed' && event.orderId === 'you');
    const status = delivered
      ? `Your ${item} was delivered at ${clockLabel(delivered.simulationSeconds, {startedAtMs: config.startedAtMs})} KST.`
      : snapshot.awaitingConfirmation
        ? `Delibird is at ${config.studyRoom} with your ${item}. Confirm pickup on the map.`
        : `Estimated arrival: ${clockLabel(snapshot.forecast.you, {ceil: true, startedAtMs: config.startedAtMs})} KST.`;
    const mapUrl = new URL('/', mapOrigin);
    mapUrl.searchParams.set('trial', trialId);
    const confirmation = previous.snapshot ? `Your ${item} request is already registered.` : `Your ${item} request to ${config.studyRoom} is confirmed.`;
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
    studyRoom: env.DELIBIRD_STUDY_ROOM,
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
