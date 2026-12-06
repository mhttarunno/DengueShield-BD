/* Set a new password after following the link in a Supabase reset email.
   AuthRedirectHandler has already turned the link's tokens into a (recovery) session. */
import { zodResolver } from "@hookform/resolvers/zod";
import { AxiosError } from "axios";
import { AlertCircle, ArrowRight, KeyRound, Loader2 } from "lucide-react";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/primitives";
import { errorMessage } from "@/lib/api";
import { useTranslation } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { AuthRequestError, updatePassword } from "@/services/auth";
import { AuthLayout, AuthSwitchLink } from "./AuthLayout";
import { errorCls, fieldCls, iconCls, labelCls, submitCls } from "./authStyles";

export default function ResetPasswordPage() {
  const { t } = useTranslation();
  const session = useSession();
  return (
    <AuthLayout pageTitle={t("auth.resetPageTitle")} heading={t("auth.resetTitle")} intro={session ? t("auth.resetFormIntro") : t("auth.resetNoSession")}
      footer={<AuthSwitchLink to="/login">{t("auth.backToSignIn")}</AuthSwitchLink>}>
      {session ? <ResetForm /> : (
        <Button asChild size="lg" className={submitCls}><Link to="/login">{t("auth.backToSignIn")} <ArrowRight /></Link></Button>
      )}
    </AuthLayout>
  );
}

function ResetForm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const ids = { pw: useId(), confirm: useId() };
  const [error, setError] = useState<string | null>(null);
  const schema = z.object({
    password: z.string().min(8, t("auth.errPasswordLen")).refine((v) => /[a-z]/i.test(v) && /\d/.test(v), t("auth.errPasswordMix")),
    confirm: z.string(),
  }).refine((v) => v.password === v.confirm, { path: ["confirm"], message: t("auth.errConfirm") });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { password: "", confirm: "" } });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = async ({ password }: Values) => {
    setError(null);
    try {
      await updatePassword(password);
      toast.success(t("auth.passwordChanged"));
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof AuthRequestError ? err.message : err instanceof AxiosError ? errorMessage(err) : String(err));
    }
  };

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" aria-busy={isSubmitting}>
      {error && (
        <p role="alert" className="flex gap-2 rounded-lg border border-rose-400/30 bg-rose-500/[0.08] p-3.5 text-sm text-rose-100">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-300" /> {error}
        </p>
      )}
      <div className="space-y-2">
        <Label htmlFor={ids.pw} className={labelCls}>{t("auth.newPassword")}</Label>
        <div className="group relative">
          <KeyRound aria-hidden className={iconCls} />
          <Input id={ids.pw} type="password" autoComplete="new-password" placeholder={t("auth.newPasswordPh")} className={fieldCls}
            aria-invalid={!!errors.password} {...form.register("password")} />
        </div>
        {errors.password ? <p className={errorCls}>{errors.password.message}</p> : <p className="text-xs text-white/45">{t("auth.passwordHint")}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor={ids.confirm} className={labelCls}>{t("auth.confirmPassword")}</Label>
        <div className="group relative">
          <KeyRound aria-hidden className={iconCls} />
          <Input id={ids.confirm} type="password" autoComplete="new-password" placeholder={t("auth.confirmPasswordPh")} className={fieldCls}
            aria-invalid={!!errors.confirm} {...form.register("confirm")} />
        </div>
        {errors.confirm && <p className={errorCls}>{errors.confirm.message}</p>}
      </div>
      <Button type="submit" size="lg" disabled={isSubmitting} className={submitCls}>
        {isSubmitting ? <><Loader2 className="animate-spin" /> {t("auth.saving")}</> : <>{t("auth.savePassword")} <ArrowRight /></>}
      </Button>
    </form>
  );
}
