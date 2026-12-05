/* React Query hooks wrapping the API service layer. */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useSettings } from "@/context/settings";
import { errorMessage } from "@/lib/api";
import { translateNow } from "@/lib/i18n";
import { useTranslation } from "@/lib/i18n";
import { api } from "@/services/api";
import type { CitizenReportInput, DeviceInput, InspectionInput, OpenDataset, DeviceUpdateInput, ReportFilters, RiskScoreInput, SiteAction, SiteCreateInput } from "@/types";

type P = Record<string, string | number | boolean | undefined | null>;

/** Refetch interval (ms) for "live" data, driven by Settings. */
export function useLiveInterval(multiplier = 1) {
  const { settings } = useSettings();
  return settings.liveUpdates ? settings.refreshSeconds * 1000 * multiplier : false;
}

export const useHealth = () => useQuery({ queryKey: ["health"], queryFn: api.health, refetchInterval: 15000, retry: 0 });

export function useDashboard() {
  const interval = useLiveInterval(3);
  return useQuery({ queryKey: ["dashboard"], queryFn: api.dashboard, refetchInterval: interval });
}

export function useDevices(params?: P) {
  const interval = useLiveInterval(4);
  return useQuery({ queryKey: ["devices", params], queryFn: () => api.devices(params), refetchInterval: interval, placeholderData: keepPreviousData });
}

export function useDevice(id?: string) {
  const interval = useLiveInterval(2);
  return useQuery({ queryKey: ["device", id], queryFn: () => api.device(id!), enabled: !!id, refetchInterval: interval, retry: 1 });
}

export const useLocations = () => useQuery({ queryKey: ["locations"], queryFn: api.locations, staleTime: Infinity });
export const useSensors = () => useQuery({ queryKey: ["sensors"], queryFn: api.sensors, staleTime: Infinity });
export const useSpecies = () => useQuery({ queryKey: ["species"], queryFn: api.species, staleTime: Infinity });
export const useSiteCategories = () => useQuery({ queryKey: ["site-categories"], queryFn: api.siteCategories, staleTime: Infinity });

export function useLive(params?: P) {
  const interval = useLiveInterval();
  return useQuery({ queryKey: ["live", params], queryFn: () => api.live(params), refetchInterval: interval, placeholderData: keepPreviousData });
}

export function useHistory(params: P, enabled = true) {
  const interval = useLiveInterval(6);
  return useQuery({ queryKey: ["history", params], queryFn: () => api.history(params), enabled, refetchInterval: interval, placeholderData: keepPreviousData });
}

export const useDetections = (params?: P) =>
  useQuery({ queryKey: ["detections", params], queryFn: () => api.detections(params), placeholderData: keepPreviousData });

export const useSites = (params?: P) =>
  useQuery({ queryKey: ["sites", params], queryFn: () => api.sites(params), placeholderData: keepPreviousData });

export const useSite = (id?: string | null) => useQuery({ queryKey: ["site", id], queryFn: () => api.site(id!), enabled: !!id });

export function useWaterQuality(params?: P) {
  const interval = useLiveInterval(2);
  return useQuery({ queryKey: ["water", params], queryFn: () => api.waterQuality(params), refetchInterval: interval, placeholderData: keepPreviousData });
}

export const useAnalytics = (params?: P) =>
  useQuery({ queryKey: ["analytics", params], queryFn: () => api.analytics(params), placeholderData: keepPreviousData });

export const useRiskModel = () => useQuery({ queryKey: ["risk-model"], queryFn: api.riskModel, staleTime: Infinity });

export const useRiskScore = (input: RiskScoreInput) =>
  useQuery({ queryKey: ["risk-score", input], queryFn: () => api.riskScore(input), placeholderData: keepPreviousData });

export function useAlerts(params?: P) {
  const interval = useLiveInterval(3);
  return useQuery({ queryKey: ["alerts", params], queryFn: () => api.alerts(params), refetchInterval: interval, placeholderData: keepPreviousData });
}

export function useSuggestions() {
  const { lang } = useTranslation();
  return useQuery({ queryKey: ["suggestions", lang], queryFn: () => api.suggestions(lang), staleTime: Infinity });
}

/** Look up a citizen report by tracking ID (only runs when an ID is given). */
export const useTrackReport = (trackingId: string | null) =>
  useQuery({ queryKey: ["citizen-report", trackingId], queryFn: () => api.trackCitizenReport(trackingId!), enabled: !!trackingId, retry: false });
export const useReportTypes = () => useQuery({ queryKey: ["report-types"], queryFn: api.reportTypes, staleTime: Infinity });
export const useReport = (f: ReportFilters) =>
  useQuery({ queryKey: ["report", f], queryFn: () => api.report(f), placeholderData: keepPreviousData });

/* ---------------- Mutations ---------------- */

