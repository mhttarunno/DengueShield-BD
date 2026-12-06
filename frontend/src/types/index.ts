/* Types mirroring the FastAPI Pydantic schemas (backend/app/schemas). */

export type RiskLevel = "low" | "moderate" | "high" | "critical";
export type Severity = "info" | "low" | "moderate" | "high" | "critical";
export type ReadingStatus = "normal" | "warning" | "critical";
export type DeviceStatus = "online" | "offline" | "maintenance";
export type DeviceType = "water_sentinel" | "vision_node" | "hybrid_station";
export type CameraStatus = "active" | "inactive" | "not_installed" | "error";
export type SiteStatus = "active" | "under_inspection" | "cleaned" | "resolved" | "follow_up";
export type AnalysisType = "larvae" | "species" | "container" | "combined";

export interface RiskFactor { key: string; label: string; weight: number; points: number; explanation: string }
export interface RiskAssessment { score: number; level: RiskLevel; factors: RiskFactor[]; model: string; disclaimer: string }
export interface TimePoint { timestamp: string; value: number }

export interface ActivityItem {
  id: string; kind: string; title: string; description: string; timestamp: string;
  location_name: string | null; area: string | null; severity: Severity; ref_id: string | null;
}

export interface Location { id: string; name: string; area: string; zone: string; lat: number; lng: number }
export interface LocationsMeta { areas: string[]; locations: Location[] }

export interface SensorDefinition {
  key: string; label: string; short: string; unit: string; category: string; icon: string;
  normal: [number, number]; warning: [number, number]; description: string; importance: string; limitation: string;
}

export interface SensorReading {
  key: string; label: string; unit: string; value: number; status: ReadingStatus;
  sensor_status: "ok" | "stale" | "no_signal" | "calibration_due"; updated_at: string; trend: number[]; change: number;
}

export interface DeviceLiveReadings {
  device_id: string; device_name: string; device_type: DeviceType; status: DeviceStatus; location_id: string;
  location_name: string; area: string; last_seen: string; readings: SensorReading[]; warnings: number;
  /** Demo record: simulated, shown so the page has data, never saved. */
  demo?: boolean;
}
export interface LiveMonitoringResponse { generated_at: string; simulated: boolean; devices: DeviceLiveReadings[] }

export interface SensorHistory { key: string; label: string; unit: string; points: TimePoint[]; min: number; max: number; avg: number; normal: [number, number] }
export interface HistoryResponse { device_id: string; hours: number; simulated: boolean; series: SensorHistory[] }

export interface SiteContext {
  placement: string; covered: boolean; sun_exposure: string; drainage: string; stagnation_status: string;
  container_material: string; water_accumulation: string; last_rainfall: string | null;
}

export interface Device {
  id: string; name: string; type: DeviceType; type_label: string; location_id: string; location_name: string; area: string;
  lat: number; lng: number; status: DeviceStatus; battery: number; signal: number; last_seen: string; sensors: string[];
  camera_status: CameraStatus; firmware: string; installed_at: string; is_demo_added: boolean; site_context: SiteContext;
  linked_sites: string[]; demo?: boolean;
}
export interface ConnectivityPoint { timestamp: string; online: boolean; signal: number; battery: number }
export interface DeviceDetail extends Device { readings: SensorReading[]; connectivity: ConnectivityPoint[]; activity: ActivityItem[]; uptime_pct: number }
export interface DeviceListResponse { items: Device[]; total: number; online: number; offline: number; maintenance: number }
export interface DeviceInput { name: string; type: DeviceType; location_id: string; camera_status: CameraStatus; firmware: string }
export interface DeviceUpdateInput { name?: string; location_id?: string; status?: DeviceStatus; camera_status?: CameraStatus; firmware?: string }

