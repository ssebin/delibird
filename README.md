# Delibird

A cozy pixel-art office delivery simulation for Team Min2Bin’s HRI pilot on understanding and accepting shared service prioritization. The map canvas fills the browser tab, with a floating delivery panel on the right (a bottom panel on phones). Fit view keeps the office clear of the panel. The delivery sequence shows items, pickup sources, destinations, estimated arrivals, and the active delivery; its waiting count excludes the active request. Workers stay seated; Delibird collects items from the print room, storage, stationery, and pantry before delivery.

## Run locally

With Node.js 20 or newer, open a terminal in this folder:

```sh
npm start
```

Open **http://localhost:5173**. No install, build, API key, or external runtime service is needed. Open through the server, not directly from Finder.

To continue in Codex, attach the extracted `delibird` folder as a local project. See [the desktop/CLI setup guide](docs/open-in-codex.md). Start with: “Read AGENTS.md, PROJECT_CONTEXT.md, README.md, and docs/study-design.md; preserve matching simulation behavior across interfaces.”

## Office and architecture

The 1520 × 880 pixel-art map follows the Engineering Hall second-floor overview and the updated D-wing plan. It includes Mahogany across D207 and the adjacent café area, both study rooms, and ten desks in A205 with 26 tables and counters overall. Furniture, unmarked door approaches, and room uses are illustrative. Delibird follows the shared corridor geometry and stops outside the assigned study room. Stairs and lifts are landmarks. The opening beside the D-wing corridor is left blank.

| File | Responsibility |
| --- | --- |
| `dist/index.html`, `dist/styles.css` | Structure and responsive map-first layout |
| `dist/app.js` | Playback, condition selection, ETA notices, event logs |
| `dist/map/art.js` | Office, furniture, seated workers, robot art |
| `dist/map/pixel-map.js` | PixiJS/Canvas rendering, map labels, camera |
| `dist/simulation/floor.js` | Second-floor geometry, destinations, and corridor waypoints |
| `dist/simulation/scenarios.js` | Locations, pickup sources, single-delay scripts, routes |
| `dist/simulation/engine.js` | Scheduling, movement, collection/handoff timing, ETA |
| `tests/simulation.test.mjs` | Study behavior and route checks |

PixiJS draws textures created from the original Canvas art. If WebGL is unavailable, Canvas draws the same assets and snapshots. Neither renderer chooses the delivery order. PixiJS 8.6.6 is vendored; retain `dist/vendor/PIXI-LICENSE.txt`.

## Scenarios and study links

- Urgency inserts an urgent request (Alex’s meeting printouts in Session A or Robin’s boxed coffee order in Session B) ahead of pending requests while protecting the current job.
- The participant starts last in the queue. Leo and Junho join one by one behind the participant. Claire also joins the back in Urgency.
- Route optimization compares routes when Claire’s new request arrives and places it ahead of yours because that shortens the remaining route.
- Every request includes a collection trip, eight seconds of collection, and a trip to the recipient. Coworker handoffs take 24 seconds. At the study room, Delibird waits until the participant selects **I’ve taken it** on the map.
- Both interfaces show identical robot movement and ETA, with ETA and arrival notices in the delivery panel and short labels above the robot during pickup and handoff. Baseline shows your delivery summary and a generic activity status that switches to delivering after your item is collected. Enhanced also shows the route, pickup details, queue, ranks, and delay rationale.

Session A delivers a snack sample with one delay at 5:00 elapsed. Session B delivers a confidential risk briefing with one delay at 3:00. Both items use the D202 pickup counter. With the current pickup, participant arrival is about 8:19–8:51 for urgency and about 8:37–8:41 for route optimization, depending on script and room. Delibird starts in the east corridor and travels about 40 seconds before its first pickup. Shared trials show real clock time in KST. See [study design and detailed scripts](docs/study-design.md), including the difference from the preliminary timing proposal.

```text
?study=1&scenario=urgency&condition=enhanced&session=A&room=D206&participant=P01
?study=1&scenario=efficiency&condition=baseline&session=B&room=D205&participant=P02
```

Open Study options using the header gear to switch baseline/explanation views and access session, scenario, study room, playback, restart, and change controls. The map expand button hides/restores the delivery panel. These camera changes do not change simulation timing or service order.

Demo playback advances 0.75 simulated seconds per real second, with optional 2×/4× controls. Study view runs in real time and hides researcher controls. A URL starts immediately; reloading starts a new simulation. Keep the trial tab open; elapsed time catches up after backgrounding. The researcher administers the task and 15-minute session separately. Physical robot, surveys, and screen recording are outside this prototype.

## Logs and integration

Study options supports condition switching, participant codes, study links, and one JSON export per selected trial. After each trial, use the same browser and site origin to open the demo homepage, then choose **Study options → Trial log → Export selected trial**. Local logs include script/session IDs, simulation events, condition, ETA changes, map interactions, page visibility, explanation viewport entry/exit, and successful Slack DM acceptance timestamps. These events describe availability and interaction. They cannot establish that a participant read the explanation or message. Use participant codes, not identifying details. History is bounded and stored locally under `mochi-events-v1`; that legacy key and `window.mochiDemo` alias remain for compatibility. The current adapter is `window.delibirdDemo`.

For a local shared-clock trial, follow the [trial smoke test](docs/slack-integration.md#local-shared-trial-smoke-test). The normal demo and existing study URLs still run locally in the browser. A shared trial link streams positions from the server and follows the same clock after refresh.

Request the assigned item in Slack with `/delibird request snack sample` (Session A) or `/delibird request confidential document` (Session B). The optional [Slack test setup](docs/slack-integration.md#connect-a-slack-test-workspace) uses the shared trial clock. The local Slack round trip was verified. Follow the [teammate hosting setup](docs/slack-integration.md#host-the-teammate-preview-on-render) for remote testing. Set `SLACK_MODERATOR_USER_IDS` to the comma-separated Slack member IDs of everyone who will assign trials. Use the [moderator Slack command](docs/slack-integration.md#assign-a-new-trial-from-slack) to change the session or interface between runs. Set `DELIBIRD_STUDY_ROOM` to `D206` for Wednesday or `D205` for Friday; it defaults to D206. Enable [automatic Slack DMs](docs/slack-integration.md#enable-automatic-slack-dms) for changes to the ETA and for arrival.

The moderator who uses `/delibird arm` receives a private **Ready for handoff** Slack DM when Delibird reaches the study room. The person waiting outside should arm the trial from their own account and enter when the cue arrives.

## Checks and limits

```sh
npm test
npm run check
```

Seventeen tests cover priority protection, one delay per script, efficiency gains, collection-before-arrival, deterministic behavior, completion, route geometry, invalid input, and server-backed trial startup and reconnect. Syntax and local asset references are checked too.

The latest layout could not be browser-tested in the editing environment because local serving and Chrome launch were blocked. See [verification notes](docs/verification.md) for required real-browser checks. The static `dist/` folder can be hosted normally; retain `.openai/hosting.json` for the existing Sites deployment identity.
