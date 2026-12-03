import { useState } from "react";
import {
  ArrowLeft,
  ClipboardPlus,
  Droplet,
  Grid2X2,
  List,
  MapPin,
  Plus,
  Search,
  Settings2,
  Wifi,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  building,
  buildings,
  categories,
  dateLabel,
  dateTime,
  limits,
  nextService,
  saveFountain,
  sensorInfo,
  sensorState,
  sensors,
  serviceState,
  status,
  statuses,
  valid,
} from "../domain/model";
import { useWorkspace } from "../domain/store";
import type { Fountain, Sensor } from "../domain/types";
import { Chart, Trends } from "../components/Chart";
import { Simulation } from "../components/Simulation";
import {
  Badge,
  Empty,
  Form,
  Heading,
  InlineLink,
  Input,
  Modal,
  Notice,
  Panel,
  Pick,
  RouteButton,
  Select,
} from "../components/ui";

const buildingOptions = buildings.map((x) => [x.id, x.name] as const);
function FountainEditor({ f, close }: { f?: Fountain; close: () => void }) {
  const { change } = useWorkspace();
  return (
    <Modal
      title={f ? "Edit " + f.id : "Add a simulated fountain"}
      close={close}
    >
      <Form
        close={close}
        submit={f ? "Save fountain" : "Add fountain"}
        save={(form) => {
          change(
            (d) => saveFountain(d, form, f?.id),
            f ? "Fountain updated" : "Fountain added",
          );
          close();
        }}
      >
        {!f && <Input label="Fountain ID (F-###)" name="id" />}
        <Pick
          label="Building"
          name="building"
          options={buildingOptions}
          value={f?.buildingId}
        />
        <Input label="Floor" name="floor" value={f?.floor} />
        <Input label="Specific location" name="location" value={f?.location} />
        <Input
          label="Filter type"
          name="filterType"
          value={f?.filterType || "Activated carbon cartridge"}
        />
        <Input
          label="Filter service interval (days)"
          name="interval"
          type="number"
          min={1}
          max={3650}
          step={1}
          value={f?.serviceDays || 90}
        />
        <label className="check wide">
          <input
            type="checkbox"
            name="enabled"
            defaultChecked={f?.enabled ?? true}
          />{" "}
          Enable simulated monitoring
        </label>
      </Form>
    </Modal>
  );
}
function sensorValue(f: Fountain, s: Sensor) {
  const v = f.reading?.[s];
  return valid(s, v) ? v : "—";
}
function Readings({ f }: { f: Fountain }) {
  return (
    <div className="snapshot-grid">
      {sensors.map((s) => (
        <div key={s}>
          <b>{sensorValue(f, s)}</b>
          <small>
            {sensorInfo[s].name}
            {s !== "ph" ? " · " + sensorInfo[s].unit : ""}
          </small>
        </div>
      ))}
    </div>
  );
}
export function Fountains() {
  const { d } = useWorkspace(),
    [params] = useSearchParams(),
    [q, setQ] = useState(""),
    [b, setB] = useState(""),
    [filter, setFilter] = useState(params.get("status") || ""),
    [conn, setConn] = useState(""),
    [mode, setMode] = useState<"cards" | "table">("cards"),
    [add, setAdd] = useState(false);
  const result = d.fountains.filter((f) => {
    const state = status(f, d.thresholds);
    return (
      (!b || f.buildingId === b) &&
      (!filter ||
        filter === state ||
        (filter === "attention" &&
          ["Warning", "Critical", "Sensor error"].includes(state))) &&
      (!conn || conn === f.connection) &&
      [f.id, f.location, f.floor, building(f.buildingId)].some((v) =>
        v.toLowerCase().includes(q.toLowerCase().trim()),
      )
    );
  });
  return (
    <>
      <Heading
        title="Water fountains"
        subtitle="Browse monitored devices or add and update simulated fountain records."
        icon={<Droplet size={25} />}
      >
        <button className="btn primary" onClick={() => setAdd(true)}>
          <Plus size={17} /> Add fountain
        </button>
      </Heading>
      <div className="panel filters directory-filters">
        <label className="field search">
          Search fountains
          <span>
            <Search size={16} />
            <input
              type="search"
              placeholder="ID, building or location…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </span>
        </label>
        <Select
          label="Building"
          options={[["", "All buildings"], ...buildingOptions]}
          value={b}
          onChange={setB}
        />
        <Select
          label="Monitoring status"
          options={[
            ["", "All statuses"],
            ["attention", "Needs attention"],
            ...statuses.map((x) => [x, x] as const),
          ]}
          value={filter}
          onChange={setFilter}
        />
        <Select
          label="Connectivity"
          options={[
            ["", "Any connectivity"],
            ["Online", "Online"],
            ["Offline", "Offline"],
          ]}
          value={conn}
          onChange={setConn}
        />
        <div className="segmented">
          <button
            className="icon-button"
            aria-label="Card view"
            aria-pressed={mode === "cards"}
            onClick={() => setMode("cards")}
          >
            <Grid2X2 size={17} />
          </button>
          <button
            className="icon-button"
            aria-label="Table view"
            aria-pressed={mode === "table"}
            onClick={() => setMode("table")}
          >
            <List size={17} />
          </button>
        </div>
      </div>
      <p className="result-count">
        {result.length} of {d.fountains.length} fountains
      </p>
      {result.length ? (
        mode === "cards" ? (
          <div className="fountain-grid">
            {result.map((f) => (
              <article className="panel fountain-card" key={f.id}>
                <div className="card-top">
                  <span className="soft-icon">
                    <Droplet size={20} />
                  </span>
                  <strong>{f.id}</strong>
                  <Badge>{status(f, d.thresholds)}</Badge>
                </div>
                <h2>{building(f.buildingId)}</h2>
                <p>
                  {f.floor} · {f.location}
                </p>
                <Readings f={f} />
                <footer>
                  <span>
                    {f.enabled ? f.connection : "Disabled"} ·{" "}
                    {f.connection === "Offline" ? "Last seen" : "Last reading"}{" "}
                    {dateTime(f.lastSeenAt)}
                  </span>
                  <InlineLink to={"/fountains/" + f.id}>
                    View details
                  </InlineLink>
                </footer>
              </article>
            ))}
          </div>
        ) : (
          <div className="panel table-wrap">
            <table>
              <thead>
                <tr>
                  {[
                    "Fountain",
                    "Building / Location",
                    "Status",
                    "pH",
                    "TDS (ppm)",
                    "Turbidity (NTU)",
                    "Last successful sample",
                    "Connectivity",
                    "",
                  ].map((x, i) => (
                    <th key={i}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.map((f) => (
                  <tr key={f.id}>
                    <th scope="row">{f.id}</th>
                    <td>
                      <b>{building(f.buildingId)}</b>
                      <small>
                        {f.floor} · {f.location}
                      </small>
                    </td>
                    <td>
                      <Badge>{status(f, d.thresholds)}</Badge>
                    </td>
                    {sensors.map((s) => (
                      <td key={s}>{sensorValue(f, s)}</td>
                    ))}
                    <td>
                      {dateTime(f.lastSeenAt)}
                      {f.connection === "Offline" && (
                        <small>Historical only</small>
                      )}
                    </td>
                    <td>{f.enabled ? f.connection : "Disabled"}</td>
                    <td>
                      <InlineLink to={"/fountains/" + f.id}>
                        View details
                      </InlineLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="panel">
          <Empty />
        </div>
      )}
      {add && <FountainEditor close={() => setAdd(false)} />}
    </>
  );
}
export function FountainDetail() {
  const { d } = useWorkspace(),
    { id } = useParams(),
    [edit, setEdit] = useState(false);
  const f = d.fountains.find((f) => f.id === id);
  if (!f)
    return (
      <>
        <Heading
          title="Fountain not found"
          subtitle="This ID is not present in the campus dataset."
        />
        <RouteButton to="/fountains">Return to fountains</RouteButton>
      </>
    );
  const health = status(f, d.thresholds),
    records = d.maintenance
      .filter((m) => m.fountainId === f.id)
      .sort((a, b) => b.date.localeCompare(a.date)),
    alerts = d.alerts.filter(
      (a) => a.fountainId === f.id && (a.state !== "Resolved" || a.active),
    );
  const last = records.find((m) => m.type === "Filter replacement"),
    inspection = records.find((m) => m.type === "Routine inspection");
  return (
    <>
      <Link className="back" to="/fountains">
        <ArrowLeft size={15} /> Water fountains
      </Link>
      <Heading
        title={f.id + " · Fountain details"}
        subtitle={building(f.buildingId) + " · " + f.floor + " · " + f.location}
        icon={<Droplet size={26} />}
      >
        <button className="btn secondary" onClick={() => setEdit(true)}>
          <Settings2 size={16} /> Edit fountain
        </button>
        <RouteButton to={"/maintenance?record=1&fountain=" + f.id}>
          <ClipboardPlus size={16} /> Record maintenance
        </RouteButton>
      </Heading>
      <div className="panel status-strip">
        <span className="soft-icon">
          <Wifi size={20} />
        </span>
        <Badge>{health}</Badge>
        <strong>Device: {f.enabled ? f.connection : "Disabled"}</strong>
        <span>
          Last{" "}
          {f.reading && sensors.some((s) => !valid(s, f.reading?.[s]))
            ? "received"
            : "successful"}{" "}
          sample: {dateTime(f.lastSeenAt)}
        </span>
      </div>
      {(!f.enabled || f.connection === "Offline") && (
        <Notice>
          Showing historical readings only. This device is not currently sending
          samples.
        </Notice>
      )}
      <div className="sensor-grid">
        {sensors.map((s) => {
          const info = sensorInfo[s];
          return (
            <section className="panel sensor-card" key={s}>
              <div className="card-top">
                <h2>{info.name}</h2>
                <Badge>
                  {!f.enabled
                    ? "Disabled"
                    : f.connection === "Offline"
                      ? "Offline"
                      : sensorState(s, f.reading?.[s], d.thresholds)}
                </Badge>
              </div>
              <strong className="reading">
                {sensorValue(f, s)} <small>{info.unit}</small>
              </strong>
              <p>Demo limit: {limits(s, d.thresholds)}</p>
              <Chart
                mini
                rows={(d.history[f.id] || []).slice(-32)}
                sensor={s}
                t={d.thresholds}
              />
              <p>{info.explain}</p>
              <span className="muted">Sample: {dateTime(f.lastSeenAt)}</span>
            </section>
          );
        })}
      </div>
      <div className="detail-grid">
        <Trends fixed={f.id} />
        <div className="stack">
          <Panel
            title="Maintenance schedule"
            icon={<MapPin size={17} />}
            action={<Badge>{serviceState(d, f)}</Badge>}
          >
            <dl className="facts">
              <div>
                <dt>Filter type</dt>
                <dd>{f.filterType}</dd>
              </div>
              <div>
                <dt>Last filter replacement</dt>
                <dd>{last?.date || "Not recorded"}</dd>
              </div>
              <div>
                <dt>Next scheduled replacement</dt>
                <dd>{dateLabel(nextService(d, f))}</dd>
              </div>
              <div>
                <dt>Latest inspection</dt>
                <dd>{inspection?.date || "Not recorded"}</dd>
              </div>
            </dl>
            {records[0] && (
              <p className="caption">
                {records[0].description}
                {records[0].notes ? " · " + records[0].notes : ""}
              </p>
            )}
            <div className="panel-bottom">
              <InlineLink to={"/maintenance?fountain=" + f.id}>
                View maintenance history
              </InlineLink>
            </div>
          </Panel>
          <Panel title="Active alerts">
            {alerts.length ? (
              <ul className="plain-list">
                {alerts.map((a) => (
                  <li key={a.id}>
                    <InlineLink to={"/alerts?event=" + a.id}>
                      {categories[a.category]}
                    </InlineLink>
                    <Badge>{a.state}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty message="No active incidents for this fountain." />
            )}
          </Panel>
        </div>
      </div>
      <Notice>
        Configured demo limits are not water-quality certification, and pH, TDS,
        and turbidity alone cannot establish safety.
      </Notice>
      {f.enabled && (
        <div className="section-space">
          <Simulation fixed={f.id} />
        </div>
      )}
      {edit && <FountainEditor f={f} close={() => setEdit(false)} />}
    </>
  );
}
