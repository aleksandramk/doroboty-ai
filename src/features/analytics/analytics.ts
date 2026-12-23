import { createPrivacyFilter } from "./privacy";

/**
 * Starts PostHog only when the build has a project token (the production build in Vercel).
 * Local, test and participant builds have none and send nothing.
 */
export async function startAnalytics() {
  const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN;
  const host = import.meta.env.VITE_POSTHOG_HOST;
  if (!token || !host) return;
  try {
    const { default: posthog } = await import("posthog-js");
    posthog.init(token, {
      api_host: host,
      defaults: "2026-08-30",
      // Nothing is stored in the browser. The project setting "cookieless tracking" must stay on.
      cookieless_mode: "always",
      person_profiles: "never",
      // The app uses hash routes: pathname never changes and hashes are dropped by default.
      capture_pageview: { path: true, hash: true },
      disable_capture_url_hashes: false,
      capture_pageleave: true,
      // Form values are not captured by default; "change" is omitted so field edits send no event.
      autocapture: { dom_event_allowlist: ["click", "submit"] },
      // Links and labels can contain search text or record identifiers.
      mask_all_element_attributes: true,
      before_send: createPrivacyFilter(() => window.location),
      rageclick: false,
      disable_session_recording: true,
      capture_heatmaps: false,
      capture_dead_clicks: false,
      capture_exceptions: false,
      capture_performance: false,
      disable_surveys: true,
      disable_conversations: true,
      // Project settings and extra scripts cannot switch on anything beyond this list.
      advanced_disable_flags: true,
      disable_external_dependency_loading: true,
    });
  } catch {
    // Blocked or failed analytics must never affect the application.
  }
}
