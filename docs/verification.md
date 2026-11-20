# Verification

## Current automated results

`npm test`: ten tests pass. `npm run check`: JavaScript syntax and local asset references pass.

Coverage includes active-delivery protection; genuine ETA increases at both scripted changes in A/B and urgency/optimization; strictly reduced remaining route length at both optimization changes; collection events before delivery arrival for every request; deterministic states/events across frame sizes; complete unique delivery sequences; orthogonal destination routes; invalid clock/scenario input; and sampled route-center checks against declared furniture/wall rectangles. These checks do not validate robot footprint clearance or visual layering.

The old walking-coworker test was removed because ambient walking was removed. All workers now use fixed seats. Eight spaces, 26 tables, 10 open-office desks. Current ETA examples are in docs/study-design.md; earlier 2nd→3rd examples and browser claims from the old layout are obsolete.

## Browser verification limitation

In this editing session `npm start` was attempted but the environment rejected the network listener with `listen EPERM` on port 5173. Headless Chrome launch also exited before startup. No browser automation connector is available. Consequently the current layout, seated sprites, collection animation, and PixiJS/Canvas appearance have not been visually verified. Automated checks passing is not a substitute for that verification.

## Required real-browser flow

1. Run `npm start`; inspect at 1440×900, 1024×768, 768 px, and 375 px. Check the canvas fills the tab, the delivery panel floats on the right with independent scrolling, phones use a bottom panel, and there is no horizontal overflow. Fit must keep all eight rooms visible outside the panel.
2. Confirm all ten open-office desks and 26 total tables/counters, fixed seated workers, readable names, and new annex doors/counters. Check robot routes against furniture visually, especially Junho’s desk aisle and the service annex.
3. Run each scenario through both changes. Verify collection pauses at the named source, delivery/handoff at the recipient, natural progression, and useful terse queue/reason copy. Verify pause/replay through the header gear → Study options and all delivered states. Confirm each sequence row shows the item, source, destination, and estimated arrival; the waiting count excludes the active delivery.
4. Toggle baseline/enhanced at the same simulation time. Queue, rank pills/map ranks, and reasons must disappear in baseline. Map geometry, people, movement, ETA, and neutral ETA notice must match. The current route itself can reveal the active job; this is intentional common information.
5. Test zoom, fit, keyboard/drag pan, Find my desk, and hide/restore delivery panel. Confirm labels stay aligned, focus indicators remain visible, and reduced-motion preferences freeze decorative animation without altering delivery timing.
6. Open A/B study URLs. Confirm researcher controls are hidden and one elapsed real second advances one simulation second. A/B should each produce two events; reload restarts, so do not reload during a trial.
7. Export logs: check scriptId, participant/session code, two queue events, collection events, visibility actions, and baseline/enhanced condition. Logs are not gaze. Screen recording is not implemented.
8. Repeat on a WebGL-capable browser and with Canvas fallback. Review startup, performance, and task handoff on the actual study devices.

Slack, physical localization, task administration, and questionnaires remain outside the current prototype. Review the study protocol before recruiting participants.

## Slower default preview

Default demo playback now advances 0.75 simulation seconds per real second (previously three), making visible robot travel four times slower than the previous preview. Collection, handoff, ETA updates, and scripted events slow together. Study mode remains real time, with unchanged simulated routes, incident times, and ETAs. `npm test` and `npm run check` pass after this change; browser appearance remains unverified under the environment limitation above.

## Full-tab interface update

The map canvas now covers the tab behind a floating header, delivery panel, and map tools. Camera fit reads responsive overlay insets; expanding the map recalculates the camera. Both renderers use the same camera and simulation snapshots. On phones the delivery panel floats at the bottom. Demo controls moved into Study options. Active queue tags distinguish travel to pickup, collection, delivery travel, and handoff; item names and pending counts are explicit.

After this update, `npm test` (eight tests) and `npm run check` pass. Browser verification was attempted again: the server listener returned EPERM and installed headless Chrome exited with code 134 before startup. The new full-tab layout and visible interactions therefore remain unverified in a browser.


## Shared trial clock

Ten tests pass, including trial startup, duplicate start, session isolation, revision catch-up, and the HTTP handler exercised directly. `npm run check` passes. The local listener again returned EPERM, so the new shared trial map flow still needs a real-browser pass. Follow the smoke test in [Slack integration notes](slack-integration.md#local-shared-trial-smoke-test).

## Slack command adapter

Eleven tests and `npm run check` pass. The command test uses the real trial store with stubbed Slack acknowledgement and reply functions. It checks workspace and user access, private replies, engine ETA formatting, the shared link, and duplicate starts. The shared map refresh was confirmed by the user on their machine. This environment could not resolve the npm registry during the Bolt install, and no live Slack round trip was run. Follow the [Slack test setup](slack-integration.md#connect-a-slack-test-workspace) to verify the connection and link from Slack.


## Hosted teammate preview

Automated tests exercise separate Slack member trials, private HTTPS links, hosted HTTP write rejection, and hosted baseline redaction. The user confirmed the local Slack-to-map flow. The user deployed the service to Render. The different-laptop test remains unverified here.

## Slack ETA and arrival DMs

Twelve tests and `npm run check` pass. A stubbed Slack API verifies private channel selection, two ETA messages and one arrival message per trial, condition-specific text, independent recipients, and retry behavior without a map request. The live Slack permissions and notification flow still need a fresh deployed trial.
