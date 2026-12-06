# DengueShield BD

**AI-powered IoT mosquito breeding surveillance and dengue prevention platform for Bangladesh — demonstration build.**

DengueShield BD shows how IoT sensors, computer vision and a public-health knowledge assistant could work together to find and remove *Aedes* mosquito breeding sites before dengue spreads. It includes a full operations dashboard (React) and a modular mock API (FastAPI).

> ⚠️ **Everything in this build is simulated.** No machine-learning model is run, no real IoT device is connected, and no real public-health data is used. Sensor readings, detections, alerts and image-analysis results are generated deterministically for demonstration. The risk score is a transparent **placeholder** and is **not** an epidemiologically validated dengue risk model. The AI assistant gives general educational information only and is **not** a medical service. In an emergency in Bangladesh call **999**. The national health helpline is **16263**.

---

## Features

| Area | What it does (simulated) |
|---|---|
| **Overview Dashboard** | Six linked KPI cards, a "Needs attention" panel built from current records, and charts with a 7 / 30 / 90-day filter (detection trend, risk mix, location hotspots, species, environmental trends). Also intervention progress, device health and recent activity |
| **Live IoT Monitoring** | Per-device readings (water pH, temperature, turbidity, depth, stagnation, air temperature, humidity, rainfall, light, UV, soil moisture…) with sparklines, thresholds, history charts and pause/resume |
| **Water Quality** | Water-quality index shown **separately** from breeding suitability. Clear water can still host *Aedes* larvae |
| **AI Detection** | Larvae, species and container detection history; species reference that labels only *Aedes aegypti* and *Aedes albopictus* as dengue vectors |
| **Image Analysis** | Drag-and-drop upload with type, magic-byte and size validation; larvae, species, container or combined analysis; annotated bounding boxes; PDF report |
| **Citizen Reporting** | Mobile-first form at `/report-site`: optional photo (camera or gallery), 10 source categories, GPS or manual area, optional contact details kept private. Returns a tracking ID (`CR-10001`…), a simulated AI assessment, a preliminary risk and bilingual advice. Reports can be tracked through Submitted → Under Review → Inspection → Resolved |
| **Bilingual UI (English / বাংলা)** | Compact `EN \| বাংলা` toggle in the top bar (also in Settings), saved in the browser. Navigation, dashboard, breeding sites, prevention, settings, citizen reporting, the assistant, emergency numbers and notifications are translated, with Bengali digits and the Noto Sans Bengali font |
| **Field Operations** | Every open site is routed to the field team for its location, with a deadline set by its risk (critical 24 h, high 48 h, moderate 72 h, low 7 days; citizen reports at most 72 h; follow-up 7 days after a visit). Reassign teams or officers, and record inspections with containers and premises checked/positive, an outcome, and proof of clearance (a photo, or a written reason). Inspection results update the site, the citizen's tracking page and the metrics |
| **Response Performance** | Median time to first visit and to clearance, share visited within deadline, photo-proof rate, and Container / House / Breteau indices, per location and per week. Choose a pilot location to compare it with all others; CSV export for partners |
| **Open Data** | Daily rainfall (BMD) and reported dengue cases (DGHS) per area, simulated until you import a `date,area,value` CSV. Shows a rain-and-cases chart and a lag analysis (correlation of weekly rainfall with cases 0–8 weeks later) |
| **Breeding Sites** | Filterable site registry with source badges (Citizen Report, IoT Detected, AI Detected, Manually Registered), risk-factor explanation, inspected/cleaned/resolved/follow-up actions, citizen-report verification (review/verify/close), inspection notes, register a new site |
| **Geographic Surveillance** | Leaflet/OpenStreetMap map with device and site markers, distinct citizen-report pins and layer, risk zones, filters and a regional summary. `/map?site=ID` opens a site |
| **Environmental Analytics** | About ten charts (trends, species, sources, risk, locations, monthly seasonality, device activity) plus an interactive risk-score calculator |
| **Alerts** | Priority view ("Act now" → "To review" → "Already read") or newest first, highlighted recommended actions, severity/type/area filters, read/unread, live simulated alerts with toast notifications |
| **AI Health Assistant** | Chat about dengue, prevention and symptoms in English or Bengali. It understands site IDs (`BS-1008`), device IDs (`DSB-DHK-005`), live readings and alerts. Shows sources and emergency numbers (999, 16263) |
| **Prevention & Awareness** | Education, daily and weekly household checklists (saved locally), inspection guide, FAQ |
| **Reports** | Six report types with date, area and device filters; CSV (server) and PDF (client) export |
| **Device Management** | Add, edit and remove demo devices; detail page with connectivity, battery and activity |
| **Settings** | Theme (light/dark/system), live refresh interval, notification preferences, API connection test, integration roadmap |

