import { getTranslations } from "next-intl/server";
import { PasswordForm } from "@/components/PasswordForm";
import { Card } from "@/components/ui/Card";
import { createClient } from "@/lib/supabase/server";

export default async function AccountPage() {
  const t = await getTranslations("account");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const email = user?.email ?? "";

  return (
    <div className="flex max-w-sm flex-col gap-4">
      <h1 className="font-display text-xl font-semibold text-forest-900">{t("title")}</h1>
      <p className="text-sm text-ink-muted">{t("signedInAs", { email })}</p>
      <Card>
        <h2 className="mb-4 font-display text-lg font-semibold text-forest-900">
          {t("setPassword")}
        </h2>
        <PasswordForm email={email} />
      </Card>
    </div>
  );
}
