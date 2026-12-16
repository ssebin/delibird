# What About Me? Explaining Request Prioritization in Shared Delivery Robots

**CSI6501 · Human Robot Interaction · Fall 2026**

Minji Jung, Sebin Hwang, and Minjae Lee · Team Min2Bin

You’re waiting for a snack. Seven minutes after you place your request, the estimated arrival changes from 14:14 to 14:20. What happened, and would knowing why make the extra wait feel fair?

**Delibird** is a shared delivery robot in a simulated pixel-art office. Our course project explores how explaining a change in delivery order affects people’s understanding of the decision and whether they find it acceptable.

[Download the accelerated demo (MP4)](docs/delibird-demo.mp4) · [Run locally](#run-locally) · [Study design](docs/study-design.md)



https://github.com/user-attachments/assets/50089789-99db-44da-a533-01bae382fc7d



## One delay, two interfaces

In the snack pilot, Alex needs a boxed coffee order for a meeting. Delibird finishes the delivery already in progress, then handles Alex’s request. Both interfaces show the same robot movement and arrival estimates. Only the information available to the person waiting changes.

| Baseline | Enhanced |
| --- | --- |
| [![Baseline map with the revised 14:20 arrival time](docs/delibird-baseline.png)](docs/delibird-baseline.png) | [![Enhanced map with the reason for the six-minute delay](docs/delibird-enhanced.png)](docs/delibird-enhanced.png) |
| Shows the updated arrival time and Delibird’s current activity. | Also shows the route, delivery queue, and why the snack moved from third to fourth in line. |

The accelerated demo follows the enhanced interface through two urgent requests and the snack’s arrival at D206. The simulation clock advances in jumps and pauses at key moments.

## Run locally

With Node.js 20 or newer, open a terminal in this folder:

```sh
npm start
```

Open **http://localhost:5173**. No install, build, API key, or external runtime service is needed. Open through the server, not directly from Finder.

## Office and architecture

The 1520 × 880 pixel-art map follows the Engineering Hall second-floor overview and the updated D-wing plan. It includes Mahogany across D207 and the adjacent café area, both study rooms, and ten desks in A205 with 26 tables and counters overall. Furniture, unmarked door approaches, and room uses are illustrative. Delibird follows the shared corridor geometry and stops outside the assigned study room. Stairs and lifts are landmarks. The opening beside the D-wing corridor is left blank.

| File | Responsibility |
| --- | --- |
| `dist/index.html`, `dist/styles.css` | Structure and responsive map-first layout |
| `dist/app.js` | Playback, condition selection, ETA notices, event logs |
| `dist/map/art.js` | Office, furniture, seated workers, robot art |
| `dist/map/pixel-map.js` | PixiJS/Canvas rendering, map labels, camera |
| `dist/simulation/floor.js` | Second-floor geometry, destinations, and corridor waypoints |
| `dist/simulation/scenarios.js` | Locations, pickup sources, study timing and priority scripts, routes |
| `dist/simulation/engine.js` | Scheduling, movement, collection/handoff timing, ETA |
| `tests/simulation.test.mjs` | Study behavior and route checks |

PixiJS draws textures created from the original Canvas art. If WebGL is unavailable, Canvas draws the same assets and snapshots. Neither renderer chooses the delivery order. PixiJS 8.6.6 is vendored; retain `dist/vendor/PIXI-LICENSE.txt`.

## Scenarios and study links

- Urgency prioritizes one request at each incident in Session A, or Robin’s boxed coffee order in Session B ahead of pending requests while protecting the current job.
- The participant starts last in the queue. Leo and Junho join one by one behind the participant. Claire also joins the back in Urgency.
- Route optimization compares routes when Claire’s new request arrives and places it ahead of yours because that shortens the remaining route.
- Every request includes a collection trip, a collection stop, and a trip to the recipient. Coworker handoffs usually take 24 seconds. At the study room, Delibird waits until the participant selects **I’ve taken it** on the map.
- Both interfaces show identical robot movement and ETA, with ETA and arrival notices in the delivery panel and short labels above the robot during pickup and handoff. Baseline shows your delivery summary and a generic activity status that switches to delivering after your item is collected. Enhanced also shows the route, pickup details, queue, ranks, and delay rationale.

Session A with Urgency is the 30-minute snack pilot. The initial ETA is 14:00 elapsed. Urgent requests at 7:00 and 16:00 update it to 20:00 and 25:00 respectively. The snack arrives at 25:00 in D205 or D206. Delibird travels at a fixed 9.7 map pixels per second during the snack trial. Pickups take 30 seconds and coworker handoffs take about 28–31 seconds. Session A with route optimization retains its 5:00 change, and Session B retains its 3:00 change. Both items use the D202 pickup counter. Shared trials show clock times in KST. See [study design and detailed scripts](docs/study-design.md).

```text
?study=1&scenario=urgency&condition=enhanced&session=A&room=D206&participant=P01
?study=1&scenario=efficiency&condition=baseline&session=B&room=D205&participant=P02
```

Open Study options using the header gear to switch baseline/explanation views and access session, scenario, study room, playback, restart, and change controls. The map expand button hides/restores the delivery panel. These camera changes do not change simulation timing or service order.

Demo playback advances 0.75 simulated seconds per real second, with optional 2×/4× controls. Study view runs in real time and hides researcher controls. A URL starts immediately; reloading starts a new simulation. Keep the trial tab open; elapsed time catches up after backgrounding. The researcher administers the task and 30-minute snack session separately. Physical robot, surveys, and screen recording are outside this prototype.

## Logs and integration

Study options supports condition switching, participant codes, study links, and one JSON export per selected trial. After each trial, use the same browser and site origin to open the demo homepage, then choose **Study options → Trial log → Export selected trial**. Local logs include script/session IDs, simulation events, condition, ETA changes, map interactions, page visibility, explanation viewport entry/exit, and successful Slack DM acceptance timestamps. These events describe availability and interaction. They cannot establish that a participant read the explanation or message. Use participant codes, not identifying details. History is bounded and stored locally under `mochi-events-v1`; that legacy key and `window.mochiDemo` alias remain for compatibility. The current adapter is `window.delibirdDemo`.

For a local shared-clock trial, follow the [trial smoke test](docs/slack-integration.md#local-shared-trial-smoke-test). The normal demo and existing study URLs still run locally in the browser. A shared trial link streams positions from the server and follows the same clock after refresh.

Request the assigned item in Slack with `/delibird request snack sample` (Session A) or `/delibird request confidential document` (Session B). The optional [Slack test setup](docs/slack-integration.md#connect-a-slack-test-workspace) uses the shared trial clock. The local Slack round trip was verified. Follow the [teammate hosting setup](docs/slack-integration.md#host-the-teammate-preview-on-render) for remote testing. Set `SLACK_MODERATOR_USER_IDS` to the comma-separated Slack member IDs of everyone who will assign trials. Use the [moderator Slack command](docs/slack-integration.md#assign-a-new-trial-from-slack) to change the session or interface between runs. Set `DELIBIRD_STUDY_ROOM` to `D206` for Wednesday or `D205` for Friday; it defaults to D206. Enable [automatic Slack DMs](docs/slack-integration.md#enable-automatic-slack-dms) for changes to the ETA and for arrival.

For the urgency snack pilot, Slack sends the same delay message and live map link in both conditions. Revised ETAs appear on the map, and the enhanced map also shows the reason. The moderator who uses `/delibird arm` gets a private **Snack handoff soon** Slack DM about one minute before arrival and **Ready for handoff** at arrival. The person waiting outside should arm the trial from their own account and enter when the cue arrives.

## Checks and limits

```sh
npm test
npm run check
```

Eighteen tests cover priority protection, the two snack delays and the retained single-delay scripts, efficiency gains, collection-before-arrival, deterministic behavior, completion, route geometry, invalid input, and server-backed trial startup and reconnect. Syntax and local asset references are checked too.

Headless Chrome verified the snack timing and pickup flow in both conditions with an accelerated clock. See [verification notes](docs/verification.md) for required real-browser checks. The standalone demo can be hosted as a static site from `dist/`.
