import {createSlackNotifier} from './notifications.mjs';
import {clockLabel, SESSION_SCRIPTS, STUDY_ROOMS} from '../../dist/simulation/scenarios.js';

const ARM_USAGE = '`/delibird arm MEMBER_ID A|B baseline|enhanced [urgency|efficiency] [D205|D206]`';

function assignTrial(store, trialIds, handoffModerators, moderatorId, argumentsText) {
  const [member, script, conditionInput, scenarioInput, roomInput, ...extra] = argumentsText.split(/\s+/);
  const memberId = member.match(/^<@([UW][A-Z0-9]+)(?:\|[^>]+)?>$/i)?.[1].toUpperCase() ?? member.toUpperCase();
  const scriptId = script?.toUpperCase();
  const condition = conditionInput?.toLowerCase();
  const scenarioId = scenarioInput?.toLowerCase();
  const studyRoom = roomInput?.toUpperCase();
  if (extra.length || !/^[UW][A-Z0-9]+$/.test(memberId) ||
      !['A', 'B'].includes(scriptId) || !['baseline', 'enhanced'].includes(condition) ||
      (scenarioId && !['urgency','efficiency'].includes(scenarioId)) ||
      (studyRoom && !STUDY_ROOMS.includes(studyRoom))) {
    return `Use ${ARM_USAGE}.`;
  }

  const previous = store.read(trialIds.get(memberId));
  if (!previous) return 'That member is outside the Delibird test roster.';
  if (previous.snapshot && !previous.snapshot.completed.includes('you')) {
    return 'That member has a running trial. Finish their pickup before arming another trial.';
  }

  const config = {
    ...previous.config, scriptId, condition,
    scenarioId: scenarioId ?? previous.config.scenarioId,
    studyRoom: studyRoom ?? previous.config.studyRoom
  };
  const sameAssignment = ['scriptId','condition','scenarioId','studyRoom']
    .every(key => config[key] === previous.config[key]);
  if (previous.snapshot || !sameAssignment) trialIds.set(memberId, store.arm(config));
  handoffModerators.set(memberId, {trialId: trialIds.get(memberId), moderatorId});
  const {requestName} = SESSION_SCRIPTS[scriptId];
  const advanceCue = scriptId === 'A' && config.scenarioId === 'urgency' ? ' and about one minute beforehand' : '';
  return `Armed ${config.participantId} · Session ${scriptId} · ${condition} · ${config.scenarioId} · ${config.studyRoom}. Ask them to enter \`/delibird request ${requestName}\` when ready. You'll get a private DM when Delibird arrives for the handoff${advanceCue}.`;
}

export function readSlackModeratorIds(env) {
  const moderatorIds = new Set((env.SLACK_MODERATOR_USER_IDS ?? env.SLACK_MODERATOR_USER_ID ?? '')
    .split(',').map(id => id.trim()).filter(Boolean));
  for (const id of moderatorIds) {
    if (!/^[UW][A-Z0-9]+$/.test(id)) {
      throw new Error('Set SLACK_MODERATOR_USER_IDS to a comma-separated list of Slack member IDs.');
    }
  }
  return moderatorIds;
}

export function createRequestHandler({store, trialIds, teamId, mapOrigin, moderatorIds = new Set(),
  handoffModerators = new Map()}) {
  return async ({command, ack, respond}) => {
    await ack();
    const reply = text => respond({response_type: 'ephemeral', text});
    const commandText = command.text.trim();
    if (/^arm(?:\s|$)/i.test(commandText)) {
      if (command.team_id !== teamId || !moderatorIds.has(command.user_id)) {
        return reply('Trial assignment is available to study moderators.');
      }
      return reply(assignTrial(store, trialIds, handoffModerators, command.user_id, commandText.replace(/^arm\s*/i, '')));
    }
    const trialId = trialIds.get(command.user_id);
    if (command.team_id !== teamId || !trialId) {
      return reply('Delibird testing is reserved for approved accounts.');
    }
    const previous = store.read(trialId);
    if (!previous) return reply('The Delibird trial is unavailable.');
    const {item: itemLabel, requestName: item} = SESSION_SCRIPTS[previous.config.scriptId];
    const text = commandText.toLowerCase().replace(/\s+/g, ' ');
    if (text !== `request ${item}` && text !== `request ${itemLabel.toLowerCase()}`) {
      return reply(`Use \`/delibird request ${item}\` to request the item assigned to your trial.`);
    }

    store.start(trialId);
    const {config, snapshot, events} = previous.snapshot ? previous : store.read(trialId);
    const delivered = events.find(event => event.type === 'delivery_completed' && event.orderId === 'you');
    const status = delivered
      ? `Your ${item} was delivered at ${clockLabel(delivered.simulationSeconds, {startedAtMs: config.startedAtMs})} KST.`
      : snapshot.awaitingConfirmation
        ? `Delibird is at ${config.studyRoom} with your ${item}. Confirm pickup on the map.`
        : config.scriptId === 'A' && config.scenarioId === 'urgency' && snapshot.incidentCount > 0
          ? 'Check the live map for the updated arrival time.'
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
  const moderatorIds = readSlackModeratorIds(env);
  const trialIds = armSlackTrials(store, env);
  const handoffModerators = new Map();
  let App;
  try {
    ({App} = (await import('@slack/bolt')).default);
  } catch {
    throw new Error('Install the Slack adapter with npm install --prefix scripts/slack.');
  }
  const app = new App({token: env.SLACK_BOT_TOKEN, appToken: env.SLACK_APP_TOKEN, socketMode: true});
  app.command('/delibird', createRequestHandler({
    store, trialIds, mapOrigin, teamId: env.SLACK_TEAM_ID, moderatorIds, handoffModerators
  }));
  try {
    await app.start();
  } catch {
    await app.stop().catch(() => {});
    throw new Error('Slack Socket Mode startup failed. Check the app installation, tokens, and network.');
  }
  const notify = createSlackNotifier({store, trialIds, handoffModerators, mapOrigin, client: app.client});
  setInterval(notify, 1000).unref();
}
