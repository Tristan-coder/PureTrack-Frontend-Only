import { useEffect, useState } from "react";
import { Droplet, MapPin, Minus, Plus } from "lucide-react";
import { building, buildings, status, statuses } from "../domain/model";
import { useWorkspace } from "../domain/store";
import { Badge, Empty, InlineLink, Panel, Select, statusColor } from "./ui";
const slots: Record<string, [number, number]> = {
  main: [29, 30],
  science: [68, 29],
  library: [27, 67],
  gym: [70, 68],
};
const houses = [
  [120, 69, "#779fbe", "#f8e4b7", "MAIN BUILDING"],
  [397, 67, "#78a7bd", "#f9e2c2", "SCIENCE BUILDING"],
  [115, 218, "#918dbb", "#f5e2bf", "LIBRARY"],
  [410, 218, "#65a5a0", "#ddebc8", "GYMNASIUM"],
] as const;
const trees = [
  [22, 22],
  [40, 62],
  [65, 12],
  [102, 14],
  [168, 18],
  [206, 29],
  [260, 15],
  [280, 54],
  [325, 49],
  [365, 28],
  [419, 23],
  [460, 28],
  [520, 16],
  [555, 54],
  [572, 94],
  [559, 138],
  [582, 179],
  [568, 222],
  [558, 303],
  [521, 320],
  [484, 329],
  [407, 335],
  [360, 315],
  [326, 327],
  [290, 330],
  [258, 325],
  [221, 317],
  [140, 312],
  [89, 327],
  [52, 322],
  [27, 294],
  [28, 255],
  [34, 220],
  [30, 183],
  [37, 148],
  [75, 151],
  [97, 190],
  [207, 172],
  [252, 203],
  [345, 165],
  [353, 237],
  [505, 182],
  [537, 200],
  [270, 120],
  [330, 98],
  [300, 240],
  [300, 268],
  [357, 286],
  [11, 124],
  [7, 202],
];
function CampusArt() {
  return (
    <svg
      viewBox="0 0 600 350"
      className="map-art"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <defs>
        <pattern
          id="lawns"
          width="36"
          height="32"
          patternUnits="userSpaceOnUse"
        >
          <path d="M3 20h6m18-13h5M19 30h5" stroke="#a8be89" opacity=".62" />
        </pattern>
        <linearGradient id="lawn" x2="0" y2="1">
          <stop stopColor="#d6e6be" />
          <stop offset="1" stopColor="#bfd7a6" />
        </linearGradient>
      </defs>
      <rect width="600" height="350" fill="url(#lawn)" />
      <rect width="600" height="350" fill="url(#lawns)" />
      <path
        d="M-40 150 175 160l84-18h112l106 21 148-12M296-20l-5 91 12 79-11 122 7 99M-8 315l93-21h132l72 17 47-3 72-17h188"
        fill="none"
        stroke="#adb6ac"
        strokeWidth="25"
      />
      <path
        d="M-40 150 175 160l84-18h112l106 21 148-12M296-20l-5 91 12 79-11 122 7 99M-8 315l93-21h132l72 17 47-3 72-17h188"
        fill="none"
        stroke="#d7dfd4"
        strokeWidth="15"
      />
      <path
        d="M180 74v61m272-61v62M179 179v55m283-56v57"
        stroke="#f2e9d5"
        strokeWidth="11"
      />
      <path
        d="M489 66h68v72h-68z"
        fill="#83b67b"
        stroke="#bda692"
        strokeWidth="7"
      />
      <path
        d="M495 71h56v61h-56zM495 102h56M523 92a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z"
        fill="none"
        stroke="#e9efdb"
        strokeWidth="1.5"
      />
      <path
        d="M43 252q48-37 49 6 3 28-38 22-32-5-11-28Z"
        fill="#91c7d2"
        stroke="#7ab0b5"
        strokeWidth="2"
      />
      <path
        d="M55 263q12-9 22-5"
        stroke="#cce9e7"
        strokeWidth="2"
        fill="none"
      />
      {houses.map(([x, y, roof, wall, label]) => (
        <g key={label} transform={"translate(" + x + " " + y + ")"}>
          <path
            d="M-10 10 23-8l96 7 18 24v61H-10z"
            fill="#768a7b"
            opacity=".22"
          />
          <path
            d="M0 14h110v54H0Z"
            fill={wall}
            stroke="#9b9e85"
            strokeWidth="1.5"
          />
          <path
            d="M110 14 133 0v52l-23 16z"
            fill="#b7c5af"
            stroke="#9b9e85"
            strokeWidth="1.5"
          />
          <path
            d="M-5 13 16-7h111l9 7-23 16z"
            fill={roof}
            stroke="#62839b"
            strokeWidth="1.7"
          />
          <path d="M14-5h111M6 5h117" stroke="#fff" strokeOpacity=".37" />
          {Array.from({ length: 7 }, (_, i) => (
            <g key={i}>
              <rect
                x={7 + 14 * i}
                y="25"
                width="9"
                height="12"
                rx="1"
                fill="#6d9db9"
              />
              <rect
                x={7 + 14 * i}
                y="44"
                width="9"
                height="12"
                rx="1"
                fill="#83afc3"
              />
            </g>
          ))}
          <rect x="49" y="43" width="17" height="25" fill="#5a7d8e" />
          <rect
            x="5"
            y="70"
            width="105"
            height="15"
            rx="3"
            fill="#f5f7ed"
            opacity=".96"
          />
          <text
            x="57"
            y="80.5"
            textAnchor="middle"
            fontSize="8.4"
            fontWeight="800"
            fill="#355749"
          >
            {label}
          </text>
        </g>
      ))}
      {trees.map(([x, y], i) => (
        <g key={i}>
          <ellipse
            cx={x + 3}
            cy={y + 5}
            rx="9"
            ry="5"
            fill="#617759"
            opacity=".24"
          />
          <path d={"M" + x + " " + y + "v8"} stroke="#756648" strokeWidth="2" />
          <circle
            cx={x}
            cy={y}
            r={6 + (i % 4)}
            fill={i % 3 === 0 ? "#6ba17a" : i % 3 === 1 ? "#88ad70" : "#81a775"}
            stroke="#538967"
            strokeWidth=".8"
          />
          <circle
            cx={x - 2}
            cy={y - 2}
            r={3 + (i % 2)}
            fill="#b3cb91"
            opacity=".69"
          />
        </g>
      ))}
    </svg>
  );
}
export function CampusMap({ full = false }: { full?: boolean }) {
  const { d } = useWorkspace();
  const [b, setB] = useState(""),
    [s, setS] = useState(""),
    [selected, setSelected] = useState(""),
    [zoom, setZoom] = useState(1);
  const valid = d.fountains.filter(
    (f) => (!b || f.buildingId === b) && (!s || status(f, d.thresholds) === s),
  );
  const x = valid.find((f) => f.id === selected);
  const items = buildings.flatMap((g) => {
    const group = d.fountains.filter((f) => f.buildingId === g.id);
    return group
      .filter((f) => valid.includes(f))
      .map((f) => {
        const i = group.indexOf(f),
          [left, top] = slots[g.id];
        return {
          f,
          left: left + ((i % 3) - 1) * 8.2,
          top: top + (i < 3 ? -4 : 3 + Math.floor(i / 3) * 5),
        };
      });
  });
  // Keep tooltips unavailable when filters hide the selected marker.
  useEffect(() => {
    if (!x && selected) setSelected("");
  }, [selected, x]);
  return (
    <Panel
      title="Campus map"
      icon={<MapPin size={20} />}
      action={
        !full ? (
          <InlineLink to="/campus-map">Explore map</InlineLink>
        ) : undefined
      }
      className="campus-panel"
    >
      {full && (
        <div className="filters">
          <Select
            label="Map building"
            options={[
              ["", "All buildings"],
              ...buildings.map((b) => [b.id, b.name] as const),
            ]}
            value={b}
            onChange={setB}
          />
          <Select
            label="Map status"
            options={[
              ["", "All statuses"],
              ...statuses.map((x) => [x, x] as const),
            ]}
            value={s}
            onChange={setS}
          />
        </div>
      )}
      <div className="map-wrap">
        <div className="map-scene" style={{ transform: "scale(" + zoom + ")" }}>
          <CampusArt />
          {items.map(({ f, left, top }) => {
            const health = status(f, d.thresholds);
            return (
              <button
                key={f.id}
                className={
                  "map-marker" + (selected === f.id ? " selected" : "")
                }
                aria-label={
                  f.id + " · " + building(f.buildingId) + " · " + health
                }
                aria-pressed={selected === f.id}
                style={{
                  left: left + "%",
                  top: top + "%",
                  background: statusColor(health),
                }}
                onClick={() => setSelected(f.id)}
              >
                <Droplet size={14} fill="currentColor" />
                <span>{f.id}</span>
              </button>
            );
          })}
        </div>
        <div className="map-controls">
          <button
            className="icon-button"
            aria-label="Zoom in"
            disabled={zoom >= 1.35}
            onClick={() => setZoom((v) => Math.min(1.35, v + 0.15))}
          >
            <Plus size={17} />
          </button>
          <button
            className="icon-button"
            aria-label="Zoom out"
            disabled={zoom <= 1}
            onClick={() => setZoom((v) => Math.max(1, v - 0.15))}
          >
            <Minus size={17} />
          </button>
        </div>
        <span className="map-key">ILLUSTRATED CAMPUS · NOT TO SCALE</span>
      </div>
      {!items.length ? (
        <Empty message="No fountains match these map filters." />
      ) : x ? (
        <div className="map-detail">
          <div>
            <strong>
              {x.id} · {building(x.buildingId)}
            </strong>
            <small>
              {x.floor} · {x.location}
            </small>
          </div>
          <Badge>{status(x, d.thresholds)}</Badge>
          <InlineLink to={"/fountains/" + x.id}>View details</InlineLink>
        </div>
      ) : (
        <div className="map-legend">
          {statuses
            .filter((x) => x !== "Disabled")
            .map((x) => (
              <span key={x}>
                <i style={{ background: statusColor(x) }} />
                {x}
              </span>
            ))}
        </div>
      )}
    </Panel>
  );
}
