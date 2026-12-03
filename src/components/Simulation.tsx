import { useState } from "react";
import { FlaskConical, Pause, Play, RotateCcw, Zap } from "lucide-react";
import { mkSeed, scenarioOptions, tick } from "../domain/model";
import { useWorkspace } from "../domain/store";
import type { Scenario } from "../domain/types";
import { Panel, Select } from "./ui";
export function Simulation({ fixed }: { fixed?: string }) {
  const { d, change } = useWorkspace(),
    [id, setId] = useState(fixed || "F-004"),
    [mode, setMode] = useState<Scenario>("ph");
  const possible = d.fountains.filter((f) => f.enabled),
    target = possible.some((f) => f.id === id) ? id : possible[0]?.id;
  const selected = possible.find((f) => f.id === target);
  const blocked =
    !target ||
    (["ph", "tds", "turbidity", "invalid", "multiple"].includes(mode) &&
      selected?.connection === "Offline");
  return (
    <Panel
      title="Simulation controls"
      icon={<FlaskConical size={19} />}
      action={<span className="demo-pill">DEMO MODE</span>}
    >
      <div className="sim-body">
        <p>
          Trigger a scenario to update the map, readings and alerts together.
          Automatic readings update every {d.seconds} seconds.
        </p>
        <div className="filters tight">
          {!fixed && (
            <Select
              label="Target fountain"
              options={possible.map((f) => [f.id, f.id])}
              value={target || ""}
              onChange={setId}
            />
          )}
          <Select
            label="Scenario"
            options={scenarioOptions}
            value={mode}
            onChange={(v) => setMode(v as Scenario)}
          />
        </div>
        <div className="actions">
          <button
            className="btn primary"
            disabled={blocked}
            onClick={() =>
              change(
                (x) => tick(x, Date.now(), mode, target),
                "Scenario applied · " + (mode === "normal" ? "campus" : target),
              )
            }
          >
            <Zap size={16} /> Trigger scenario
          </button>
          <button
            className="btn secondary"
            onClick={() =>
              change(
                (x) => ({ ...x, automatic: !x.automatic }),
                d.automatic ? "Simulation paused" : "Simulation resumed",
              )
            }
          >
            {d.automatic ? <Pause size={16} /> : <Play size={16} />}{" "}
            {d.automatic ? "Pause simulation" : "Resume simulation"}
          </button>
          {!fixed && (
            <button
              className="btn secondary"
              onClick={() => {
                if (
                  confirm(
                    "Reset all PureTrack demo data, including settings, alerts and maintenance?",
                  )
                )
                  change(() => mkSeed(), "Demo restored");
              }}
            >
              <RotateCcw size={15} /> Reset demo
            </button>
          )}
        </div>
        {blocked && selected?.connection === "Offline" && (
          <p className="muted">
            Reconnect this device before simulating a sensor reading.
          </p>
        )}
      </div>
    </Panel>
  );
}
