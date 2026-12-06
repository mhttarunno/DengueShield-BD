/* Sign-in form (styled for the dark login scene): validation, show/hide password, remember me, forgot password, loading and error states.
   Talks to services/auth (Supabase Auth, or POST /api/auth/login) and reports honestly when the server has no accounts. */
import { zodResolver } from "@hookform/resolvers/zod";
import { AxiosError } from "axios";
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, Info, KeyRound, Loader2, Lock, Mail, UserRound } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label } from "@/components/ui/primitives";
import { errorMessage } from "@/lib/api";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { errorCls, fieldCls, fieldItem, fieldStagger, iconCls, labelCls, submitCls } from "./authStyles";
import {
  AuthRequestError, AuthUnavailableError, EmailNotConfirmedError, EmailRequiredError, InvalidCredentialsError, authProvider, login,
  requestPasswordReset,
} from "@/services/auth";

/** Where to go after signing in: the page that sent the user here, if it is a page of this site. */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") ? next : "/";
}

type Status = { kind: "idle" } | { kind: "unavailable" } | { kind: "error"; message: string };

export function LoginForm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const reduce = useReducedMotion();
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const ids = { id: useId(), pw: useId(), rem: useId(), forgot: useId() };

  // Rebuilt per language so validation messages follow the interface language.
  const schema = z.object({
    identifier: z.string().trim().min(1, t("auth.errIdentifier")).refine((v) => !v.includes("@") || z.string().email().safeParse(v).success, t("auth.errEmail")),
    password: z.string().min(1, t("auth.errPassword")),
  });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { identifier: "", password: "" } });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = async (values: Values) => {
    setStatus({ kind: "idle" });
    try {
      await login({ ...values, remember });
      navigate(safeNext(params.get("next")), { replace: true });
    } catch (err) {
      if (err instanceof AuthUnavailableError) setStatus({ kind: "unavailable" });
      else if (err instanceof EmailRequiredError) setStatus({ kind: "error", message: t("auth.errEmailOnly") });
      else if (err instanceof EmailNotConfirmedError) setStatus({ kind: "error", message: t("auth.notConfirmed") });
      else if (err instanceof InvalidCredentialsError) setStatus({ kind: "error", message: t("auth.invalid") });
      else setStatus({ kind: "error", message: err instanceof AxiosError ? errorMessage(err) : String(err) });
    }
  };

  return (
    <>
      <AnimatePresence initial={false}>
        {status.kind !== "idle" && (
          <motion.div key={status.kind} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            {status.kind === "unavailable" ? (
              <div role="status" className="mb-5 rounded-lg border border-sky-400/25 bg-sky-400/[0.07] p-4 text-sm text-sky-50">
                <p className="flex items-center gap-2 font-semibold"><Info className="size-4 shrink-0 text-sky-300" /> {t("auth.unavailableTitle")}</p>
                <p className="mt-1 leading-relaxed text-sky-100/75">{t("auth.unavailableDesc")}</p>
                <Button asChild size="sm" className="mt-3"><Link to="/">{t("auth.guest")} <ArrowRight /></Link></Button>
              </div>
            ) : (
              <p role="alert" className="mb-5 flex gap-2 rounded-lg border border-rose-400/30 bg-rose-500/[0.08] p-3.5 text-sm text-rose-100">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-300" /> {status.message}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" aria-busy={isSubmitting}
        initial={reduce ? false : "hidden"} animate="show" variants={fieldStagger}>
        <motion.div variants={fieldItem} className="space-y-2">
          <Label htmlFor={ids.id} className={labelCls}>{t("auth.identifier")}</Label>
          <div className="group relative">
            <UserRound aria-hidden className={iconCls} />
            <Input id={ids.id} autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder={t("auth.identifierPh")}
              className={fieldCls} aria-invalid={!!errors.identifier} aria-describedby={errors.identifier ? `${ids.id}-err` : undefined}
              {...form.register("identifier")} />
          </div>
          {errors.identifier && <p id={`${ids.id}-err`} className={errorCls}>{errors.identifier.message}</p>}
        </motion.div>

        <motion.div variants={fieldItem} className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor={ids.pw} className={labelCls}>{t("auth.password")}</Label>
            <button type="button" onClick={() => setForgotOpen((o) => !o)} aria-expanded={forgotOpen} aria-controls={ids.forgot}
              className="touch-hit cursor-pointer rounded text-xs font-medium text-emerald-300/90 transition-colors hover:text-emerald-200 hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400">
              {t("auth.forgot")}
            </button>
          </div>
          <div className="group relative">
            <KeyRound aria-hidden className={iconCls} />
            <Input id={ids.pw} type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder={t("auth.passwordPh")}
              className={cn(fieldCls, "pr-11")} aria-invalid={!!errors.password} aria-describedby={errors.password ? `${ids.pw}-err` : undefined}
              {...form.register("password")} />
            <button type="button" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? t("auth.hide") : t("auth.show")} aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-lg text-white/45 transition-colors hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-emerald-400">
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password && <p id={`${ids.pw}-err`} className={errorCls}>{errors.password.message}</p>}
          <AnimatePresence initial={false}>
            {forgotOpen && (
              <motion.div id={ids.forgot} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden text-xs leading-relaxed text-white/65">
                {authProvider === "supabase"
                  ? <ForgotPassword initialEmail={form.getValues("identifier")} />
                  : <span className="mt-1 block rounded-lg border border-white/[0.07] bg-white/[0.04] p-3">{t("auth.forgotInfo")}</span>}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <motion.div variants={fieldItem} className="flex items-center gap-2.5">
          <Checkbox id={ids.rem} checked={remember} onCheckedChange={(v) => setRemember(v === true)} className="border-white/25" />
          <Label htmlFor={ids.rem} className="cursor-pointer text-[13px] font-normal text-white/75">{t("auth.remember")}</Label>
        </motion.div>

        <motion.div variants={fieldItem} className="pt-1">
          <Button type="submit" size="lg" disabled={isSubmitting}
            className={submitCls}>
            {isSubmitting
              ? <><Loader2 className="animate-spin" /> {t("auth.signingIn")}</>
              : <>{t("auth.signIn")} <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" /></>}
          </Button>
        </motion.div>

        <motion.p variants={fieldItem} className="flex items-center justify-center gap-1.5 text-xs text-white/45"><Lock className="size-3.5" /> {t("auth.secure")}</motion.p>
      </motion.form>
    </>
  );
}

/** Sends a password-reset email. Lives outside the sign-in <form> fields' validation, so it has its own state. */
function ForgotPassword({ initialEmail }: { initialEmail: string }) {
  const { t } = useTranslation();
  const id = useId();
  const [email, setEmail] = useState(initialEmail.includes("@") ? initialEmail : "");
  const [state, setState] = useState<{ kind: "idle" | "sending" | "sent" } | { kind: "error"; message: string }>({ kind: "idle" });

  const send = async () => {
    if (!z.string().email().safeParse(email.trim()).success) {
      setState({ kind: "error", message: t("auth.errEmail") });
      return;
    }
    setState({ kind: "sending" });
    try {
      await requestPasswordReset(email);
      setState({ kind: "sent" });
    } catch (err) {
      setState({ kind: "error", message: err instanceof AuthRequestError ? err.message : err instanceof AxiosError ? errorMessage(err) : String(err) });
    }
  };

  if (state.kind === "sent") {
    return (
      <p role="status" className="mt-1 flex gap-2 rounded-lg border border-emerald-400/25 bg-emerald-400/[0.07] p-3 text-emerald-50">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-300" /> {t("auth.resetSent", { email: email.trim() })}
      </p>
    );
  }
  return (
    <div className="mt-1 space-y-2 rounded-lg border border-white/[0.07] bg-white/[0.04] p-3">
      <Label htmlFor={id} className="text-xs font-normal text-white/70">{t("auth.resetIntro")}</Label>
      <div className="flex gap-2">
        <div className="group relative flex-1">
          <Mail aria-hidden className={iconCls} />
          <Input id={id} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("auth.identifierPh")}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void send(); } }} className={fieldCls} />
        </div>
        <Button type="button" onClick={send} disabled={state.kind === "sending"} className="h-auto shrink-0">
          {state.kind === "sending" ? <Loader2 className="animate-spin" /> : null} {t("auth.sendReset")}
        </Button>
      </div>
      {state.kind === "error" && <p role="alert" className={errorCls}>{state.message}</p>}
    </div>
  );
}
