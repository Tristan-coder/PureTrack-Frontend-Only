import { describe, expect, it } from "vitest";
import {
  addMaintenance,
  advanceAlert,
  dateInput,
  DAY,
  mkSeed,
  nextService,
  saveFountain,
  sensorState,
  stats,
  status,
  tick,
  updateThresholds,
} from "../src/domain/model";
import { csv, summarize } from "../src/domain/report";
const now = new Date("2026-12-03T12:30:00").getTime();
const lake = (id = "F-004") => mkSeed(now).fountains.find((f) => f.id === id)!;
const focal = (d: ReturnType<typeof mkSeed>, id = "F-004") =>
  d.fountains.find((f) => f.id === id)!;
const data = (fields: Record<string, string>) => {
  const f = new FormData();
  Object.entries(fields).forEach(([k, v]) => f.set(k, v));
  return f;
};
describe("Campus simulation", () => {
  it("seeds 12 independent histories, four buildings, and 9 normal / 2 warning / 1 offline", () => {
    const d = mkSeed(now);
    expect(stats(d)).toEqual({ total: 12, normal: 9, warnings: 2, offline: 1 });
    expect(new Set(d.fountains.map((f) => f.buildingId)).size).toBe(4);
    for (const f of d.fountains) {
      expect(d.history[f.id].length).toBeGreaterThan(100);
      expect(d.history[f.id].every((x) => x.fountainId === f.id)).toBe(true);
    }
  });
  it("appends unique fresh samples without mutating prior state", () => {
    const a = mkSeed(now),
      b = tick(a, now + 5000);
    expect(b.history["F-004"]).toHaveLength(a.history["F-004"].length + 1);
    expect(b.history["F-010"]).toEqual(a.history["F-010"]);
    expect(focal(b).lastSeenAt).toBe(now + 5000);
    expect(focal(a).lastSeenAt).toBe(now);
  });
  it("creates exactly one warning per incident and closure never clears abnormal readings", () => {
    let d = tick(mkSeed(now), now + 1000, "ph", "F-004");
    expect(stats(d).warnings).toBe(3);
    expect(status(focal(d), d.thresholds)).toBe("Warning");
    const relevant = () =>
      d.alerts.filter((a) => a.fountainId === "F-004" && a.category === "ph");
    expect(relevant()).toHaveLength(1);
    const id = relevant()[0].id;
    expect(() => advanceAlert(d, id, "Resolved", "")).toThrow();
    d = advanceAlert(d, id, "Acknowledged", "", now + 1500);
    d = advanceAlert(d, id, "Investigating", "", now + 1600);
    expect(() => advanceAlert(d, id, "Resolved", "   ")).toThrow(
      /resolution note/i,
    );
    d = advanceAlert(
      d,
      id,
      "Resolved",
      "Reviewed; condition remains.",
      now + 1800,
    );
    d = tick(d, now + 5000);
    expect(relevant()).toHaveLength(1);
    expect(relevant()[0]).toMatchObject({
      active: true,
      state: "Resolved",
      notes: "Reviewed; condition remains.",
    });
    expect(status(focal(d), d.thresholds)).toBe("Warning");
    d = tick(d, now + 10000, "normal", "F-004");
    expect(relevant()[0].active).toBe(false);
    d = tick(d, now + 15000, "ph", "F-004");
    expect(relevant()).toHaveLength(2);
  });
  it("keeps offline timestamp and history frozen until reconnect, then preserves offline history", () => {
    const a = mkSeed(now),
      b = tick(a, now + 5000, "offline", "F-004"),
      c = tick(b, now + 10000),
      d = tick(c, now + 15000, "reconnect", "F-004");
    expect(status(focal(c), c.thresholds)).toBe("Offline");
    expect(focal(c).lastSeenAt).toBe(focal(a).lastSeenAt);
    expect(c.history["F-004"]).toEqual(a.history["F-004"]);
    expect(d.history["F-004"]).toHaveLength(a.history["F-004"].length + 1);
    expect(
      d.alerts.find((a) => a.category === "offline" && a.fountainId === "F-004")
        ?.active,
    ).toBe(false);
  });
  it("separates invalid readings from configured threshold warnings", () => {
    let d = tick(mkSeed(now), now + 1000, "invalid", "F-004");
    expect(status(focal(d), d.thresholds)).toBe("Sensor error");
    expect(focal(d).reading?.ph).toBeNull();
    d = tick(d, now + 2000, "multiple", "F-004");
    expect(
      d.alerts.filter((a) => a.active && a.created === now + 2000).length,
    ).toBeGreaterThanOrEqual(2);
  });
  it("recomputes current status on threshold change and supports optional critical severity", () => {
    let d = mkSeed(now);
    expect(() =>
      updateThresholds(d, { ...d.thresholds, phMin: 9, phMax: 8 }),
    ).toThrow();
    d = updateThresholds(d, { ...d.thresholds, tdsMax: 40 }, now + 1000);
    expect(status(focal(d), d.thresholds)).toBe("Critical");
    expect(sensorState("tds", 180, { ...d.thresholds, critical: false })).toBe(
      "Warning",
    );
  });
  it("adds and disables simulated fountains without losing historical records", () => {
    const form = data({
      id: "F-013",
      building: "main",
      floor: "Ground Floor",
      location: "Annex",
      filterType: "Carbon",
      interval: "30",
      enabled: "on",
    });
    let d = saveFountain(mkSeed(now), form, undefined, now);
    expect(stats(d).total).toBe(13);
    expect(() => saveFountain(d, form)).toThrow(/already exists/);
    form.delete("enabled");
    d = saveFountain(d, form, "F-013", now);
    expect(status(focal(d, "F-013"), d.thresholds)).toBe("Disabled");
    expect(tick(d, now + 5000).history["F-013"]).toHaveLength(1);
  });
});
describe("Care and reporting", () => {
  it("opens upcoming and overdue incidents from the configured interval", () => {
    const a = mkSeed(now);
    expect(
      a.alerts.some(
        (x) => x.fountainId === "F-008" && x.category === "reminder",
      ),
    ).toBe(true);
    expect(
      a.alerts.some(
        (x) => x.fountainId === "F-012" && x.category === "overdue",
      ),
    ).toBe(true);
  });
  it("records a replacement and moves its due date, including filter type", () => {
    const a = mkSeed(now),
      date = dateInput(now),
      prev = nextService(a, lake("F-012"));
    const d = addMaintenance(
      a,
      data({
        fountain: "F-012",
        type: "Filter replacement",
        date,
        description: "Replaced cartridge",
        filterType: "Carbon Mk 2",
      }),
      now,
    );
    expect(nextService(d, focal(d, "F-012"))).toBeGreaterThan(prev);
    expect(dateInput(nextService(d, focal(d, "F-012")))).toBe(
      dateInput(now + 90 * DAY),
    );
    expect(focal(d, "F-012").filterType).toBe("Carbon Mk 2");
    expect(
      d.alerts.find((x) => x.fountainId === "F-012" && x.category === "overdue")
        ?.active,
    ).toBe(false);
    expect(() =>
      addMaintenance(
        a,
        data({
          fountain: "F-004",
          type: "Routine inspection",
          date: "2026-02-30",
          description: "bad date",
        }),
        now,
      ),
    ).toThrow();
  });
  it("summarizes valid points and exports the same records with invalid flags", () => {
    const rows = [
      {
        id: "r1",
        fountainId: "F-004",
        at: now,
        ph: 7,
        tds: 180,
        turbidity: 0.3,
      },
      {
        id: "r2",
        fountainId: "F-004",
        at: now + 1000,
        ph: null,
        tds: 190,
        turbidity: 0.25,
      },
    ];
    expect(summarize(rows, "ph")).toEqual({
      min: 7,
      max: 7,
      average: 7,
      count: 1,
    });
    const output = csv(rows, "ph");
    expect(output.split("\r\n").filter(Boolean)).toHaveLength(3);
    expect(output).toContain('"pH","pH","7","true"');
    expect(output).toContain('"pH","pH","","false"');
  });
});
