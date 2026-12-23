# PostHog analytics for the public demo

Approved by the user in chat on 2026-12-23. PostHog project: DoRoboty.ai (EU). No commit or deployment without separate approval.

## Acceptance criteria

- One `$pageview` per opened hash route; filters, search and section links on the same page add none.
- Autocapture sends clicks and form submissions on public pages only (home, offers, companies, methodology, privacy). Person choice, application form and the whole workspace, including their dialogs, send none.
- No typed text, user-written offer/company text, record identifier or persona name leaves the browser. Private pages are reported by a generic name.
- Nothing is stored in the browser. Session recording, heatmaps, surveys, exceptions, web vitals and remote scripts stay off.
- Builds without a token (local, tests, participant package) send nothing. A blocked PostHog never affects the application.
- Privacy page, FEATURES.md and docs/RELEASE.md describe the new behavior.

## Design

- `src/features/analytics/analytics.ts` starts the library; `privacy.ts` is the last gate (`before_send`) and treats unknown routes as private.
- `defaults: "2026-08-30"` drops hashes and watches only the pathname, so hash capture is enabled explicitly and `$pathname` is set to the page name.
- Element attributes are masked. `ph-sensitive` removes the text of links that show offer, company or filter text while keeping the click; `ph-no-capture` excludes the search fields.
- `cookieless_mode: "always"` also needs cookieless tracking enabled in the PostHog project, otherwise events are discarded.

## Limits

- Cookieless counting treats a returning person as new on the next day and provides no country.
- Ad blockers can block delivery.
- When a new screen shows user-written text in a link or button on a public page, mark it `ph-sensitive`.

## Evidence

2026-12-23, local only: `./scripts/verify` passed (46 browser tests, including 4 for analytics). Privacy page checked in the browser at desktop width and 320px: no horizontal overflow, no console errors, no PostHog request without a token. Both Vercel values are set for Production; after `vercel pull`, a local `vercel build --prod` contained the token of the right project and no other pulled value. A separate review pass found that a clicked company website address was sent; the filter now removes it. Delivery to the real PostHog project is not verified yet.
