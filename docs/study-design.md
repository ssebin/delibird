# Delibird: understanding a decision without accepting it

## Recommended framing

Working title: **What About Me? Understanding and Accepting Service Prioritization in a Shared Office Robot.**

A user can understand why someone else receives service first and still find the decision unfair. Focus the pilot on this distinction: how a waiting user interprets an individual cost imposed for another person's urgency or the group's efficiency. Showing a queue and a short reason is the design intervention, rather than an assumption that explainability should increase trust.

The supplied related-work summaries already include office delivery explanations, task interleaving, queuing, and service rejection. Do not claim that explaining delivery delays itself is novel. This framing is a proposed focus, not a verified literature-gap claim; the supplied papers still need full-text review before the report makes novelty claims.

Suggested questions:

1. How do map/ETA and map/ETA plus service order and reasons support users' understanding and judgments of fairness when their delivery is deferred?
2. When do participants understand the scheduling rule but consider the outcome unacceptable, and what reasons do they give under urgency and route optimization?
3. What information do participants use or ignore while doing another task, and what information would help them decide whether to continue waiting or collect the item themselves?

Treat mental effort, trust, progress, and reuse as supporting descriptions, not five additional effects the pilot must establish. With four participants and two in each incident group, report individual trajectories, paired interface comparisons, coded explanations, and interview themes. Do not infer population effects, meaningful correlations, or an interface-by-incident interaction. This is an exploratory design pilot; a later study can test a narrower hypothesis with an appropriate sample.

The proposed interface combines text and queue visualization. This design cannot isolate their separate causal effects. Interview questions can explore perceived contributions, but cannot establish which component caused a change.

## Session structure

Keep incident type between participants and interface within participants as proposed. Counterbalance baseline/proposed order within each incident group. Use script A for the first task and script B for the second, consistently across participants. The current scripts vary incident timing, not office geography, policy, or movement speed.

The second session may benefit from policy learning. Counterbalancing helps but cannot remove this with four participants; ask what they inferred from the first session. Incident comparisons are descriptive and are also affected by different requests and routes. With the shared D202 pickup route, route optimization takes about 70–97 seconds longer than urgency. Motive, queue changes, and routes still differ across incident groups.

A suggested schedule is 5 min introduction, 15 min session A, 3 min survey, 15 min session B, 3 min survey, and 10 min interview (51 min, with remaining time for transitions). The researcher hands over the physical item when the arrival alert appears. The participant then confirms pickup on the map. Coordinate the tasks, surveys, and 15-minute session limit manually. The hosted enhanced Slack request, ETA updates, and arrival DM were verified by the team on the earlier script.

The planned product-development tasks are a snack review in Session 1 and a fictional confidential product-launch risk briefing in Session 2. Give participants short preparation materials while waiting and provide the physical sample or sealed briefing at simulated arrival. Match the reading and response workload in rehearsal. Task and session order are linked, and each interface appears with both tasks within each incident group. Delibird assigns the item by session. The moderator can arm Session B from Slack after the participant confirms pickup in Session A. Export the first trial before continuing.

Do not force constant map viewing. Permit normal task/map switching. Explain that the office and movement are simulated and workers are represented at fixed assigned seats. Neither the seating plan nor logs constitute live person tracking.

## Implemented scripts

The queue starts with Maya → Hana → Jisoo → You. Leo and Junho join the back at 0:45 and 1:15 elapsed without changing the participant’s ETA. In Urgency, Claire joins the back at 1:45. In Efficiency, Claire arrives at the scripted delay time and the engine compares placing her at the back with the shorter route before updating the queue. Delibird starts in the east corridor and reaches its first pickup about 40 seconds into the trial. It performs an 8-second collection at each request's source, follows the corridor/aisle route, then waits 24 seconds for simulated coworker handoffs. For the participant, the map shows an arrival alert and Delibird waits until they select **I’ve taken it**. Arrival and confirmation have separate event timestamps. The snack sample (A) and confidential risk briefing (B) are both staged at the D202 pickup counter and delivered outside the configured study room (D206 Wednesday, D205 Friday). Other pickups include A219, A201, and Mahogany (D207).

| Session | Single delay | Active delivery at the change |
| --- | --- | --- |
| A | 5:00 elapsed | Jisoo |
| B | 3:00 elapsed | Hana |

Urgency inserts a request immediately after the active delivery. In A, Alex needs printouts for a meeting starting soon. In B, Robin needs a boxed coffee order before an event opens in A215. Both items are staged at the A219 pickup point and handed off outside A215. Route optimization reorders the remaining requests when Claire joins, placing her ahead of the participant and saving 247 logical pixels of remaining travel in each script. Claire’s materials are collected from A201 and delivered outside nearby A203 in both incident types. In Efficiency, moving only Claire ahead adds about 53 seconds to the participant’s wait. Both incident types protect the active delivery. Neither scenario changes the robot speed or map between interfaces.

