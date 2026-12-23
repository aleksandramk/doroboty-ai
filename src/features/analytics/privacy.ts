import marketplace from "@/features/prototype/data/marketplace.json" with { type: "json" };

/** Only these events may leave the browser. */
const allowedEvents = new Set(["$pageview", "$pageleave", "$autocapture"]);
/** Locally created records have user-written slugs, so only the shipped examples keep theirs. */
const sampleJobs = new Set(marketplace.jobs.map((job) => job.slug));
const sampleCompanies = new Set(marketplace.companies.map((company) => company.slug));
const privateSections = new Set([
  "profil",
  "zapisane",
  "aplikacje",
  "oferty",
  "organizacja",
  "kandydaci",
  "case",
  "settings",
  "onboarding",
]);
const publicPages = new Set(["/", "/oferty", "/metodologia", "/polityka-prywatnosci"]);

/**
 * Maps a hash address to a known page name. Search text, filters and record identifiers are never
 * copied. Unknown addresses are private, so a new screen sends no clicks until it is added here.
 */
export function describePage(hash: string): { path: string; isPublic: boolean } {
  const address = hash.replace(/^#/, "").split(/[?#]/)[0];
  const path = `/${address.split("/").filter(Boolean).join("/")}`;
  if (publicPages.has(path)) return { path, isPublic: true };
  const [section, second, third] = path.slice(1).split("/");
  if (section === "oferty")
    return { path: `/oferty/${sampleJobs.has(second) ? second : "inna"}`, isPublic: true };
  if (section === "firmy")
    return { path: `/firmy/${sampleCompanies.has(second) ? second : "inna"}`, isPublic: true };
  if (section === "auth") return { path: "/wybor-osoby", isPublic: false };
  if (section === "aplikuj") return { path: "/aplikuj", isPublic: false };
  if (section === "app") {
    if (!second) return { path: "/app", isPublic: false };
    if (!privateSections.has(second)) return { path: "/app/inna", isPublic: false };
    return { path: `/app/${second}${third ? "/szczegoly" : ""}`, isPublic: false };
  }
  return { path: "/inna", isPublic: false };
}

type AnalyticsEvent = {
  event: string;
  properties: Record<string, unknown>;
  $set?: unknown;
  $set_once?: unknown;
};

/** Last gate before sending. Returning null drops the event. */
export function createPrivacyFilter(currentLocation: () => { origin: string; hash: string }) {
  let lastPageview: string | null = null;
  return function filter<T extends AnalyticsEvent>(event: T | null): T | null {
    if (!event || !allowedEvents.has(event.event)) return null;
    const { origin, hash } = currentLocation();
    const page = describePage(hash);
    if (event.event === "$autocapture" && !page.isPublic) return null;
    const previous = lastPageview;
    if (event.event === "$pageview") {
      // Filters, search and section links change the hash without opening another page.
      if (page.path === lastPageview) return null;
      lastPageview = page.path;
    }
    const safeUrl = `${origin}/#${page.path}`;
    const properties: Record<string, unknown> = { ...event.properties };
    for (const [key, value] of Object.entries(properties))
      if (typeof value === "string" && value.startsWith(origin)) properties[key] = safeUrl;
    properties.$current_url = safeUrl;
    // Every hash route shares the pathname "/", which would merge all pages in PostHog reports.
    properties.$pathname = page.path;
    if ("$prev_pageview_pathname" in properties)
      properties.$prev_pageview_pathname = previous ?? page.path;
    // An imported scenario can contain a user-written company website address.
    delete properties.$external_click_url;
    const safe = { ...event, properties };
    delete safe.$set;
    delete safe.$set_once;
    return safe;
  };
}
