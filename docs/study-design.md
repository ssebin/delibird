# Delibird: understanding a decision without accepting it

## Recommended framing

Working title: **What About Me? Understanding and Accepting Service Prioritization in a Shared Office Robot.**

A user can understand why someone else receives service first and still find the decision unfair. Focus the pilot on this distinction: how a waiting user interprets an individual cost imposed for another person's urgency or the group's efficiency. Showing a queue and a short reason is the design intervention, rather than an assumption that explainability should increase trust.

The supplied related-work summaries already include office delivery explanations, task interleaving, queuing, and service rejection. Do not claim that explaining delivery delays itself is novel. This framing is a proposed focus, not a verified literature-gap claim; the supplied papers still need full-text review before the report makes novelty claims.

Suggested questions:

1. How do map/ETA and map/ETA plus service order and reasons support users' understanding and judgments of fairness when their delivery is deferred?
2. When do participants understand the scheduling rule but consider the outcome unacceptable, and what reasons do they give during the two urgency delays?
3. What information do participants use or ignore while doing another task, and what information would help them decide whether to continue waiting or collect the item themselves?

The current pilot has three participants, one baseline and two enhanced. Report individual observations about task completion, map checking, and explanations participants give for the delays.

The proposed interface combines text and queue visualization. This design cannot isolate their separate causal effects. Interview questions can explore perceived contributions, but cannot establish which component caused a change.

## Session structure

Use Session A with Urgency for one 30-minute snack research and report task. Start the task clock when the participant requests the snack in Slack. Give each participant the same preparation materials and report prompt. At the 25-minute arrival cue, hand over the sample and have the participant confirm pickup on the map. Rehearse whether five minutes is enough to taste the snack and finish the report. Administer the 30-minute task limit and any follow-up questions separately.

Do not force constant map viewing. Permit normal task/map switching. Explain that the office and movement are simulated and workers are represented at fixed assigned seats. Neither the seating plan nor logs constitute live person tracking.

## Implemented scripts

The urgency snack queue starts with Jisoo → Hana → Maya → You. Other scripts start with Maya → Hana → Jisoo → You. Leo and Junho join the back at 0:45 and 1:15 elapsed without changing the participant’s ETA. In Urgency, Claire joins the back at 1:45. In Efficiency, Claire arrives at the scripted delay time and the engine compares placing her at the back with the shorter route before updating the queue. Delibird starts in the east corridor and reaches its first pickup about 25 seconds into the Session A urgency trial and 40 seconds into the other trials. It follows corridor and aisle routes between pickup and handoff stops. The other scripts use eight-second pickups and 24-second coworker handoffs. For the participant, the map shows an arrival alert and Delibird waits until they select **I’ve taken it**. Arrival and confirmation have separate event timestamps. The snack sample (A) and confidential risk briefing (B) are both staged at the D202 pickup counter and delivered outside the configured study room (D206 Wednesday, D205 Friday). Other pickups include A219, A201, and Mahogany (D207).

| Session A urgency elapsed time | Event | Participant ETA |
| --- | --- | --- |
| 0:00 | Snack request starts the trial | 14:00 |
| 7:00 | Alex’s coffee order from Mahogany to A266 goes next while Hana’s delivery continues | 20:00 |
| 16:00 | Erin’s presentation adapter from A201 to A230 goes next while Maya’s delivery continues | 25:00 |
| 25:00 | Delibird reaches D205 or D206 | Arrived |

Delibird travels at 9.7 map pixels per second throughout the snack trial. Each urgency incident inserts one request. Both conditions share the same routes, 30-second pickups, and simulated coworker handoffs of about 28–31 seconds. Session B urgency retains its 3:00 change for Robin’s boxed coffee order and arrives at 8:19 in D205 or 8:24 in D206. Efficiency retains one change at 5:00 in A or 3:00 in B. At that change, Claire’s A201 pickup and nearby A203 delivery go before the participant and save 247 map pixels. Efficiency arrival is at 8:37 in D205 or 8:41 in D206.

Slack and the shared map anchor the displayed clock to the real trial start and show Korean Standard Time. ETA labels round up to the next minute. The study header shows live KST even after the trial ends. Demo playback uses the fictional office clock.

Demo playback runs 0.75 simulation seconds per real second by default. Study URLs run in real time. Use `?study=1&scenario=urgency&condition=baseline&session=A&participant=P01` and change the scenario, condition, session, and participant as assigned. Study view hides researcher controls. Open a fresh session link only when ready: the clock starts on load. Reload starts again; do not reload during a trial. Keep the tab open; backgrounding catches up elapsed time. These instructions apply to legacy study URLs. The local shared trial mode uses an explicit server-side start and survives page refresh. See [the shared trial smoke test](slack-integration.md#local-shared-trial-smoke-test).

## Information controls

Both interfaces share the floor artwork, fixed seats, robot movement, ETA, and neutral ETA-update notice. The baseline map shows the robot position and labels the participant’s room. Its status stays generic during other deliveries and changes to “Delibird is delivering your item” after pickup for the participant. Enhanced adds the route, recipient labels, detailed pickup and delivery activity, service order, and the change explanation.

The change is logged and the enhanced explanation card shows its cause and consequence. Both interfaces show the ETA update in the delivery panel until arrival. The panel then shows the pickup confirmation. Generic pickup and handoff labels appear above Delibird in both interfaces. For Session A urgency, Slack confirms the initial ETA and sends identical delay DMs in both conditions with a live map link. Both maps show revised ETAs, and the enhanced map shows the rationale. The arming moderator receives a private heads-up around minute 24 and an arrival cue at minute 25.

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
