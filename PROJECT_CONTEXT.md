# Delibird project context

## Product and research

Delibird is a course HRI prototype for Team Min2Bin, not a production robot tracker. Working topic: **What About Me? Understanding and Accepting Service Prioritization in a Shared Office Robot.** The pilot explores the difference between understanding a shared-service decision and judging it fair or acceptable. See docs/study-design.md for the updated framing, protocol caveats, actual script timing, and questionnaire suggestions.

The current pilot has three participants, one baseline and two enhanced. Each completes one 30-minute snack-report session with the urgency script. Use observations to assess task feasibility and how participants respond to ETA changes.

## Current visual direction

- Product and robot name: Delibird.
- Cozy original top-down pixel-art office; do not copy Stardew assets.
- Latest user request supersedes the old left-queue preference: map canvas fills the browser tab, with a floating delivery panel on the **right** and a bottom sheet on phones. Camera fit reserves room around overlays. Header gear opens Study options, including demo playback controls. Sequence rows show items, collection sources, destinations, active phase, and engine-derived ETAs; waiting count excludes the active job.
- 1520 × 880 Engineering Hall second-floor pixel-art plan based on the whole-floor diagram and the updated D-wing photo. The D wing is oriented against D201/D202 and the south connector. Mahogany spans D207 and the adjoining café area. The opening beside the D-wing corridor is left blank. Room interiors and unmarked door approaches are illustrative.
- Study handoff destinations are D206 for Wednesday and D205 for Friday. Select the room in Study options for the local demo or use `DELIBIRD_STUDY_ROOM` on the Slack server. Both use second-floor corridors only. Stairs and lifts are landmarks.
- A205 has ten desks, and the map has 26 tables and counters in total. Workers occupy fixed stylized seats. The Session A urgency script uses a fixed travel speed, 30-second pickups, and coworker handoffs of about 28–31 seconds. Other scripts use eight-second pickups and 24-second coworker handoffs, and the participant handoff waits for confirmation on the map.

## Implementation

Buildless HTML/CSS/native JavaScript; vendored PixiJS 8.6.6 with MIT license, original Canvas-created art, WebGL with Canvas compatibility. Run `npm start`, no install. Keep setup simple.

DeliverySimulation is the source of scheduling, movement, collection phases, incidents, and ETAs. Rendering consumes snapshots. Never interrupt the collection/delivery already underway. Both interfaces use identical simulation and art, including generic pickup and handoff labels and ETA and arrival notices in the delivery panel. The opening route starts in the east corridor and takes about 25 seconds to reach the first pickup in Session A urgency and 40 seconds in the other scripts. Baseline shows the robot position, personal ETA, and generic activity. It hides the route, coworker labels, pickup details, queue, ranks, and reasons.

The participant starts last in the queue. Leo and Junho join the back at 0:45 and 1:15 without changing the participant’s ETA. In Urgency, Claire joins the back at 1:45. In Efficiency, Claire’s arrival triggers the route check. Session A urgency starts with a 14:00 elapsed ETA. Alex’s boxed coffee order at 7:00 moves it to 20:00. Erin’s presentation adapter at 16:00 moves it to 25:00. The snack arrives at 25:00 in either room. The engine uses a constant 9.7 map pixels per second while moving and includes the prioritized trips and coworker handoffs in the ETA. Session A efficiency keeps its 5:00 delay. Session B keeps its 3:00 delay. Slack and the shared map use the same real start time for delivery times and display KST. The study header shows live KST independently of the trial. Session A assigns the snack sample; Session B assigns the fictional confidential risk briefing. Both are staged at D202. Configured Slack moderators can arm a fresh session per rostered Slack member without a redeploy. Assignments reset when the server restarts.

Demo playback is 0.75× real time; `study=1` is real time and hides controls. `session=A|B` chooses timing script and is included in generated links/logs. Loading/reloading a legacy study URL starts a new local run. A shared `?trial=…` link streams an existing server-owned trial, with polling as a fallback. The participant confirms pickup on the map after the physical handoff. The Slack moderator who armed the trial gets a private arrival cue in either condition and a heads-up at about 24:00 for the urgency snack trial. There is no trial countdown, questionnaire, or task administration.

## Integration and remaining work

The optional Slack command adapter is implemented. The user verified the local Slack request and map round trip. The user deployed the hosted teammate preview on Render and reported fixing the Slack connection. One Node server owns in-memory shared trial clocks and event history. There is no database or real robot telemetry. The adapter shares the trial store with the map; automatic delay and arrival DMs are implemented and were verified by the user in hosted enhanced mode with the earlier script. Live verification of this timing and clock revision is pending. Never put tokens in static files. See docs/slack-integration.md.

Run `npm test` and `npm run check` after functional changes. Eighteen automated tests currently pass, including precise snack-pilot timing, single-delay scheduling, collection-before-delivery, efficiency gains, deterministic timing, and route-center collision checks against furniture/walls. They are not physical footprint/path-planning validation.

Headless Chrome verified the snack map’s ETA updates and pickup confirmation in both conditions with an accelerated clock. See docs/verification.md. Review desktop/mobile layout, artwork/seat alignment, and real-device study startup before participant use. Browser logs measure interaction and explanation viewport exposure. Slack timestamps record API acceptance. Export one session at a time from Study options. Screen recording is an external researcher task.
