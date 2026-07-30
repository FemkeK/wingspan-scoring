import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { LoginForm } from "./LoginForm";
import { BirdIcon } from "@/components/icons/BirdIcon";
import { Card } from "@/components/ui/Card";

export default async function LoginPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/");
  }

  const t = await getTranslations("auth");

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2">
          <BirdIcon className="h-9 w-9 text-forest-700" />
          <span className="font-display text-xl font-semibold text-forest-900">
            Wingspan Scoring
          </span>
        </div>
        <Card>
          <h1 className="font-display text-lg font-semibold text-forest-900">
            {t("loginTitle")}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">{t("loginSubtitle")}</p>
          <div className="mt-6">
            <LoginForm />
          </div>
        </Card>
      </div>
    </div>
  );
}
