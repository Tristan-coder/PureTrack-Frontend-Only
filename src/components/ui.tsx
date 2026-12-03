import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Droplets,
  Info,
  WifiOff,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
export const Heading = ({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string;
  subtitle: string;
  icon?: ReactNode;
  children?: ReactNode;
}) => (
  <header className="page-title">
    <div>
      {icon && <span className="heading-icon">{icon}</span>}
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </div>
    {children && <div className="actions">{children}</div>}
  </header>
);
export const Panel = ({
  title,
  icon,
  action,
  children,
  className = "",
}: {
  title: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <section className={"panel " + className}>
    <header>
      <h2>
        {icon}
        {title}
      </h2>
      {action}
    </header>
    {children}
  </section>
);
export const Badge = ({ children }: { children: string }) => {
  const tone = ["Within limits", "Online", "Resolved", "Completed"].includes(
    children,
  )
    ? "green"
    : ["Warning", "New", "Upcoming", "Investigating"].includes(children)
      ? "amber"
      : ["Critical", "Overdue"].includes(children)
        ? "red"
        : ["Acknowledged", "Info"].includes(children)
          ? "blue"
          : "gray";
  return (
    <span className={"badge " + tone}>
      <i />
      {children}
    </span>
  );
};
export const statusColor = (s: string) =>
  s === "Within limits"
    ? "#16896c"
    : s === "Warning"
      ? "#b86b09"
      : s === "Critical"
        ? "#c5354b"
        : s === "Sensor error"
          ? "#8652ae"
          : "#64748b";
export const Select = ({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<readonly [string, string]>;
  value: string;
  onChange: (v: string) => void;
}) => (
  <label className="field inline">
    {label}
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map(([a, b]) => (
        <option key={a} value={a}>
          {b}
        </option>
      ))}
    </select>
  </label>
);
export const Empty = ({
  message = "No records match these filters.",
}: {
  message?: string;
}) => (
  <div className="empty">
    <Droplets size={22} />
    <p>{message}</p>
  </div>
);
export const RouteButton = ({
  to,
  children,
  secondary = false,
}: {
  to: string;
  children: ReactNode;
  secondary?: boolean;
}) => (
  <Link className={"btn " + (secondary ? "secondary" : "primary")} to={to}>
    {children}
  </Link>
);
export const InlineLink = ({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) => (
  <Link className="text-link" to={to}>
    {children}
    <ChevronRight size={15} />
  </Link>
);
export const Notice = ({ children }: { children: ReactNode }) => (
  <div className="notice">
    <Info size={17} />
    <p>{children}</p>
  </div>
);
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const r = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = r.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={r}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header>
        <h2>{title}</h2>
        <button
          className="icon-button"
          onClick={close}
          aria-label="Close dialog"
        >
          <X size={18} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function Form({
  save,
  children,
  submit = "Save changes",
  close,
}: {
  save: (f: FormData) => void;
  children: ReactNode;
  submit?: string;
  close?: () => void;
}) {
  const [error, set] = useState("");
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        set("");
        try {
          save(new FormData(e.currentTarget));
        } catch (e) {
          set(e instanceof Error ? e.message : "Unable to save.");
        }
      }}
    >
      <div className="form-grid">{children}</div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <footer>
        {close && (
          <button type="button" className="btn secondary" onClick={close}>
            Cancel
          </button>
        )}
        <button className="btn primary">{submit}</button>
      </footer>
    </form>
  );
}
export function Input({
  label,
  name,
  value = "",
  type = "text",
  required = true,
  min,
  max,
  step,
  wide = false,
}: {
  label: string;
  name: string;
  value?: string | number;
  type?: string;
  required?: boolean;
  min?: string | number;
  max?: string | number;
  step?: string | number;
  wide?: boolean;
}) {
  return (
    <label className={"field " + (wide ? "wide" : "")}>
      {label}
      <input
        name={name}
        type={type}
        defaultValue={value}
        required={required}
        min={min}
        max={max}
        step={step}
        maxLength={200}
      />
    </label>
  );
}
export function Pick({
  label,
  name,
  options,
  value = "",
  wide = false,
}: {
  label: string;
  name: string;
  options: ReadonlyArray<readonly [string, string]>;
  value?: string;
  wide?: boolean;
}) {
  return (
    <label className={"field " + (wide ? "wide" : "")}>
      {label}
      <select name={name} defaultValue={value} required>
        <option value="" disabled>
          Choose…
        </option>
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
export const Textarea = ({
  label,
  name,
  required = false,
}: {
  label: string;
  name: string;
  required?: boolean;
}) => (
  <label className="field wide">
    {label}
    <textarea name={name} required={required} rows={3} maxLength={3500} />
  </label>
);
export const StatusIcon = ({
  status,
  size = 18,
}: {
  status: string;
  size?: number;
}) =>
  status === "Within limits" ? (
    <Check size={size} />
  ) : status === "Offline" ? (
    <WifiOff size={size} />
  ) : status === "Disabled" ? (
    <Info size={size} />
  ) : (
    <AlertTriangle size={size} />
  );