export interface BoundingBox { x: number; y: number; w: number; h: number; label: string; confidence: number }
export interface LarvaeResult { detected: boolean; count: number; confidence: number; boxes: BoundingBox[]; stage_note: string }
export interface SpeciesInfo {
  key: string; name: string; common_name: string; scientific_name: string; dengue_vector: boolean; vector_role: string;
  characteristics: string[]; public_health: string; actions: string[]; habitat: string; color: string;
}
export interface SpeciesResult { top: SpeciesInfo; confidence: number; candidates: { key: string; name: string; confidence: number }[] }
export interface DetectedObject {
  category: string; label: string; confidence: number; standing_water: boolean; larvae_detected: boolean;
  suitability: "low" | "moderate" | "high"; recommended_action: string; box: BoundingBox;
}
export interface UploadResponse { upload_id: string; filename: string; content_type: string; size_bytes: number; uploaded_at: string; url: string }
export interface AnalysisResult {
  id: string; analysis_type: AnalysisType; created_at: string; simulated: boolean;
  engine: { provider: string; version: string; simulated: boolean; note: string };
  upload_id: string; filename: string; image_url: string; size_bytes: number; location_name: string | null;
  larvae: LarvaeResult | null; species: SpeciesResult | null; objects: DetectedObject[] | null;
  breeding_site_classification: string; risk: RiskAssessment; recommendations: string[]; summary: string; processing_ms: number;
}
export interface DetectionRecord {
  id: string; timestamp: string; source: "device_camera" | "user_upload" | "field_inspection" | "citizen_report";
  detection_type: "larvae" | "species" | "container"; device_id: string | null; site_id: string | null;
  location_id: string; location_name: string; area: string; larvae_detected: boolean; larva_count: number;
  species: string | null; species_name: string | null; container: string | null; confidence: number; risk_level: RiskLevel;
  demo?: boolean;
}

export interface SiteConditions {
  stagnation_days: number; water_depth_cm: number; air_temp_c: number; humidity_pct: number; rainfall_mm: number;
  ph: number; turbidity_ntu: number; covered: boolean; shaded: boolean; indoor: boolean;
}
export type SiteSource = "iot_detected" | "ai_detected" | "manual" | "citizen_report";
export type VerificationStatus = "pending" | "under_review" | "verified" | "rejected";
export type TrackingStage = "submitted" | "under_review" | "inspection" | "resolved";
export type AIStatus = "completed" | "unavailable" | "failed" | "not_requested";
export interface Coordinates { lat: number; lng: number; accuracy_m: number | null }

/** Public part of a citizen report. Reporter contact details are never sent by the API. */
export interface CitizenReportInfo {
  tracking_id: string; submitted_at: string; area_description: string | null; landmark: string | null; description: string | null;
  location_precision: "gps" | "area"; gps: Coordinates | null; ai_status: AIStatus; analysis_id: string | null;
  image_url: string | null; stage: TrackingStage; contact_provided: boolean;
}

export interface BreedingSite {
  id: string; name: string; location_id: string; location_name: string; area: string; lat: number; lng: number;
  device_id: string | null; category: string; category_label: string; larvae_detected: boolean; larva_count: number;
  species: string | null; species_name: string | null; status: SiteStatus; first_detected: string; last_inspected: string;
  conditions: SiteConditions; risk: RiskAssessment; follow_up: boolean; note_count: number;
  source: SiteSource; verification_status: VerificationStatus; citizen: CitizenReportInfo | null;
  /** Demo record: simulated, shown so the page has data, never saved. */
  demo?: boolean;
}

export interface CitizenReportInput {
  category: string; location_id?: string | null; lat?: number | null; lng?: number | null; accuracy_m?: number | null;
  area_description?: string; landmark?: string; description?: string; reporter_name?: string; reporter_phone?: string;
  image?: File | null;
}
export interface DetectedContainer { category: string; label: string; confidence: number; standing_water: boolean }
export interface AIAssessment {
  status: AIStatus; message: string; message_bn: string; simulated: boolean; provider: string | null; analysis_id: string | null;
  classification: string | null; larvae_detected: boolean | null; larva_count: number | null; larvae_confidence: number | null;
  species_key: string | null; species_name: string | null; species_confidence: number | null; dengue_vector: boolean | null;
  containers: DetectedContainer[];
}
export interface Recommendation { en: string; bn: string }
export interface TrackingStep { key: TrackingStage; reached: boolean; current: boolean; at: string | null }
export interface CitizenReportResponse {
  success: boolean; tracking_id: string; site_id: string; submitted_at: string;
  report: {
    category: string; category_label: string; category_label_bn: string; location_id: string; location_name: string; area: string;
    area_description: string | null; landmark: string | null; description: string | null; location_precision: "gps" | "area";
    coordinates: Coordinates | null; image_url: string | null;
  };
  ai_analysis: AIAssessment; preliminary_risk: RiskAssessment; risk_note: string; risk_note_bn: string;
  recommendations: Recommendation[]; verification_status: VerificationStatus; stage: TrackingStage; steps: TrackingStep[];
  alert_id: string; privacy_note: string;
}
export interface CitizenReportStatus {
  tracking_id: string; site_id: string; submitted_at: string; last_updated: string; category: string; category_label: string;
  category_label_bn: string; location_name: string; area: string; stage: TrackingStage; steps: TrackingStep[];
  verification_status: VerificationStatus; site_status: SiteStatus; ai_status: AIStatus; risk_level: RiskLevel; latest_update: string | null;
}
export interface InspectionRecord {
  outcome: InspectionOutcome; containers_checked: number; containers_positive: number;
  premises_checked: number | null; premises_positive: number | null; photo_url: string | null;
}
export interface InspectionEntry { timestamp: string; action: string; note: string | null; by: string; inspection?: InspectionRecord | null }
export interface BreedingSiteDetail extends BreedingSite { history: InspectionEntry[]; water_quality_summary: string }
export interface SiteListResponse { items: BreedingSite[]; total: number; by_status: Record<string, number>; by_risk: Record<RiskLevel, number> }
export interface SiteCreateInput {
  name: string; location_id: string; category: string; larvae_detected: boolean; larva_count: number; species: string | null;
  stagnation_days: number; water_depth_cm: number; covered: boolean; shaded: boolean; indoor: boolean; note?: string;
}
export type SiteAction = "inspected" | "cleaned" | "resolved" | "follow_up" | "review" | "verify" | "reject";

