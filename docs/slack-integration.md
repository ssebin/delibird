# Connect Slack and the map to one scenario state

## Current state

The browser demo and legacy study links run locally. The Node server also supports in-memory shared trials. An armed trial waits for an explicit start, then the server advances `DeliverySimulation` against a monotonic clock. The map streams snapshots and events over one connection and uses the event revision to resume after reconnects. If the stream stalls or is unavailable, the map falls back to polling. Refreshing the page recovers the same trial. Restarting the server clears all trials.

## Local shared trial smoke test

Start the server with `npm start` in one terminal. In another, arm a trial.

```sh
curl -sS http://localhost:5173/api/trials \
  -H 'Content-Type: application/json' \
  -d '{"scenarioId":"urgency","scriptId":"A","condition":"enhanced","participantId":"P01","studyRoom":"D206"}'
```

Open the returned `mapPath` under `http://localhost:5173`. It should show **Waiting for trial to start**. Paste the returned ID in the start command.

```sh
curl -sS -X POST http://localhost:5173/api/trials/TRIAL_ID/start
```

Refresh after the robot moves and verify that the map has continued on the same clock. For Session A urgency, the initial ETA is 14:00 elapsed. ETA changes occur at 7:00 and 16:00 elapsed, and arrival is at 25:00 elapsed. Repeat the start command to verify that it leaves the running trial intact. To try baseline, arm another trial with `"condition":"baseline"`.

This is a loopback development API. Baseline responses omit the pending order, other recipients, route, and reasons, while preserving the robot position and participant ETA. Add participant and researcher authorization and condition-filtered responses before exposing the API beyond the local machine.

## Connect a Slack test workspace

