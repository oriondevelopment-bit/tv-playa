import type { GrokVoice } from "../core/grokVoice";
import { Focusable } from "./SpatialNav";

export type VoiceOrbState = "idle" | "listening" | "thinking" | "speaking";

export function GrokVoiceOrb({
  voice,
  state,
  micBadge,
  caption,
  compact,
  onActivate,
}: {
  voice: GrokVoice;
  state: VoiceOrbState;
  micBadge: string;
  caption?: string;
  compact?: boolean;
  onActivate: () => void;
}) {
  const showCaption = Boolean(caption) && (state === "listening" || state === "speaking" || state === "thinking");
  return (
    <div className={`voice-orb-wrap ${compact ? "is-compact" : ""}`} data-testid="grok-voice-orb">
      {showCaption ? (
        <p className="voice-caption" data-testid="voice-caption">
          {caption}
        </p>
      ) : null}
      <Focusable
        navId="nav-assistant"
        scope="hud-br"
        className={`voice-orb is-${state}`}
        aria-label="Assistant"
        onClick={onActivate}
      >
        <span className="voice-orb-ring" aria-hidden />
        <span className="voice-orb-core" aria-hidden>
          {state === "listening" ? (
            <span className="voice-wave">
              <i />
              <i />
              <i />
              <i />
            </span>
          ) : state === "thinking" ? (
            <span className="voice-think" />
          ) : (
            <span className="voice-glyph">{voice.name[0]}</span>
          )}
        </span>
      </Focusable>
      {compact ? (
        <span className="voice-dot" data-testid="voice-status-dot" />
      ) : (
        <div className="voice-orb-meta">
          <strong data-testid="hud-voice-name">{voice.name}</strong>
          <span className="voice-mic-badge">{micBadge}</span>
        </div>
      )}
    </div>
  );
}