export interface Alert {
  id: string; type: string; title: string; description: string; location_id: string; location_name: string; area: string;
  device_id: string | null; site_id: string | null; severity: Severity; recommended_action: string; created_at: string; read: boolean;
  demo?: boolean;
}
export interface AlertListResponse { items: Alert[]; total: number; unread: number; by_severity: Record<string, number> }

export interface StatCard { key: string; label: string; value: number; previous: number | null; unit: string | null; explanation: string }
export interface EnvironmentMetric { key: string; label: string; value: number; unit: string; status: ReadingStatus; explanation: string }
export interface DashboardSummary {
  generated_at: string; simulated: boolean; stats: StatCard[]; environment: EnvironmentMetric[];
  risk_distribution: Record<RiskLevel, number>; activities: ActivityItem[];
  detections_trend: { date: string; larvae: number; checks: number }[];
}

export interface AnalyticsOverview {
  days: number; area: string | null; simulated: boolean;
  larvae_trend: { date: string; detections: number; larvae: number; inspections: number }[];
  species_distribution: { key: string; name: string; count: number; dengue_vector: boolean }[];
  source_distribution: { name: string; count: number }[];
  environment_trend: { date: string; air_temp: number | null; humidity: number | null; ph: number | null; turbidity: number | null; rainfall: number | null }[];
  risk_distribution: { level: RiskLevel; count: number }[];
  device_activity: { device_id: string; name: string; uptime: number; detections: number; status: DeviceStatus }[];
  location_detections: { location: string; area: string; count: number }[];
  monthly: { month: string; inspections: number; larvae: number; aedes: number }[];
  area_comparison: { area: string; air_temp: number | null; humidity: number | null; ph: number | null; stagnation: number | null; detections: number }[];
  totals: Record<string, number>;
}
export interface RiskFactorDefinition { key: string; label: string; weight: number; description: string }
export interface RiskScoreInput {
  larvae_present: boolean; species: string | null; stagnation_days: number; container: string; water_depth_cm: number;
  air_temp_c: number; humidity_pct: number; rainfall_mm: number; shaded: boolean; covered: boolean; nearby_detections: number;
}

export interface WaterParameter {
  key: string; label: string; unit: string; value: number | null; status: string; description: string;
  importance: string; limitation: string; future: boolean;
}
export interface WaterQualityDevice {
  device_id: string; device_name: string; demo?: boolean; location_name: string; area: string; status: DeviceStatus; clarity: string;
  parameters: WaterParameter[]; summary: string; quality_index: number; quality_label: string;
  breeding_suitability: RiskAssessment; suitability_note: string;
}
export interface WaterQualityResponse {
  simulated: boolean; generated_at: string; devices: WaterQualityDevice[]; history: SensorHistory[];
  history_device_id: string | null; disclaimer: string;
}

export interface ChatSource { title: string; url: string }
export interface ChatResponse {
  reply: string; sources: ChatSource[]; suggestions: string[]; context_used: string[]; medical: boolean;
  disclaimer: string | null; provider: string; timestamp: string; language?: "en" | "bn";
}
export interface ChatMessage {
  id: string; role: "user" | "assistant"; content: string; timestamp: string;
  sources?: ChatSource[]; disclaimer?: string | null; context_used?: string[]; error?: boolean;
}

