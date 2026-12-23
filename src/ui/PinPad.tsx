import { useState } from "react";
import { Focusable } from "./SpatialNav";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "ok"] as const;

export function PinPad({
  onSubmit,
  error,
  title = "Enter parental PIN",
}: {
  onSubmit: (pin: string) => void;
  error?: string;
  title?: string;
}) {
  const [digits, setDigits] = useState("");

  const push = (key: (typeof KEYS)[number]) => {
    if (key === "clear") {
      setDigits("");
      return;
    }
    if (key === "ok") {
      onSubmit(digits.padEnd(4, "").slice(0, 4));
      return;
    }
    const next = (digits + key).slice(0, 4);
    setDigits(next);
    if (next.length === 4) onSubmit(next);
  };

  return (
    <div>
      <h2>{title}</h2>
      <p className="lede">Demo PIN is documented in the README. Four digits. Backspace backs out.</p>
      <div className="pin-dots" aria-hidden>
        {[0, 1, 2, 3].map((index) => (
          <span key={index} className={digits.length > index ? "on" : ""} />
        ))}
      </div>
      {error ? <p className="lede">{error}</p> : null}
      <div className="pin-grid">
        {KEYS.map((key, index) => (
          <Focusable
            key={key}
            navId={`pin-${key}`}
            scope="pin"
            preferred={index === 0}
            className="pin-key"
            onClick={() => push(key)}
          >
            {key === "clear" ? "C" : key === "ok" ? "OK" : key}
          </Focusable>
        ))}
      </div>
    </div>
  );
}
