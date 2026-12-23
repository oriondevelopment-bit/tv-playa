import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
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
    expect(screen.getByTestId("grok-voice-orb")).toBeInTheDocument();
    expect(screen.getByTestId("hud-voice-name")).toHaveTextContent("Ara");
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

  it("opens the top-left gamer drop-down and does not fade while it is open", () => {
    vi.useFakeTimers();
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    expect(screen.getByTestId("hud-menu-tl")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Home Stage/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pro \/ Family Pass/ })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(HUD_FADE_MS);
    });
    expect(screen.getByTestId("hud-cluster")).not.toHaveClass("is-sleeping");
  });

  it("opens the system drop-down with Grok Voice and persists a voice choice", async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByTestId("powered-by-grok")).toHaveTextContent(/Powered by Grok/i);
    expect(screen.getByTestId("hud-voice-name")).toHaveTextContent("Ara");
    await user.click(screen.getByRole("button", { name: "System" }));
    expect(screen.getByTestId("hud-menu-tr")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Grok Voice/ }));
    await user.click(screen.getByRole("button", { name: /Rex · Crisp/ }));
    expect(screen.getByTestId("hud-voice-name")).toHaveTextContent("Rex");
    expect(window.localStorage.getItem("tvplaya.grokVoice")).toContain("rex");
  });

  it("shows the Grok Voice selector in the Assistant drawer", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Assistant" }));
    expect(screen.getByTestId("grok-voice-selector")).toBeInTheDocument();
    expect(screen.getAllByText(/Super intelligence, not just AI/i).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: /Eve · Energetic/ }));
    expect(screen.getByTestId("hud-voice-name")).toHaveTextContent("Eve");
    expect(screen.getByTestId("pair-phone-card")).toBeInTheDocument();
  });

  it("opens the QR pairing card from System and can enable Minimal HUD", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "System" }));
    await user.click(screen.getByRole("button", { name: /Pair Phone \/ Watch Mic/ }));
    expect(screen.getByTestId("pair-phone-card")).toBeInTheDocument();
    expect(screen.getByTestId("pair-code").textContent).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "◂ Back System" }));
    await user.click(screen.getByRole("button", { name: /Minimal HUD/ }));
    expect(window.localStorage.getItem("tvplaya.minimalHud")).toContain("true");
  });
});