| Study room | Initial ETA | Urgency A arrival | Urgency B arrival | Optimization A/B arrival |
| --- | --- | --- | --- | --- |
| D206 | 7:49 | 8:51 | 8:24 | 8:41 |
| D205 | 7:44 | 8:46 | 8:19 | 8:37 |

Times are elapsed and rounded to the nearest second. They use the shared D202 pickup point. The participant is still pending at both scripted delay times. Slack and the shared map anchor the displayed clock to the real trial start and show Korean Standard Time. ETA labels round up to the next minute. Demo playback uses the fictional office clock.

Demo playback runs 0.75 simulation seconds per real second by default. Study URLs run in real time. Use `?study=1&scenario=urgency&condition=baseline&session=A&participant=P01` and change the scenario, condition, session, and participant as assigned. Study view hides researcher controls. Open a fresh session link only when ready: the clock starts on load. Reload starts again; do not reload during a trial. Keep the tab open; backgrounding catches up elapsed time. These instructions apply to legacy study URLs. The local shared trial mode uses an explicit server-side start and survives page refresh. See [the shared trial smoke test](slack-integration.md#local-shared-trial-smoke-test).

## Information controls

Both interfaces share the floor artwork, fixed seats, robot movement, ETA, and neutral ETA-update notice. The baseline map shows the robot position and labels the participant’s room. Its status stays generic during other deliveries and changes to “Delibird is delivering your item” after pickup for the participant. Enhanced adds the route, recipient labels, detailed pickup and delivery activity, service order, and the change explanation.

The change is logged and the enhanced explanation card shows its cause and consequence. Both interfaces show the ETA update in the delivery panel until arrival. The panel then shows the pickup confirmation. Generic pickup and handoff labels appear above Delibird in both interfaces. Slack sends the revised ETA and an arrival DM in both conditions. Enhanced includes the rationale in the ETA DM.

## Measures and interview refinements

Keep subjective understanding and a short open-ended reconstruction of cause, consequence, and scheduling rule. In coding, separate **accurate**, **partially accurate**, **unsupported/incorrect inference**, and **unable to determine from available information**. In baseline, acknowledge that the policy may not be knowable; do not frame lack of undisclosed knowledge as participant failure. Ask the same neutral prompts in both conditions.

Use separate fairness and acceptance questions: “The service order was fair to me” and “I was willing to accept the extra wait in this situation.” Ask interviewees whose understanding and fairness diverge why. Avoid prompts that assume explanations helped.

For next-time choice, give a concrete comparison with a consistently stated self-collection cost established in the task briefing: “In the same situation, would you request Delibird again or collect the item yourself?” Follow with a reason and confidence. A bare preference for “robot & interface” mixes attitudes toward the robot and interface.

Information amount measures perceived quantity, not whether it is sufficient; add “Was any information missing or unnecessary?” in the interview. Use screen recordings and interaction/visibility logs only as evidence of access and behavior. Active-page duration cannot establish reading, attention, or eye gaze. Obtain the required recording consent through the study process; the website does not record the screen.

Prompts: “What did you think was happening at each ETA change?” “What made this order acceptable or unacceptable?” “Which information did you use to decide whether to keep waiting?” “Was there a point where knowing the reason did not help?” “What did you carry over from the previous session?”


## Pilot logging and handoff notes

After each session, close the trial and go to the demo homepage on the same origin and browser profile. In **Study options**, choose the matching participant, session, condition, and room under **Trial log**, then select **Export selected trial**. The filename includes those fields and a short session ID. Export before reconfiguring the deployment or closing an incognito window.

Use the engine’s `simulationSeconds` for the delay and simulated arrival. `slack_notification_accepted` includes `acceptedAt` (UTC) and `acceptedElapsedSeconds` for comparison with map activity. Acceptance means the Slack API acknowledged the DM. A map that has synced since acceptance copies the event into its local log. `explanation_entered_viewport` means at least 25% of the expanded explanation body intersected the visible viewport while the tab was visible. These measures do not show whether the participant read the message or explanation.

For each physical handoff, the moderator can note `Participant | Session | Room | Physical handoff time (HH:MM:SS KST) | Other observations`. Record the moment you give the item to the participant. Keep it separate from the simulated arrival and `handoff_confirmed` click. Use participant codes and note any moderator prompts or interruptions when interpreting the timeline.
