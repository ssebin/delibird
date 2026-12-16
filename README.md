# What About Me? Explaining Request Prioritization in Shared Delivery Robots

**CSI6501 · Human Robot Interaction · Fall 2026 · Yonsei University**

Minji Jung, Sebin Hwang, and Minjae Lee · Team Min2Bin

You have 30 minutes to review a snack. The sample was due at minute 14, but two urgent deliveries push it back to minute 25. **Would knowing why someone else went first make the wait feel fair?**

We built **Delibird**, a simulated shared office delivery robot, to explore that question. Users request an item in Slack, receive updates when the estimated time of arrival (ETA) changes, and follow Delibird on a live pixel-art map.

[25-second demo (MP4)](docs/delibird-demo.mp4) · [Figure (PDF)](docs/figures/delibird.pdf) · [Findings](#what-we-found) · [Run locally](#run-locally)

![Example Slack update and two views of the same delay. Both show a 14:20 arrival. The proposed view explains why the snack moved from third to fourth in line.](docs/figures/delibird.png)

*The Slack message is a reconstructed example. Both map screenshots show the first delay at 14:07. The accelerated demo follows the proposed interface through both delays and arrival at D206.*



https://github.com/user-attachments/assets/50089789-99db-44da-a533-01bae382fc7d



## One delay, two interfaces

Both interfaces use the same delivery order, robot movement, timing, and Slack alerts. Delibird finishes its current delivery before taking on an urgent request.

- **[Baseline](docs/delibird-baseline.png)** shows Delibird’s location, current activity, and the user’s ETA, following the familiar layout of delivery-tracking apps.
- **[Proposed](docs/delibird-enhanced.png)** adds the planned route, delivery sequence, queue position, and reason for each delay. In the figure, Alex needs coffee for a meeting, so the snack’s ETA moves from 14:14 to 14:20.

## How we studied waiting

In the **initial pilot**, two participants each tried both interfaces in separate 15-minute tasks. One-minute delays were easy to miss while working. One participant missed an ETA change entirely.

In the **revised study**, three new participants each used one interface for a 30-minute snack review. They could research and draft while waiting, but they needed the sample to finish. At minute 7, an urgent request moved the ETA from minute 14 to minute 20. At minute 16, a second request pushed it to minute 25. A researcher then delivered the snack by hand, leaving five minutes to finish.

We asked participants about the delay in a survey and interview. We also counted and timed Slack and map checks from screen recordings. These checks tell us when participants opened the interface, not where they looked.

## What we found

**All three participants noticed the delays. Only P04 identified why they happened, and P04 gave the service order the lowest fairness rating.** P04 understood the other request’s urgency but felt the robot had overlooked their own deadline.

| Participant | Interface | Fairness | Willingness to wait longer | Trust |
| --- | --- | ---: | ---: | ---: |
| P03 | Baseline | 3 | 5 | 6 |
| P04 | Proposed | 2 | 3 | 3 |
| P05 | Proposed | 4 | 6 | 4 |

*Ratings use a 1–7 scale. With one baseline participant and two proposed participants, these individual cases cannot establish an effect of the interface.*

The two people using the proposed interface had very different experiences. P04 ran out of work to do before the snack arrived. P05 found more reviews to research and enjoyed the extra time. P03 reported the highest trust, yet **all three would pick up the snack themselves next time**.

For a future version, we would lead with a realistic arrival window, make remaining stops and delay reasons available on demand, and let users set a deadline, request a progress alert, or switch to self-pickup.

## Team

- **Minji Jung** designed the study protocol and recruited participants.
- **Sebin Hwang** implemented the Slack integration and live web map.
- **Minjae Lee** defined the evaluation criteria and designed the survey and interview questions.

We reviewed prior work, ran the sessions, and analyzed the data together.

## Run locally

From the repository root, use Node.js 20 or newer to start the demo.

```sh
npm start
```

Open [localhost:5173](http://localhost:5173). The demo runs without an install step, build, API key, or Slack connection.

Open **Study options** using the gear icon. Choose **Session A** and **Urgency** to replay the revised study. Switch between the baseline and explanation views to compare the same event. The proposed interface uses the identifier `enhanced` in study links and code.

## Implementation

The web map uses HTML, CSS, JavaScript, and PixiJS. A separate simulation engine decides delivery order and calculates movement and ETAs. For shared trials, a Node.js server keeps Slack notifications and the map on the same simulation clock.

[Study scripts](docs/study-design.md) · [Slack setup and hosting](docs/slack-integration.md) · [Verification notes](docs/verification.md)

<details>
<summary>Office map and source files</summary>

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

</details>

<details>
<summary>Scenarios, playback, and example study links</summary>

- Urgency prioritizes one request at each incident in Session A, or Robin’s boxed coffee order in Session B ahead of pending requests while protecting the current job.
- The participant starts last in the queue. Leo and Junho join one by one behind the participant. Claire also joins the back in Urgency.
- Route optimization compares routes when Claire’s new request arrives and places it ahead of yours because that shortens the remaining route.
- Every request includes a collection trip, a collection stop, and a trip to the recipient. Coworker handoffs usually take 24 seconds. At the study room, Delibird waits until the participant selects **I’ve taken it** on the map.
- Both interfaces show identical robot movement and ETA, with ETA and arrival notices in the delivery panel and short labels above the robot during pickup and handoff. Baseline shows your delivery summary and a generic activity status that switches to delivering after your item is collected. The proposed interface also shows the route, pickup details, queue, ranks, and delay rationale.

Session A with Urgency is the 30-minute snack pilot. The initial ETA is 14:00 elapsed. Urgent requests at 7:00 and 16:00 update it to 20:00 and 25:00 respectively. The snack arrives at 25:00 in D205 or D206. Delibird travels at a fixed 9.7 map pixels per second during the snack trial. Pickups take 30 seconds and coworker handoffs take about 28–31 seconds. Session A with route optimization retains its 5:00 change, and Session B retains its 3:00 change. Both items use the D202 pickup counter. Shared trials show clock times in KST. See [study design and detailed scripts](docs/study-design.md).

```text
?study=1&scenario=urgency&condition=enhanced&session=A&room=D206&participant=DEMO01
?study=1&scenario=efficiency&condition=baseline&session=B&room=D205&participant=DEMO02
```

Open Study options using the header gear to switch baseline/explanation views and access session, scenario, study room, playback, restart, and change controls. The map expand button hides/restores the delivery panel. These camera changes do not change simulation timing or service order.

Demo playback advances 0.75 simulated seconds per real second, with optional 2×/4× controls. Study view runs in real time and hides researcher controls. A URL starts immediately; reloading starts a new simulation. Keep the trial tab open; elapsed time catches up after backgrounding. The researcher administers the task and 30-minute snack session separately. Physical robot, surveys, and screen recording are outside this prototype.

</details>

<details>
<summary>Trial logs and Slack integration</summary>

The Study options menu supports condition switching, participant codes, study links, and one JSON export per selected trial. After each trial, use the same browser and site origin to open the demo homepage, then choose **Study options → Trial log → Export selected trial**. Local logs include script/session IDs, simulation events, condition, ETA changes, map interactions, page visibility, explanation viewport entry/exit, and successful Slack DM acceptance timestamps. These events describe availability and interaction. They cannot establish that a participant read the explanation or message. Use participant codes, not identifying details. History is bounded and stored locally under `mochi-events-v1`; that legacy key and `window.mochiDemo` alias remain for compatibility. The current adapter is `window.delibirdDemo`.

For a local shared-clock trial, follow the [trial smoke test](docs/slack-integration.md#local-shared-trial-smoke-test). The normal demo and existing study URLs still run locally in the browser. A shared trial link streams positions from the server and follows the same clock after refresh.

Request the assigned item in Slack with `/delibird request snack sample` (Session A) or `/delibird request confidential document` (Session B). The optional [Slack test setup](docs/slack-integration.md#connect-a-slack-test-workspace) uses the shared trial clock. The local Slack round trip was verified. Follow the [teammate hosting setup](docs/slack-integration.md#host-the-teammate-preview-on-render) for remote testing. Set `SLACK_MODERATOR_USER_IDS` to the comma-separated Slack member IDs of everyone who will assign trials. Use the [moderator Slack command](docs/slack-integration.md#assign-a-new-trial-from-slack) to change the session or interface between runs. Set `DELIBIRD_STUDY_ROOM` to `D206` for Wednesday or `D205` for Friday; it defaults to D206. Enable [automatic Slack DMs](docs/slack-integration.md#enable-automatic-slack-dms) for changes to the ETA and for arrival.

For the urgency snack pilot, Slack sends the same delay message and live map link in both conditions. Revised ETAs appear on the map, and the proposed map also shows the reason. The moderator who uses `/delibird arm` gets a private **Snack handoff soon** Slack DM about one minute before arrival and **Ready for handoff** at arrival. The person waiting outside should arm the trial from their own account and enter when the cue arrives.

</details>

<details>
<summary>Tests and verification</summary>

```sh
npm test
npm run check
```

Eighteen tests cover priority protection, the two snack delays and the retained single-delay scripts, efficiency gains, collection-before-arrival, deterministic behavior, completion, route geometry, invalid input, and server-backed trial startup and reconnect. Syntax and local asset references are checked too.

Headless Chrome verified the snack timing and pickup flow in both conditions with an accelerated clock. See [verification notes](docs/verification.md) for required real-browser checks. The standalone demo can be hosted as a static site from `dist/`.

</details>
