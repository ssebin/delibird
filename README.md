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

The world is 1600 × 800 logical pixels, with eight spaces and 26 tables: ten open-office desks, six lab desks, two conference tables, two reception tables, two lunch tables, and four new service counters. Artwork is original code-created pixel art. Fixed seating represents assigned desks, not live person tracking. Routes use corridor/aisle waypoints; update artwork and navigation together.

| File | Responsibility |
| --- | --- |
| `dist/index.html`, `dist/styles.css` | Structure and responsive map-first layout |
| `dist/app.js` | Playback, condition selection, ETA notices, event logs |
| `dist/map/art.js` | Office, furniture, seated workers, robot art |
| `dist/map/pixel-map.js` | PixiJS/Canvas rendering, map labels, camera |
| `dist/simulation/scenarios.js` | Locations, pickup sources, two-event scripts, routes |
| `dist/simulation/engine.js` | Scheduling, movement, collection/handoff timing, ETA |
| `tests/simulation.test.mjs` | Study behavior and route checks |

PixiJS draws textures created from the original Canvas art. If WebGL is unavailable, Canvas draws the same assets and snapshots. Neither renderer chooses the delivery order. PixiJS 8.6.6 is vendored; retain `dist/vendor/PIXI-LICENSE.txt`.

## Scenarios and study links

- Urgency inserts Alex’s printout request, then Erin’s adapter request, ahead of pending requests while protecting the current job.
- Route optimization moves Yuna ahead, then groups Leo and Junho ahead too. Each revision shortens total remaining travel while delaying You. It reorders existing requests, rather than simulating new nearby arrivals.
- Every request includes a collection trip, eight seconds of collection, the recipient trip, and 24 seconds of handoff.
- Both interfaces show identical movement, ETA, basic activity, and neutral ETA-update notices. Enhanced adds queue, ranks, and a short reason/consequence card. Baseline hides order and rationale.

Script A has incidents at 1:00 and 3:00 elapsed; B at 0:45 and 2:30. Actual participant arrival is about 10:51 for urgency and 11:16 for route optimization. See [study design and detailed scripts](docs/study-design.md), including the difference from the preliminary timing proposal.

```text
?study=1&scenario=urgency&condition=enhanced&session=A&participant=P01
?study=1&scenario=efficiency&condition=baseline&session=B&participant=P02
```

Open Study options using the header gear to switch baseline/explanation views and access scenario, playback, restart, and change controls. The map expand button hides/restores the delivery panel. These camera changes do not change simulation timing or service order.

Demo playback advances 0.75 simulated seconds per real second, with optional 2×/4× controls. Study view runs in real time and hides researcher controls. A URL starts immediately; reloading starts a new simulation. Keep the trial tab open; elapsed time catches up after backgrounding. The researcher administers the task and 15-minute session separately. Physical robot, surveys, and screen recording are outside this prototype.

## Logs and integration

Study options supports condition switching, participant codes, study links, and JSON export. Local logs include script/session IDs, simulation events, condition, ETA changes, map interactions, and page visibility. They do not measure gaze or establish attention. Use participant codes, not identifying details. History is bounded and stored locally under `mochi-events-v1`; that legacy key and `window.mochiDemo` alias remain for compatibility. The current adapter is `window.delibirdDemo`.

For a local shared-clock trial, follow the [trial smoke test](docs/slack-integration.md#local-shared-trial-smoke-test). The normal demo and existing study URLs still run locally in the browser. A shared trial link follows the server clock after refresh.

The optional [Slack test setup](docs/slack-integration.md#connect-a-slack-test-workspace) uses the shared trial clock. The local Slack round trip was verified. Follow the [teammate hosting setup](docs/slack-integration.md#host-the-teammate-preview-on-render) for remote testing. Enable [automatic Slack DMs](docs/slack-integration.md#enable-automatic-slack-dms) for changes to the ETA and for arrival.

## Checks and limits

```sh
npm test
npm run check
```

Twelve tests cover priority protection, two genuine delays, efficiency gains, collection-before-arrival, deterministic behavior, completion, route geometry, invalid input, and server-backed trial startup and reconnect. Syntax and local asset references are checked too.

The latest layout could not be browser-tested in the editing environment because local serving and Chrome launch were blocked. See [verification notes](docs/verification.md) for required real-browser checks. The static `dist/` folder can be hosted normally; retain `.openai/hosting.json` for the existing Sites deployment identity.
