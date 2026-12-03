export type Sensor = "ph" | "tds" | "turbidity";
export type Building = {
  id: string;
  schoolId: string;
  name: string;
  description: string;
};
export type Fountain = {
  id: string;
  schoolId: string;
  buildingId: string;
  floor: string;
  location: string;
  enabled: boolean;
  connection: "Online" | "Offline";
  lastSeenAt: number;
  reading: Reading | null;
  filterType: string;
  serviceDays: number;
  installedAt: number;
  mode: Mode;
};
export type Reading = {
  id: string;
  fountainId: string;
  at: number;
  ph: number | null;
  tds: number | null;
  turbidity: number | null;
};
export type Thresholds = {
  phMin: number;
  phMax: number;
  tdsMax: number;
  turbidityMax: number;
  critical: boolean;
};
export type Status =
  | "Within limits"
  | "Warning"
  | "Critical"
  | "Sensor error"
  | "Offline"
  | "Disabled";
export type Mode = "normal" | "ph" | "tds" | "turbidity" | "invalid";
export type Scenario = Mode | "offline" | "reconnect" | "multiple";
export type AlertState = "New" | "Acknowledged" | "Investigating" | "Resolved";
export type Category =
  | "ph"
  | "tds"
  | "turbidity"
  | "invalid"
  | "offline"
  | "reminder"
  | "overdue";
export type Alert = {
  id: string;
  fountainId: string;
  buildingId: string;
  category: Category;
  severity: "Warning" | "Critical" | "Info";
  created: number;
  active: boolean;
  ended?: number;
  state: AlertState;
  value: string;
  limit: string;
  unread: boolean;
  acknowledgedAt?: number;
  acknowledgedBy?: string;
  resolvedAt?: number;
  notes: string;
};
export type Maintenance = {
  id: string;
  fountainId: string;
  buildingId: string;
  type: string;
  date: string;
  description: string;
  filterType: string;
  adminId: string;
  admin: string;
  notes: string;
};
export type School = { id: string; name: string; description: string };
export type Administrator = {
  id: string;
  schoolId: string;
  name: string;
  email: string;
  role: "Administrator";
};
export type Workspace = {
  version: 1;
  school: School;
  admin: Administrator;
  fountains: Fountain[];
  history: Record<string, Reading[]>;
  alerts: Alert[];
  maintenance: Maintenance[];
  thresholds: Thresholds;
  automatic: boolean;
  seconds: number;
  notifications: boolean;
  theme: "light" | "dark";
  lastTick: number;
  serial: number;
};
