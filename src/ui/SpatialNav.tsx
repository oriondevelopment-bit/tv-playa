import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from "react";
import { TIZEN_EXIT, TIZEN_RETURN } from "../platforms";
import { findNextFocus, rectFromElement, type NavDirection } from "./spatial";

interface SpatialApi {
  focusId: (id: string) => void;
  currentId: () => string | null;
}

const SpatialContext = createContext<SpatialApi | null>(null);

const KEY_TO_DIR: Record<string, NavDirection> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

export function SpatialRoot({
  children,
  onBack,
  onExit,
  resetKey,
}: {
  children: ReactNode;
  onBack: () => void;
  onExit?: () => void;
  resetKey: string;
}) {
  const currentRef = useRef<string | null>(null);

  const focusId = useCallback((id: string) => {
    currentRef.current = id;
    const el = document.querySelector<HTMLElement>(`[data-nav-id="${cssEscape(id)}"]`);
    el?.focus();
  }, []);

  const api = useMemo<SpatialApi>(
    () => ({
      focusId,
      currentId: () => currentRef.current,
    }),
    [focusId],
  );

  useEffect(() => {
    const live = (node: HTMLElement | null) => (node && !node.closest("[data-hud-sleep='true']") ? node : null);
    const preferred = live(document.querySelector<HTMLElement>("[data-nav-preferred='true']"));
    const first =
      preferred ??
      live(document.querySelector<HTMLElement>("[data-focusable]:not([disabled])"));
    if (first?.dataset.navId) {
      focusId(first.dataset.navId);
    }
  }, [focusId, resetKey]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA") && !KEY_TO_DIR[event.key]) {
        if (event.key === "Escape") {
          event.preventDefault();
          onBack();
        }
        return;
      }

      if (event.key === "Escape" || event.key === "Backspace" || event.keyCode === TIZEN_RETURN) {
        if (target?.tagName === "INPUT" && event.key === "Backspace") return;
        event.preventDefault();
        onBack();
        return;
      }

      if (event.keyCode === TIZEN_EXIT) {
        event.preventDefault();
        (onExit ?? onBack)();
        return;
      }

      const direction = KEY_TO_DIR[event.key];
      if (!direction) return;
      event.preventDefault();

      const trap =
        document.querySelector<HTMLElement>("[data-nav-trap='menu']") ??
        document.querySelector<HTMLElement>("[data-nav-trap='true']");
      const root = trap ?? document;
      const nodes = [...root.querySelectorAll<HTMLElement>("[data-focusable]:not([disabled])")].filter(
        (node) => !node.closest("[data-hud-sleep='true']"),
      );
      if (nodes.length === 0) return;

      const active = (document.activeElement as HTMLElement | null)?.dataset.navId
        ? (document.activeElement as HTMLElement)
        : nodes[0];
      if (!active) return;

      const current = rectFromElement(active, active.dataset.navId ?? "active", active.dataset.navScope);
      const candidates = nodes.map((node) =>
        rectFromElement(node, node.dataset.navId ?? cryptoRandom(), node.dataset.navScope),
      );
      const next = findNextFocus(current, candidates, direction);
      if (next) focusId(next.id);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [focusId, onBack, onExit]);

  return <SpatialContext.Provider value={api}>{children}</SpatialContext.Provider>;
}

export function useSpatial(): SpatialApi {
  const ctx = useContext(SpatialContext);
  if (!ctx) throw new Error("useSpatial requires SpatialRoot");
  return ctx;
}

type FocusableProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  navId: string;
  scope?: string;
  preferred?: boolean;
};

export function Focusable({ navId, scope, preferred, className, onFocus, ...rest }: FocusableProps) {
  return (
    <button
      type="button"
      data-focusable
      data-nav-id={navId}
      data-nav-scope={scope}
      data-nav-preferred={preferred ? "true" : undefined}
      className={["tv-focus", className].filter(Boolean).join(" ")}
      onFocus={(event) => {
        event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
        onFocus?.(event);
      }}
      {...rest}
    />
  );
}

export function PosterArt({
  accent,
  initials,
  name,
}: {
  accent: string;
  initials: string;
  name: string;
}) {
  const style = {
    "--poster-accent": accent,
  } as CSSProperties;
  return (
    <div className="poster-art" style={style} aria-hidden>
      <span className="poster-initials">{initials}</span>
      <span className="poster-name">{name}</span>
    </div>
  );
}

function cssEscape(value: string): string {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") return CSS.escape(value);
  return value.replace(/"/g, '\\"');
}

function cryptoRandom(): string {
  return `nav-${Math.random().toString(36).slice(2, 8)}`;
}
