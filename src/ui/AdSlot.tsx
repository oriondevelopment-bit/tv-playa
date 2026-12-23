import type { CSSProperties } from "react";
import type { ResolvedAd } from "../core/ads";
import { Focusable } from "./SpatialNav";

export function AdSlot({
  ad,
  navId,
  onActivate,
}: {
  ad: ResolvedAd;
  navId: string;
  onActivate: (ad: ResolvedAd) => void;
}) {
  const style = { "--ad-accent": ad.creative.accent } as CSSProperties;
  return (
    <Focusable navId={navId} className="panel ad-slot" style={style} onClick={() => onActivate(ad)}>
      <span className="sponsored-pill">{ad.label}</span>
      <p className="kicker">{ad.creative.kicker}</p>
      <h2>{ad.creative.title}</h2>
      <p className="lede">{ad.creative.body}</p>
      <span className="btn primary">{ad.creative.cta}</span>
    </Focusable>
  );
}
