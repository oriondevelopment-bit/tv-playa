import { readJson, writeJson, type KeyValueStore } from "./storage";

export const ENTITLEMENT_KEY = "tvplaya.entitlement";

export type PlanId = "free" | "pro" | "family";

export interface EntitlementState {
  plan: PlanId;
  demo: boolean;
  activatedAt: string | null;
}

export const FREE_ENTITLEMENT: EntitlementState = {
  plan: "free",
  demo: false,
  activatedAt: null,
};

export function isPro(state: EntitlementState): boolean {
  return state.plan === "pro" || state.plan === "family";
}

export function loadEntitlement(store: KeyValueStore): EntitlementState {
  const loaded = readJson<EntitlementState>(store, ENTITLEMENT_KEY, FREE_ENTITLEMENT);
  if (loaded.plan !== "free" && loaded.plan !== "pro" && loaded.plan !== "family") {
    return FREE_ENTITLEMENT;
  }
  return loaded;
}

export function saveEntitlement(store: KeyValueStore, state: EntitlementState): void {
  writeJson(store, ENTITLEMENT_KEY, state);
}

export function activateDemoPlan(plan: PlanId, now = new Date().toISOString()): EntitlementState {
  if (plan === "free") return FREE_ENTITLEMENT;
  return { plan, demo: true, activatedAt: now };
}

export const PRO_BENEFITS = [
  {
    id: "adfree",
    title: "Ad-free living room",
    copy: "Native Sponsored slots hide across Home, idle, and Health.",
  },
  {
    id: "nanny",
    title: "Real-time Nanny alerts",
    copy: "Bedtime, rating, and block events go to the phone and watch — not just this TV.",
  },
  {
    id: "assistant",
    title: "Unlimited AI assistant",
    copy: "Voice and admin help without the free-tier turn cap.",
  },
  {
    id: "sync",
    title: "Multi-TV sync",
    copy: "Continue Watching, PIN policy, and blocks follow the household.",
  },
] as const;
