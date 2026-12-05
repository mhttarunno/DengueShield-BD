/* Sign-up form (styled for the dark auth scene): name, email, optional organization, password with a strength meter,
   confirmation and consent. Talks to services/auth signup(): Supabase Auth when configured, otherwise the backend,
   and says honestly when registration is not connected yet. */
import { zodResolver } from "@hookform/resolvers/zod";
import { AxiosError } from "axios";
import { AlertCircle, ArrowRight, Building2, Eye, EyeOff, Info, KeyRound, Loader2, Mail, MailCheck, UserRound } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label } from "@/components/ui/primitives";
import { errorMessage } from "@/lib/api";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AuthRequestError, AuthUnavailableError, signup } from "@/services/auth";
import { errorCls, fieldCls, fieldItem, fieldStagger, iconCls, labelCls, submitCls } from "./authStyles";

type Status = { kind: "idle" } | { kind: "unavailable" } | { kind: "error"; message: string } | { kind: "confirm"; email: string };

/** 0–4: length, longer length, letters + digits, mixed case or a symbol. */
export function passwordScore(pw: string) {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/i.test(pw) && /\d/.test(pw)) s++;
  if ((/[a-z]/.test(pw) && /[A-Z]/.test(pw)) || /[^a-z0-9]/i.test(pw)) s++;
  return Math.max(1, s);
}
const LEVELS = ["weak", "weak", "fair", "good", "strong"] as const;
const BAR = ["bg-rose-400", "bg-rose-400", "bg-amber-300", "bg-emerald-400", "bg-emerald-300"];

