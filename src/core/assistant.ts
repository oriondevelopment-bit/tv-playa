import { recommendFor, type Title } from "./catalog";
import { shoppingForQuery, routeAffiliate, type RoutedLink } from "./affiliate";
import { isPro, type EntitlementState } from "./entitlement";
import type { HydratedContinue } from "./continueWatching";

export const ASSISTANT_USAGE_KEY = "tvplaya.assistantUsage";
export const FREE_ASSISTANT_TURNS = 8;

export type AssistantIntent =
  | "recommend"
  | "continue"
  | "message"
  | "shop"
  | "health"
  | "parental"
  | "pro"
  | "help";

export interface AssistantResult {
  intent: AssistantIntent;
  spoken: string;
  cta?: { screen: "health" | "nanny" | "pro" | "continue" | "discover"; label: string };
  link?: RoutedLink;
  titles?: Title[];
  messagePreview?: { to: string; body: string };
}

export function detectIntent(text: string): AssistantIntent {
  const q = text.toLowerCase();
  if (/(what was i watching|left off|continue watching|resume|last night)/.test(q)) return "continue";
  if (/(message|text|tell|ping|remind the kids)/.test(q)) return "message";
  if (/(buy|order|shop|book|filter|go-bag|first aid|amazon)/.test(q)) return "shop";
  if (/(storage|cache|malware|slow|hygiene|scan|optimize)/.test(q)) return "health";
  if (/(nanny|bedtime|pin|parent|kids|quiet hours)/.test(q)) return "parental";
  if (/(pro|family pass|ad-?free|upgrade|subscribe)/.test(q)) return "pro";
  if (/(watch|recommend|put on|something good|bored)/.test(q)) return "recommend";
  return "help";
}

export function answerAssistant(input: {
  text: string;
  continueWatching: HydratedContinue[];
  entitlement: EntitlementState;
}): AssistantResult {
  const intent = detectIntent(input.text);
  const recentIds = input.continueWatching.map((item) => item.title.id);

  if (intent === "recommend") {
    const titles = recommendFor(recentIds, 3);
    const names = titles.map((title) => `${title.name} on ${appVoice(title.app)}`).join("; ");
    return {
      intent,
      spoken: `Based on this room's Continue Watching, start with ${names}. I can launch any of them from Home.`,
      titles,
      cta: { screen: "discover", label: "Browse Discover" },
    };
  }

  if (intent === "continue") {
    const top = input.continueWatching[0];
    if (!top) {
      return { intent, spoken: "Nothing is in Continue Watching yet. Pick a title from Discover and I will remember it." };
    }
    return {
      intent,
      spoken: `You were watching ${top.title.name} on ${appVoice(top.title.app)} — ${top.episodeLabel}, about ${top.minutesLeft} minutes left.`,
      titles: [top.title],
      cta: { screen: "continue", label: "Open Continue Watching" },
    };
  }

  if (intent === "message") {
    const top = input.continueWatching[0];
    const body = top
      ? `Heads up — ${top.title.name} is still paused. Quiet hours start at 21:00.`
      : "Quiet hours start at 21:00. Wrap the episode.";
    return {
      intent,
      spoken: `I drafted a message to the household phones. In this MVP it stays on the TV; Pro will send it for real.`,
      messagePreview: { to: "Household · Kids + guardians", body },
    };
  }

  if (intent === "shop") {
    const link = routeAffiliate({ ...shoppingForQuery(input.text), slot: "assistant" });
    return {
      intent,
      spoken: `I will not charge a card from the TV. Here is a labeled shopping link for ${link.label}. Confirm it on your phone.`,
      link,
    };
  }

  if (intent === "health") {
    return {
      intent,
      spoken: "Health can sweep caches, check unknown packages, and show Tizen diagnostics. Want me to open the scan?",
      cta: { screen: "health", label: "Open Health" },
    };
  }

  if (intent === "parental") {
    return {
      intent,
      spoken: "Nanny Mode is PIN-gated. Default demo PIN is 0000. I can open the panel so you can set bedtime and blocks.",
      cta: { screen: "nanny", label: "Open Nanny" },
    };
  }

  if (intent === "pro") {
    return {
      intent,
      spoken: isPro(input.entitlement)
        ? "Pro is already on for this demo. Ads are hidden and Nanny alerts are treated as live."
        : "TV Playa Pro / Family Pass hides Sponsored slots, lifts the assistant cap, and sends Nanny alerts to phone and watch.",
      cta: { screen: "pro", label: "Open Pro" },
    };
  }

  return {
    intent: "help",
    spoken:
      "Ask me what to watch, what you left off, to ping the kids, to shop the NOIC Survival checklists, or to open Health and Nanny.",
  };
}

export function remainingTurns(used: number, entitlement: EntitlementState): number | "unlimited" {
  if (isPro(entitlement)) return "unlimited";
  return Math.max(0, FREE_ASSISTANT_TURNS - used);
}

export function canUseAssistant(used: number, entitlement: EntitlementState): boolean {
  return remainingTurns(used, entitlement) !== 0;
}

function appVoice(app: Title["app"]): string {
  const names: Record<Title["app"], string> = {
    prime: "Prime Video",
    netflix: "Netflix",
    hulu: "Hulu",
    appletv: "Apple TV",
    angel: "Angel Studios",
    disney: "Disney+",
    max: "Max",
    paramount: "Paramount+",
    youtube: "YouTube",
  };
  return names[app];
}
