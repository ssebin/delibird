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

The second session may benefit from policy learning. Counterbalancing helps but cannot remove this with four participants; ask what they inferred from the first session. Incident comparisons are descriptive and are also affected by different requests and routes. Actual participant wait is approximately 25 seconds longer in route optimization; do not attribute cross-incident rating differences solely to motive.

A suggested schedule is 5 min introduction, 15 min session A, 3 min survey, 15 min session B, 3 min survey, and 10 min interview (51 min, with remaining time for transitions). The code does not administer tasks, surveys, physical item handoff, or a fixed 15-minute session timer. Coordinate these manually. Slack is not connected.

Use two matched paper crosswords rather than assuming a crossword and spot-the-difference task have equivalent difficulty. Deliver a pen; show the clue sheet while waiting. Participants can read clues and think, then fill answers when the pen arrives. Pilot for difficulty, engagement, and whether withholding a pen feels contrived. If using two different task types, explicitly treat task type as a confound; four participants cannot balance everything well.

Do not force constant map viewing. Permit normal task/map switching. Explain that the office and movement are simulated and workers are represented at fixed assigned seats. Neither the seating plan nor logs constitute live person tracking.

## Implemented scripts

All requests start with Maya → Hana → Jisoo → You → Leo → Junho → Yuna. Delibird performs an 8-second collection at each request's source, follows the corridor/aisle route, then performs a 24-second handoff. Your item is a pen from Stationery. Other sources are Print room (Maya, Alex), Storage (Jisoo, Yuna, Erin), Stationery (Hana, Junho), and Pantry (Leo).

| Script | First change | Second change |
| --- | --- | --- |
| A | 1:00 elapsed | 3:00 elapsed |
| B | 0:45 elapsed | 2:30 elapsed |

| Incident | First change | Second change |
| --- | --- | --- |
| Urgency | Alex requests meeting printouts and goes after the current delivery. | Erin requests a presentation adapter and goes after the current delivery, before other pending requests. |
| Route optimization | Already queued Yuna is moved before You to shorten total remaining collection/delivery travel. | Pending Leo and Junho also move before You, using the shorter shared route. |

Route optimization currently reorders existing requests; it does **not** simulate a newly submitted nearby request or simultaneous batch loading. The office performs one collection and delivery at a time. The source/recipient geography makes the revised overall order shorter, even though your request waits longer. If the study specifically requires new request arrivals in this condition, change that script and revalidate it before recruitment.

No delivery already in progress is interrupted, including its collection leg. Completed requests stay completed. The two events are selected by elapsed time, with all ETAs calculated by the engine; no UI-only ETA jumps or artificial countdown holds.

From an 11:30 start, the current engine produces these values for both scripts:

| Condition | Initial predicted arrival | After change 1 | After change 2 / actual arrival |
| --- | --- | --- | --- |
| Urgency | 6:54 elapsed | 8:48.22 | 10:51.33 |
| Route optimization | 6:54 elapsed | 8:03.78 | 11:16.44 |

The interface rounds arrival clock times up to the next minute (11:37 initially; urgency 11:39 then 11:41; optimization 11:39 then 11:42). ETA values change only as a consequence of service policy and routes. These timings intentionally differ from the preliminary 5→8→11 and 3→7→11 examples: the implementation uses the same initial route and speed across interfaces and scripts, rather than manufacturing exact displayed delays.

Demo playback runs 0.75 simulation seconds per real second by default. Study URLs run in real time. Use `?study=1&scenario=urgency&condition=baseline&session=A&participant=P01` and change the scenario, condition, session, and participant as assigned. Study view hides researcher controls. Open a fresh session link only when ready: the clock starts on load. Reload starts again; do not reload during a trial. Keep the tab open; backgrounding catches up elapsed time. These instructions apply to legacy study URLs. The local shared trial mode uses an explicit server-side start and survives page refresh. See [the shared trial smoke test](slack-integration.md#local-shared-trial-smoke-test).

## Information controls

Both interfaces show the same map, fixed seats, robot movement, collection phase, current delivery status, ETA, and neutral arrival-update notice. Enhanced adds service-order ranks, a queue showing source → destination, and a concise cause/consequence explanation. Baseline hides those order/rationale elements. Baseline still permits inferences from visible movement; it is not an information-free condition.

Both changes are logged, while the explanation card shows the latest change. A neutral ETA notice remains visible until reset, updated on the second event. The current interface does not provide a notification history or Slack notifications.

## Measures and interview refinements

Keep subjective understanding and a short open-ended reconstruction of cause, consequence, and scheduling rule. In coding, separate **accurate**, **partially accurate**, **unsupported/incorrect inference**, and **unable to determine from available information**. In baseline, acknowledge that the policy may not be knowable; do not frame lack of undisclosed knowledge as participant failure. Ask the same neutral prompts in both conditions.

Use separate fairness and acceptance questions: “The service order was fair to me” and “I was willing to accept the extra wait in this situation.” Ask interviewees whose understanding and fairness diverge why. Avoid prompts that assume explanations helped.

For next-time choice, give a concrete comparison with a consistently stated self-collection cost established in the task briefing: “In the same situation, would you request Delibird again or collect the pen yourself?” Follow with a reason and confidence. A bare preference for “robot & interface” mixes attitudes toward the robot and interface.

Information amount measures perceived quantity, not whether it is sufficient; add “Was any information missing or unnecessary?” in the interview. Use screen recordings and interaction/visibility logs only as evidence of access and behavior. Active-page duration cannot establish reading, attention, or eye gaze. Obtain the required recording consent through the study process; the website does not record the screen.

Prompts: “What did you think was happening at each ETA change?” “What made this order acceptable or unacceptable?” “Which information did you use to decide whether to keep waiting?” “Was there a point where knowing the reason did not help?” “What did you carry over from the previous session?”
