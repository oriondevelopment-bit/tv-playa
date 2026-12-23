import { describe, expect, it } from "vitest";
import { routeAffiliate, shoppingForQuery } from "./affiliate";

describe("affiliate router", () => {
  it("stamps campaign tags on NOIC Survival destinations", () => {
    const link = routeAffiliate({ destination: "noic-book-set", slot: "home.hero", campaign: "house" });
    expect(link.url).toContain("https://nooneiscoming.us/");
    expect(link.url).toContain("utm_source=tvplaya");
    expect(link.url).toContain("utm_medium=home.hero");
    expect(link.url).toContain("ref=tvplaya");
    expect(link.disclosure.toLowerCase()).toContain("affiliate");
  });

  it("routes shopping language to the right house checklist", () => {
    expect(shoppingForQuery("order a water filter").destination).toBe("shopping-water");
    expect(shoppingForQuery("first aid kit").destination).toBe("shopping-first-aid");
    expect(shoppingForQuery("pack a go-bag").destination).toBe("shopping-go-bag");
    expect(shoppingForQuery("the survival book").destination).toBe("noic-book-set");
  });
});
