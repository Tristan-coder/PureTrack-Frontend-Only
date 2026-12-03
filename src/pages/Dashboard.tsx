import {
  Bell,
  Check,
  ClipboardPlus,
  Droplet,
  FileDown,
  LayoutDashboard,
  TriangleAlert,
  WifiOff,
} from "lucide-react";
import { Link } from "react-router-dom";
import { building, categories, dateTime, stats, status } from "../domain/model";
import { useWorkspace } from "../domain/store";
import { CampusMap } from "../components/CampusMap";
import { Trends } from "../components/Chart";
import { Simulation } from "../components/Simulation";
import {
  Badge,
  Empty,
  Heading,
  InlineLink,
  Notice,
  Panel,
  RouteButton,
  StatusIcon,
} from "../components/ui";
export function Dashboard() {
  const { d } = useWorkspace(),
    m = stats(d),
    recent = d.alerts.slice(0, 4);
  const cards = [
    [
      "Total fountains",
      m.total,
      Droplet,
      "blue",
      "Enabled monitoring points",
      "/fountains",
    ],
    [
      "Within limits",
      m.normal,
      Check,
      "green",
      "Based on configured thresholds",
      "/fountains?status=Within%20limits",
    ],
    [
      "Warnings",
      m.warnings,
      TriangleAlert,
      "amber",
      "Includes invalid sensor readings",
      "/fountains?status=attention",
    ],
    [
      "Offline",
      m.offline,
      WifiOff,
      "red",
      "Devices not reporting",
      "/fountains?status=Offline",
    ],
  ] as const;
  const first = d.fountains.find((f) => f.id === "F-004") || d.fountains[0];
  return (
    <>
      <Heading
        title="Campus overview"
        subtitle="Monitor fountain readings, device status, and maintenance across campus."
        icon={<LayoutDashboard size={28} />}
      >
        <RouteButton to="/fountains" secondary>
          <Droplet size={17} /> Water fountains
        </RouteButton>
      </Heading>
      <div className="metric-grid">
        {cards.map(([label, count, Icon, color, desc, to]) => (
          <Link className={"metric " + color} key={label} to={to}>
            <span className="metric-icon">
              <Icon size={22} />
            </span>
            <div>
              <strong>{count}</strong>
              <h2>{label}</h2>
              <p>{desc}</p>
            </div>
          </Link>
        ))}
      </div>
      <div className="dashboard-grid">
        <CampusMap />
        <div className="stack">
          <Panel
            title="Recent alerts"
            icon={<Bell size={19} />}
            action={<InlineLink to="/alerts">All alerts</InlineLink>}
          >
            {recent.length ? (
              <ul className="alerts-compact">
                {recent.map((a) => (
                  <li key={a.id}>
                    <span
                      className={
                        "alert-icon " +
                        (a.category === "offline" ? "offline" : "")
                      }
                    >
                      <StatusIcon
                        status={
                          a.category === "offline" ? "Offline" : "Warning"
                        }
                        size={17}
                      />
                    </span>
                    <div>
                      <Link to={"/alerts?event=" + a.id}>
                        {a.fountainId} · {categories[a.category]}
                      </Link>
                      <small>
                        {building(a.buildingId)} · {dateTime(a.created)}
                      </small>
                    </div>
                    <Badge>{a.state}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty message="No monitoring events yet." />
            )}
          </Panel>
          <Panel title="Quick actions" icon={<ClipboardPlus size={19} />}>
            <div className="quick">
              <RouteButton to="/maintenance?record=1">
                <ClipboardPlus size={16} /> Record maintenance
              </RouteButton>
              <RouteButton to="/reports" secondary>
                <FileDown size={16} /> View reports
              </RouteButton>
            </div>
          </Panel>
        </div>
        <Trends />
        <div className="stack">
          {first && (
            <Panel
              title={"Fountain snapshot · " + first.id}
              icon={<Droplet size={20} />}
              action={
                <InlineLink to={"/fountains/" + first.id}>
                  View details
                </InlineLink>
              }
            >
              <div className="snapshot">
                <Badge>{status(first, d.thresholds)}</Badge>
                <small>
                  {building(first.buildingId)} · {first.location}
                </small>
                <div className="snapshot-grid">
                  <div>
                    <b>{first.reading?.ph ?? "—"}</b>
                    <small>pH</small>
                  </div>
                  <div>
                    <b>{first.reading?.tds ?? "—"}</b>
                    <small>TDS · ppm</small>
                  </div>
                  <div>
                    <b>{first.reading?.turbidity ?? "—"}</b>
                    <small>Turbidity · NTU</small>
                  </div>
                </div>
              </div>
            </Panel>
          )}
          <Notice>
            All readings are simulated. Being within configured limits does not
            establish that water is safe to drink.
          </Notice>
        </div>
      </div>
      <div className="section-space">
        <Simulation />
      </div>
    </>
  );
}
export function MapPage() {
  return (
    <>
      <Heading
        title="Campus map"
        subtitle="Locate fountains and open a device’s monitoring history."
        icon={<Droplet size={25} />}
      />
      <CampusMap full />
    </>
  );
}
