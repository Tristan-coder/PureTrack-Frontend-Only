import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Activity,
  Bell,
  Building2,
  Droplet,
  Eye,
  EyeOff,
  FileBarChart2,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  MapPin,
  Menu,
  Settings2,
  ShieldCheck,
  Wrench,
  X,
} from "lucide-react";
import {
  HashRouter,
  Link,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { AUTH, dateTime, time } from "./domain/model";
import { Provider, useWorkspace } from "./domain/store";
import { Heading, Notice, RouteButton } from "./components/ui";
const Dashboard = lazy(() =>
  import("./pages/Dashboard").then((m) => ({ default: m.Dashboard })),
);
const MapPage = lazy(() =>
  import("./pages/Dashboard").then((m) => ({ default: m.MapPage })),
);
const FountainDetail = lazy(() =>
  import("./pages/Fountains").then((m) => ({ default: m.FountainDetail })),
);
const Fountains = lazy(() =>
  import("./pages/Fountains").then((m) => ({ default: m.Fountains })),
);
const Alerts = lazy(() =>
  import("./pages/Alerts").then((m) => ({ default: m.Alerts })),
);
const MaintenancePage = lazy(() =>
  import("./pages/Maintenance").then((m) => ({ default: m.MaintenancePage })),
);
const Reports = lazy(() =>
  import("./pages/Reports").then((m) => ({ default: m.Reports })),
);
const SettingsPage = lazy(() =>
  import("./pages/Settings").then((m) => ({ default: m.SettingsPage })),
);
const links = [
  ["Dashboard", "dashboard", LayoutDashboard],
  ["Water fountains", "fountains", Droplet],
  ["Campus map", "campus-map", MapPin],
  ["Alerts", "alerts", Bell],
  ["Maintenance", "maintenance", Wrench],
  ["Reports", "reports", FileBarChart2],
  ["Settings", "settings", Settings2],
] as const;
const mark = import.meta.env.BASE_URL + "mark.svg";
function Brand() {
  return (
    <div className="brand">
      <img src={mark} width={44} height={44} alt="" />
      <div>
        <b>PureTrack</b>
        <small>CAMPUS MONITORING</small>
      </div>
    </div>
  );
}
function Login() {
  const { auth, login } = useWorkspace(),
    [visible, setVisible] = useState(false),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const form = useRef<HTMLFormElement>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  if (auth) return <Navigate to="/dashboard" replace />;
  return (
    <main className="login">
      <section className="login-visual">
        <Brand />
        <div className="login-story">
          <span className="demo-pill">ADMINISTRATOR DEMO</span>
          <h1>Smart water monitoring for school campuses.</h1>
          <p>
            Explore one dashboard for campus fountains, sensor trends, incident
            response, and filter maintenance.
          </p>
          <div>
            <span>
              <Droplet size={18} /> 12 simulated fountains
            </span>
            <span>
              <Building2 size={18} /> 4 campus buildings
            </span>
          </div>
        </div>
        <svg viewBox="0 0 680 350" aria-hidden="true">
          <path d="M0 170q170 88 336 6t344-28v202H0z" fill="#1868bd" />
          <path d="M0 239q155 67 330-32t350 1v142H0z" fill="#187ace" />
          <path d="M0 272q160 59 337-23t343 4v97H0z" fill="#2aa4e8" />
          <path
            d="M0 302q167 48 340-17t340 8v57H0z"
            fill="#67c4f6"
            opacity=".48"
          />
        </svg>
        <p className="login-footer">
          PureTrack · Riverview High School demonstration
        </p>
      </section>
      <section className="login-right">
        <div className="login-card">
          <div className="mobile-brand">
            <Brand />
          </div>
          <span className="soft-icon">
            <LockKeyhole size={20} />
          </span>
          <h2>Administrator sign in</h2>
          <p>Sign in to the Riverview demonstration workspace.</p>
          <form
            ref={form}
            onSubmit={(e) => {
              e.preventDefault();
              if (loading) return;
              const f = new FormData(e.currentTarget);
              setLoading(true);
              setError("");
              timer.current = setTimeout(() => {
                setLoading(false);
                if (
                  String(f.get("email")).trim().toLowerCase() === AUTH.email &&
                  f.get("password") === AUTH.password
                )
                  login();
                else
                  setError(
                    "Those credentials do not match the demonstration account.",
                  );
              }, 240);
            }}
          >
            <label className="field">
              Email address
              <input
                type="email"
                name="email"
                placeholder="you@school.example"
                autoComplete="username"
                required
              />
            </label>
            <label className="field">
              Password
              <span className="password">
                <input
                  type={visible ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  aria-label={visible ? "Hide password" : "Show password"}
                  className="icon-button"
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <button className="btn primary" disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <div className="demo-credentials">
            <div>
              <strong>Demonstration account</strong>
              <small>{AUTH.email}</small>
              <small>{AUTH.password}</small>
            </div>
            <button
              className="btn secondary"
              onClick={() => {
                const el = form.current;
                const input = el?.elements.namedItem("email"),
                  password = el?.elements.namedItem("password");
                if (
                  input instanceof HTMLInputElement &&
                  password instanceof HTMLInputElement
                ) {
                  input.value = AUTH.email;
                  password.value = AUTH.password;
                  setError("");
                }
              }}
            >
              Use demo credentials
            </button>
          </div>
          <Notice>
            Mock access only. No real administrator authentication or
            water-quality monitoring.
          </Notice>
        </div>
      </section>
    </main>
  );
}
function Shell() {
  const { d, auth, logout, toast, notify, storageError } = useWorkspace(),
    [drawer, setDrawer] = useState(false),
    [profile, setProfile] = useState(false),
    loc = useLocation(),
    navigate = useNavigate();
  const toggler = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setDrawer(false);
    setProfile(false);
  }, [loc.pathname]);
  useEffect(() => {
    if (!drawer) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawer(false);
        toggler.current?.focus();
      }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [drawer]);
  if (!auth) return <Navigate to="/login" replace />;
  const pending = d.alerts.filter((a) => a.unread).length,
    unread = d.notifications ? pending : 0;
  function exit() {
    logout();
    navigate("/login", { replace: true });
  }
  const title =
    links.find(([, path]) => loc.pathname.split("/")[1] === path)?.[0] ||
    "Campus monitoring";
  return (
    <div className="shell">
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      {drawer && (
        <button
          className="scrim"
          aria-label="Close navigation overlay"
          onClick={() => setDrawer(false)}
        />
      )}
      <aside className={"sidebar" + (drawer ? " open" : "")}>
        <Link to="/dashboard" aria-label="PureTrack home">
          <Brand />
        </Link>
        <div className="side-group">RIVERVIEW CAMPUS</div>
        <nav aria-label="Main navigation">
          {links.map(([label, path, Icon]) => (
            <NavLink
              to={"/" + path}
              key={path}
              onClick={() => setDrawer(false)}
            >
              <Icon size={19} />
              <span>{label}</span>
              {path === "alerts" && unread > 0 && (
                <b className="count">{unread}</b>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="side-bottom">
          <span className="role-icon">
            <ShieldCheck size={17} />
          </span>
          <div>
            <strong>{d.admin.name}</strong>
            <small>School administrator</small>
          </div>
        </div>
        <button className="logout" onClick={exit}>
          <LogOut size={18} /> Log out
        </button>
        <span className="sidebar-note">SIMULATION WORKSPACE</span>
      </aside>
      <div className="surface">
        <header className="topbar">
          <button
            className="icon-button mobile-nav"
            aria-label="Open navigation"
            aria-expanded={drawer}
            ref={toggler}
            onClick={() => setDrawer(!drawer)}
          >
            <Menu size={21} />
          </button>
          <div className="school">
            <span className="school-icon">
              <Building2 size={21} />
            </span>
            <div>
              <strong>{d.school.name}</strong>
              <small>{title}</small>
            </div>
          </div>
          <div className="top-right">
            <span
              className={"live " + (d.automatic ? "enabled" : "")}
              title={dateTime(d.lastTick)}
            >
              <i />
              {d.automatic ? "Live simulation" : "Simulation paused"}
              <small>{time(d.lastTick)}</small>
            </span>
            <Link
              className="icon-button bell"
              to="/alerts"
              aria-label={
                "Notifications" + (unread ? ", " + unread + " unread" : "")
              }
            >
              <Bell size={19} />
              {unread > 0 && <i />}
            </Link>
            <div className="profile">
              <button
                className="icon-button profile-toggle"
                aria-label="Administrator menu"
                aria-expanded={profile}
                onClick={() => setProfile(!profile)}
              >
                <ShieldCheck size={21} />
              </button>
              {profile && (
                <div className="dropdown">
                  <strong>{d.admin.name}</strong>
                  <small>Administrator · demo only</small>
                  <Link to="/settings">Profile settings</Link>
                  <button onClick={exit}>Log out</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          <div className="demo-banner">
            <Activity size={15} />
            <span>
              <b>SIMULATED DATA</b> · No sensors connected
            </span>
            <span className="demo-banner-end">ADMINISTRATOR ACCESS ONLY</span>
          </div>
          {storageError && (
            <Notice>
              Browser storage is unavailable or full. Changes will only last for
              this session.
            </Notice>
          )}
          <Suspense
            fallback={
              <p className="caption" role="status">
                Loading workspace…
              </p>
            }
          >
            <Outlet />
          </Suspense>
        </main>
        <footer className="app-footer">
          PureTrack · Frontend demonstration
          <span>
            Configured limits are monitoring rules, not drinking-water
            certification.
          </span>
        </footer>
      </div>
      {toast && (
        <div className="toast" role="status">
          {toast}
          <button
            className="icon-button"
            aria-label="Dismiss notification"
            onClick={() => notify("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
function NotFound() {
  return (
    <>
      <Heading title="Page not found" subtitle="This route does not exist." />
      <RouteButton to="/dashboard">Return to dashboard</RouteButton>
    </>
  );
}
export function App() {
  return (
    <Provider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Shell />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="fountains" element={<Fountains />} />
            <Route path="fountains/:id" element={<FountainDetail />} />
            <Route path="campus-map" element={<MapPage />} />
            <Route path="alerts" element={<Alerts />} />
            <Route path="maintenance" element={<MaintenancePage />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </Provider>
  );
}
