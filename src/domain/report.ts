import { sensorInfo, valid } from "./model";
import type { Reading, Sensor } from "./types";
export function summarize(rows: Reading[], s: Sensor) {
  const values = rows.map((x) => x[s]).filter((x): x is number => valid(s, x));
  if (!values.length) return null;
  return {
    count: values.length,
    min: Math.min(...values),
    max: Math.max(...values),
    average: values.reduce((a, b) => a + b, 0) / values.length,
  };
}
const cell = (x: string | number | null) =>
  '"' + String(x ?? "").replaceAll('"', '""') + '"';
export function csv(rows: Reading[], sensor: Sensor) {
  const meta = sensorInfo[sensor];
  return (
    [
      ["fountain_id", "timestamp_utc", "sensor", "unit", "value", "valid"],
      ...rows.map((r) => [
        r.fountainId,
        new Date(r.at).toISOString(),
        meta.name,
        meta.unit,
        valid(sensor, r[sensor]) ? r[sensor] : null,
        valid(sensor, r[sensor]) ? "true" : "false",
      ]),
    ]
      .map((r) => r.map(cell).join(","))
      .join("\r\n") + "\r\n"
  );
}
