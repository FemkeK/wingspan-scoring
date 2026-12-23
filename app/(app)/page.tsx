import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getGameSummaries } from "@/lib/games/queries";
import { EXPANSIONS } from "@/lib/constants/categories";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import { PlusIcon } from "@/components/icons/PlusIcon";
import { ChartIcon } from "@/components/icons/ChartIcon";
import Link from "next/link";

export default async function DashboardPage() {
  const t = await getTranslations("dashboard");
  const tGames = await getTranslations("games");
  const tExpansions = await getTranslations("expansions");
  const tCommon = await getTranslations("common");
  const tBackup = await getTranslations("backup");

  const supabase = await createClient();
  const games = await getGameSummaries(supabase);
  const { count: playerCount } = await supabase
    .from("players")
    .select("id", { count: "exact", head: true })
    .eq("is_active", true);

  const recentGames = games.slice(0, 5);

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-display text-xl font-semibold text-forest-900">{t("title")}</h1>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label={t("totalGames")} value={games.length} />
        <StatCard label={t("totalPlayers")} value={playerCount ?? 0} />
        <StatCard
          label={tGames("new")}
          href="/games/new"
          variant="cta"
          icon={<PlusIcon className="h-6 w-6" />}
        />
        <StatCard
          label={t("viewStats")}
          href="/stats"
          variant="cta"
          icon={<ChartIcon className="h-6 w-6" />}
        />
      </div>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium uppercase tracking-wide text-ink-muted">
            {t("recentGames")}
          </h2>
          <Link href="/games" className="text-sm text-ink-muted hover:text-ink">
            {t("viewAllGames")}
          </Link>
        </div>

        {recentGames.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">{tGames("noGames")}</p>
        ) : (
          <ul className="mt-2 divide-y divide-wood-300/40 rounded-lg border border-wood-300/50 bg-parchment shadow-sm">
            {recentGames.map((game) => (
              <li key={game.id}>
                <Link
                  href={`/games/${game.id}`}
                  className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-gold-200/20"
                >
                  <div>
                    <p className="text-sm font-medium text-ink">{game.playedOn}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {EXPANSIONS.filter((e) => game.expansions[e.key]).map((e) => (
                        <Badge key={e.key}>{tExpansions(e.labelKey)}</Badge>
                      ))}
                    </div>
                  </div>
                  <div className="text-right text-sm text-ink-muted">
                    <p>
                      {game.playerCount} {tCommon("players")}
                    </p>
                    <p className="font-semibold text-ink">{game.topTotal}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-sm font-medium uppercase tracking-wide text-ink-muted">
          {tBackup("title")}
        </h2>
        <p className="mt-2 text-sm text-ink-muted">{tBackup("description")}</p>
        {/* Plain links: these are file downloads, not pages. */}
        <div className="mt-3 flex flex-wrap gap-2">
          <a href="/export?format=csv" download className={buttonVariants({ variant: "secondary" })}>
            {tBackup("csv")}
          </a>
          <a href="/export?format=json" download className={buttonVariants({ variant: "secondary" })}>
            {tBackup("json")}
          </a>
        </div>
      </section>
    </div>
  );
}
