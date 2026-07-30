import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { GameForm } from "@/components/GameForm";

export default async function NewGamePage() {
  const t = await getTranslations("games");
  const supabase = await createClient();
  const { data: players } = await supabase
    .from("players")
    .select("id, name")
    .eq("is_active", true)
    .order("name");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-xl font-semibold text-forest-900">{t("new")}</h1>
      <GameForm players={players ?? []} mode="create" />
    </div>
  );
}