export interface ReportResponse {
  type: string; title: string; description: string; generated_at: string; simulated: boolean;
  filters: Record<string, string | null>; columns: { key: string; label: string }[];
  rows: Record<string, string | number | null>[]; summary: { label: string; value: string | number }[];
}
export interface ReportType { key: string; title: string; description: string }
export interface ReportFilters { type: string; start?: string; end?: string; area?: string; device_id?: string }

export interface HealthResponse {
  status: string; app: string; version: string; environment: string; time: string; simulated: boolean;
  providers: Record<string, string>;
  /** Real (saved) and demo (simulated, never saved) record counts. */
  records?: Record<string, { real: number; demo: number }>;
}

/* ---------------- Field operations ---------------- */
export type InspectionOutcome = "source_removed" | "larvae_treated" | "no_breeding_found" | "needs_follow_up";
export interface Team { id: string; name: string; area: string; officers: string[]; locations: { id: string; name: string }[] }
export interface Assignment { team_id: string; team_name: string; assignee: string | null; assigned_at: string; due_at: string; sla_hours: number; auto: boolean }
export interface QueueItem {
  site_id: string; name: string; location_id: string; location_name: string; area: string; category: string; category_label: string;
  status: SiteStatus; source: string; verification_status: string; risk: RiskAssessment; larvae_detected: boolean; reported_at: string;
  tracking_id: string | null; assignment: Assignment; hours_left: number; overdue: boolean; demo?: boolean;
}
export interface QueueResponse {
  items: QueueItem[]; total: number; counts: { open: number; overdue: number; due_24h: number; citizen: number };
  by_team: { team_id: string; team_name: string; open: number; overdue: number }[];
  sla_policy: { risk_level: RiskLevel; hours: number }[]; follow_up_hours: number; citizen_max_hours: number;
}
export interface InspectionInput {
  outcome: InspectionOutcome; containers_checked: number; containers_positive: number;
  premises_checked?: number | null; premises_positive?: number | null; note?: string; officer?: string; photo?: File | null;
}
export interface PerformanceMetrics {
  reports: number; citizen_reports: number; responded: number; cleared: number; open: number; overdue: number;
  median_response_hours: number | null; median_clear_hours: number | null; within_sla_pct: number | null; photo_proof_pct: number | null;
  containers_checked: number; container_index: number | null; house_index: number | null; breteau_index: number | null;
}
export interface LocationPerformance {
  location_id: string; location_name: string; area: string; zone: string; team_id: string; team_name: string; is_pilot: boolean; metrics: PerformanceMetrics;
}
export interface WeeklyPerformance {
  week_start: string; reports: number; all_median_response_hours: number | null; all_within_sla_pct: number | null;
  pilot_median_response_hours: number | null; pilot_within_sla_pct: number | null;
}
export interface PerformanceResponse {
  generated_at: string; period_days: number; simulated: boolean; real_tasks?: number; demo_tasks?: number; overall: PerformanceMetrics;
  pilot: { location_id: string; location_name: string; area: string; team_name: string; metrics: PerformanceMetrics; rest: PerformanceMetrics } | null;
  by_location: LocationPerformance[]; weekly: WeeklyPerformance[]; sla_policy: { risk_level: RiskLevel; hours: number }[]; notes: string[];
}

/* ---------------- Open data ---------------- */
export type OpenDataset = "rainfall" | "cases";
export interface ImportInfo { filename: string; imported_at: string; rows: number; areas: string[]; from: string; to: string }
export interface OpenDataSource {
  key: OpenDataset; label: string; unit: string; publisher: string; url: string; how: string;
  status: "simulated" | "imported"; rows: number; areas: string[]; last_import: ImportInfo | null;
}
export interface OpenDataSeries {
  area: string; days: number;
  daily: { date: string; rainfall_mm: number | null; cases: number | null; rainfall_imported: boolean; cases_imported: boolean }[];
  weekly: { week_end: string; rainfall_mm: number | null; cases: number | null }[];
  lag_analysis: { lag_weeks: number; correlation: number | null; weeks_used: number }[];
  best_lag: { lag_weeks: number; correlation: number | null; weeks_used: number } | null;
  summary: { rainfall_last_14d_mm: number | null; cases_last_7d: number | null; cases_prev_7d: number | null; cases_change_pct: number | null };
  data_status: "simulated" | "mixed" | "imported"; notes: string[]; areas: string[];
}
