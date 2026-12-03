import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";
const M = process.env.TEST_URL || "http://127.0.0.1:4178";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const p = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  acceptDownloads: true,
});
p.setDefaultTimeout(8500);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("dialog", (dlg) => dlg.accept());
await fs.mkdir("test-results", { recursive: true });
const btn = (name, pane = p) => pane.getByRole("button", { name, exact: true });
const heading = async (name, pane = p) =>
  pane.getByRole("heading", { name, exact: true }).first().waitFor();
const go = async (route, title) => {
  await p.goto(M + "/#/" + route);
  await heading(title);
};
const form = () => p.getByRole("dialog");
const input = (n, pane = p) => pane.locator('[name="' + n + '"]');
const scenario = async (mode) => {
  await p.getByLabel("Scenario", { exact: true }).selectOption(mode);
  await btn("Trigger scenario").click();
};
const get = () =>
  p.evaluate(() =>
    JSON.parse(localStorage.getItem("puretrack.demo.v1") || "null"),
  );
async function until(fn) {
  for (let i = 0; i < 85; i++) {
    const data = await get();
    if (data && fn(data)) return data;
    await p.waitForTimeout(100);
  }
  throw Error("Persisted state did not match");
}
const snapshot = (x, id) => x.fountains.find((f) => f.id === id);
const noOverflow = async (id) =>
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "Viewport overflow " + id,
  );