export function useAlertMutations() {
  const qc = useQueryClient();
  const { t } = useTranslation();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["alerts"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  };
  const mark = useMutation({
    mutationFn: ({ id, read }: { id: string; read: boolean }) => api.markAlert(id, read),
    onSuccess: refresh,
    onError: (e) => toast.error(errorMessage(e)),
  });
  const markAll = useMutation({
    mutationFn: api.markAllAlerts,
    onSuccess: (r) => {
      toast.success(t("notify.alertsMarked", { count: r.updated }));
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return { mark, markAll };
}

export function useSiteMutations() {
  const qc = useQueryClient();
  const { t } = useTranslation();
  const refresh = (id: string) => {
    qc.invalidateQueries({ queryKey: ["sites"] });
    qc.invalidateQueries({ queryKey: ["site", id] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
    qc.invalidateQueries({ queryKey: ["citizen-report"] });
  };
  const action = useMutation({
    mutationFn: ({ id, action, note }: { id: string; action: SiteAction; note?: string }) => api.siteAction(id, action, note),
    onSuccess: (s, v) => {
      toast.success(t("notify.markedAs", { id: s.id, action: t(`sites.actionNames.${v.action}`) }));
      refresh(s.id);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const note = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => api.siteNote(id, note),
    onSuccess: (s) => {
      toast.success(t("notify.noteAdded"));
      refresh(s.id);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const create = useMutation({
    mutationFn: (body: SiteCreateInput) => api.createSite(body),
    onSuccess: (s) => {
      toast.success(t("notify.siteRegistered", { id: s.id }));
      refresh(s.id);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return { action, note, create };
}

export function useDeviceMutations() {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["devices"] });
    qc.invalidateQueries({ queryKey: ["device"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
    qc.invalidateQueries({ queryKey: ["live"] });
  };
  const create = useMutation({
    mutationFn: (body: DeviceInput) => api.createDevice(body),
    onSuccess: (d) => {
      toast.success(translateNow("ui.deviceAdded", { id: d.id }));
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: DeviceUpdateInput }) => api.updateDevice(id, body),
    onSuccess: (d) => {
      toast.success(translateNow("ui.deviceUpdated", { id: d.id }));
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteDevice(id),
    onSuccess: (_, id) => {
      toast.success(translateNow("ui.deviceRemoved", { id }));
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return { create, update, remove };
}

/**
 * Submit a citizen breeding-site report. On success the new site, its alert and the dashboard
 * figures are refreshed everywhere: breeding sites + map (["sites"]), alerts + bell (["alerts"]),
 * overview + activity feed (["dashboard"]), detection history and analytics.
 */
export function useCitizenReport() {
  const qc = useQueryClient();
  const { t } = useTranslation();
  return useMutation({
    mutationFn: ({ input, onProgress }: { input: CitizenReportInput; onProgress?: (pct: number) => void }) =>
      api.submitCitizenReport(input, onProgress),
    onSuccess: (r) => {
      toast.success(t("notify.reportSubmitted", { id: r.tracking_id }));
      for (const key of ["sites", "alerts", "dashboard", "detections", "analytics", "citizen-report"]) {
        qc.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}

/* ---------------- Field operations & open data ---------------- */

export const useTeams = () => useQuery({ queryKey: ["teams"], queryFn: api.teams, staleTime: Infinity });

export function useFieldQueue(params?: P) {
  const interval = useLiveInterval(4);
  return useQuery({ queryKey: ["field-queue", params], queryFn: () => api.fieldQueue(params), refetchInterval: interval, placeholderData: keepPreviousData });
}

export const usePerformance = (params?: P) =>
  useQuery({ queryKey: ["performance", params], queryFn: () => api.performance(params), placeholderData: keepPreviousData });

/** Assign sites and record inspections; refreshes the queue, sites, map, alerts, citizen tracking and metrics. */
export function useFieldOpsMutations() {
  const qc = useQueryClient();
  const { t } = useTranslation();
  const refresh = (id: string) => {
    for (const key of ["field-queue", "sites", "dashboard", "citizen-report", "performance", "alerts"]) qc.invalidateQueries({ queryKey: [key] });
    qc.invalidateQueries({ queryKey: ["site", id] });
  };
  const assign = useMutation({
    mutationFn: ({ id, teamId, assignee }: { id: string; teamId: string; assignee?: string }) => api.assignSite(id, teamId, assignee),
    onSuccess: (s) => {
      toast.success(t("ops.assigned", { id: s.id }));
      refresh(s.id);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const inspect = useMutation({
    mutationFn: ({ id, input }: { id: string; input: InspectionInput }) => api.recordInspection(id, input),
    onSuccess: (s) => {
      toast.success(t("ops.inspectionSaved", { id: s.id }));
      refresh(s.id);
    },
  });
  return { assign, inspect };
}

export const useOpenDataSources = () => useQuery({ queryKey: ["open-data-sources"], queryFn: api.openDataSources });
export const useOpenDataSeries = (params?: P) =>
  useQuery({ queryKey: ["open-data-series", params], queryFn: () => api.openDataSeries(params), placeholderData: keepPreviousData });

export function useOpenDataMutations() {
  const qc = useQueryClient();
  const { t } = useTranslation();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["open-data-sources"] });
    qc.invalidateQueries({ queryKey: ["open-data-series"] });
  };
  const importFile = useMutation({
    mutationFn: ({ dataset, file }: { dataset: OpenDataset; file: File }) => api.importOpenData(dataset, file),
    onSuccess: (r) => {
      toast.success(t("openData.importedRows", { rows: r.rows }));
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const clear = useMutation({
    mutationFn: (dataset: OpenDataset) => api.clearOpenData(dataset),
    onSuccess: () => {
      toast.success(t("openData.cleared"));
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return { importFile, clear };
}
