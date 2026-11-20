# Delibird project instructions

Read PROJECT_CONTEXT.md and README.md before changing this project.

Use Delibird as the product name and the robot name.

- Preserve the cozy top-down pixel-art office and the user's requirement of 10 open-office desks and at least 20 tables overall. The current floor plan has 22.
- Keep robot movement, timing, ETAs, and artwork consistent across study conditions. The baseline hides service-order information and prioritization explanations.
- Keep scheduling and ETA calculations in the pure simulation engine. Rendering must not decide service order.
- Never interrupt a delivery already in progress to prioritize a pending request.
- Update navigation waypoints and artwork together when changing the floor plan. Routes must not cross furniture or walls.
- Use original or properly licensed assets. Keep the PixiJS license.
- Do not describe simulated movement as physical robot telemetry or claim Slack is connected before it is.
- Do not put Slack tokens or other secrets in static files or commit them.
- Keep the local setup simple. The current command is `npm start`, without an installation step.
- Run `npm test` and `npm run check` after functional changes. Test the relevant visible flow in a browser when available.
- Distinguish browser interaction/visibility logs from actual visual attention or eye gaze.
- Explain material architectural changes in plain language; the user is learning PixiJS and pixel-map development.
- Keep README, PROJECT_CONTEXT, integration notes, and verification notes accurate as the implementation changes.
