import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { AuthRedirectHandler, CitizenShell, RequireAuth } from "@/components/layout/AuthGate";

const Overview = lazy(() => import("@/pages/overview/OverviewPage"));
const Monitoring = lazy(() => import("@/pages/monitoring/MonitoringPage"));
const WaterQuality = lazy(() => import("@/pages/water/WaterQualityPage"));
const Detection = lazy(() => import("@/pages/detection/DetectionPage"));
const Analyzer = lazy(() => import("@/pages/analyzer/AnalyzerPage"));
const BreedingSites = lazy(() => import("@/pages/sites/BreedingSitesPage"));
const MapPage = lazy(() => import("@/pages/map/MapPage"));
const Analytics = lazy(() => import("@/pages/analytics/AnalyticsPage"));
const Alerts = lazy(() => import("@/pages/alerts/AlertsPage"));
const Assistant = lazy(() => import("@/pages/assistant/AssistantPage"));
const CitizenReport = lazy(() => import("@/pages/report-site/CitizenReportPage"));
const Prevention = lazy(() => import("@/pages/prevention/PreventionPage"));
const Reports = lazy(() => import("@/pages/reports/ReportsPage"));
const Devices = lazy(() => import("@/pages/devices/DevicesPage"));
const DeviceDetail = lazy(() => import("@/pages/devices/DeviceDetailPage"));
const FieldOps = lazy(() => import("@/pages/field-ops/FieldOpsPage"));
const Performance = lazy(() => import("@/pages/performance/PerformancePage"));
const OpenData = lazy(() => import("@/pages/open-data/OpenDataPage"));
const SettingsPage = lazy(() => import("@/pages/settings/SettingsPage"));
const NotFound = lazy(() => import("@/pages/NotFoundPage"));
const Login = lazy(() => import("@/pages/auth/LoginPage"));
const Signup = lazy(() => import("@/pages/auth/SignupPage"));
const ResetPassword = lazy(() => import("@/pages/auth/ResetPasswordPage"));

export default function App() {
  return (
    <>
    <AuthRedirectHandler />
    <Routes>
      {/* Stand-alone pages outside the dashboard shell */}
      <Route path="login" element={<Suspense fallback={null}><Login /></Suspense>} />
      <Route path="signup" element={<Suspense fallback={null}><Signup /></Suspense>} />
      <Route path="reset-password" element={<Suspense fallback={null}><ResetPassword /></Suspense>} />
      {/* Citizen reporting is public; it shows in the dashboard shell when signed in. */}
      <Route element={<CitizenShell />}>
        <Route path="report-site" element={<CitizenReport />} />
      </Route>
      {/* Everything else needs a signed-in user when Supabase Auth is configured. */}
      <Route element={<RequireAuth />}>
        <Route index element={<Overview />} />
        <Route path="monitoring" element={<Monitoring />} />
        <Route path="water-quality" element={<WaterQuality />} />
        <Route path="detection" element={<Detection />} />
        <Route path="analyzer" element={<Analyzer />} />
        <Route path="field-ops" element={<FieldOps />} />
        <Route path="performance" element={<Performance />} />
        <Route path="open-data" element={<OpenData />} />
        <Route path="breeding-sites" element={<BreedingSites />} />
        <Route path="map" element={<MapPage />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="alerts" element={<Alerts />} />
        <Route path="assistant" element={<Assistant />} />
        <Route path="prevention" element={<Prevention />} />
        <Route path="reports" element={<Reports />} />
        <Route path="devices" element={<Devices />} />
        <Route path="devices/:id" element={<DeviceDetail />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </>
  );
}
