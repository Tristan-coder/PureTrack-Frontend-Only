import { useEffect, useState } from "react";
import { Bell, Check, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import {
  advanceAlert,
  building,
  categories,
  dateTime,
  markRead,
} from "../domain/model";
import { useWorkspace } from "../domain/store";
import {
  Badge,
  Empty,
  Form,
  Heading,
  Modal,
  Notice,
  Panel,
  Select,
  Textarea,
} from "../components/ui";
export function Alerts() {
  const { d, change } = useWorkspace(),
    [params, setParams] = useSearchParams(),
    [life, setLife] = useState(""),
    [severity, setSeverity] = useState(""),
    [q, setQ] = useState(""),
    [resolve, setResolve] = useState(false);
  const a = d.alerts.find((x) => x.id === params.get("event"));
  useEffect(() => {
    if (a?.unread) change((s) => markRead(s, a.id));
  }, [a?.id, a?.unread, change]);
  const items = d.alerts.filter(
    (a) =>
      (!life || a.state === life) &&
      (!severity || a.severity === severity) &&
      [a.fountainId, categories[a.category], building(a.buildingId), a.id].some(
        (s) => s.toLowerCase().includes(q.toLowerCase().trim()),
      ),
  );
  const entry = (id: string) => {
    setResolve(false);
    setParams({ event: id });
  };
  return (
    <>
      <Heading
        title="Alerts & notifications"
        subtitle="Review incidents, assign an investigation status, and keep a resolution record."
        icon={<Bell size={25} />}
      >
        <button
          className="btn secondary"
          onClick={() =>
            change((s) => markRead(s), "Notifications marked as read")
          }
        >
          <Check size={16} /> Mark all as read
        </button>
      </Heading>
      <div className="panel filters">
        <label className="field search">
          Search alerts
          <span>
            <Search size={17} />
            <input
              type="search"
              placeholder="Fountain, building or event…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </span>
        </label>
        <Select
          label="Alert status"
          options={[
            ["", "All statuses"],
            ...["New", "Acknowledged", "Investigating", "Resolved"].map(
              (v) => [v, v] as const,
            ),
          ]}
          value={life}
          onChange={setLife}
        />
        <Select
          label="Severity"
          options={[
            ["", "Any severity"],
            ...["Critical", "Warning", "Info"].map((v) => [v, v] as const),
          ]}
          value={severity}
          onChange={setSeverity}
        />
      </div>
      <div className="section-space">
        <Panel
          title="Monitoring events"
          action={<span className="muted">{items.length} events</span>}
        >
          {items.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Fountain</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Detected</th>
                    <th>Condition</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((e) => (
                    <tr key={e.id}>
                      <td>
                        <button
                          className="table-button"
                          onClick={() => entry(e.id)}
                        >
                          {categories[e.category]}
                        </button>
                        <small>
                          {e.id}
                          {e.unread ? " · Unread" : ""}
                        </small>
                      </td>
                      <td>
                        {e.fountainId}
                        <small>{building(e.buildingId)}</small>
                      </td>
                      <td>
                        <Badge>{e.severity}</Badge>
                      </td>
                      <td>
                        <Badge>{e.state}</Badge>
                      </td>
                      <td>{dateTime(e.created)}</td>
                      <td>{e.active ? "Ongoing" : "Ended"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty />
          )}
        </Panel>
      </div>
      {a && (
        <Modal
          title={categories[a.category]}
          close={() => {
            setResolve(false);
            setParams({});
          }}
        >
          <div className="modal-body">
            <div className="actions">
              <Badge>{a.severity}</Badge>
              <Badge>{a.state}</Badge>
            </div>
            <dl className="facts">
              <div>
                <dt>Fountain</dt>
                <dd>
                  <Link className="text-link" to={"/fountains/" + a.fountainId}>
                    {a.fountainId}
                  </Link>{" "}
                  · {building(a.buildingId)}
                </dd>
              </div>
              <div>
                <dt>Alert ID</dt>
                <dd>{a.id}</dd>
              </div>
              <div>
                <dt>Measured / observed</dt>
                <dd>{a.value}</dd>
              </div>
              <div>
                <dt>Configured rule</dt>
                <dd>{a.limit}</dd>
              </div>
              <div>
                <dt>Detected</dt>
                <dd>{dateTime(a.created)}</dd>
              </div>
              <div>
                <dt>Current condition</dt>
                <dd>
                  {a.active ? "Ongoing" : "Ended " + dateTime(a.ended || 0)}
                </dd>
              </div>
              {a.acknowledgedAt && (
                <div>
                  <dt>Acknowledged</dt>
                  <dd>
                    {a.acknowledgedBy} · {dateTime(a.acknowledgedAt)}
                  </dd>
                </div>
              )}
              {a.resolvedAt && (
                <div>
                  <dt>Resolved</dt>
                  <dd>
                    {dateTime(a.resolvedAt)} · {a.notes}
                  </dd>
                </div>
              )}
            </dl>
            {a.active && a.state === "Resolved" && (
              <Notice>
                The alert is closed for review, but the underlying condition is
                still active.
              </Notice>
            )}
            {!resolve && (
              <div className="actions">
                {a.state === "New" && (
                  <button
                    className="btn primary"
                    onClick={() =>
                      change(
                        (x) => advanceAlert(x, a.id, "Acknowledged"),
                        "Alert acknowledged",
                      )
                    }
                  >
                    Acknowledge alert
                  </button>
                )}
                {a.state === "Acknowledged" && (
                  <button
                    className="btn secondary"
                    onClick={() =>
                      change(
                        (x) => advanceAlert(x, a.id, "Investigating"),
                        "Investigation started",
                      )
                    }
                  >
                    Mark investigating
                  </button>
                )}
                {["Acknowledged", "Investigating"].includes(a.state) && (
                  <button
                    className="btn primary"
                    onClick={() => setResolve(true)}
                  >
                    Resolve alert
                  </button>
                )}
              </div>
            )}
          </div>
          {resolve && a.state !== "Resolved" && (
            <Form
              submit="Confirm resolution"
              close={() => setResolve(false)}
              save={(f) => {
                change(
                  (d) =>
                    advanceAlert(
                      d,
                      a.id,
                      "Resolved",
                      String(f.get("notes") || ""),
                    ),
                  "Resolution recorded",
                );
                setResolve(false);
              }}
            >
              <Textarea label="Resolution notes" name="notes" required />
            </Form>
          )}
        </Modal>
      )}
    </>
  );
}
