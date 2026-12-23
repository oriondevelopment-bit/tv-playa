#!/usr/bin/env node
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const artifactDir = "/opt/cursor/artifacts";
const localDir = path.join(root, "test-results");
const port = Number(process.env.VERIFY_PORT || 4190);

async function waitUntilBusy(listenPort, timeoutMs = 20_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const free = await new Promise((resolve) => {
      const socket = createServer()
        .once("error", () => resolve(false))
        .once("listening", () => {
          socket.close(() => resolve(true));
        })
        .listen(listenPort, "127.0.0.1");
    });
    if (!free) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview still not listening on :${listenPort}`);
}

const preview = spawn("npx", ["vite", "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], {
  cwd: root,
  stdio: "inherit",
  detached: true,
});

let browser;
try {
  await waitUntilBusy(port);
  await mkdir(artifactDir, { recursive: true });
  await mkdir(localDir, { recursive: true });

  browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || "/usr/local/bin/google-chrome",
    args: ["--no-sandbox", "--disable-gpu", "--window-size=1920,1080"],
    defaultViewport: { width: 1920, height: 1080 },
  });
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error("pageerror", error));
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle0", timeout: 30_000 });
  await page.waitForSelector(".wordmark", { timeout: 10_000 });
  const body = await page.evaluate(() => document.body.innerText);
  if (!body.includes("Playa") || !/sponsored/i.test(body) || !body.includes("Powered by Grok")) {
    throw new Error(`Home did not render the free-tier shell:\n${body.slice(0, 1200)}`);
  }
  await page.waitForSelector("[data-testid='grok-voice-orb']");
  await page.screenshot({ path: path.join(artifactDir, "tv-playa-home.png"), fullPage: true });
  await page.screenshot({ path: path.join(localDir, "home.png"), fullPage: true });

  await page.waitForFunction(
    () => {
      const hud = document.querySelector("[data-testid='hud-cluster']");
      return Boolean(hud?.classList.contains("is-sleeping") && getComputedStyle(hud).opacity === "0");
    },
    { timeout: 9_000 },
  );
  await page.screenshot({ path: path.join(artifactDir, "tv-playa-hud-sleep.png"), fullPage: true });
  await page.mouse.move(240, 180);
  await page.waitForFunction(
    () => {
      const hud = document.querySelector("[data-testid='hud-cluster']");
      return Boolean(hud && !hud.classList.contains("is-sleeping") && getComputedStyle(hud).opacity === "1");
    },
    { timeout: 4_000 },
  );
  await page.screenshot({ path: path.join(artifactDir, "tv-playa-hud-awake.png"), fullPage: true });

  await page.waitForSelector("button[data-nav-id='nav-tl-menu']");
  await page.$eval("button[data-nav-id='nav-tl-menu']", (el) => (el instanceof HTMLElement ? el.click() : undefined));
  await page.waitForSelector("[data-testid='hud-menu-tl']", { timeout: 5_000 });
  const dropdownText = await page.evaluate(() => document.body.innerText);
  if (!dropdownText.includes("Home Stage") || !dropdownText.includes("Nanny Mode")) {
    throw new Error(`Top-left drop-down missing expected items:\n${dropdownText.slice(0, 1200)}`);
  }
  await page.screenshot({ path: path.join(artifactDir, "tv-playa-dropdown.png"), fullPage: true });
  await page.screenshot({ path: path.join(localDir, "dropdown.png"), fullPage: true });
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("[data-testid='hud-menu-tl']"), { timeout: 4_000 });

  await page.$eval("button[data-nav-id='nav-tr-menu']", (el) => (el instanceof HTMLElement ? el.click() : undefined));
  await page.waitForSelector("[data-testid='hud-menu-tr']", { timeout: 5_000 });
  await page.$eval("button[data-nav-id='tr-menu-voice']", (el) => (el instanceof HTMLElement ? el.click() : undefined));
  await page.waitForFunction(
    () => document.body.innerText.includes("Rex") && document.body.innerText.includes("Crisp"),
    { timeout: 5_000 },
  );
  await page.screenshot({ path: path.join(artifactDir, "tv-playa-grok-voice.png"), fullPage: true });
  await page.screenshot({ path: path.join(localDir, "grok-voice.png"), fullPage: true });
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("[data-testid='hud-menu-tr']"), { timeout: 4_000 });

  await page.$eval("button[data-nav-id='nav-tr-menu']", (el) => (el instanceof HTMLElement ? el.click() : undefined));
  await page.waitForSelector("[data-testid='hud-menu-tr']", { timeout: 5_000 });
  await page.$eval("button[data-nav-id='tr-menu-pair']", (el) => (el instanceof HTMLElement ? el.click() : undefined));
  await page.waitForSelector("[data-testid='pair-phone-card']", { timeout: 5_000 });
  await page.screenshot({ path: path.join(artifactDir, "tv-playa-pair.png"), fullPage: true });
  await page.screenshot({ path: path.join(localDir, "pair.png"), fullPage: true });
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("[data-testid='hud-menu-tr']"), { timeout: 4_000 });

  for (const [nav, needle, file] of [
    ["nav-discover", "Genre discovery", "tv-playa-discover.png"],
    ["nav-health", "TV health", "tv-playa-health.png"],
    ["nav-nanny", "parental PIN", "tv-playa-nanny-pin.png"],
    ["nav-assistant", "Grok Voice", "tv-playa-assistant.png"],
    ["nav-pro", "Family Pass", "tv-playa-pro.png"],
  ]) {
    await page.waitForSelector(`button[data-nav-id='${nav}']`);
    await page.$eval(`button[data-nav-id='${nav}']`, (el) => (el instanceof HTMLElement ? el.click() : undefined));
    try {
      await page.waitForFunction(
        (text) => document.body.innerText.toLowerCase().includes(text.toLowerCase()),
        { timeout: 5_000 },
        needle,
      );
    } catch (error) {
      const dump = await page.evaluate(() => document.body.innerText.slice(0, 1500));
      throw new Error(`Overlay '${nav}' did not show '${needle}':\n${dump}\n${error}`);
    }
    await page.screenshot({ path: path.join(artifactDir, file), fullPage: true });
  }

  console.log("verify-browser: ok");
} finally {
  if (browser) await browser.close();
  if (preview.pid) {
    try {
      process.kill(-preview.pid, "SIGTERM");
    } catch {
      preview.kill("SIGTERM");
    }
  }
}
