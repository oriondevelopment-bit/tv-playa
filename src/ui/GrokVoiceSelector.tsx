import { GROK_VOICES, type GrokVoice } from "../core/grokVoice";
import { Focusable } from "./SpatialNav";

export function GrokVoiceSelector({
  voice,
  onSelect,
  onPreview,
  prefix,
}: {
  voice: GrokVoice;
  onSelect: (voice: GrokVoice) => void;
  onPreview: (voice: GrokVoice) => void;
  prefix: string;
}) {
  return (
    <div className="grok-voice-selector" data-testid="grok-voice-selector">
      <p className="kicker">Grok Voice</p>
      <p className="lede grok-voice-lede">
        Super intelligence, not just AI. Pick a Grok voice — Ara, Rex, Sal, Eve, or Leo — then preview it.
      </p>
      <div className="chips">
        {GROK_VOICES.map((item) => (
          <Focusable
            key={item.id}
            navId={`${prefix}-voice-${item.id}`}
            preferred={item.id === voice.id}
            className={`chip ${item.id === voice.id ? "is-on" : ""}`}
            aria-pressed={item.id === voice.id}
            onClick={() => onSelect(item)}
          >
            {item.name} · {item.tag}
          </Focusable>
        ))}
      </div>
      <Focusable navId={`${prefix}-voice-preview`} className="btn" onClick={() => onPreview(voice)}>
        Preview {voice.name}
      </Focusable>
    </div>
  );
}

export function PoweredByGrok({ compact = false, testId }: { compact?: boolean; testId?: string }) {
  return (
    <p className={`powered-grok ${compact ? "is-compact" : ""}`} data-testid={testId}>
      Powered by Grok
    </p>
  );
}
