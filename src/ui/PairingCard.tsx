import { GROK_REALTIME_PATH, micSourceBadge, pairingModules, pairingUrl, type PairingState } from "../core/pairing";
import { Focusable } from "./SpatialNav";

export function PairingCard({
  pairing,
  prefix,
  onPair,
}: {
  pairing: PairingState;
  prefix: string;
  onPair: (source: "phone" | "watch") => void;
}) {
  const modules = pairingModules(pairingUrl(pairing.code));
  return (
    <div className="pair-card" data-testid="pair-phone-card">
      <p className="kicker">Pair Phone / Watch Mic</p>
      <h2>Zero Bluetooth. Cloud Voice Relay.</h2>
      <p className="lede">
        Scan once over Wi-Fi. Your phone or Apple Watch talks straight to Grok Realtime Voice (
        <code>{GROK_REALTIME_PATH}</code>
        ) with ephemeral tokens — no Bluetooth pairing, works on TVs with no mic, and on the way home.
      </p>
      <div className="pair-grid">
        <svg className="pair-qr" viewBox="0 0 21 21" role="img" aria-label="Pairing QR code">
          {modules.map((row, y) =>
            row.map((on, x) => (on ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" /> : null)),
          )}
        </svg>
        <div>
          <p className="pair-code" data-testid="pair-code">
            {pairing.code}
          </p>
          <p className="meta">6-character code · {micSourceBadge(pairing)}</p>
        </div>
      </div>
      <div className="row-actions">
        <Focusable navId={`${prefix}-pair-phone`} className="btn primary" onClick={() => onPair("phone")}>
          Simulate phone paired
        </Focusable>
        <Focusable navId={`${prefix}-pair-watch`} className="btn" onClick={() => onPair("watch")}>
          Simulate watch
        </Focusable>
      </div>
    </div>
  );
}
