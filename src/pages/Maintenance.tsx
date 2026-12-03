import { useState } from "react";
import { CalendarDays, ClipboardCheck, Plus, Wrench } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import {
  addMaintenance,
  building,
  dateInput,
  dateLabel,
  maintenanceTypes,
  nextService,
  serviceState,
} from "../domain/model";
import { useWorkspace } from "../domain/store";
import {
  Badge,
  Empty,
  Form,
  Heading,
  Input,
  Modal,
  Notice,
  Panel,
  Pick,
  Select,
  Textarea,
} from "../components/ui";
export function MaintenancePage() {
  const { d, change } = useWorkspace(),
    [params, setParams] = useSearchParams(),
    [filter, setFilter] = useState(params.get("fountain") || ""),
    [type, setType] = useState(""),
    [service, setService] = useState("");
  const enabled = d.fountains.filter((f) => f.enabled),
    today = dateInput(Date.now());
  const list = d.maintenance
    .filter(
      (m) => (!filter || m.fountainId === filter) && (!type || m.type === type),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const options = d.fountains.map(
      (f) => [f.id, f.id + " · " + building(f.buildingId)] as const,
    ),
    types = maintenanceTypes.map((t) => [t, t] as const);
  const close = () => setParams(filter ? { fountain: filter } : {});
  const open = () => {
    setService("");
    setParams({ record: "1", ...(filter ? { fountain: filter } : {}) });
  };
  const schedule = enabled
    .filter((f) => !filter || f.id === filter)
    .sort((a, b) => nextService(d, a) - nextService(d, b));
  const metrics = [
    ["Registered fountains", d.fountains.length],
    [
      "Upcoming (7 days)",
      enabled.filter((f) => serviceState(d, f) === "Upcoming").length,
    ],
    ["Overdue", enabled.filter((f) => serviceState(d, f) === "Overdue").length],
    ["Completed activities", d.maintenance.length],
  ] as const;
  return (
    <>
      <Heading
        title="Maintenance"
        subtitle="Track inspections, filter replacements, calibration, and repairs."
        icon={<Wrench size={24} />}
      >
        <button onClick={open} className="btn primary">
          <Plus size={16} /> Record maintenance
        </button>
      </Heading>
      <div className="metric-grid">
        {metrics.map(([label, n], i) => (
          <div
            className={"metric " + ["blue", "amber", "red", "green"][i]}
            key={label}
          >
            <span className="metric-icon">
              {i === 3 ? (
                <ClipboardCheck size={21} />
              ) : (
                <CalendarDays size={21} />
              )}
            </span>
            <div>
              <strong>{n}</strong>
              <h2>{label}</h2>
            </div>
          </div>
        ))}
      </div>
      <div className="panel filters">
        <Select
          label="Maintenance fountain"
          options={[["", "All fountains"], ...options]}
          value={filter}
          onChange={setFilter}
        />
        <Select
          label="Maintenance type"
          options={[["", "All activity types"], ...types]}
          value={type}
          onChange={setType}
        />
      </div>
      <div className="detail-grid section-space">
        <Panel title="Maintenance history">
          {list.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date / Fountain</th>
                    <th>Work recorded</th>
                    <th>Recorded by</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((m) => (
                    <tr key={m.id}>
                      <td>
                        {m.date}
                        <small>
                          <Link
                            className="text-link"
                            to={"/fountains/" + m.fountainId}
                          >
                            {m.fountainId}
                          </Link>{" "}
                          · {building(m.buildingId)}
                        </small>
                      </td>
                      <td>
                        <b>{m.type}</b>
                        <small>
                          {m.description}
                          {m.filterType ? " · " + m.filterType : ""}
                          {m.notes ? " · " + m.notes : ""}
                        </small>
                      </td>
                      <td>
                        {m.admin}
                        <small>{m.id}</small>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty message="No maintenance records found." />
          )}
        </Panel>
        <Panel title="Filter service schedule">
          {schedule.length ? (
            <ul className="plain-list">
              {schedule.map((f) => (
                <li key={f.id}>
                  <div>
                    <Link className="text-link" to={"/fountains/" + f.id}>
                      {f.id}
                    </Link>
                    <small>
                      {dateLabel(nextService(d, f))} · {f.serviceDays}-day
                      interval
                    </small>
                  </div>
                  <Badge>{serviceState(d, f)}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <Empty message="No enabled devices match the filter." />
          )}
        </Panel>
      </div>
      <Notice>
        Filter reminders use the configured service interval and latest
        replacement date, not the pH, TDS, or turbidity readings.
      </Notice>
      {params.has("record") && (
        <Modal title="Record maintenance" close={close}>
          <div
            onChange={(e) => {
              if (
                e.target instanceof HTMLSelectElement &&
                e.target.name === "type"
              )
                setService(e.target.value);
            }}
          >
            <Form
              close={close}
              submit="Save maintenance record"
              save={(f) => {
                change((x) => addMaintenance(x, f), "Maintenance record saved");
                close();
              }}
            >
              <Pick
                label="Fountain"
                name="fountain"
                options={options}
                value={params.get("fountain") || filter}
              />
              <Pick label="Maintenance type" name="type" options={types} />
              <Input
                label="Performed on"
                name="date"
                type="date"
                value={today}
                max={today}
              />
              {service === "Filter replacement" && (
                <Input label="Replacement filter type" name="filterType" />
              )}
              <Textarea label="Description" name="description" required />
              <Textarea label="Additional notes" name="notes" />
            </Form>
          </div>
        </Modal>
      )}
    </>
  );
}
