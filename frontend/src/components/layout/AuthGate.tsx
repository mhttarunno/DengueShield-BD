/* Sign-in gating for the dashboard, the public shell for the citizen report page, and the handler for
   links in Supabase emails. Gating applies only when Supabase Auth is configured (services/auth). */
import { LogIn } from "lucide-react";
import { Suspense, useEffect, useRef } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand/BrandMark";
import { LoadingState } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { authRequired, consumeAuthRedirect } from "@/services/auth";
import { AppLayout } from "./AppLayout";
import { LanguageToggle } from "./Topbar";

/** The dashboard shell, for signed-in users only. Others go to /login and come back afterwards. */
export function RequireAuth() {
  const session = useSession();
  const { pathname, search } = useLocation();
  if (authRequired && !session) {
    return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  }
  return <AppLayout />;
}

/** Citizen reporting is open to everyone: staff see it in the dashboard, the public in a simple page. */
export function CitizenShell() {
  const session = useSession();
  return !authRequired || session ? <AppLayout /> : <PublicLayout />;
}

function PublicLayout() {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  return (
    <div className="min-h-dvh">
      <header className="glass sticky top-0 z-30 border-b">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-3 px-4">
          <Link to="/report-site" aria-label="DengueShield BD"><BrandLogo tone="light" /></Link>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <Button asChild variant="outline" size="sm">
              <Link to={`/login?next=${encodeURIComponent(pathname + search)}`}><LogIn /> {t("auth.staffSignIn")}</Link>
            </Button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-3xl p-4 md:p-6">
        <Suspense fallback={<LoadingState label={t("ui.loadingPage")} />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

/** Handles the return from a Supabase email link (confirm address, reset password) once, on load. */
export function AuthRedirectHandler() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const result = consumeAuthRedirect();
    if (result.kind === "error") {
      toast.error(t("auth.linkInvalid"), { description: result.description });
      navigate("/login", { replace: true });
    } else if (result.kind === "signed-in") {
      if (result.type === "recovery") navigate("/reset-password", { replace: true });
      else {
        if (result.type === "signup" || result.type === "email") toast.success(t("auth.emailConfirmed"));
        navigate("/", { replace: true });
      }
    }
  }, [navigate, t]);
  return null;
}
