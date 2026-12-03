import { useState } from "react";
import { Download, FileBarChart2 } from "lucide-react";
import { Link } from "react-router-dom";
import {
  building,
  buildings,
  categories,
  dateTime,
  dateInput,
  sensorInfo,
} from "../domain/model";
import { csv, summarize } from "../domain/report";
import { useWorkspace } from "../domain/store";
import type { Sensor } from "../domain/types";
import {
  Chart,
  rangeData,
  rangeOptions,
  sensorOptions,
} from "../components/Chart";
import { Badge, Empty, Heading, Panel, Select } from "../components/ui";
export function Reports() {
  const { d, notify } = useWorkspace(),
    [b, setB] = useState(""),
    [f, setF] = useState("F-004"),
    [sensor, setSensor] = useState<Sensor>("ph"),
    [range, setRange] = useState("24h"),
    [start, setStart] = useState(""),
    [end, setEnd] = useState("");
  const available = d.fountains.filter((x) => !b || x.buildingId === b),
    id = available.some((x) => x.id === f) ? f : available[0]?.id || "";
  const now = Math.max(Date.now(), d.lastTick),
    rows = d.history[id] || [],
    invalid = range === "custom" && (!start || !end || start > end);
  const dateRange =
    rangeOptions.find((x) => x[0] === range)?.[1] || "Custom dates";
  const scoped = invalid
    ? []
    : range === "custom"
      ? rows.filter((r) => dateInput(r.at) >= start && dateInput(r.at) <= end)
      : rangeData(rows, range, now);
  const span = (at: number) =>
    range === "custom"
      ? !invalid && dateInput(at) >= start && dateInput(at) <= end
      : rangeData(
          [
            {
              id: "",
              fountainId: id,
              at,
              ph: null,
              tds: null,
              turbidity: null,
            },
          ],
          range,
          now,
        ).length > 0;
  const alerts = d.alerts.filter((x) => x.fountainId === id && span(x.created)),
    events = alerts.filter((a) =>
      ["ph", "tds", "turbidity", "invalid"].includes(a.category),
    ),
    offline = alerts.filter((a) => a.category === "offline");
  const maintenance = d.maintenance.filter(
    (x) =>
      x.fountainId === id &&
      (range === "custom"
        ? !invalid && x.date >= start && x.date <= end
        : range === "1h"
          ? x.date === dateInput(now)
          : x.date >=
              dateInput(
                now - ({ "24h": 1, "7d": 7, "30d": 30 }[range] || 1) * 86400000,
              ) && x.date <= dateInput(now)),
  );
  const summary = summarize(scoped, sensor),
    m = sensorInfo[sensor],
    fmt = (n: number | undefined) =>
      n === undefined ? "—" : String(Number(n.toFixed(3))) + " " + m.unit;
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([csv(scoped, sensor)], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "PureTrack-" + id + "-" + sensor + "-" + range + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("CSV exported · " + scoped.length + " samples");
  };
  return (
    <>
      <Heading
        title="Reports & history"
        subtitle="Review historical performance and export selected simulated sensor samples."
        icon={<FileBarChart2 size={25} />}
      >
        <button
          className="btn primary"
          onClick={download}
          disabled={!scoped.length}
        >
          <Download size={16} /> Export CSV
        </button>
      </Heading>
      <div className="panel filters">
        <Select
          label="Report building"
          options={[
            ["", "All buildings"],
            ...buildings.map((x) => [x.id, x.name] as const),
          ]}
          value={b}
          onChange={setB}
        />
        <Select
          label="Report fountain"
          options={available.map((x) => [
            x.id,
            x.id + " · " + building(x.buildingId),
          ])}
          value={id}
          onChange={setF}
        />
        <Select
          label="Report sensor"
          options={sensorOptions}
          value={sensor}
          onChange={(v) => setSensor(v as Sensor)}
        />
        <Select
          label="Report period"
          options={[...rangeOptions, ["custom", "Custom dates"]]}
          value={range}
          onChange={setRange}
        />
        {range === "custom" && (
          <>
            <label className="field">
              From
              <input
                aria-label="From date"
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label className="field">
              To
              <input
                aria-label="To date"
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
          </>
        )}
      </div>
      {invalid && (
        <p role="alert" className="form-error">
          Enter both dates, with the end date on or after the start date.
        </p>
      )}
      <div className="report-grid section-space">
        {[
          ["Minimum", fmt(summary?.min)],
          ["Maximum", fmt(summary?.max)],
          ["Average", fmt(summary?.average)],
          ["Valid samples", summary?.count || 0],
          ["Warnings", events.length],
          ["Offline events", offline.length],
          ["Maintenance", maintenance.length],
        ].map(([k, v]) => (
          <div className="panel report-tile" key={k}>
            <span>{k}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <div className="section-space">
        <Panel
          title={m.name + " history · " + id}
          action={<span className="muted">{dateRange}</span>}
        >
          <Chart rows={scoped} sensor={sensor} t={d.thresholds} />
          <p className="caption">
            Dashed lines show current configured limits. Invalid values are
            excluded from the chart and summary and flagged in the CSV.
            Maintenance dates are recorded by calendar day.
          </p>
        </Panel>
      </div>
      <div className="detail-grid section-space">
        <Panel title="Monitoring event history">
          {alerts.length ? (
            <ul className="plain-list">
              {alerts.map((a) => (
                <li key={a.id}>
                  <div>
                    <Link to={"/alerts?event=" + a.id} className="text-link">
                      {categories[a.category]}
                    </Link>
                    <small>
                      {dateTime(a.created)} · {a.id}
                    </small>
                  </div>
                  <Badge>{a.state}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <Empty message="No events in the selected range." />
          )}
        </Panel>
        <Panel title="Maintenance history">
          {maintenance.length ? (
            <ul className="plain-list">
              {maintenance.map((a) => (
                <li key={a.id}>
                  <div>
                    <strong>{a.type}</strong>
                    <small>
                      {a.date} · {a.description}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty message="No recorded work in the selected range." />
          )}
        </Panel>
      </div>
    </>
  );
}
