/* API service functions — one place for every backend call. */
import { http } from "@/lib/api";
import type {
  Alert, AlertListResponse, AnalysisResult, AnalysisType, AnalyticsOverview, BreedingSiteDetail, ChatResponse, CitizenReportInput,
  CitizenReportResponse, CitizenReportStatus,
  DashboardSummary, Device, DeviceDetail, DeviceInput, DeviceListResponse, DeviceUpdateInput, DetectionRecord,
  HealthResponse, HistoryResponse, ImportInfo, InspectionInput, OpenDataSeries, OpenDataSource, OpenDataset, PerformanceResponse, QueueResponse, Team, LiveMonitoringResponse, LocationsMeta, ReportFilters, ReportResponse, ReportType,
  RiskAssessment, RiskFactorDefinition, RiskScoreInput, SensorDefinition, SiteAction, SiteCreateInput, SiteListResponse, SpeciesInfo,
  UploadResponse, WaterQualityResponse,
} from "@/types";

type Params = Record<string, string | number | boolean | undefined | null>;
const clean = (p: Params = {}) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== null && v !== "" && v !== "all"));
const get = <T>(url: string, params?: Params) => http.get<T>(url, { params: clean(params) }).then((r) => r.data);

export const api = {
  health: () => get<HealthResponse>("/health"),
  dashboard: () => get<DashboardSummary>("/dashboard/summary"),

  devices: (p?: Params) => get<DeviceListResponse>("/devices", p),
  device: (id: string) => get<DeviceDetail>(`/devices/${id}`),
  locations: () => get<LocationsMeta>("/devices/meta/locations"),
  createDevice: (body: DeviceInput) => http.post<Device>("/devices", body).then((r) => r.data),
  updateDevice: (id: string, body: DeviceUpdateInput) => http.put<Device>(`/devices/${id}`, body).then((r) => r.data),
  deleteDevice: (id: string) => http.delete(`/devices/${id}`).then((r) => r.data),

  sensors: () => get<SensorDefinition[]>("/monitoring/sensors"),
  live: (p?: Params) => get<LiveMonitoringResponse>("/monitoring/live", p),
  history: (p: Params) => get<HistoryResponse>("/monitoring/history", p),

  detections: (p?: Params) => get<{ items: DetectionRecord[]; total: number }>("/detection/history", p),
  species: () => get<SpeciesInfo[]>("/detection/species"),
  uploadImage: (file: File, onProgress?: (pct: number) => void) => {
    const form = new FormData();
    form.append("file", file);
    return http
      .post<UploadResponse>("/uploads/image", form, {
        onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 50),
      })
      .then((r) => r.data);
  },
  analyze: (body: { upload_id: string; analysis_type: AnalysisType; location_id?: string | null }) =>
    http.post<AnalysisResult>("/detection/analyze", body).then((r) => r.data),

  sites: (p?: Params) => get<SiteListResponse>("/breeding-sites", p),
  site: (id: string) => get<BreedingSiteDetail>(`/breeding-sites/${id}`),
  createSite: (body: SiteCreateInput) => http.post<BreedingSiteDetail>("/breeding-sites", body).then((r) => r.data),
  siteCategories: () => get<{ key: string; label: string }[]>("/breeding-sites/meta/categories"),
  siteAction: (id: string, action: SiteAction, note?: string) =>
    http.patch<BreedingSiteDetail>(`/breeding-sites/${id}/status`, { action, note }).then((r) => r.data),
  submitCitizenReport: (input: CitizenReportInput, onProgress?: (pct: number) => void) => {
    const form = new FormData();
    const { image, ...fields } = input;
    for (const [k, v] of Object.entries(fields)) {
      if (v !== undefined && v !== null && v !== "") form.append(k, String(v));
    }
    if (image) form.append("image", image);
    return http
      .post<CitizenReportResponse>("/breeding-sites/citizen-report", form, {
        onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 50),
      })
      .then((r) => r.data);
  },
  trackCitizenReport: (trackingId: string) =>
    get<CitizenReportStatus>(`/breeding-sites/citizen-report/${encodeURIComponent(trackingId.trim())}`),
  siteNote: (id: string, note: string) => http.post<BreedingSiteDetail>(`/breeding-sites/${id}/notes`, { note }).then((r) => r.data),

  waterQuality: (p?: Params) => get<WaterQualityResponse>("/water-quality", p),

  analytics: (p?: Params) => get<AnalyticsOverview>("/analytics/overview", p),
  riskModel: () => get<RiskFactorDefinition[]>("/analytics/risk-model"),
  riskScore: (body: RiskScoreInput) => http.post<RiskAssessment>("/analytics/risk-score", body).then((r) => r.data),

  alerts: (p?: Params) => get<AlertListResponse>("/alerts", p),
  markAlert: (id: string, read: boolean) => http.patch<Alert>(`/alerts/${id}/read`, { read }).then((r) => r.data),
  markAllAlerts: () => http.post<{ updated: number }>("/alerts/read-all").then((r) => r.data),

  chat: (message: string, history: { role: string; content: string }[], language: "en" | "bn" = "en") =>
    http.post<ChatResponse>("/assistant/chat", { message, history, language }).then((r) => r.data),
  suggestions: (language: "en" | "bn" = "en") => get<string[]>("/assistant/suggestions", { language }),

  teams: () => get<Team[]>("/field-ops/teams"),
  fieldQueue: (p?: Params) => get<QueueResponse>("/field-ops/queue", p),
  assignSite: (id: string, team_id: string, assignee?: string) =>
    http.post<BreedingSiteDetail>(`/field-ops/sites/${id}/assign`, { team_id, assignee: assignee || null }).then((r) => r.data),
  recordInspection: (id: string, input: InspectionInput) => {
    const form = new FormData();
    const { photo, ...fields } = input;
    for (const [k, v] of Object.entries(fields)) {
      if (v !== undefined && v !== null && v !== "") form.append(k, String(v));
    }
    if (photo) form.append("photo", photo);
    return http.post<BreedingSiteDetail>(`/field-ops/sites/${id}/inspections`, form).then((r) => r.data);
  },
  performance: (p?: Params) => get<PerformanceResponse>("/field-ops/performance", p),
  exportPerformance: (p?: Params) =>
    http.get<Blob>("/field-ops/performance/export", { params: clean(p), responseType: "blob" }).then((r) => r.data),

  openDataSources: () => get<OpenDataSource[]>("/open-data/sources"),
  openDataSeries: (p?: Params) => get<OpenDataSeries>("/open-data/series", p),
  openDataTemplate: (dataset: OpenDataset) =>
    http.get<Blob>(`/open-data/template/${dataset}`, { responseType: "blob" }).then((r) => r.data),
  importOpenData: (dataset: OpenDataset, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return http.post<ImportInfo>(`/open-data/import/${dataset}`, form).then((r) => r.data);
  },
  clearOpenData: (dataset: OpenDataset) => http.delete<{ removed_rows: number }>(`/open-data/import/${dataset}`).then((r) => r.data),

  reportTypes: () => get<ReportType[]>("/reports/types"),
  report: (f: ReportFilters) => get<ReportResponse>("/reports", { ...f }),
  exportCsv: (f: ReportFilters) =>
    http.get<Blob>("/reports/export", { params: clean({ ...f }), responseType: "blob" }).then((r) => r.data),
};
