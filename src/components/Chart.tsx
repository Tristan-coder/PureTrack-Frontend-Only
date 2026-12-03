import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useId, useState } from "react";
import { Activity } from "lucide-react";
import { bounds, dateTime, ranges, sensorInfo, valid } from "../domain/model";
import { useWorkspace } from "../domain/store";
import type { Reading, Sensor, Thresholds } from "../domain/types";
import { Empty, Panel, Select } from "./ui";
export const sensorOptions = [
  ["ph", "pH"],
  ["tds", "TDS"],
  ["turbidity", "Turbidity"],
] as const;
export const rangeOptions = ranges.map(([id, label]) => [id, label] as const);
export const rangeData = (rows: Reading[], range: string, now = Date.now()) =>
  rows.filter(
    (x) =>
      x.at >= now - (ranges.find((r) => r[0] === range)?.[2] || ranges[1][2]) &&
      x.at <= now,
  );
export function Chart({
  rows,
  sensor,
  t,
  mini = false,
}: {
  rows: Reading[];
  sensor: Sensor;
  t: Thresholds;
  mini?: boolean;
}) {
  const gradient = useId().replace(/[^\w-]/g, "");
  const m = sensorInfo[sensor],
    name = m.name + " trend in " + m.unit;
  const points = rows.map((r) => ({
      at: r.at,
      value: valid(sensor, r[sensor]) ? r[sensor] : null,
    })),
    values = points.flatMap((x) => (x.value === null ? [] : [x.value]));
  if (!values.length)
    return mini ? (
      <span className="muted">No valid samples</span>
    ) : (
      <Empty message="No valid readings in this period." />
    );
  const lines = mini ? [] : bounds(sensor, t),
    minimum = Math.min(...values, ...lines),
    maximum = Math.max(...values, ...lines),
    pad = Math.max((maximum - minimum) * 0.14, sensor === "tds" ? 1 : 0.01);
  const low = Math.max(0, minimum - pad),
    high = maximum + pad;
  const last = points
    .slice()
    .reverse()
    .find((p) => p.value !== null)!;
  if (mini) {
    const validPoints = points.filter((x) => x.value !== null),
      w = 240,
      h = 48;
    const path = validPoints
      .map(
        (p, i) =>
          (i ? "L" : "M") +
          (4 + (i / Math.max(1, validPoints.length - 1)) * (w - 8)).toFixed(2) +
          " " +
          (5 + ((high - p.value!) / (high - low)) * (h - 10)).toFixed(2),
      )
      .join(" ");
    return (
      <div className="chart mini">
        <svg viewBox={"0 0 " + w + " " + h} role="img" aria-label={name}>
          <path
            d={path}
            fill="none"
            stroke={m.color}
            strokeWidth="2.2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  }
  const span = points.at(-1)!.at - points[0].at,
    formatAxis = (x: number) =>
      new Intl.DateTimeFormat(
        "en-PH",
        span > 36 * 3600000
          ? { month: "short", day: "numeric" }
          : { hour: "numeric", minute: "2-digit" },
      ).format(x);
  return (
    <div className="chart">
      <div role="region" aria-label={name} className="chart-area">
        <ResponsiveContainer width="100%" height={230} minWidth={0}>
          <AreaChart
            data={points}
            margin={{ top: 12, right: 18, bottom: 7, left: 0 }}
            accessibilityLayer
          >
            <defs>
              <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
                <stop stopColor={m.color} stopOpacity={0.23} />
                <stop offset="1" stopColor={m.color} stopOpacity={0.025} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="at"
              type="number"
              scale="time"
              domain={
                span > 0
                  ? ["dataMin", "dataMax"]
                  : [last.at - 60_000, last.at + 60_000]
              }
              tickFormatter={formatAxis}
              tick={{ fill: "var(--muted)", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              minTickGap={24}
              tickCount={5}
            />
            <YAxis
              width={45}
              domain={[low, high]}
              tickFormatter={(v: number) =>
                String(Number(v.toFixed(sensor === "tds" ? 1 : 2)))
              }
              tick={{ fill: "var(--muted)", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
            />
            {lines.map((v) => (
              <ReferenceLine
                key={v}
                y={v}
                stroke="#af7621"
                strokeDasharray="5 4"
              />
            ))}
            <Tooltip
              isAnimationActive={false}
              labelFormatter={(x) => dateTime(Number(x))}
              formatter={(v) => [
                v === null ? "Invalid" : v + " " + m.unit,
                m.name,
              ]}
              contentStyle={{
                background: "var(--paper)",
                color: "var(--ink)",
                border: "1px solid var(--border)",
                borderRadius: 9,
              }}
            />
            <Area
              type="linear"
              dataKey="value"
              name={m.name}
              stroke={m.color}
              strokeWidth={2.4}
              fill={"url(#" + gradient + ")"}
              isAnimationActive={false}
              connectNulls={false}
              dot={points.length === 1}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="chart-caption">
        <span>
          <i style={{ background: m.color }} /> {m.name} · {m.unit} · dashed
          marks are demo limits
        </span>
        <span>
          {dateTime(last.at)} ·{" "}
          <b>
            {last.value} {m.unit}
          </b>
        </span>
      </div>
    </div>
  );
}
export function Trends({ fixed }: { fixed?: string }) {
  const { d } = useWorkspace(),
    [id, setId] = useState(fixed || "F-001"),
    [sensor, setSensor] = useState<Sensor>("ph"),
    [range, setRange] = useState("24h");
  const fountain = d.fountains.find((x) => x.id === id);
  return (
    <Panel title="Sensor readings trend" icon={<Activity size={20} />}>
      <div className="filters">
        {!fixed && (
          <Select
            label="Trend fountain"
            options={d.fountains.map((x) => [x.id, x.id])}
            value={id}
            onChange={setId}
          />
        )}
        <Select
          label="Trend sensor"
          options={sensorOptions}
          value={sensor}
          onChange={(v) => setSensor(v as Sensor)}
        />
        <Select
          label="Trend range"
          options={rangeOptions}
          value={range}
          onChange={setRange}
        />
      </div>
      <Chart
        rows={rangeData(
          d.history[id] || [],
          range,
          Math.max(Date.now(), d.lastTick),
        )}
        sensor={sensor}
        t={d.thresholds}
      />
      {fountain?.connection === "Offline" && (
        <p className="caption">
          Device offline. Displayed samples are historical.
        </p>
      )}
    </Panel>
  );
}