export function SignupForm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const ids = { name: useId(), email: useId(), org: useId(), pw: useId(), pw2: useId(), terms: useId(), meter: useId() };

  // Rebuilt per language so validation messages follow the interface language.
  const schema = z
    .object({
      fullName: z.string().trim().min(2, t("auth.errName")),
      email: z.string().trim().min(1, t("auth.errEmailReq")).pipe(z.email(t("auth.errEmail"))),
      organization: z.string().trim().max(120).optional(),
      password: z.string().min(8, t("auth.errPasswordLen")).refine((v) => /[a-z]/i.test(v) && /\d/.test(v), t("auth.errPasswordMix")),
      confirm: z.string(),
      terms: z.boolean().refine((v) => v, t("auth.errTerms")),
    })
    .refine((v) => v.password === v.confirm, { path: ["confirm"], message: t("auth.errConfirm") });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: "", email: "", organization: "", password: "", confirm: "", terms: false },
  });
  const { errors, isSubmitting } = form.formState;
  const password = form.watch("password");
  const score = passwordScore(password);

  const onSubmit = async (v: Values) => {
    setStatus({ kind: "idle" });
    try {
      const res = await signup({ fullName: v.fullName, email: v.email, password: v.password, organization: v.organization });
      if (res.kind === "signed-in") navigate("/", { replace: true });
      else setStatus({ kind: "confirm", email: res.email });
    } catch (err) {
      if (err instanceof AuthUnavailableError) setStatus({ kind: "unavailable" });
      else if (err instanceof AuthRequestError) setStatus({ kind: "error", message: err.message });
      else setStatus({ kind: "error", message: err instanceof AxiosError ? errorMessage(err) : String(err) });
    }
  };

  /** Slightly shorter fields than sign-in (and tighter still on short screens) so the stacked form fits one screen. */
  const field = cn(fieldCls, "h-10 lg:pointer-fine:[@media(max-height:820px)]:h-9 pointer-coarse:h-11");
  const fieldWrap = "space-y-1.5 lg:[@media(max-height:820px)]:space-y-1";
  const describe = (id: string, err: boolean, extra?: string) => [err ? `${id}-err` : null, extra].filter(Boolean).join(" ") || undefined;

  if (status.kind === "confirm") {
    return (
      <motion.div role="status" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-center">
        <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full border border-emerald-300/30 bg-emerald-400/10 text-emerald-300">
          <MailCheck className="size-6" />
        </span>
        <p className="text-lg font-semibold text-white">{t("auth.checkEmailTitle")}</p>
        <p className="mt-2 text-sm leading-relaxed text-white/65">{t("auth.checkEmailDesc", { email: status.email })}</p>
        <Button asChild className={cn(submitCls, "mt-6")}><Link to="/login">{t("auth.signIn")} <ArrowRight /></Link></Button>
      </motion.div>
    );
  }

  return (
    <>
      <AnimatePresence initial={false}>
        {(status.kind === "unavailable" || status.kind === "error") && (
          <motion.div key={status.kind} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            {status.kind === "unavailable" ? (
              <div role="status" className="mb-5 rounded-lg border border-sky-400/25 bg-sky-400/[0.07] p-4 text-sm text-sky-50">
                <p className="flex items-center gap-2 font-semibold"><Info className="size-4 shrink-0 text-sky-300" /> {t("auth.signupUnavailableTitle")}</p>
                <p className="mt-1 leading-relaxed text-sky-100/75">{t("auth.signupUnavailableDesc")}</p>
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

      <motion.form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 gap-y-3.5 lg:[@media(max-height:820px)]:gap-y-2.5" aria-busy={isSubmitting}
        initial={reduce ? false : "hidden"} animate="show" variants={fieldStagger}>
        <motion.div variants={fieldItem} className={fieldWrap}>
          <Label htmlFor={ids.name} className={labelCls}>{t("auth.fullName")}</Label>
          <div className="group relative">
            <UserRound aria-hidden className={iconCls} />
            <Input id={ids.name} autoComplete="name" placeholder={t("auth.fullNamePh")} className={field}
              aria-invalid={!!errors.fullName} aria-describedby={describe(ids.name, !!errors.fullName)} {...form.register("fullName")} />
          </div>
          {errors.fullName && <p id={`${ids.name}-err`} className={errorCls}>{errors.fullName.message}</p>}
        </motion.div>

        <motion.div variants={fieldItem} className={fieldWrap}>
          <Label htmlFor={ids.email} className={labelCls}>{t("auth.email")}</Label>
          <div className="group relative">
            <Mail aria-hidden className={iconCls} />
            <Input id={ids.email} type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder={t("auth.identifierPh")} className={field}
              aria-invalid={!!errors.email} aria-describedby={describe(ids.email, !!errors.email)} {...form.register("email")} />
          </div>
          {errors.email && <p id={`${ids.email}-err`} className={errorCls}>{errors.email.message}</p>}
        </motion.div>

        <motion.div variants={fieldItem} className={fieldWrap}>
          <Label htmlFor={ids.org} className={labelCls}>
            {t("auth.organization")} <span className="font-normal text-white/40">({t("auth.optional")})</span>
          </Label>
          <div className="group relative">
            <Building2 aria-hidden className={iconCls} />
            <Input id={ids.org} autoComplete="organization" placeholder={t("auth.organizationPh")} className={field} {...form.register("organization")} />
          </div>
        </motion.div>

        <motion.div variants={fieldItem} className={fieldWrap}>
          <Label htmlFor={ids.pw} className={labelCls}>{t("auth.password")}</Label>
          <div className="group relative">
            <KeyRound aria-hidden className={iconCls} />
            <Input id={ids.pw} type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder={t("auth.newPasswordPh")}
              className={cn(field, "pr-11")} aria-invalid={!!errors.password} aria-describedby={describe(ids.pw, !!errors.password, ids.meter)}
              {...form.register("password")} />
            <button type="button" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? t("auth.hide") : t("auth.show")} aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-lg text-white/45 transition-colors hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-emerald-400">
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password && <p id={`${ids.pw}-err`} className={errorCls}>{errors.password.message}</p>}
        </motion.div>

        <motion.div variants={fieldItem} className={fieldWrap}>
          <Label htmlFor={ids.pw2} className={labelCls}>{t("auth.confirmPassword")}</Label>
          <div className="group relative">
            <KeyRound aria-hidden className={iconCls} />
            <Input id={ids.pw2} type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder={t("auth.confirmPasswordPh")}
              className={field} aria-invalid={!!errors.confirm} aria-describedby={describe(ids.pw2, !!errors.confirm)} {...form.register("confirm")} />
          </div>
          {errors.confirm && <p id={`${ids.pw2}-err`} className={errorCls}>{errors.confirm.message}</p>}
        </motion.div>

        {/* strength meter: four segments; the text shows the requirement until something is typed, then the level */}
        <motion.div variants={fieldItem} id={ids.meter} aria-live="polite" className="-mt-1 flex items-center gap-3">
          <div aria-hidden className="grid w-24 shrink-0 grid-cols-4 gap-1">
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className={cn("h-1 rounded-full transition-colors duration-300", password && i <= score ? BAR[score] : "bg-white/10")} />
            ))}
          </div>
          <span className="text-[11px] leading-tight text-white/50">
            {password
              ? <><span className="sr-only">{t("auth.strength.label", { level: "" })}</span><span className="font-medium text-white/75">{t(`auth.strength.${LEVELS[score]}`)}</span> · {t("auth.passwordHint")}</>
              : t("auth.passwordHint")}
          </span>
        </motion.div>

        <motion.div variants={fieldItem} className={fieldWrap}>
          <div className="flex items-start gap-2.5">
            <Controller control={form.control} name="terms" render={({ field: f }) => (
              <Checkbox id={ids.terms} checked={f.value} onCheckedChange={(v) => f.onChange(v === true)} onBlur={f.onBlur} ref={f.ref}
                className="mt-px border-white/25" aria-invalid={!!errors.terms} aria-describedby={describe(ids.terms, !!errors.terms)} />
            )} />
            <Label htmlFor={ids.terms} className="cursor-pointer text-[13px] font-normal leading-snug text-white/70">{t("auth.terms")}</Label>
          </div>
          {errors.terms && <p id={`${ids.terms}-err`} className={cn(errorCls, "pl-7")}>{errors.terms.message}</p>}
        </motion.div>

        <motion.div variants={fieldItem}>
          <Button type="submit" size="lg" disabled={isSubmitting} className={submitCls}>
            {isSubmitting
              ? <><Loader2 className="animate-spin" /> {t("auth.creating")}</>
              : <>{t("auth.createAccount")} <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" /></>}
          </Button>
        </motion.div>
      </motion.form>
    </>
  );
}
