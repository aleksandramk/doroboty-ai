# Prototype data boundary

This static frontend has no trusted server or real authentication. Role-specific UI and local transition checks organize the scenario; anyone using the browser can inspect all stored data. Use synthetic data only.

No API keys, credentials, real CVs or private material belong in frontend source, JSON, localStorage or exports. Exports include private-in-the-UI source/recruiter notes.

The one value of this kind allowed in the built files is the PostHog project token: it is public by design, is supplied at build time and is not committed. Never use a PostHog personal API key here.

Usage analytics must pass the filter in src/features/analytics/privacy.ts, which treats unknown routes as private. Mark links or buttons with user-written text on public pages `ph-sensitive`; exclude input areas with `ph-no-capture`.

Render imported text through React text nodes, validate imports with shared Zod schemas, reject unsupported versions, duplicate IDs, broken references and oversized files. Never overwrite an unreadable save automatically.
