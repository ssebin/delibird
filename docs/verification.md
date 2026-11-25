# Verification

## Current automated results

`npm test`: 18 tests pass. `npm run check`: JavaScript syntax and local asset references pass.

Coverage includes active-delivery protection; genuine ETA increases at the scripted change in A/B and urgency/optimization; strictly reduced remaining route length at each script’s optimization change; collection events before delivery arrival for every request; deterministic states/events across frame sizes; complete unique delivery sequences; orthogonal destination routes; invalid clock/scenario input; and sampled route-center checks against declared furniture/wall rectangles. These checks do not validate robot footprint clearance or visual layering.

The old walking-coworker test was removed because ambient walking was removed. All workers now use fixed seats. The map has 26 tables and counters, including 10 desks in A205. Current ETA examples are in docs/study-design.md; earlier 2nd→3rd examples and browser claims from the old layout are obsolete.

## Browser verification limitation

In this editing session `npm start` was attempted but the environment rejected the network listener with `listen EPERM` on port 5173. Headless Chrome launch also exited before startup. No browser automation connector is available. Consequently the current layout, seated sprites, collection animation, and PixiJS/Canvas appearance have not been visually verified. Automated checks passing is not a substitute for that verification.

## Required real-browser flow

1. Run `npm start`; inspect at 1440×900, 1024×768, 768 px, and 375 px. Check the canvas fills the tab, the delivery panel floats on the right with independent scrolling, phones use a bottom panel, and there is no horizontal overflow. Fit must frame the building itself, keep D-wing landmarks visible outside the panel, and show the floor plan inside its warm gray-green map frame. Check that Engineering Hall and the map tools share a row above the floor art, the tools stay clickable, and neither the fitted nor zoomed map covers the row. Check that baseline status appears beside the delivery summary, and that the summary groups the item, destination, ETA, and wait without a left stripe on selected cards.
2. Confirm the ten desks in A205, café furniture, room numbers, and D-wing handoff markers. Check the D205 and D206 approaches against the building with the study team.
3. Run each scenario through the scripted change. Verify collection pauses at the named source, delivery/handoff at the recipient, natural progression, and useful terse queue/reason copy. Verify pause/replay through the header gear → Study options and all delivered states. Confirm each sequence row shows the item, source, destination, and estimated arrival; the waiting count excludes the active delivery.
4. Toggle baseline/enhanced at the same simulation time. Check that baseline shows the live robot and ETA, then changes its generic status to delivering once the participant’s item is collected. Queue, route marks, coworker labels, pickup details, and reasons appear only in enhanced. Map geometry, seated sprites, movement, ETA, and neutral ETA notice should match.
5. Test zoom, fit, keyboard/drag pan, Find my desk, and hide/restore delivery panel. Confirm labels stay aligned, focus indicators remain visible, and reduced-motion preferences freeze decorative animation without altering delivery timing.
6. Open A/B study URLs. Confirm researcher controls are hidden and one elapsed real second advances one simulation second. Session A urgency should produce two queue-change events. Session A efficiency and Session B should each produce one; reload restarts, so do not reload during a trial.
7. Export logs: check scriptId, participant/session code, the expected queue-change events, collection events, visibility actions, and baseline/enhanced condition. Logs are not gaze. Screen recording is not implemented.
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

Twelve tests and `npm run check` pass. A stubbed Slack API verifies private channel selection, one ETA message and one arrival message per trial, condition-specific text, independent recipients, and retry behavior without a map request. The live Slack permissions and notification flow still need a fresh deployed trial.


## Single delay and real-clock labels

A/B issue one genuine delay at 300/180 seconds and preserve the active delivery. Tests also cover the shared start timestamp, ETA DMs across KST midnight, and one arrival DM. The previous hosted enhanced flow was verified by the user, including both then-configured delays and arrival. The updated timing and labels still need a hosted browser and Slack rehearsal.

## Second-floor study map

The geometry test samples both room configurations through corridor routes and checks every sampled point against room interiors. The single-delay test covers both scripts, both incident types, and both study rooms. Slack tests cover a D205 snack request confirmation, plus snack and confidential risk briefing updates and arrivals. Check that the open-to-1F space remains blank and the pickup status stays in the delivery panel. The overlay and building landmarks need a real-browser comparison with the supplied plans. Door approaches inferred from the drawings need an on-site check before the pilot.


## Shared map motion

