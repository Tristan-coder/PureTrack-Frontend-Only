import type {
  Alert,
  AlertState,
  Building,
  Category,
  Fountain,
  Maintenance,
  Reading,
  Scenario,
  Sensor,
  Status,
  Thresholds,
  Workspace,
} from "./types";
export const DAY = 86_400_000;
export const AUTH = {
  email: "admin@riverview.example",
  password: "PureTrackDemo!",
};
export const buildings: Building[] = [
  {
    id: "main",
    schoolId: "rv",
    name: "Main Building",
    description: "Administration and classrooms",
  },
  {
    id: "science",
    schoolId: "rv",
    name: "Science Building",
    description: "Laboratories and faculty rooms",
  },
  {
    id: "library",
    schoolId: "rv",
    name: "Library Building",
    description: "Reading and study areas",
  },
  {
    id: "gym",
    schoolId: "rv",
    name: "Gymnasium",
    description: "Indoor court and athletics",
  },
];
export const building = (id: string) =>
  buildings.find((b) => b.id === id)?.name || "Unknown building";
export const sensors: Sensor[] = ["ph", "tds", "turbidity"];
export const sensorInfo = {
  ph: {
    name: "pH",
    unit: "pH",
    color: "#1265D8",
    explain: "Measures acidity or alkalinity.",
  },
  tds: {
    name: "TDS",
    unit: "ppm",
    color: "#078467",
    explain: "Estimates the concentration of total dissolved solids.",
  },
  turbidity: {
    name: "Turbidity",
    unit: "NTU",
    color: "#8356c7",
    explain: "Measures water cloudiness.",
  },
};
export const categories: Record<Category, string> = {
  ph: "Abnormal pH",
  tds: "Elevated TDS",
  turbidity: "Elevated turbidity",
  invalid: "Invalid sensor reading",
  offline: "Device offline",
  reminder: "Filter replacement reminder",
  overdue: "Maintenance overdue",
};
export const statuses: Status[] = [
  "Within limits",
  "Warning",
  "Critical",
  "Sensor error",
  "Offline",
  "Disabled",
];
export const maintenanceTypes = [
  "Filter replacement",
  "Routine inspection",
  "Sensor cleaning",
  "Sensor calibration",
  "Device repair",
  "Other maintenance",
];
export const scenarioOptions: ReadonlyArray<readonly [Scenario, string]> = [
  ["normal", "Normal monitoring"],
  ["ph", "Abnormal pH"],
  ["tds", "Elevated TDS"],
  ["turbidity", "Elevated turbidity"],
  ["offline", "Device offline"],
  ["reconnect", "Device reconnected"],
  ["multiple", "Multiple simultaneous alerts"],
  ["invalid", "Invalid sensor reading"],
];
export const ranges = [
  ["1h", "Last hour", 3600000],
  ["24h", "Last 24 hours", DAY],
  ["7d", "Last 7 days", 7 * DAY],
  ["30d", "Last 30 days", 30 * DAY],
] as const;
export const dateInput = (x: number) => {
  const d = new Date(x);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
export const time = (x: number) =>
  x
    ? new Intl.DateTimeFormat("en-PH", {
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
      }).format(x)
    : "No reading";
export const dateTime = (x: number) =>
  x
    ? new Intl.DateTimeFormat("en-PH", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(x)
    : "—";
export const dateLabel = (x: number) =>
  x
    ? new Intl.DateTimeFormat("en-PH", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(x)
    : "—";
export const bounds = (s: Sensor, t: Thresholds): number[] =>
  s === "ph" ? [t.phMin, t.phMax] : [s === "tds" ? t.tdsMax : t.turbidityMax];
export const limits = (s: Sensor, t: Thresholds) => {
  const b = bounds(s, t);
  return (
    (b.length === 2 ? b.join("–") : "≤ " + b[0]) + " " + sensorInfo[s].unit
  );
};
export const valid = (s: Sensor, v: number | null | undefined): v is number =>
  typeof v === "number" &&
  Number.isFinite(v) &&
  v >= 0 &&
  (s !== "ph" || v <= 14);
export const sensorState = (
  s: Sensor,
  v: number | null | undefined,
  t: Thresholds,
): Status => {
  if (!valid(s, v)) return "Sensor error";
  const [a, b] = bounds(s, t);
  const delta = b === undefined ? v - a : Math.max(a - v, v - b);
  if (delta <= 0) return "Within limits";
  const critical =
    t.critical &&
    (s === "ph" ? delta >= 1 : s === "tds" ? v >= a * 1.5 : v >= a * 2);
  return critical ? "Critical" : "Warning";
};
export function status(f: Fountain, t: Thresholds): Status {
  if (!f.enabled) return "Disabled";
  if (f.connection === "Offline") return "Offline";
  const states = sensors.map((s) => sensorState(s, f.reading?.[s], t));
  return (
    ["Sensor error", "Critical", "Warning", "Within limits"] as const
  ).find((x) => states.includes(x))!;
}
export function stats(d: Workspace) {
  const all = d.fountains.filter((x) => x.enabled);
  const states = all.map((x) => status(x, d.thresholds));
  return {
    total: all.length,
    normal: states.filter((x) => x === "Within limits").length,
    warnings: states.filter((x) =>
      ["Sensor error", "Critical", "Warning"].includes(x),
    ).length,
    offline: states.filter((x) => x === "Offline").length,
  };
}
export function nextService(d: Workspace, f: Fountain) {
  const recent = d.maintenance
    .filter((m) => m.fountainId === f.id && m.type === "Filter replacement")
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const anchor = new Date(recent ? recent.date + "T12:00:00" : f.installedAt);
  anchor.setDate(anchor.getDate() + f.serviceDays);
  return anchor.getTime();
}
export function serviceState(d: Workspace, f: Fountain, now = Date.now()) {
  const due = dateInput(nextService(d, f)),
    today = dateInput(now);
  return due < today
    ? "Overdue"
    : due <= dateInput(now + 7 * DAY)
      ? "Upcoming"
      : "Scheduled";
}
function reading(
  f: Fountain,
  t: Thresholds,
  at: number,
  step: number,
): Reading {
  const q =
    (Math.sin(step * 1.29 + Number(f.id.replace(/\D/g, "")) * 0.63) + 1) / 2;
  const ph = t.phMin + (t.phMax - t.phMin) * (0.3 + 0.4 * q);
  const rd = (v: number, n = 2) => Number(v.toFixed(n));
  return {
    id: f.id + "-" + at,
    fountainId: f.id,
    at,
    ph:
      f.mode === "invalid"
        ? null
        : f.mode === "ph"
          ? rd(
              t.phMin >= 0.65 ? t.phMin - 0.58 : Math.min(14, t.phMax + 0.58),
              3,
            )
          : rd(ph, 3),
    tds:
      f.mode === "tds"
        ? rd(t.tdsMax * 1.24, 3)
        : rd(t.tdsMax * (0.42 + 0.2 * q), 3),
    turbidity:
      f.mode === "turbidity"
        ? rd(t.turbidityMax * 1.35, 3)
        : rd(t.turbidityMax * (0.2 + 0.3 * q), 3),
  };
}
type Incident = Pick<Alert, "category" | "severity" | "value" | "limit">;
function conditions(d: Workspace, f: Fountain, now: number): Incident[] {
  if (!f.enabled) return [];
  const out: Incident[] = [];
  if (f.connection === "Offline")
    out.push({
      category: "offline",
      severity: "Warning",
      value: "No new readings",
      limit: "Device should report online",
    });
  else {
    const invalid = sensors.filter((s) => !valid(s, f.reading?.[s]));
    if (invalid.length)
      out.push({
        category: "invalid",
        severity: "Warning",
        value: invalid.map((s) => sensorInfo[s].name).join(", "),
        limit: "Valid measurement required",
      });
    for (const s of sensors) {
      const value = f.reading?.[s],
        health = sensorState(s, value, d.thresholds);
      if (health === "Warning" || health === "Critical")
        out.push({
          category: s,
          severity: health,
          value: value + " " + sensorInfo[s].unit,
          limit: limits(s, d.thresholds),
        });
    }
  }
  const care = serviceState(d, f, now);
  if (care !== "Scheduled")
    out.push({
      category: care === "Overdue" ? "overdue" : "reminder",
      severity: care === "Overdue" ? "Warning" : "Info",
      value: dateLabel(nextService(d, f)),
      limit: "Configured " + f.serviceDays + "-day service interval",
    });
  return out;
}
const gen = (d: Workspace, prefix: string) =>
  prefix + "-" + String(++d.serial).padStart(4, "0");
export function evaluate(d: Workspace, now = Date.now()): Workspace {
  const next = { ...d, alerts: d.alerts.map((a) => ({ ...a })) };
  for (const f of d.fountains) {
    const current = conditions(d, f, now);
    for (const a of next.alerts)
      if (
        a.fountainId === f.id &&
        a.active &&
        !current.some((c) => c.category === a.category)
      ) {
        a.active = false;
        a.ended = now;
      }
    for (const c of current) {
      const prev = next.alerts.find(
        (a) => a.fountainId === f.id && a.category === c.category && a.active,
      );
      if (prev) {
        prev.severity = c.severity;
        continue;
      }
      next.alerts.unshift({
        ...c,
        id: gen(next, "AL"),
        fountainId: f.id,
        buildingId: f.buildingId,
        created: now,
        active: true,
        state: "New",
        notes: "",
        unread: true,
      });
    }
  }
  return next;
}
export function tick(
  d: Workspace,
  now = Date.now(),
  scenario?: Scenario,
  target?: string,
): Workspace {
  const at = Math.max(now, d.lastTick + 1),
    history = { ...d.history };
  const ids = d.fountains
    .filter((x) => x.enabled && x.connection === "Online" && x.id !== target)
    .map((x) => x.id);
  const fountains = d.fountains.map((f) => {
    if (!f.enabled) return f;
    const n = { ...f };
    if (scenario === "normal" && n.connection === "Online") n.mode = "normal";
    if (n.id === target) {
      if (scenario === "offline") n.connection = "Offline";
      if (scenario === "reconnect") {
        n.connection = "Online";
        n.mode = "normal";
      }
      if (
        scenario === "ph" ||
        scenario === "tds" ||
        scenario === "turbidity" ||
        scenario === "invalid"
      )
        if (n.connection === "Online") n.mode = scenario;
    }
    if (scenario === "multiple" && n.connection === "Online") {
      if (n.id === target) n.mode = "ph";
      else if (n.id === ids[0]) n.mode = "tds";
      else if (n.id === ids[1]) n.mode = "turbidity";
    }
    if (n.connection === "Online") {
      n.lastSeenAt = at;
      n.reading = reading(n, d.thresholds, at, at / 5000);
      const old = history[n.id] || [];
      // Keep hourly/day coverage without allowing short-interval data to grow indefinitely.
      if (old.length > 1850) {
        const cutoff = at - 2 * DAY;
        history[n.id] = [
          ...old.filter((r) => r.at < cutoff).slice(-750),
          ...old
            .filter((r) => r.at >= cutoff)
            .filter((_, i) => i % 2 === 0)
            .slice(-850),
          n.reading,
        ].filter((r) => r.at >= at - 31 * DAY);
      } else
        history[n.id] = [...old, n.reading].filter(
          (r) => r.at >= at - 31 * DAY,
        );
    }
    return n;
  });
  return evaluate({ ...d, history, fountains, lastTick: at }, at);
}
export function advanceAlert(
  d: Workspace,
  id: string,
  next: AlertState,
  notes = "",
  now = Date.now(),
): Workspace {
  const a = d.alerts.find((x) => x.id === id);
  const allowed: Record<AlertState, AlertState[]> = {
    New: ["Acknowledged"],
    Acknowledged: ["Investigating", "Resolved"],
    Investigating: ["Resolved"],
    Resolved: [],
  };
  if (!a || !allowed[a.state].includes(next))
    throw Error("That alert action is not available.");
  if (next === "Resolved" && !notes.trim())
    throw Error("Add a resolution note before closing the alert.");
  return {
    ...d,
    alerts: d.alerts.map((x) =>
      x.id !== id
        ? x
        : {
            ...x,
            state: next,
            unread: false,
            ...(next === "Acknowledged"
              ? { acknowledgedAt: now, acknowledgedBy: d.admin.name }
              : {}),
            ...(next === "Resolved"
              ? { resolvedAt: now, notes: notes.trim() }
              : {}),
          },
    ),
  };
}
export const markRead = (d: Workspace, id?: string): Workspace => ({
  ...d,
  alerts: d.alerts.map((a) =>
    (!id || a.id === id) && a.unread ? { ...a, unread: false } : a,
  ),
});
export function addMaintenance(
  d: Workspace,
  f: FormData,
  now = Date.now(),
): Workspace {
  const text = (key: string) => String(f.get(key) || "").trim();
  const fountain = d.fountains.find((x) => x.id === text("fountain"));
  const type = text("type"),
    date = text("date"),
    description = text("description"),
    filterType = text("filterType");
  const parsed = new Date(date + "T12:00:00").getTime();
  if (
    !fountain ||
    !maintenanceTypes.includes(type) ||
    !description ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(parsed) ||
    dateInput(parsed) !== date ||
    date > dateInput(now)
  )
    throw Error(
      "Choose a fountain, valid maintenance type and date not in the future, and enter a description.",
    );
  if (type === "Filter replacement" && !filterType)
    throw Error("Enter the replacement filter type.");
  if (type === "Filter replacement" && date < dateInput(fountain.installedAt))
    throw Error("The replacement date cannot predate fountain installation.");
  const next = { ...d };
  const record: Maintenance = {
    id: gen(next, "MT"),
    fountainId: fountain.id,
    buildingId: fountain.buildingId,
    type,
    date,
    description,
    filterType: type === "Filter replacement" ? filterType : "",
    admin: d.admin.name,
    adminId: d.admin.id,
    notes: text("notes"),
  };
  next.maintenance = [record, ...d.maintenance];
  if (
    record.filterType &&
    next.maintenance
      .filter(
        (m) => m.fountainId === fountain.id && m.type === "Filter replacement",
      )
      .every((m) => m.date <= record.date)
  )
    next.fountains = d.fountains.map((x) =>
      x.id === fountain.id ? { ...x, filterType } : x,
    );
  return evaluate(next, now);
}
export function saveFountain(
  d: Workspace,
  data: FormData,
  oldId?: string,
  now = Date.now(),
): Workspace {
  const val = (k: string) => String(data.get(k) || "").trim();
  const id = (oldId || val("id")).toUpperCase(),
    buildingId = val("building"),
    floor = val("floor"),
    location = val("location"),
    filterType = val("filterType"),
    serviceDays = Number(val("interval"));
  if (
    !/^F-[0-9]{3,5}$/.test(id) ||
    !buildings.some((x) => x.id === buildingId) ||
    !floor ||
    !location ||
    !filterType ||
    !Number.isInteger(serviceDays) ||
    serviceDays < 1 ||
    serviceDays > 3650
  )
    throw Error(
      "Enter a valid ID (F-###), location, filter type, and 1–3650 day interval.",
    );
  if (!oldId && d.fountains.some((x) => x.id === id))
    throw Error("This fountain ID already exists.");
  const prefs = {
    buildingId,
    floor,
    location,
    filterType,
    serviceDays,
    enabled: data.has("enabled"),
  };
  if (oldId)
    return evaluate(
      {
        ...d,
        fountains: d.fountains.map((x) =>
          x.id === oldId ? { ...x, ...prefs } : x,
        ),
      },
      now,
    );
  const f: Fountain = {
    ...prefs,
    id,
    schoolId: d.school.id,
    connection: "Online",
    lastSeenAt: now,
    reading: null,
    installedAt: now,
    mode: "normal",
  };
  f.reading = reading(f, d.thresholds, now, 1);
  return evaluate(
    {
      ...d,
      fountains: [...d.fountains, f],
      history: { ...d.history, [id]: [f.reading] },
    },
    now,
  );
}
export function updateThresholds(
  d: Workspace,
  t: Thresholds,
  now = Date.now(),
) {
  if (
    !Object.values(t).every(
      (x) => typeof x === "boolean" || Number.isFinite(x),
    ) ||
    t.phMin < 0 ||
    t.phMax > 14 ||
    t.phMax - t.phMin < 0.01 ||
    t.tdsMax < 0.01 ||
    t.tdsMax > 100000 ||
    t.turbidityMax < 0.01 ||
    t.turbidityMax > 10000
  )
    throw Error(
      "Use a pH range between 0 and 14 (at least 0.01 apart), TDS 0.01–100,000 ppm, and turbidity 0.01–10,000 NTU.",
    );
  return evaluate({ ...d, thresholds: t }, now);
}
export function mkSeed(now = Date.now()): Workspace {
  const t: Thresholds = {
    phMin: 6.5,
    phMax: 8.5,
    tdsMax: 300,
    turbidityMax: 1,
    critical: true,
  };
  const spots = [
    ["Ground Floor", "Main Hallway"],
    ["Second Floor", "East Wing"],
    ["Third Floor", "Student Lounge"],
    ["Ground Floor", "Main Entrance"],
    ["Second Floor", "Laboratory Hallway"],
    ["Third Floor", "Faculty Area"],
    ["Ground Floor", "Reading Area"],
    ["Second Floor", "Study Area"],
    ["Ground Floor", "Entrance"],
    ["Ground Floor", "Main Entrance"],
    ["Ground Floor", "Indoor Court"],
    ["Ground Floor", "Locker Room Hallway"],
  ];
  const history: Workspace["history"] = {};
  const fountains = spots.map(([floor, location], i) => {
    const id = "F-" + String(i + 1).padStart(3, "0"),
      f: Fountain = {
        id,
        schoolId: "rv",
        buildingId: buildings[Math.floor(i / 3)].id,
        floor,
        location,
        enabled: true,
        connection: i === 9 ? "Offline" : "Online",
        lastSeenAt: now - (i === 9 ? 23 * 60_000 : 0),
        reading: null,
        filterType: "Activated carbon cartridge",
        serviceDays: 90,
        installedAt: now - (i === 7 ? 86 : i === 11 ? 105 : 35 + i) * DAY,
        mode: "normal",
      };
    const offsets = [
      ...Array.from({ length: 168 }, (_, k) => 30 * DAY - k * 4 * 3600000),
      ...Array.from({ length: 24 }, (_, k) => DAY - k * 3600000),
      ...Array.from({ length: 60 }, (_, k) => (59 - k) * 60_000),
    ].filter((o) => now - o <= f.lastSeenAt);
    const rows = [...new Set(offsets.map((o) => now - o).concat(f.lastSeenAt))]
      .sort((a, b) => a - b)
      .map((a, k) => reading(f, t, a, k / 3));
    f.mode = i === 1 ? "ph" : i === 7 ? "turbidity" : "normal";
    f.reading = reading(f, t, f.lastSeenAt, 10);
    rows[rows.length - 1] = f.reading;
    history[id] = rows;
    return f;
  });
  const maintenance: Maintenance[] = [0, 3, 6].map((i, k) => ({
    id: "MT-000" + (k + 1),
    buildingId: fountains[i].buildingId,
    fountainId: fountains[i].id,
    date: dateInput(now - (8 + k * 2) * DAY),
    admin: "Alex Reyes",
    adminId: "admin-demo",
    type: k === 0 ? "Filter replacement" : "Routine inspection",
    description:
      k === 0
        ? "Replaced the demo carbon cartridge."
        : "Completed a routine inspection and recorded the outlet condition.",
    filterType: k === 0 ? "Activated carbon cartridge" : "",
    notes: "",
  }));
  return evaluate(
    {
      version: 1,
      school: {
        id: "rv",
        name: "Riverview High School",
        description: "Fictional four-building campus",
      },
      admin: {
        id: "admin-demo",
        schoolId: "rv",
        name: "Alex Reyes",
        email: AUTH.email,
        role: "Administrator",
      },
      fountains,
      history,
      maintenance,
      alerts: [],
      thresholds: t,
      automatic: true,
      seconds: 5,
      notifications: true,
      theme: "light",
      lastTick: now,
      serial: 3,
    },
    now,
  );
}
