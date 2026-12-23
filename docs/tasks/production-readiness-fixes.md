# Production readiness fixes for the public demo

Approved by the user in chat on 2026-12-22, based on the readiness checklist (generated local file, not committed). Audience: visitors of a public demo using synthetic data. No deployment is part of this task.

## Acceptance criteria

- Every public and workspace screen states that offers, companies and people are examples; profile and application forms warn against entering real data.
- Two open tabs never overwrite each other's saved changes. Each tab keeps its own selected person. An unreadable save written by another version stays untouched.
- An unexpected render failure shows a readable recovery screen with refresh, home, data settings and data download.
- `docs/RELEASE.md` describes publishing, the post-release check, rollback and incident steps in Polish, because its reader is the non-technical project owner.
- The location select shows its arrow, development tools have no known advisories, and the generated checklist does not fail formatting.

## Design

- DemoBar: host extension without a reference variant. It uses the existing light fact pink, one ink contour and body type; the link is underlined. It is static, not dismissible, and is not a status announcement.
- CrashScreen: C17 recovery anatomy (heading, reason, action) with existing Button variants.
- Select arrow: the inline SVG namespace had been altered by a bulk prefix replacement.

## Limits

- Editing the same record in two tabs: the later save of that record wins.
- After reload, a tab uses the person saved most recently by any tab.
- Render failures are not reported to anyone; there is no telemetry.
- On 2026-12-23 the user confirmed non-commercial, personal learning use and about 5 visitors a month, which fits the free Vercel plan. A public contact address and a rollback rehearsal are open.

## Follow-up: publication on 2026-12-23

The user separately asked to link this folder to Vercel and publish it. Project `alemak/doroboty-ai` (Vite, `npm run build`, `dist`, Node.js 24) was created and the prebuilt static output deployed to <https://doroboty-ai-fawn.vercel.app>. Only `dist` was uploaded. There is no Git integration. FEATURES.md was reviewed; application behavior did not change. Release evidence is in [RELEASE.md](../RELEASE.md).
