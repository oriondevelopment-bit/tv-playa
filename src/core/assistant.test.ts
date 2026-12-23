import { describe, expect, it } from "vitest";
import { answerAssistant, canUseAssistant, detectIntent } from "./assistant";
import { FREE_ENTITLEMENT, activateDemoPlan } from "./entitlement";
import { DEFAULT_CONTINUE, hydrateContinue } from "./continueWatching";

const continueWatching = hydrateContinue(DEFAULT_CONTINUE);

describe("assistant intents", () => {
  it("maps natural language to product intents", () => {
    expect(detectIntent("what was I watching last night")).toBe("continue");
    expect(detectIntent("put something good on")).toBe("recommend");
    expect(detectIntent("order a water filter")).toBe("shop");
    expect(detectIntent("text the kids")).toBe("message");
  });

  it("remembers Continue Watching and routes shopping", () => {
    const remembered = answerAssistant({
      text: "what was I watching",
      continueWatching,
      entitlement: FREE_ENTITLEMENT,
    });
    expect(remembered.spoken).toMatch(/The Chosen|Reacher|The Bear/);
    const shop = answerAssistant({
      text: "buy the survival book",
      continueWatching,
      entitlement: FREE_ENTITLEMENT,
    });
    expect(shop.link?.url).toContain("utm_source=tvplaya");
  });

  it("caps free turns and lifts the cap on Pro", () => {
    expect(canUseAssistant(8, FREE_ENTITLEMENT)).toBe(false);
    expect(canUseAssistant(80, activateDemoPlan("pro"))).toBe(true);
  });
});
