import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { sponsoredLabel } from "./core/ads";
import { HUD_FADE_MS } from "./ui/hud";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.useRealTimers();
});

describe("TV Playa shell", () => {
  it("renders the 10-foot home with Continue Watching and a Sponsored house ad", async () => {
    render(<App />);
    expect(await screen.findByText("Playa")).toBeInTheDocument();
    expect(screen.getByText(sponsoredLabel())).toBeInTheDocument();
    expect(screen.getByText(/Continue watching/i)).toBeInTheDocument();
    expect(screen.getByTestId("cinema-stage")).toBeInTheDocument();
    expect(screen.getByTestId("hud-cluster")).not.toHaveClass("is-sleeping");
  });

  it("hides Sponsored inventory when demo Pro is enabled", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Pro" }));
    await user.click(screen.getByRole("button", { name: "Enable demo Pro" }));
    expect(screen.getByTestId("entitlement-state")).toHaveTextContent(/ads hidden/i);
    await user.click(screen.getByRole("button", { name: "Home" }));
    expect(screen.queryByText(sponsoredLabel())).not.toBeInTheDocument();
  });

  it("fades corner HUD after idle on the open stage and wakes on input", () => {
    vi.useFakeTimers();
    render(<App />);
    const hud = screen.getByTestId("hud-cluster");
    expect(hud).not.toHaveClass("is-sleeping");
    act(() => {
      vi.advanceTimersByTime(HUD_FADE_MS);
    });
    expect(hud).toHaveClass("is-sleeping");
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    });
    expect(hud).not.toHaveClass("is-sleeping");
  });
});
