import { Settings2 } from "lucide-react";
import { updateThresholds } from "../domain/model";
import { useWorkspace } from "../domain/store";
import { Simulation } from "../components/Simulation";
import { Form, Heading, Input, Notice, Panel, Pick } from "../components/ui";
const text = (f: FormData, key: string) => String(f.get(key) || "").trim();
export function SettingsPage() {
  const { d, change } = useWorkspace(),
    t = d.thresholds;
  return (
    <>
      <Heading
        title="Settings"
        subtitle="Manage your administrator profile and configure demonstration behavior."
        icon={<Settings2 size={25} />}
      />
      <Notice>
        These thresholds are configurable prototype rules, not regulatory limits
        or proof of drinking-water safety. The simulator and mock administrator
        login are for demonstration only.
      </Notice>
      <div className="detail-grid section-space">
        <Panel title="Administrator profile">
          <Form
            submit="Save profile"
            save={(f) => {
              const name = text(f, "name"),
                email = text(f, "email"),
                school = text(f, "school");
              if (!name || !school || !/^\S+@[^\s@]+\.[^\s@]+$/.test(email))
                throw Error("Enter a display name, valid email, and school.");
              change(
                (x) => ({
                  ...x,
                  admin: { ...x.admin, name, email },
                  school: { ...x.school, name: school },
                }),
                "Profile updated",
              );
            }}
          >
            <Input label="Display name" name="name" value={d.admin.name} />
            <Input
              label="Profile email"
              name="email"
              type="email"
              value={d.admin.email}
            />
            <Input
              label="School name"
              name="school"
              value={d.school.name}
              wide
            />
            <p className="muted wide">
              These fields change the displayed profile, not the demo sign-in
              credentials.
            </p>
          </Form>
        </Panel>
        <Panel title="Monitoring thresholds">
          <Form
            submit="Save thresholds"
            save={(f) => {
              const n = (k: string) => Number(text(f, k));
              change(
                (x) =>
                  updateThresholds(x, {
                    phMin: n("phMin"),
                    phMax: n("phMax"),
                    tdsMax: n("tds"),
                    turbidityMax: n("turb"),
                    critical: f.has("critical"),
                  }),
                "Monitoring thresholds updated",
              );
            }}
          >
            <Input
              label="pH lower limit"
              name="phMin"
              type="number"
              value={t.phMin}
              min="0"
              max="14"
              step=".01"
            />
            <Input
              label="pH upper limit"
              name="phMax"
              type="number"
              value={t.phMax}
              min="0"
              max="14"
              step=".01"
            />
            <Input
              label="TDS threshold (ppm)"
              name="tds"
              type="number"
              value={t.tdsMax}
              step=".01"
              min=".01"
            />
            <Input
              label="Turbidity threshold (NTU)"
              name="turb"
              type="number"
              value={t.turbidityMax}
              step=".01"
              min=".01"
            />
            <label className="check wide">
              <input
                name="critical"
                type="checkbox"
                defaultChecked={t.critical}
              />{" "}
              Enable demo critical severity
            </label>
          </Form>
        </Panel>
        <Panel title="Simulation & appearance">
          <Form
            submit="Save preferences"
            save={(f) => {
              const seconds = Number(text(f, "seconds"));
              if (!Number.isInteger(seconds) || seconds < 2 || seconds > 120)
                throw Error("Choose an update interval from 2–120 seconds.");
              change(
                (x) => ({
                  ...x,
                  seconds,
                  notifications: f.has("notifications"),
                  theme: text(f, "theme") === "dark" ? "dark" : "light",
                }),
                "Preferences saved",
              );
            }}
          >
            <Input
              label="Update interval (seconds)"
              name="seconds"
              type="number"
              value={d.seconds}
              min={2}
              max={120}
              step={1}
            />
            <Pick
              label="Theme"
              name="theme"
              options={[
                ["light", "Light appearance"],
                ["dark", "Dark appearance"],
              ]}
              value={d.theme}
            />
            <label className="check wide">
              <input
                name="notifications"
                type="checkbox"
                defaultChecked={d.notifications}
              />{" "}
              Show unread badges and in-app event notifications
            </label>
          </Form>
        </Panel>
        <Simulation />
      </div>
    </>
  );
}
