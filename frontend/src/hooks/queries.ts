/* React Query hooks wrapping the API service layer. */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useSettings } from "@/context/settings";
import { errorMessage } from "@/lib/api";
import { api } from "@/services/api";
import type { DeviceInput, DeviceUpdateInput, ReportFilters, RiskScoreInput, SiteAction, SiteCreateInput } from "@/types";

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

export const useSuggestions = () => useQuery({ queryKey: ["suggestions"], queryFn: api.suggestions, staleTime: Infinity });
export const useReportTypes = () => useQuery({ queryKey: ["report-types"], queryFn: api.reportTypes, staleTime: Infinity });
export const useReport = (f: ReportFilters) =>
  useQuery({ queryKey: ["report", f], queryFn: () => api.report(f), placeholderData: keepPreviousData });

/* ---------------- Mutations ---------------- */

export function useAlertMutations() {
  const qc = useQueryClient();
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
      toast.success(`${r.updated} alert(s) marked as read`);
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return { mark, markAll };
}

export function useSiteMutations() {
  const qc = useQueryClient();
  const refresh = (id: string) => {
    qc.invalidateQueries({ queryKey: ["sites"] });
    qc.invalidateQueries({ queryKey: ["site", id] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  };
  const action = useMutation({
    mutationFn: ({ id, action, note }: { id: string; action: SiteAction; note?: string }) => api.siteAction(id, action, note),
    onSuccess: (s, v) => {
      toast.success(`${s.id} marked as ${v.action.replace("_", " ")}`);
      refresh(s.id);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const note = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => api.siteNote(id, note),
    onSuccess: (s) => {
      toast.success("Inspection note added");
      refresh(s.id);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const create = useMutation({
    mutationFn: (body: SiteCreateInput) => api.createSite(body),
    onSuccess: (s) => {
      toast.success(`Breeding site ${s.id} registered`);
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
      toast.success(`Demo device ${d.id} added`);
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: DeviceUpdateInput }) => api.updateDevice(id, body),
    onSuccess: (d) => {
      toast.success(`${d.id} updated`);
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteDevice(id),
    onSuccess: (_, id) => {
      toast.success(`${id} removed`);
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return { create, update, remove };
}