The interface also has a collapsible sidebar, a mobile drawer, a global search (Ctrl + K), dark mode, loading/error/empty states and DEMO labels throughout.

## Tech stack

**Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Radix UI primitives (shadcn-style components), Motion, Lucide icons, Recharts, React Router, TanStack Query, React Hook Form + Zod, Leaflet / React-Leaflet, jsPDF, Sonner.

**Backend**: Python 3.12+, FastAPI, Pydantic v2, pydantic-settings, Uvicorn. Data is kept in memory and, when `DATABASE_URL` is set, saved to PostgreSQL (Supabase) and loaded again on start. Optional Supabase Auth (sign-in) and Supabase Storage (uploaded photos).

## Design system

No UI dependencies were added. Everything builds on the existing Tailwind, Radix, `motion` and Recharts stack.

- **Tokens.** Colours, radii and shadows are CSS variables in `src/index.css`, with matching light and dark palettes. Status colours come from `src/lib/status.ts` and are reused everywhere.
- **Brand identity.**
  - **One brand gradient** (`--brand-gradient`, used via the `bg-brand` utility) covers primary buttons, the logo, the avatar, user chat bubbles and hero banners.
  - **A soft colour-field backdrop** (`--backdrop`) sits behind the app, and cards are layered with a subtle edge and top highlight.
  - **A `glass` utility** is reserved for the topbar and map overlays.
  - **KPI cards** each carry a faint wash of their status tone.
- **Building blocks.**
  - In `components/shared`: `PageHeader` (with breadcrumbs from the navigation), `StatCard` (animated counter; shows a trend only when the API returns a previous value), `ChartCard`, `EmptyState`, `ErrorState`, skeletons, badges and `ConfirmDialog`.
  - In `components/shared/charts.tsx`: shared axis, grid and tooltip styles, a `RangeFilter` segmented control, `ChartBody` (handles loading and empty states) and `Legend`.
- **Motion.** Page, tab, dialog, menu and tooltip transitions use short CSS keyframes keyed to Radix `data-state`. Counters, filters and the sidebar indicator use `motion`. `prefers-reduced-motion` is respected by both CSS and `MotionConfig`.
- **Bilingual.** Every new component reads its text from `src/lib/i18n.ts` and formats numbers in the active language.

## Brand & sign-in

- **Map data** (`src/components/brand/bdGeo.ts`): Bangladesh's boundary from [Natural Earth](https://www.naturalearthdata.com/) 1:10m Admin-0 countries (public domain).
  - It is projected equirectangularly with a cos 23.7° correction and simplified to about 1.2 km, keeping the mainland and the larger islands (Bhola, Hatiya, Maheshkhali, Sandwip and others).
  - City points sit at their real coordinates.
  - The file is generated, so don't edit it by hand.
- **Logo** (`src/components/brand/BrandMark.tsx`, also `public/favicon.svg`):
  - A teal-to-green shield stands for protection.
  - It carries the real outline of Bangladesh, smoothed slightly so river-mouth inlets don't break up at icon sizes.
  - A red dot at Dhaka's true position stands for both the flag's sun and the network hub.
  - A struck-through mosquito on the shield's shoulder stands for prevention. It's dropped in the compact form (favicon, collapsed sidebar), which stays legible down to 16 px.
- **Sign-in page** (`/login`): a full-screen, dark "surveillance console".
  - `SurveillanceMap.tsx` shows the accurate map with glowing city beacons, arcs from Dhaka carrying moving data pulses, a radar sweep and a scan line clipped to the country.
  - `Mosquito.tsx` is an original Aedes aegypti illustration with banded legs and the white lyre mark on the thorax. Its wings beat and it drifts under a detection reticle.
  - The motto *ঝুঁকির আগেই সংকেত, প্রতিরোধেই নতুন বাংলাদেশ।* is revealed word by word, with glowing highlights on the key words. The supporting line follows, with an English translation in English mode.
  - The sign-in form (`LoginForm.tsx`) sits in a floating panel. It validates input, has show/hide password, remember-me and forgot-password, and handles loading and error states. It works in English and Bengali, light and dark.
  - **Nothing on this page is live data:** the monitoring points, links and the "AI detection" are labelled as a simulated demo or an illustration, in both languages.
  - Every effect is CSS or `motion`, with no extra dependencies, and stops under `prefers-reduced-motion`.
