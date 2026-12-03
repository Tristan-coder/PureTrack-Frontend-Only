import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { evaluate, mkSeed, tick } from "./model";
import type { Workspace } from "./types";
const key = "puretrack.demo.v1",
  authKey = "puretrack.demo.session";
function restore() {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const d = JSON.parse(raw) as Workspace;
      if (
        d.version === 1 &&
        Array.isArray(d.fountains) &&
        Array.isArray(d.alerts) &&
        Array.isArray(d.maintenance) &&
        d.thresholds &&
        d.school &&
        d.admin &&
        d.history
      )
        return evaluate(d);
    }
  } catch {
    /* optional persistence */
  }
  return mkSeed();
}
function getSession() {
  try {
    return sessionStorage.getItem(authKey) === "signed-in";
  } catch {
    return false;
  }
}
type State = {
  d: Workspace;
  auth: boolean;
  login: () => void;
  logout: () => void;
  change: (op: (d: Workspace) => Workspace, message?: string) => void;
  toast: string;
  notify: (s: string) => void;
  storageError: boolean;
};
const Context = createContext<State | null>(null);
export function Provider({ children }: { children: ReactNode }) {
  const [d, set] = useState(restore),
    [auth, session] = useState(getSession),
    [toast, notify] = useState(""),
    [storageError, setStorageError] = useState(false);
  const seen = useRef(new Set(d.alerts.map((a) => a.id)));
  function sign(value: boolean) {
    session(value);
    try {
      if (value) sessionStorage.setItem(authKey, "signed-in");
      else sessionStorage.removeItem(authKey);
    } catch {
      /* demo in memory */
    }
  }
  useEffect(() => {
    if (!auth || !d.automatic) return;
    const id = setInterval(
      () => set((current) => tick(current)),
      d.seconds * 1000,
    );
    return () => clearInterval(id);
  }, [auth, d.automatic, d.seconds]);
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(d));
        setStorageError(false);
      } catch {
        setStorageError(true);
      }
    }, 150);
    return () => clearTimeout(id);
  }, [d]);
  useEffect(() => {
    const previous = seen.current,
      fresh = d.alerts.filter((a) => !previous.has(a.id));
    const reset = previous.size > d.alerts.length;
    seen.current = new Set(d.alerts.map((a) => a.id));
    if (auth && d.notifications && fresh.length && !reset) {
      notify(
        fresh.length === 1
          ? "New monitoring event · " + fresh[0].fountainId
          : fresh.length + " new monitoring events",
      );
    }
  }, [d.alerts, d.notifications, auth]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => notify(""), 5200);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    document.documentElement.dataset.theme = d.theme;
  }, [d.theme]);
  return (
    <Context.Provider
      value={{
        d,
        auth,
        login: () => sign(true),
        logout: () => sign(false),
        change: (op, message) => {
          const next = op(d);
          set(next);
          if (message) notify(message);
        },
        toast,
        notify,
        storageError,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useWorkspace() {
  const v = useContext(Context);
  if (!v) throw Error("Workspace provider missing");
  return v;
}
