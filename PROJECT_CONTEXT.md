# Delibird project context

## Product and research

Delibird is a course HRI prototype for Team Min2Bin, not a production robot tracker. Sebin handles the map; Minji handles the planned Slack integration; Minjae handles study design. Working topic: **What About Me? Understanding and Accepting Service Prioritization in a Shared Office Robot.** The pilot explores the difference between understanding a shared-service decision and judging it fair or acceptable. See docs/study-design.md for the updated framing, protocol caveats, actual script timing, and questionnaire suggestions.

Four participants, incident type between participants (urgency/route optimization), baseline/proposed within participants, counterbalanced interface order. Treat this as an exploratory pilot, not a confirmatory effects or correlations study. The text+queue intervention cannot isolate the contribution of each component. Supplied literature summaries have not been independently verified in this coding session.

## Current visual direction

- Product and robot name: Delibird.
- Cozy original top-down pixel-art office; do not copy Stardew assets.
- Latest user request supersedes the old left-queue preference: map canvas fills the browser tab, with a floating delivery panel on the **right** and a bottom sheet on phones. Camera fit reserves room around overlays. Header gear opens Study options, including demo playback controls. Sequence rows show items, collection sources, destinations, active phase, and engine-derived ETAs; waiting count excludes the active job.
- 1600 × 800 world, eight spaces, **26 tables**: original 10 open-office desks, 6 lab desks, 2 conference tables, 2 reception tables, 2 break-room tables, plus 4 service counters.
- New print/storage and pantry/stationery annex connects to the central corridor.
- Workers occupy fixed seats and never walk around. They represent an assigned seating plan, not live location data. Thirteen background coworkers plus nine named recipients are rendered in both conditions.
- Delibird travels to each request's collection source, pauses eight seconds, then delivers with a 24-second handoff. Route to Junho now follows a desk aisle rather than the old desk-edge coordinate.

## Implementation

Buildless HTML/CSS/native JavaScript; vendored PixiJS 8.6.6 with MIT license, original Canvas-created art, WebGL with Canvas compatibility. Run `npm start`, no install. Keep setup simple.

DeliverySimulation is the source of scheduling, movement, collection phases, incidents, and ETAs. Rendering consumes snapshots. Never interrupt the collection/delivery already underway. Both interfaces use identical simulation and art. Baseline hides queue/ranks/reasons, retaining neutral ETA notices, map, and basic activity information.

Scripts A and B each have two events of the assigned incident type. Times: A at 60/180 seconds; B at 45/150. Urgency inserts Alex then Erin. Route optimization reorders existing pending requests in two steps; both reduce total remaining route distance but delay the participant. No new efficiency requests or batch loading are implemented. Actual pen arrival: urgency 651.33 seconds; optimization 676.44 seconds. These are derived timings, not the preliminary exact ETA-jump examples.

Demo playback is 0.75× real time; `study=1` is real time and hides controls. `session=A|B` chooses timing script and is included in generated links/logs. Loading/reloading a legacy study URL starts a new local run. A shared `?trial=…` link reads an existing server-owned trial instead. There is no trial countdown, questionnaire, task administration, or physical handoff integration.

## Integration and remaining work

The optional Slack command adapter is implemented. The user verified the local Slack request and map round trip. The user deployed the hosted teammate preview on Render and reported fixing the Slack connection. One Node server owns in-memory shared trial clocks and event history. There is no database or real robot telemetry. The adapter shares the trial store with the map; automatic ETA and arrival DMs are implemented and await live verification with the additional Slack scopes. Never put tokens in static files. See docs/slack-integration.md.

Run `npm test` and `npm run check` after functional changes. Twelve automated tests currently pass, including two-event scheduling, collection-before-delivery, efficiency gains, deterministic timing, and route-center collision checks against furniture/walls. They are not physical footprint/path-planning validation.

The current environment blocked the local server listener and Chrome launch, so the latest layout and both renderer paths have **not** been visually verified. See docs/verification.md. Review desktop/mobile layout, artwork/seat alignment, and real-device study startup before participant use. Browser logs measure interaction/visibility, not gaze. Screen recording is an external researcher task.