Shared links blend consecutive nearby positions along straight segments. Turns, stops, and reconnects draw the latest authoritative position. The simulation speed at the time of this check was 20 map pixels per second in both conditions. Automated coverage checks interpolation boundaries and updated ETA behavior. Browser verification of the updated motion remains pending.


## Participant handoff and Slack item commands

Tests cover both item-specific Slack commands, rejection of the wrong item, arrival without automatic completion, an early confirmation rejection, and one confirmation event across duplicate submissions. Rehearse the hosted flow with the map closed until the arrival DM. Open the map, verify the alert remains visible after refresh, wait at least 30 seconds and confirm that the robot stays parked, then select **I’ve taken it** and verify that it resumes.


## Hosted map streaming

The shared map first connects via server-sent events and falls back to polling if the stream stalls. A handler test checks pushed snapshots, reconnect revision, and baseline redaction. After deploy, rehearse the same Slack trial URL on the study network and check motion through turns and the handoff. The simulation speed and ETA calculations are unchanged by the transport.


## Pilot log export

Automated checks cover one-trial JSON grouping, filenames, event deduplication, and Slack acceptance timing with a stubbed API. In browser rehearsal, export two sessions from the same browser, verify each export contains only its selected trial, then scroll the enhanced explanation into and out of view and check both viewport events. Confirm the export includes the Slack acceptance timestamps after the map has synced.


## Moderator trial assignment

Seventeen tests pass. Automated coverage checks moderator and workspace permissions, roster limits, keeping a running trial intact, starting a fresh session after pickup, and sending notifications for the new assignment. Rehearse arming trials from two moderator accounts in the Slack workspace after setting `SLACK_MODERATOR_USER_IDS`.

Automated Slack coverage also checks that the arming moderator gets one private handoff cue at the participant arrival, with the room and item. Rehearse the cue on the outside moderator’s phone after deployment and verify it arrives alongside the map’s handoff prompt.

## Pilot robot labels and opening route

All 17 tests and `npm run check` pass. Engine tests verify movement at 39 seconds and the first pickup at 40 seconds in both rooms, scripts, and incident types. Headless Chrome verified the local study flow in baseline at 390 × 844 and enhanced at 1280 × 800 using an accelerated clock. Checks covered the robot labels, the ETA notice and arrival confirmation in the delivery panel, and pickup confirmation. Hosted Slack was outside this test.

Headless Chrome verified the Session B enhanced explanation and Robin’s boxed coffee order label after triggering the priority change. Automated Slack tests verified that the enhanced ETA DM includes the coffee explanation.

The staggered queue checks confirm the participant starts last and that each new request appends without changing the participant’s ETA. Headless Chrome verified the Session B enhanced queue and Claire’s move ahead at the 3-minute optimization incident.

For the revised Efficiency trigger, headless Chrome verified that Claire is absent before 3:00 in Session B and first appears ahead of the participant alongside the ETA update. Engine tests cover the same arrival-triggered route check at both session times and verify that the active delivery continues.

Claire’s move to A203 was checked in both sessions, both incident types, and both study rooms. The route tests verify corridor clearance and confirm the Efficiency reorder saves 247 map pixels while preserving the relative order of all other requests. Headless Chrome verified the A203 queue entry and A201-to-A203 explanation.


## Two-delay snack pilot

Engine tests verify the 14:00 initial ETA, changes to 20:00 and 25:00 at 7:00 and 16:00, and arrival at 25:00 in D205 and D206. The active delivery continues through both changes. Slack tests with a stubbed API verify two ETA updates and one arrival for the snack trial.

Headless Chrome verified both map conditions in D205 using an accelerated study clock, baseline at 390 × 844 and enhanced at 1280 × 800. Both displayed the two revised ETAs and supported pickup confirmation. The enhanced map displayed Alex’s and Erin’s explanations. Hosted Slack and a real-time rehearsal are pending.


## Snack travel and moderator advance cue

Engine tests cover unchanged snack ETAs with slower travel and eight-second pickups. Stubbed Slack tests cover identical delay text in both conditions, a private heads-up for the arming moderator at 24:00, and one arrival cue at 25:00. Headless Chrome verified both revised ETAs and pickup confirmation in D205 in both conditions with an accelerated clock. Hosted Slack still needs rehearsal.

## One urgent request per incident

All 18 tests and the syntax and asset checks pass. Engine checks verify exactly one insertion at each incident, constant travel speed before and after both delays, 30-second pickups, coworker handoffs within three seconds of 30 seconds, route clearance, and arrival at 25:00 in either study room. Headless Chrome verified the two ETA updates and snack pickup in both conditions in D205 with an accelerated clock.
