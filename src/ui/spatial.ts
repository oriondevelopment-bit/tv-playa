export type NavDirection = "up" | "down" | "left" | "right";

export interface FocusRect {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
  scope?: string;
}

const AXIS: Record<NavDirection, "x" | "y"> = {
  up: "y",
  down: "y",
  left: "x",
  right: "x",
};

export function findNextFocus(current: FocusRect, candidates: FocusRect[], direction: NavDirection): FocusRect | null {
  const others = candidates.filter((item) => item.id !== current.id);
  if (others.length === 0) return null;

  const scoped = current.scope
    ? others.filter((item) => item.scope === current.scope)
    : others;

  const inDirection = (pool: FocusRect[]) =>
    pool
      .map((item) => ({ item, score: scoreCandidate(current, item, direction) }))
      .filter((entry) => entry.score < Infinity)
      .sort((a, b) => a.score - b.score);

  const local = inDirection(scoped);
  if (local[0]) return local[0].item;

  const global = inDirection(others);
  return global[0]?.item ?? null;
}

export function scoreCandidate(current: FocusRect, candidate: FocusRect, direction: NavDirection): number {
  const currentCenter = center(current);
  const candidateCenter = center(candidate);
  const dx = candidateCenter.x - currentCenter.x;
  const dy = candidateCenter.y - currentCenter.y;

  const going =
    direction === "right" ? dx > 8 : direction === "left" ? dx < -8 : direction === "down" ? dy > 8 : dy < -8;
  if (!going) return Infinity;

  const overlap = overlapAlong(current, candidate, AXIS[direction] === "x" ? "y" : "x");
  const primary = AXIS[direction] === "x" ? Math.abs(dx) : Math.abs(dy);
  const secondary = AXIS[direction] === "x" ? Math.abs(dy) : Math.abs(dx);
  const overlapBonus = overlap > 0 ? 0 : 80;
  return primary + secondary * 0.35 + overlapBonus;
}

function center(rect: FocusRect): { x: number; y: number } {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function overlapAlong(a: FocusRect, b: FocusRect, axis: "x" | "y"): number {
  if (axis === "x") {
    const start = Math.max(a.left, b.left);
    const end = Math.min(a.left + a.width, b.left + b.width);
    return Math.max(0, end - start);
  }
  const start = Math.max(a.top, b.top);
  const end = Math.min(a.top + a.height, b.top + b.height);
  return Math.max(0, end - start);
}

export function rectFromElement(el: HTMLElement, id: string, scope?: string): FocusRect {
  const box = el.getBoundingClientRect();
  return { id, left: box.left, top: box.top, width: box.width, height: box.height, scope };
}