- **Sign-up page** (`/signup`): the same scene (`AuthLayout.tsx`) with `SignupForm.tsx`.
  - Fields: name, email, optional organization, password with a strength meter, password confirmation, and consent.
  - It validates input and handles loading and error states. It shows "check your email" when the server needs confirmation, and signs straight in when the server returns a session.
  - The sign-in and sign-up pages link to each other.
- **Supabase:** set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `frontend/.env` (see `.env.example`) and both pages switch to Supabase Auth (`src/services/auth.ts`).
  - They call Supabase's REST API directly (`/auth/v1/signup` and `/auth/v1/token?grant_type=password`), so no SDK is needed. Swap in `@supabase/supabase-js` later if you like.
  - The name and organization go into the user's metadata (`full_name`, `organization`).
  - With Supabase, sign-in takes an email address, not a username.
- **Auth integration:** the backend has no accounts yet (`/api/health` reports `auth: "not implemented"`), so the dashboard stays open to everyone. The sign-in form is ready for a standard token endpoint:
  - `POST /api/auth/login` with `{ "username", "password" }` should return `{ "access_token", "token_type" }`.
  - A 404, 405 or 501 response shows "Sign-in isn't enabled on this server yet" with a "Continue as guest" link.
  - A 400, 401, 403 or 422 response shows an "invalid credentials" message.
  - Without Supabase, sign-up posts to `POST /api/auth/register` with `{ "full_name", "email", "password", "organization" }`. A missing endpoint shows "Registration isn't connected yet".
  - On success, only the server-issued token is stored: in `localStorage` with "Remember me", otherwise in `sessionStorage`. The API client then sends it as an `Authorization` header (`src/lib/session.ts`, `src/services/auth.ts`).
  - There are no hard-coded credentials and no simulated login.

## Architecture

```
DengueShield BD/
├── backend/
│   └── app/
│       ├── main.py              # FastAPI app, CORS, /api router, health & demo reset
│       ├── config.py            # Settings from environment / .env
│       ├── api/routes/          # Thin routers: core, detection, field, insights
│       ├── schemas/             # Pydantic request/response models
│       ├── services/            # Business logic
│       │   ├── store.py         # In-memory DemoStore (stand-in for a database)
│       │   ├── sensors.py       # SensorDataSource protocol + time-driven simulator
│       │   ├── vision.py        # VisionAnalyzer protocol + deterministic mock
│       │   ├── assistant.py     # AssistantProvider protocol + knowledge-base mock
│       │   ├── risk.py          # Transparent weighted placeholder risk score
│       │   └── …                # devices, monitoring, sites, alerts, analytics, reports…
│       ├── mock_data/           # Locations, devices, sites, species, sensors, knowledge base
│       └── utils/
└── frontend/
    └── src/
        ├── pages/               # One folder per route
        ├── components/          # ui/ (primitives), shared/, layout/, detection/
        ├── hooks/queries.ts     # TanStack Query hooks (live polling driven by Settings)
        ├── services/api.ts      # Typed API client
        ├── lib/                 # axios instance, formatting, status colours, PDF export
        ├── context/settings.tsx # Theme & preferences (localStorage)
        ├── content/             # Static prevention/education content
        └── types/
```

### Integration boundaries

Mock implementations sit behind small interfaces, so real systems can be added later without touching routes or UI:

| Interface | Current implementation | Intended replacement |
|---|---|---|
| `SensorDataSource` (`services/sensors.py`) | `SimulatedSensorSource`: deterministic, with diurnal, seasonal and multi-day weather cycles | MQTT/HTTP ingestion from ESP32 sensor nodes into a time-series DB |
| `VisionAnalyzer` (`services/vision.py`) | `MockVisionAnalyzer`: results derived from the image hash | YOLO-based larvae/species/container detector |
| `AssistantProvider` (`services/assistant.py`) | `MockKnowledgeBaseAssistant`: keyword retrieval plus live context | LLM + RAG over vetted WHO/DGHS guidance |
| `DemoStore` (`services/store.py`) | In-memory singleton holding real records (saved when `DATABASE_URL` is set) and demo records (`"demo": true`, never saved, rebuilt on restart or `POST /api/demo/reset`) | PostgreSQL / PostGIS |

