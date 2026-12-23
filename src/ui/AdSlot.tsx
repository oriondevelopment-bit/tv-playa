import type { CSSProperties } from "react";
import type { ResolvedAd } from "../core/ads";
import { Focusable } from "./SpatialNav";

export function AdSlot({
  ad,
  navId,
  onActivate,
  compact = false,
}: {
  ad: ResolvedAd;
  navId: string;
  onActivate: (ad: ResolvedAd) => void;
  compact?: boolean;
}) {
  const style = { "--ad-accent": ad.creative.accent } as CSSProperties;
  return (
    <Focusable
      navId={navId}
      className={compact ? "ad-slot ad-compact" : "panel ad-slot"}
      style={style}
      onClick={() => onActivate(ad)}
    >
      <span className="sponsored-pill">{ad.label}</span>
      {compact ? null : <p className="kicker">{ad.creative.kicker}</p>}
      <h2>{ad.creative.title}</h2>
      <p className={compact ? "ad-compact-body" : "lede"}>{ad.creative.body}</p>
      <span className="btn primary">{ad.creative.cta}</span>
    </Focusable>
  );
}
