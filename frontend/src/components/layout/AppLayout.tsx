import { AnimatePresence, motion } from "motion/react";
import { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { LoadingState } from "@/components/shared";
import { useSettings } from "@/context/settings";
import { useAlertNotifier } from "@/hooks/useAlertNotifier";
import { useTranslation } from "@/lib/i18n";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppLayout() {
  const { settings, update } = useSettings();
  const { pathname } = useLocation();
  const { t } = useTranslation();
  useAlertNotifier();
  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar collapsed={settings.sidebarCollapsed} onToggle={() => update({ sidebarCollapsed: !settings.sidebarCollapsed })} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="main" className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-thin">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="mx-auto w-full max-w-[1600px] p-4 md:p-6"
            >
              <Suspense fallback={<LoadingState label={t("ui.loadingPage")} />}>
                <Outlet />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
