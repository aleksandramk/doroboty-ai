import { test as base, expect, type Page } from "@playwright/test";
import { gunzipSync } from "node:zlib";
import { initialState } from "../../src/features/prototype/model";
import { STORAGE_KEY } from "../../src/features/prototype/storage";

type Sent = { event: string; properties: Record<string, unknown> };
const SECRET = "TAJNE";

/** Uses the build with a fake token (playwright.config.ts). Nothing reaches PostHog. */
const test = base.extend<{ sent: Sent[]; external: string[] }>({
  baseURL: "http://127.0.0.1:3107",
  userAgent:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  external: [
    async ({ page }, use) => {
      const external: string[] = [];
      page.on("request", (request) => {
        if (!/^(http:\/\/127\.0\.0\.1:3107|data:|blob:)/.test(request.url()))
          external.push(request.url());
      });
      await use(external);
      expect(external).toEqual([]);
    },
    { auto: true },
  ],
  sent: [
    async ({ page }, use) => {
      const sent: Sent[] = [];
      // The library ignores automated browsers, so the test presents itself as a regular one.
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "webdriver", { get: () => false });
        Object.defineProperty(navigator, "userAgentData", { get: () => undefined });
      });
      await page.route("**/analytics-test/**", async (route) => {
        const body = route.request().postDataBuffer();
        if (body) {
          const text = (body[0] === 0x1f && body[1] === 0x8b ? gunzipSync(body) : body).toString();
          const json = JSON.parse(
            text.startsWith("data=")
              ? Buffer.from(decodeURIComponent(text.slice(5)), "base64").toString()
              : text,
          );
          sent.push(...(Array.isArray(json) ? json : (json.batch ?? [json])));
        }
        await route.fulfill({ json: { status: 1 } });
      });
      await use(sent);
    },
    { auto: true },
  ],
});

const pages = (sent: Sent[]) =>
  sent.filter((x) => x.event === "$pageview").map((x) => x.properties.$pathname);
const clicks = (sent: Sent[]) => sent.filter((x) => x.event === "$autocapture");
/** Leaving the page flushes everything still queued, so later checks see the complete list. */
async function flush(page: Page, sent: Sent[]) {
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await expect.poll(() => sent.some((x) => x.event === "$pageleave")).toBe(true);
}

test("hash navigation sends one pageview per page and the public button click", async ({
  page,
  sent,
}) => {
  await page.goto("/");
  await expect.poll(() => pages(sent)).toEqual(["/"]);
  await page.getByRole("link", { name: "Zobacz oferty", exact: true }).click();
  await expect.poll(() => pages(sent)).toEqual(["/", "/oferty"]);
  await page.getByRole("button", { name: /^Build/ }).click();
  await page.goBack();
  await page.goBack();
  await expect.poll(() => pages(sent)).toEqual(["/", "/oferty", "/"]);
  await page.goto("/#/metodologia");
  await flush(page, sent);
  expect(pages(sent)).toEqual(["/", "/oferty", "/", "/metodologia"]);
  expect(clicks(sent)[0].properties).toMatchObject({
    $el_text: "Zobacz oferty",
    $pathname: "/",
    $current_url: "http://127.0.0.1:3107/#/",
  });
});

test("cookieless analytics stores nothing in the browser and records no session", async ({
  page,
  context,
  sent,
}) => {
  await page.goto("/#/oferty");
  await expect.poll(() => pages(sent)).toEqual(["/oferty"]);
  await flush(page, sent);
  expect(await context.cookies()).toEqual([]);
  const keys = await page.evaluate(() => [
    ...Object.keys(localStorage),
    ...Object.keys(sessionStorage),
  ]);
  expect(keys.filter((key) => key !== STORAGE_KEY)).toEqual([]);
  expect(new Set(sent.map((x) => x.event))).toEqual(new Set(["$pageview", "$pageleave"]));
});

test("search text and user-written offers never leave the browser", async ({ page, sent }) => {
  const state = initialState();
  state.jobs[0].title = `${SECRET} stanowisko`;
  state.jobs[0].slug = `${SECRET}-slug`;
  state.companies.forEach((company) => (company.name = `${SECRET} ${company.name}`));
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    STORAGE_KEY,
    JSON.stringify(state),
  ] as const);
  await page.goto("/#/oferty");
  await page.getByRole("link", { name: `${SECRET} stanowisko`, exact: true }).click();
  await page.locator(".pp-offer-company-link").click();
  await page.goto("/#/oferty");
  await page.getByLabel("Szukaj ofert").click();
  await page.getByLabel("Szukaj ofert").fill(SECRET);
  await page.getByRole("button", { name: "Szukaj", exact: true }).click();
  await page.getByRole("link", { name: "Mapa", exact: true }).click();
  await page
    .getByRole("link", { name: new RegExp(SECRET) })
    .first()
    .click();
  await page.goto(`/#/oferty?query=${SECRET}`);
  await page.getByRole("button", { name: `Usuń filtr: ${SECRET}` }).click();
  await flush(page, sent);
  expect(clicks(sent).length).toBeGreaterThan(3);
  expect(pages(sent)).toContain("/oferty/inna");
  expect(JSON.stringify(sent)).not.toContain(SECRET);
});

test("person choice, profile, application and questions send no clicks or content", async ({
  page,
  sent,
}) => {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: "Wejdź jako Anna Kowalska", exact: true }).click();
  await page.goto("/#/app/profil");
  await page.getByLabel("Imię i nazwisko").fill(`${SECRET} Osoba`);
  await page.getByRole("button", { name: "Zapisz profil", exact: true }).click();
  await page.goto("/#/aplikuj/ai-product-manager");
  await page.getByLabel("Dlaczego pasujesz do tej roli?").fill(`${SECRET} `.repeat(30));
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Wyślij aplikację", exact: true }).click();
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: "Wejdź jako Karolina Wiśniewska", exact: true }).click();
  await page.goto("/#/app/kandydaci");
  await page.locator("main a[href*='/app/kandydaci/']").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("button").first().click();
  await flush(page, sent);
  expect(clicks(sent)).toEqual([]);
  const text = JSON.stringify(sent);
  for (const value of [SECRET, "Kowalska", "Wiśniewska"]) expect(text).not.toContain(value);
  expect(pages(sent)).toContain("/app/profil");
  expect(pages(sent)).toContain("/app/kandydaci/szczegoly");
});
