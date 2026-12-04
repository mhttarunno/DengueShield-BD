# DengueShield BD

**AI-powered IoT mosquito breeding surveillance and dengue prevention platform for Bangladesh — demonstration build.**

DengueShield BD shows how IoT sensors, computer vision and a public-health knowledge assistant could work together to find and remove *Aedes* mosquito breeding sites before dengue spreads. It includes a full operations dashboard (React) and a modular mock API (FastAPI).

> ⚠️ **Everything in this build is simulated.** No machine-learning model is run, no real IoT device is connected, and no real public-health data is used. Sensor readings, detections, alerts and image-analysis results are generated deterministically for demonstration. The risk score is a transparent **placeholder** and is **not** an epidemiologically validated dengue risk model. The AI assistant gives general educational information only and is **not** a medical service. In an emergency in Bangladesh call **999**. The national health helpline is **16263**.

---

## Features

| Area | What it does (simulated) |
|---|---|
| **Overview Dashboard** | Network-wide stats with trends, live environment strip, risk distribution, recent activity, quick actions |
| **Live IoT Monitoring** | Per-device readings (water pH, temperature, turbidity, depth, stagnation, air temperature, humidity, rainfall, light, UV, soil moisture…) with sparklines, thresholds, history charts and pause/resume |
| **Water Quality** | Water-quality index shown **separately** from breeding suitability. Clear water can still host *Aedes* larvae |
| **AI Detection** | Larvae, species and container detection history; species reference that labels only *Aedes aegypti* and *Aedes albopictus* as dengue vectors |
| **Image Analysis** | Drag-and-drop upload with type, magic-byte and size validation; larvae, species, container or combined analysis; annotated bounding boxes; PDF report |
| **Breeding Sites** | Filterable site registry, risk-factor explanation, inspected/cleaned/resolved/follow-up actions, inspection notes, register a new site |
| **Geographic Surveillance** | Leaflet/OpenStreetMap map with device and site markers, risk zones, filters and a regional summary |
| **Environmental Analytics** | About ten charts (trends, species, sources, risk, locations, monthly seasonality, device activity) plus an interactive risk-score calculator |
| **Alerts** | Severity and type filters, read/unread, mark all read, live simulated alerts with toast notifications |
| **AI Health Assistant** | Chat about dengue, prevention and symptoms. It understands site IDs (`BS-1008`), device IDs (`DSB-DHK-005`), live readings and alerts. Shows sources and emergency warning signs |
| **Prevention & Awareness** | Education, daily and weekly household checklists (saved locally), inspection guide, FAQ |
| **Reports** | Six report types with date, area and device filters; CSV (server) and PDF (client) export |
| **Device Management** | Add, edit and remove demo devices; detail page with connectivity, battery and activity |
| **Settings** | Theme (light/dark/system), live refresh interval, notification preferences, API connection test, integration roadmap |

The interface also has a collapsible sidebar, a mobile drawer, a global search (Ctrl + K), dark mode, loading/error/empty states and DEMO labels throughout.

## Tech stack

**Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Radix UI primitives (shadcn-style components), Motion, Lucide icons, Recharts, React Router, TanStack Query, React Hook Form + Zod, Leaflet / React-Leaflet, jsPDF, Sonner.

**Backend**: Python 3.12+, FastAPI, Pydantic v2, pydantic-settings, Uvicorn. Data lives in memory; there is no database.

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
| `DemoStore` (`services/store.py`) | In-memory singleton, reset on restart or `POST /api/demo/reset` | PostgreSQL / PostGIS |

### Placeholder risk score

The score is a weighted sum of 10 factors totalling 100 points: larvae presence 30, species 15, water stagnation 15, container type 10, water accumulation 5, temperature 8, humidity 5, rainfall 5, shade 4, detection history 3. It maps to low (<30), moderate (<55), high (<75) and critical (≥75). The weights are illustrative; they come from no study and must be validated before any real use. `GET /api/analytics/risk-model` returns the full factor table.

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
| `curl -X POST localhost:8000/api/demo/reset` | anywhere | Restore the initial demo data |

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

**Frontend** (`frontend/.env`, see `frontend/.env.example`)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | Base URL of the API |

## API reference

All endpoints are under `/api`. Responses that carry simulated data include `"simulated": true`. Full schemas are at `/docs`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check and active provider names |
| POST | `/api/demo/reset` | Reset in-memory demo data |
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
| PATCH | `/api/breeding-sites/{id}/status` | `{action: inspected\|cleaned\|resolved\|follow_up}` |
| POST | `/api/breeding-sites/{id}/notes` | Add an inspection note |
| GET | `/api/breeding-sites/meta/categories` | Breeding-source categories |
| GET | `/api/water-quality` | Water-quality index and breeding suitability (`device_id`, `hours`) |
| GET | `/api/analytics/overview` | Analytics datasets (`days`, `area`) |
| GET | `/api/analytics/risk-model` | Placeholder risk-model factors |
| POST | `/api/analytics/risk-score` | Compute a placeholder score from inputs |
| GET | `/api/alerts` | Alerts (`severity`, `type`, `read`, `q`, `limit`) |
| PATCH | `/api/alerts/{id}/read` | `{read: true\|false}` |
| POST | `/api/alerts/read-all` | Mark all alerts read |
| POST | `/api/assistant/chat` | `{message, history?}` returns an answer with sources and disclaimer |
| GET | `/api/assistant/suggestions` | Suggested questions |
| GET | `/api/reports/types` | Available report types |
| GET | `/api/reports` | Generate a report (`type`, `start`, `end`, `area`, `device_id`) |
| GET | `/api/reports/export` | Same report as a CSV download |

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
7. **Open data integration:** BMD weather and DGHS dengue case dashboards.

## License

Demonstration project. No warranty. Not for clinical or operational public-health decision-making.