### Placeholder risk score

The score is a weighted sum of 10 factors totalling 100 points: larvae presence 30, species 15, water stagnation 15, container type 10, water accumulation 5, temperature 8, humidity 5, rainfall 5, shade 4, detection history 3. It maps to low (<30), moderate (<55), high (<75) and critical (≥75). The weights are illustrative; they come from no study and must be validated before any real use. `GET /api/analytics/risk-model` returns the full factor table.

## Real and demo records

Every record the API returns carries `"demo": true` or `false`, and the web app labels it **Real** or **Demo**.

- **Real records** are what people enter in the app: citizen reports, registered sites, added devices, inspections and assignments, and the alerts and detections they create. They are saved to the database when `DATABASE_URL` is set.
- **Demo records** (with `DEMO_DATA=true`) fill every page until real data arrives: demo devices, sites, detection history, alerts and the six-month field-task history. They are rebuilt from the seed on every start and are **never saved**, so they cannot overwrite or delete real data.
- Demo records keep their own IDs (`DET-D…`, `ALT-D…`; new real sites skip the demo site numbers). If a real record already uses a demo ID, the demo record is left out.
- Anything about a demo record (an alert, a detection, an inspection) is demo too and is not saved.
- A real site's risk score counts only real detections. Real sites are never linked to demo devices.
- `GET /api/health` reports how many records of each kind are real and demo. The Overview page shows the same count.

Still simulated whatever the setting: sensor readings (also for real devices, until hardware is connected), image analysis, the AI assistant, the risk model and open-data figures until a CSV is imported.

## Getting started

### Prerequisites
- Python 3.12 or newer
- Node.js 20 or newer and npm

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env          # optional, defaults work out of the box
uvicorn app.main:app --reload --port 8000
```

The API runs at <http://localhost:8000>, with interactive docs at **<http://localhost:8000/docs>** (Swagger) and `/redoc`.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env          # optional, sets VITE_API_URL
npm run dev
```

Open <http://localhost:5173>.

### Useful commands

| Command | Where | Purpose |
|---|---|---|
| `uvicorn app.main:app --reload --port 8000` | backend | Run the API with auto-reload |
| `npm run dev` | frontend | Vite dev server on :5173 |
| `npm run typecheck` | frontend | TypeScript check (`tsc -b`) |
| `npm run build` | frontend | Type-check and build production bundle to `dist/` |
| `npm run preview` | frontend | Serve the production build |
| `curl -X POST localhost:8000/api/demo/reset` | anywhere | Rebuild the demo records (needs a sign-in token when `SUPABASE_URL` is set). Real records are not changed |

### Docker (optional)

```bash
docker compose up --build
```

The frontend is served at <http://localhost:5173> and the API at <http://localhost:8000>.

## Environment variables

**Backend** (`backend/.env`, see `backend/.env.example`)

| Variable | Default | Description |
|---|---|---|
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed origins |
| `MAX_UPLOAD_MB` | `8` | Maximum image upload size |
| `DEMO_SEED` | `2024` | Seed for deterministic demo data |
| `ALERT_SIMULATION_INTERVAL` | `75` | Seconds between simulated alerts (`0` disables) |
| `DEMO_DATA` | `true` | `true` shows demo records next to real ones (labelled Demo, never saved); `false` shows only real records |
| `DATABASE_URL` | – | PostgreSQL URL (Supabase → Connect → Session pooler). When set, all data is saved there and loaded on start. Run only **one** backend per database |
| `SUPABASE_URL` | – | When set, every API route needs a Supabase sign-in token, except the public ones: health, locations, submitting and tracking a citizen report, and viewing an uploaded image |
| `SUPABASE_SECRET_KEY` | – | Backend only. When set (with `SUPABASE_URL`), uploaded photos are kept in a private Storage bucket (`STORAGE_BUCKET`, default `uploads`) instead of memory |
| `VISION_PROVIDER` | `mock` | Image analyzer. Any value other than `mock` means no analyzer is available: `/detection/analyze` returns 503, and citizen reports are still saved with `ai_status: "unavailable"` |

