<p align="center"><img src="public/puretrack-logo.svg" alt="PureTrack campus water monitoring" width="395"></p>

# PureTrack — Smart Campus Water Fountain Monitoring

A frontend-only facilities dashboard for the fictional **Riverview High School**. PureTrack simulates 12 fountains across four buildings, with independent pH, TDS, turbidity, connectivity, alert, and maintenance histories.

> **Demonstration only.** No sensors, devices, database, external notifications, or real administrator accounts are connected. Configured limits are prototype monitoring rules. These three readings do not establish whether water is safe to drink.

![PureTrack campus dashboard](docs/puretrack-dashboard.png)

## Run on Windows

1. Install **Node.js 24** if it isn’t already installed.
2. Extract the entire release ZIP. Keep `dist/` beside **Start PureTrack.cmd**.
3. Double-click **Start PureTrack.cmd** and leave the window open.
4. Open **http://127.0.0.1:4178**. Click **Use demo credentials**, then **Sign in**.

The prebuilt release does not need `npm install` or a backend. Do not open `dist/index.html` directly. If you want to type the demo credentials, use `admin@riverview.example` and `PureTrackDemo!`. They are fictional and intentionally public. Editing the demo profile does not change these credentials.

## Client walkthrough: F-004

1. Open **Dashboard**. The fresh demo has **12 fountains, 9 within configured limits, 2 with warnings, and 1 offline**. Select **F-004** on the map and choose **View details**.
2. Under **Simulation controls**, choose **Abnormal pH** and then **Trigger scenario**. F-004 becomes **Warning** and the dashboard warning count goes to **3**. The same warning appears on the map and in Alerts.
3. Open the alert in **Alerts & notifications**, choose **Acknowledge alert**, then **Mark investigating**. Enter a note and resolve it. Resolving the alert does **not** normalize the reading. Its condition still shows **Ongoing** until the scenario changes.
4. From F-004, choose **Record maintenance**, select **Routine inspection**, and enter a description. Review the saved entry in **Maintenance**.
5. Trigger **Device offline** for F-004. Its last reading becomes historical; its history stops growing while other online devices continue updating. Choose **Device reconnected** to resume normal readings.
6. Open **Reports**, select F-004, a sensor, and a period. **Export CSV** downloads the selected simulated samples with UTC timestamps and a validity flag.

The simulation defaults to one tick every five seconds while signed in. A triggered condition stays in place until reset, normal monitoring, or reconnection. **Pause simulation** stops automatic ticks but manual scenarios still work. **Reset demo** replaces browser-local demo changes after confirmation.

## Modules and implementation

- Admin demo sign-in and route guard, responsive sidebar, unread badges, in-app toasts, and light/dark appearance.
- Searchable fountain directory with card and table modes, device editor, and an interactive original SVG campus map.
- Single-sensor trend plots, configurable limits and separate scales, mock history, and CSV exports for selected samples.
- Incident deduplication, review lifecycle, and ongoing-condition flags independent of administrator closure.
- Maintenance records, configurable filter service intervals, and upcoming/overdue reminders. These reminders use maintenance dates, not sensor readings.

**Stack:** React, TypeScript, Vite, Tailwind utilities, React Router, Lucide, Recharts, and React Context. The charts include tooltips and configured limit lines, and the original SVG map does not require a map API.

| Location | Purpose |
| --- | --- |
| `src/domain/` | Campus models, centralized simulation, shared state, incident rules, and CSV |
| `src/pages/` | Administrator workflows |
| `src/components/` | Reusable form, chart, map, and simulation controls |
| `tests/` | Domain tests and Playwright walkthrough |
| `docs/` | Verification and captured dashboard screens |

## Run from source

From the project folder in PowerShell:

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd test
npm.cmd run build
```

For the browser walkthrough, run `npx.cmd playwright install chromium` once, start `node scripts/serve.mjs` in one terminal after building, then run `npm.cmd run test:browser` in another. Use `npm` and `npx` without `.cmd` on macOS or Linux.

The demo’s settings and recent samples stay in the same browser profile and origin. No data is shared between devices. The built files are suitable for static hosting; this package does not publish anything. See [implementation and verification notes](docs/VERIFICATION.md).

## Brand assets

- [Horizontal SVG logo](public/puretrack-logo.svg)
- [Transparent PNG logo](docs/puretrack-logo.png)
- [Square icon and favicon](public/mark.svg)

The drop and sensor trace use the dashboard’s blue and navy palette. Keep `public/` and `docs/` with this README so its relative links work.