try {
  await go("fountains/F-004", "Administrator sign in");
  await input("email").fill("other@riverview.example");
  await input("password").fill("wrong");
  await btn("Sign in").click();
  await p
    .getByRole("alert")
    .getByText(/Those credentials/)
    .waitFor();
  await btn("Use demo credentials").click();
  await btn("Show password").click();
  assert.equal(await input("password").getAttribute("type"), "text");
  await btn("Hide password").click();
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({
    path: "test-results/puretrack-login.png",
    animations: "disabled",
  });
  await btn("Sign in").click();
  await heading("Campus overview");
  let d = await until((x) => x.fountains.length === 12);
  const since = snapshot(d, "F-004").lastSeenAt;
  d = await until((x) => snapshot(x, "F-004").lastSeenAt > since);
  await p.screenshot({
    path: "test-results/puretrack-dashboard.png",
    fullPage: true,
    animations: "disabled",
  });
  await btn("Pause simulation").click();
  await until((x) => !x.automatic);
  await p
    .getByRole("button", { name: /F-004 · Science Building · Within limits/ })
    .click();
  await p
    .locator(".map-detail")
    .getByRole("link", { name: "View details" })
    .click();
  await heading("F-004 · Fountain details");
  await scenario("ph");
  d = await until((x) =>
    x.alerts.some(
      (a) => a.fountainId === "F-004" && a.category === "ph" && a.active,
    ),
  );
  assert(snapshot(d, "F-004").reading.ph < d.thresholds.phMin);
  await p.getByText("New monitoring event · F-004", { exact: true }).waitFor();
  await go("dashboard", "Campus overview");
  await p
    .getByRole("button", { name: /F-004 · Science Building · Warning/ })
    .waitFor();
  assert.equal(await p.locator(".metric.amber strong").innerText(), "3");
  await p
    .getByRole("link", { name: "F-004 · Abnormal pH", exact: true })
    .click();
  await heading("Abnormal pH", form());
  await btn("Acknowledge alert", form()).click();
  await btn("Mark investigating", form()).click();
  await btn("Resolve alert", form()).click();
  await input("notes", form()).fill(
    "Inspected. Abnormal simulated reading remains active.",
  );
  await btn("Confirm resolution", form()).click();
  await form()
    .getByText(/underlying condition is still active/)
    .waitFor();
  await btn("Close dialog", form()).click();
  await go("fountains/F-004", "F-004 · Fountain details");
  await p
    .locator(".status-strip")
    .getByText("Warning", { exact: true })
    .waitFor();
  await p.getByLabel("Trend sensor", { exact: true }).selectOption("tds");
  await p.getByLabel("Trend range", { exact: true }).selectOption("7d");
  await p
    .getByRole("region", { name: "TDS trend in ppm", exact: true })
    .last()
    .waitFor();
  await p
    .getByRole("link", { name: "Record maintenance", exact: true })
    .click();
  await input("type", form()).selectOption("Routine inspection");
  await input("description", form()).fill(
    "Checked F-004 from the demo walkthrough.",
  );
  await btn("Save maintenance record", form()).click();
  await p
    .getByText("Checked F-004 from the demo walkthrough.", { exact: true })
    .waitFor();
  await go("fountains/F-004", "F-004 · Fountain details");
  d = await get();
  const prev = {
    seen: snapshot(d, "F-004").lastSeenAt,
    rows: d.history["F-004"].length,
  };
  await scenario("offline");
  await p
    .getByText("Showing historical readings only.", { exact: false })
    .first()
    .waitFor();
  await btn("Resume simulation").click();
  d = await until((x) => x.automatic && x.lastTick > prev.seen);
  assert.equal(snapshot(d, "F-004").lastSeenAt, prev.seen);
  assert.equal(d.history["F-004"].length, prev.rows);
  await btn("Pause simulation").click();
  await scenario("reconnect");
  d = await until(
    (x) =>
      snapshot(x, "F-004").connection === "Online" &&
      x.history["F-004"].length > prev.rows,
  );
  assert.equal(d.history["F-004"].length, prev.rows + 1);
  await p
    .locator(".status-strip")
    .getByText("Within limits", { exact: true })
    .waitFor();
  await p.screenshot({
    path: "test-results/puretrack-fountain.png",
    fullPage: true,
    animations: "disabled",
  });
  await go("reports", "Reports & history");
  await p.getByLabel("Report period", { exact: true }).selectOption("1h");
  const waiting = p.waitForEvent("download");
  await btn("Export CSV").click();
  const file = await waiting;
  assert.equal(file.suggestedFilename(), "PureTrack-F-004-ph-1h.csv");
  const text = await fs.readFile(await file.path(), "utf8");
  const csvRows = text.split("\r\n").filter(Boolean);
  assert(csvRows.length > 8);
  assert(csvRows.every((row, i) => i === 0 || row.startsWith('"F-004",')));
  const displayed = await p
    .locator(".report-tile")
    .filter({ hasText: "Valid samples" })
    .locator("strong")
    .innerText();
  assert.equal(
    csvRows.slice(1).filter((row) => row.endsWith(',"true"')).length,
    Number(displayed),
  );
  await go("settings", "Settings");
  await input("tds").fill("50");
  await btn("Save thresholds").click();
  await until((x) => x.thresholds.tdsMax === 50);
  await p.reload();
  await heading("Settings");
  assert.equal(await input("tds").inputValue(), "50");
  await input("tds").fill("300");
  await btn("Save thresholds").click();
  await go("fountains", "Water fountains");
  await p.getByLabel("Building", { exact: true }).selectOption("science");
  assert.equal(await p.locator(".fountain-card").count(), 3);
  await btn("Table view").click();
  assert.equal(await p.locator("tbody tr").count(), 3);
  await p.getByRole("searchbox").fill("Laboratory");
  assert.equal(await p.locator("tbody tr").count(), 1);
  await btn("Add fountain").click();
  await input("id", form()).fill("F-013");
  await input("building", form()).selectOption("main");
  await input("floor", form()).fill("Ground Floor");
  await input("location", form()).fill("Annex");
  await btn("Add fountain", form()).click();
  await until((x) => x.fountains.length === 13);
  await go("fountains/F-013", "F-013 · Fountain details");
  await btn("Edit fountain").click();
  await form().getByRole("checkbox").uncheck();
  await btn("Save fountain", form()).click();
  await p
    .locator(".status-strip")
    .getByText("Disabled", { exact: true })
    .first()
    .waitFor();
  const routes = {
    dashboard: "Campus overview",
    fountains: "Water fountains",
    "fountains/F-004": "F-004 · Fountain details",
    "campus-map": "Campus map",
    alerts: "Alerts & notifications",
    maintenance: "Maintenance",
    reports: "Reports & history",
    settings: "Settings",
  };
  for (const width of [1440, 1024, 820, 390]) {
    await p.setViewportSize({ width, height: 900 });
    for (const [route, title] of Object.entries(routes)) {
      await go(route, title);
      await noOverflow(width + " " + route);
    }
  }
  await go("dashboard", "Campus overview");
  await btn("Open navigation").click();
  await p
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Campus map" })
    .click();
  await heading("Campus map");
  await go("dashboard", "Campus overview");
  await p.screenshot({
    path: "test-results/puretrack-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
  await btn("Administrator menu").click();
  await btn("Log out").click();
  await heading("Administrator sign in");
  await go("settings", "Administrator sign in");
  assert.deepEqual(errors, []);
  console.log(
    "Chromium passed: mock auth, automatic updates, F-004 map/alert lifecycle, inspection, offline/reconnect, exact CSV totals, threshold persistence, fountain CRUD, and 8 views at 1440/1024/820/390px.",
  );
} catch (e) {
  await p
    .screenshot({ path: "test-results/failure.png", fullPage: true })
    .catch(() => {});
  throw e;
} finally {
  await browser.close();
}