**Frontend** (`frontend/.env`, see `frontend/.env.example`)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | Base URL of the API |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | – | Supabase Auth. When set, the dashboard needs sign-in; `/report-site` stays public. Use the publishable (anon) key only |

**Supabase dashboard settings** (when using Supabase Auth): under Authentication → URL Configuration, set the Site URL to the frontend's address and add `<frontend address>/**` to Redirect URLs, so confirmation and password-reset emails link back correctly.

## API reference

All endpoints are under `/api`. Responses that carry simulated data include `"simulated": true`. Full schemas are at `/docs`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check and active provider names |
| POST | `/api/demo/reset` | Rebuild the demo records; real records are kept |
| GET | `/api/dashboard/summary` | Overview statistics |
| GET / POST | `/api/devices` | List devices (`status`, `area`, `type`, `q`) / add a demo device |
| GET / PUT / DELETE | `/api/devices/{id}` | Device detail / edit / remove |
| GET | `/api/devices/meta/locations` | Monitoring locations and areas |
| GET | `/api/monitoring/sensors` | Sensor catalog with thresholds and explanations |
| GET | `/api/monitoring/live` | Current readings (`device_id`, `location_id`) |
| GET | `/api/monitoring/history` | Time series (`device_id`, `sensor`, `hours`) |
| GET | `/api/detection/history` | Detection history (type, area, device, species, date range, `limit`) |
| GET | `/api/detection/species` | Species reference (vector vs non-vector) |
| POST | `/api/uploads/image` | Upload an image (multipart `file`; JPG/PNG/WEBP, ≤ 8 MB) |
| GET | `/api/uploads/{id}` | Retrieve an uploaded image |
| POST | `/api/detection/analyze` | Simulated analysis: `{upload_id, analysis_type: larvae\|species\|container\|combined, location_id?}` |
| GET | `/api/detection/analyses/{id}` | Fetch a previous analysis |
| GET / POST | `/api/breeding-sites` | List sites (filters) / register a site |
| GET | `/api/breeding-sites/{id}` | Site detail with risk breakdown and history |
| GET | `/api/breeding-sites?source=` | Filter by `citizen_report`, `iot_detected`, `ai_detected` or `manual` (the `q` search also matches tracking IDs) |
| POST | `/api/breeding-sites/citizen-report` | Submit a citizen report (multipart, see below). Returns `201` |
| GET | `/api/breeding-sites/citizen-report/{tracking_id}` | Public status of a report (case-insensitive ID; `404` if unknown) |
| PATCH | `/api/breeding-sites/{id}/status` | `{action: inspected\|cleaned\|resolved\|follow_up\|review\|verify\|reject}`. `review`, `verify` and `reject` apply only to citizen reports |
| POST | `/api/breeding-sites/{id}/notes` | Add an inspection note |
| GET | `/api/breeding-sites/meta/categories` | Breeding-source categories |
| GET | `/api/field-ops/teams` | Field teams and the locations they cover |
| GET | `/api/field-ops/queue` | Open sites with team, officer and deadline (`team_id`, `area`, `due=overdue\|due_24h`) |
| POST | `/api/field-ops/sites/{id}/assign` | `{team_id, assignee?}` reassigns a site. The deadline is unchanged |
| POST | `/api/field-ops/sites/{id}/inspections` | Multipart: `outcome` (`source_removed\|larvae_treated\|no_breeding_found\|needs_follow_up`), `containers_checked`, `containers_positive`, optional `premises_checked`/`premises_positive`, `note`, `officer`, `photo`. Clearing outcomes need a photo or a note of 15+ characters (`422` otherwise) |
| GET | `/api/field-ops/performance` | Response metrics overall, per location, weekly, and pilot vs rest (`days`, `pilot`, `area`) |
| GET | `/api/field-ops/performance/export` | Same as CSV |
| GET | `/api/open-data/sources` | Rainfall and case datasets: simulated or imported |
| GET | `/api/open-data/series` | Daily values, weekly totals and lag analysis (`area`, `days`) |
| GET / POST / DELETE | `/api/open-data/template/{dataset}`, `/api/open-data/import/{dataset}` | CSV template; import a `date,area,value` CSV (all rows validated first, `422` lists bad rows); remove an import |
| GET | `/api/water-quality` | Water-quality index and breeding suitability (`device_id`, `hours`) |
| GET | `/api/analytics/overview` | Analytics datasets (`days`, `area`) |
| GET | `/api/analytics/risk-model` | Placeholder risk-model factors |
| POST | `/api/analytics/risk-score` | Compute a placeholder score from inputs |
| GET | `/api/alerts` | Alerts (`severity`, `type`, `read`, `q`, `limit`) |
| PATCH | `/api/alerts/{id}/read` | `{read: true\|false}` |
| POST | `/api/alerts/read-all` | Mark all alerts read |
| POST | `/api/assistant/chat` | `{message, history?, language?: "en"\|"bn"}` returns an answer in that language with sources and disclaimer |
| GET | `/api/assistant/suggestions?language=` | Suggested questions (`en` or `bn`) |
| GET | `/api/reports/types` | Available report types |
| GET | `/api/reports` | Generate a report (`type`, `start`, `end`, `area`, `device_id`) |
| GET | `/api/reports/export` | Same report as a CSV download |

