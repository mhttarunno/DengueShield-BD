/* Sign-up page: the shared auth scene with the registration form. */
import { useTranslation } from "@/lib/i18n";
import { AuthLayout, AuthSwitchLink } from "./AuthLayout";
import { SignupForm } from "./SignupForm";

export default function SignupPage() {
  const { t } = useTranslation();
  return (
    <AuthLayout size="wide" pageTitle={t("auth.signupPageTitle")} heading={t("auth.signupTitle")} intro={t("auth.signupIntro")}
      footer={<>{t("auth.haveAccount")} <AuthSwitchLink to="/login">{t("auth.signIn")}</AuthSwitchLink></>}>
      <SignupForm />
    </AuthLayout>
  );
}