The optional Slack adapter uses Bolt with Socket Mode. It arms one trial when the process starts and accepts an item-specific `/delibird request …` command from one configured workspace and Slack member. The reply is visible only to that member. Socket Mode uses an outbound connection. [Slack Socket Mode setup](https://docs.slack.dev/tools/bolt-js/concepts/socket-mode/)

1. Create a Slack app in your test workspace. Enable **Socket Mode** and generate an app-level token with `connections:write`.
2. Under **Slash Commands**, add `/delibird` with usage hint `request snack sample` or `request confidential document`. Install the app in the workspace with the `commands` scope. Copy the bot token from **OAuth & Permissions**. [Slack slash command setup](https://docs.slack.dev/interactivity/implementing-slash-commands/)
3. Create a local file named `.env.slack` in the project root. It is ignored by Git. Fill in the test workspace ID, member ID, and both tokens locally.

```dotenv
SLACK_APP_TOKEN=xapp-your-app-level-token
SLACK_BOT_TOKEN=xoxb-your-bot-token
SLACK_TEAM_ID=T_YOUR_WORKSPACE_ID
SLACK_TEST_USER_ID=U_YOUR_MEMBER_ID
```

The default trial is P01, urgency, enhanced, script A, D206. Script A assigns a snack sample and script B assigns a confidential risk briefing. Use `/delibird request snack sample` for A and `/delibird request confidential document` for B. Slack replies and notifications call the Session B item a confidential document. A request for the other session’s item returns the assigned command. Set `DELIBIRD_STUDY_ROOM=D206` for Wednesday or `DELIBIRD_STUDY_ROOM=D205` for Friday. On Render, change it under Environment before arming that day’s trials; a restart clears the prior trials. Set `DELIBIRD_PARTICIPANT`, `DELIBIRD_SCENARIO` (`urgency` or `efficiency`), `DELIBIRD_CONDITION` (`baseline` or `enhanced`), and `DELIBIRD_SCRIPT` (`A` or `B`) in the same file to override them.

4. Stop any previous `npm start` process so the port is free. Run the following from the project root with Node.js 20.6 or newer.

```sh
npm install --prefix scripts/slack
npm run start:slack
```

5. Wait for **Slack Socket Mode started. Test trials are armed.** From the configured test account, enter `/delibird request snack sample` for the default script in a test channel. The private confirmation should include the initial simulation ETA and **Open live map**. Open the link on the computer running Delibird because the map is served on localhost. Repeat the command and confirm the link is the same and the clock continues. Restart the process to arm a new test trial.

The local Slack request and map round trip passed. To test automatic messages, add the notification scopes below before running a fresh trial.

## Host the teammate preview on Render

Use one Node **Web Service** for the map, trial API, and Slack connection. The preview gives each approved Slack member a separate trial. All trials use the same scenario, condition, and script configuration. Each assigned member sees a private browser link.

1. Push the project source to a private Git repository. Include `dist/`, `scripts/`, and the Slack dependency lockfile. Keep `.env.slack` and `node_modules/` local.
2. In Render, create a **Web Service** from that repository. Leave the root directory at the repository root. Use one instance.
3. Set the build command to `npm ci --prefix scripts/slack` and the start command to `npm run start:hosted`.
4. In the Render **Environment** settings, add `SLACK_APP_TOKEN`, `SLACK_BOT_TOKEN`, and `SLACK_TEAM_ID` using the existing values. Add `SLACK_TEST_USER_IDS` with your member ID and your teammates' IDs, comma separated. Keep the tokens in the host's environment settings. The server uses Render's HTTPS URL automatically, or an explicit `DELIBIRD_PUBLIC_ORIGIN` on another host.
5. Stop the local Slack process before testing so only the hosted process receives commands for the app. Wait for **Slack Socket Mode started. Test trials are armed.** Have two teammates request the assigned item on different laptops. Each should receive a different HTTPS link, and refreshing either map should preserve its own clock.

Anyone with the trial link can view that trial and confirm the participant handoff once the robot arrives. Keep the links in Slack's private replies. Hosted mode disables the development arm/start endpoints, and baseline responses omit the pending order and reasons. The preview stores trials in memory. A restart or redeploy clears them. Render's free web services can sleep after inactivity, which can stop the Slack connection. Use an always-on instance for unattended testing, or open the hosted homepage and wait for Socket Mode to start before a scheduled free-tier test. [Render web services](https://render.com/docs/web-services) · [Render environment variables](https://render.com/docs/environment-variables) · [Render free service limits](https://render.com/docs/free)

## Assign a new trial from Slack

Under **Render → Delibird → Environment**, set `SLACK_MODERATOR_USER_IDS` to a comma-separated list of all moderators’ Slack member IDs, including your own. For example, use `U123ABC,U456DEF`. Deploy the updated code and configuration to activate the list. A local Slack run can use the same key in `.env.slack`. If the new key is absent, Delibird uses the existing `SLACK_MODERATOR_USER_ID` setting.

Each moderator can assign trials from their own Slack account in the configured workspace. Trial recipients belong in `SLACK_TEST_USER_IDS`. Add a co-moderator to that roster only if they also need to request a delivery. For example:

```text
/delibird arm U123ABC A enhanced urgency D206
/delibird arm U123ABC B baseline
```

The second command keeps the member’s last assigned incident type and room. Pass both values to change the room, such as `/delibird arm U123ABC A enhanced urgency D205`. The moderator gets a private confirmation and the exact participant request command. The participant starts the trial from their own account using that request command. The moderator waiting outside should run the arm command from their own Slack account. For Session A urgency, that account receives a private **Snack handoff soon** DM about one minute before arrival. At simulated arrival, that account receives a private **Ready for handoff** DM with the participant code, room, and item. Enter the room and hand over the item, then have the participant confirm pickup on their map. The cue uses the same arrival event in both conditions and requires the DM scopes below. Its retries are independent of the participant DMs. After pickup, export the log and arm the next session. The old trial link remains available until the server restarts.

Assignments and active trials are in memory. After any Render restart, check the assignment and arm the intended trial again. A trial already underway must finish pickup before it can be replaced.

## Enable automatic Slack DMs

1. In the Delibird Slack app settings, open **OAuth & Permissions → Bot Token Scopes** and add `im:write` and `chat:write`. Keep `commands` for the slash command.
2. Click **Reinstall to Workspace** and approve the new scopes. If Slack issues a different bot token, replace `SLACK_BOT_TOKEN` in Render or in the local environment file used for your test.
3. Deploy this version and start a fresh trial with `/delibird request snack sample` for script A. Close the map. In default urgency script A, expect one ETA DM at about 5 minutes, followed by an arrival message at about 8 minutes 51 seconds for D206. Script B sends its ETA DM at about 3 minutes. Open the map from the arrival DM and check that Delibird waits at the study room until you select **I’ve taken it**. Check that the DMs link to the same map as the confirmation. The message and map show Korean Standard Time anchored to the actual trial start. With Render Free, wake the service and wait for Socket Mode before issuing the command.
4. Test baseline and enhanced in separate runs. For Session A urgency, both send the same delay message with a map link and send the same arrival message. Both maps show the revised ETA. The enhanced map explains Alex’s coffee order and Erin’s presentation adapter, the single requests prioritized at the first and second delays respectively. Other scripts continue to include the revised ETA in Slack, with the reason in enhanced.

The delivery panel shows ETA updates and the arrival confirmation while the trial page is open. Slack DM acceptance confirms the API acknowledged the message. Desktop and mobile Slack alerts depend on the participant’s notification settings.

The server checks the trial event history every second, independent of browser access. It advances each member's notification cursor after Slack acknowledges the send and retries failures from that cursor. The server attaches the event ID, API acceptance time, and trial-relative timing to the map response for browser export. The cursor is in memory alongside the trial. An ambiguous response, such as a network failure after Slack accepts a post, can result in a duplicate. [Slack direct message API](https://docs.slack.dev/reference/methods/conversations.open/) · [Slack message API](https://docs.slack.dev/reference/methods/chat.postMessage/)

## Trial event contract

Example event shape (illustrative, not fixed timing data):

```json
{
  "schemaVersion": 1,
  "sessionId": "pilot-P01-urgency-enhanced-A",
  "eventId": "pilot-P01-urgency-enhanced-A:7",
  "revision": 7,
  "type": "queue_reordered",
  "simulationSeconds": 60,
  "orderId": "you",
  "queue": ["maya", "alex", "nina", "sam", "you", "leo", "noah", "ivy"],
  "previousPosition": 4,
  "newPosition": 5,
  "previousEta": 414,
  "newEta": 528.2222222222222,
  "reasonCode": "URGENT_REQUEST"
}
```

ETAs and `simulationSeconds` are seconds relative to the scenario start, not Unix timestamps. The shared trial config includes `startedAtMs`, the epoch milliseconds at the actual trial start, for formatting clock labels in KST. The numeric example should be generated from the engine when wiring the adapter; do not hard-code its values into the UI or Slack copy.

Suggested reason codes: `URGENT_REQUEST`, `ROUTE_EFFICIENCY`. Use deterministic, reviewed explanation templates for the pilot.

The server snapshot should also contain the robot position, heading, movement phase, remaining route, scenario clock origin, completed requests, condition, and the latest relevant change. Map-only participants still receive the same physical state, but the UI must hide queue ranks and reason text.

## Reliability requirements

- Key every state instance, log, subscription, and Slack interaction by session ID.
- Deduplicate retried Slack events and repeated client commands.
- Ignore stale revisions; on reconnect fetch a full authoritative snapshot.
- Include an explicit trial-start/reset action and log it.
- Reconnecting the map must not restart the scenario clock.
- Keep delivery IDs stable across messages and map cards.
- Provide a researcher-visible connection status once real synchronization exists.
- Test Slack/map agreement at the priority event, handoff, completion, reconnect, and restart.

## Primary documentation

- PixiJS Application: https://pixijs.com/8.x/guides/components/application
- PixiJS textures: https://pixijs.com/8.x/guides/components/textures
- Slack Bolt: https://docs.slack.dev/tools/bolt-js/creating-an-app/
- SSE: https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events
- Codex project instructions: https://learn.chatgpt.com/docs/agent-configuration/agents-md

## Single-delay scripts and collection phases

Each run now has scriptId A or B (stored in the snapshot and session-start event). Include that identity in backend session configuration. Session A urgency emits two `queue_reordered` events at 420 and 960 elapsed seconds. Session A efficiency and Session B retain one event at 300 and 180 seconds respectively. Use `eventApplied` and `nextIncidentAt` to distinguish progress.

Requests include a pickup source. `delivery_started` contains pickupId and the combined collection/delivery route; `collection_started` and `item_collected` precede `delivery_arrived` and `delivery_completed`. The `collecting` phase lasts eight simulation seconds. Snapshots include itemCollected and collectionRemaining when relevant. Urgency introduces Alex. Optimization reorders existing requests; it does not create new ones or batch-load items.

Use the same neutral arrival-update wording and triggers for both interface conditions. For the urgency snack pilot, Slack delay DMs direct both conditions to the map for their revised ETA. The enhanced map displays the reasons and sequence. The Slack adapter replies to the request command and sends automatic ETA updates and arrival DMs when the required scopes are granted. Demo clock advances 0.75×, while browser study mode advances 1×; use the server-owned clock via shared trial links when connecting Slack. See docs/study-design.md for current times and startup limitations.

The full-tab interface keeps queue rows and waiting counts derived from the existing engine snapshot (the active job is excluded from the waiting count). Floating panels and responsive camera fitting are browser presentation only and introduce no new backend fields. Demo controls are now inside Study options.