### Citizen report submission

`POST /api/breeding-sites/citizen-report` takes `multipart/form-data`:

| Field | Required | Notes |
|---|---|---|
| `category` | yes | `flower_pot`, `tire`, `bucket`, `water_tank`, `construction_site`, `drain`, `plastic_container`, `coconut_shell`, `puddle`, `other` |
| `location_id` | one of the two | A monitoring location from `/api/devices/meta/locations` |
| `lat`, `lng`, `accuracy_m` | one of the two | Device GPS. Both coordinates are required and must be inside Bangladesh. The report links to the nearest location; an area description is then required |
| `area_description`, `landmark`, `description` | no | Free text. Length-limited |
| `reporter_name`, `reporter_phone` | no | Private. Stored separately and never returned by any endpoint (responses only show `contact_provided`). Phone must be a Bangladeshi mobile number |
| `image` | no | JPG/PNG/WEBP, ≤ `MAX_UPLOAD_MB`, validated by content |

How a report is handled:

- **Status.** The response includes the tracking ID, site ID, AI status and findings, preliminary risk, `{en, bn}` recommendations, verification status and tracking steps.
- **Treated as unconfirmed.** A report is never auto-confirmed. The site starts as `follow_up` with `verification_status: "pending"`, and AI findings are described as *suspected*.
- **Saved without AI.** If no photo is sent, or the analyzer is unavailable or fails, the report is still saved, and no AI result is invented.
- **Alert.** Each report raises a `citizen_report` alert with no personal data.
- **Error codes.**
  - Invalid images return `400`.
  - Missing or invalid fields return `422`.

## Scientific accuracy notes

- Only ***Aedes aegypti*** and ***Aedes albopictus*** transmit dengue. *Culex* and *Anopheles* are shown for identification only.
- **Water quality ≠ breeding suitability.** *Aedes* larvae thrive in clean, still water in artificial containers, so the platform scores the two separately.
- Health content is drawn from WHO, US CDC and DGHS Bangladesh public guidance. It is general information, not medical advice.

## Roadmap

1. **Real sensor ingestion:** ESP32 nodes publishing over MQTT, with a time-series store (TimescaleDB/InfluxDB).
2. **Computer vision:** train and validate a YOLO model on annotated Bangladeshi breeding-site and larvae imagery, then swap it in behind `VisionAnalyzer`.
3. **Validated risk model:** work with epidemiologists and DGHS to calibrate the score against case and entomological data.
4. **LLM + RAG assistant** grounded in vetted guidance, with Bangla language support.
5. **Persistence and auth:** PostgreSQL/PostGIS, role-based access for field officers, city corporations and health officials.
6. **Field mobile app** for inspections with offline sync, plus SMS/push alerts.
7. **Open data feeds:** CSV import of BMD rainfall and DGHS cases is in place; automate it if either agency publishes a stable feed.
8. **One-ward pilot** with a city corporation or upazila health office. See [docs/pilot-plan.md](docs/pilot-plan.md).

The priority is citizen reporting plus the field workflow (Field Operations and Response Performance). Sensors and computer vision are supporting layers, not the core.

## License

Demonstration project. No warranty. Not for clinical or operational public-health decision-making.
