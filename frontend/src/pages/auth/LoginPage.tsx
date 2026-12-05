/* Sign-in page: the shared auth scene with the sign-in form. */
import { useTranslation } from "@/lib/i18n";
import { AuthLayout, AuthSwitchLink } from "./AuthLayout";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  const { t } = useTranslation();
  return (
    <AuthLayout pageTitle={t("auth.pageTitle")} heading={t("auth.welcome")} intro={t("auth.intro")}
      footer={<>{t("auth.noAccount")} <AuthSwitchLink to="/signup">{t("auth.createLink")}</AuthSwitchLink></>}>
      <LoginForm />
    </AuthLayout>
  );
}
