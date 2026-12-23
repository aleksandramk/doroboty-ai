import { describe, expect, it } from "vitest";
import { createPrivacyFilter, describePage } from "./privacy";

describe("describePage", () => {
  it.each([
    ["", "/", true],
    ["#/", "/", true],
    ["#/oferty?query=tajne&view=map", "/oferty", true],
    ["#/oferty/ai-product-manager#role", "/oferty/ai-product-manager", true],
    ["#/oferty/tajny-tytul", "/oferty/inna", true],
    ["#/firmy/brightlabs", "/firmy/brightlabs", true],
    ["#/firmy/tajna-firma", "/firmy/inna", true],
    ["#/auth/sign-in?next=/aplikuj/tajne", "/wybor-osoby", false],
    ["#/aplikuj/tajne", "/aplikuj", false],
    ["#/app", "/app", false],
    ["#/app/profil", "/app/profil", false],
    ["#/app/kandydaci/tajne-id", "/app/kandydaci/szczegoly", false],
    ["#/app/aplikacje/tajne-id/wyslano", "/app/aplikacje/szczegoly", false],
    ["#/app/tajne", "/app/inna", false],
    ["#/tajne", "/inna", false],
  ])("%s → %s", (hash, path, isPublic) => {
    expect(describePage(hash)).toEqual({ path, isPublic });
  });
});

describe("createPrivacyFilter", () => {
  const origin = "https://example.test";
  function setup(hash: string) {
    const location = { origin, hash };
    return { location, filter: createPrivacyFilter(() => location) };
  }
  const event = (name: string, properties: Record<string, unknown> = {}) => ({
    event: name,
    properties,
  });

  it("drops clicks on private pages and unexpected event types", () => {
    const { filter } = setup("#/app/profil");
    expect(filter(event("$autocapture"))).toBeNull();
    expect(filter(event("$identify"))).toBeNull();
    expect(filter(null)).toBeNull();
  });
  it("replaces every address and removes person properties", () => {
    const { filter } = setup("#/oferty?query=tajne");
    const result = filter({
      ...event("$pageview", {
        $current_url: `${origin}/#/oferty?query=tajne`,
        $referrer: `${origin}/#/app/kandydaci/tajne`,
        $pathname: "/",
      }),
      $set_once: { $initial_current_url: "tajne" },
    });
    expect(result?.properties).toEqual({
      $current_url: `${origin}/#/oferty`,
      $referrer: `${origin}/#/oferty`,
      $pathname: "/oferty",
    });
    expect(JSON.stringify(result)).not.toContain("tajne");
  });
  it("removes the address of a clicked external link", () => {
    const { filter } = setup("#/firmy/brightlabs");
    const result = filter(
      event("$autocapture", {
        $external_click_url: "https://tajne.test",
        $el_text: "Strona firmy",
      }),
    );
    expect(result?.properties).toMatchObject({ $el_text: "Strona firmy" });
    expect(JSON.stringify(result)).not.toContain("tajne");
  });
  it("counts a page once while its filters change", () => {
    const { filter, location } = setup("#/oferty");
    expect(filter(event("$pageview"))).not.toBeNull();
    location.hash = "#/oferty?category=build";
    expect(filter(event("$pageview"))).toBeNull();
    location.hash = "#/metodologia";
    expect(
      filter(event("$pageview", { $prev_pageview_pathname: "/" }))?.properties
        .$prev_pageview_pathname,
    ).toBe("/oferty");
    location.hash = "#/oferty";
    expect(filter(event("$pageview"))).not.toBeNull();
  });
});
