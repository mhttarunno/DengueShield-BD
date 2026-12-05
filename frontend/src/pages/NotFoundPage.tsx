import { Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-accent text-primary"><Compass className="size-8" /></span>
      <div>
        <h1 className="text-2xl font-semibold">{t("notFound.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("notFound.desc")}</p>
      </div>
      <Button asChild><Link to="/">{t("notFound.back")}</Link></Button>
    </div>
  );
}
