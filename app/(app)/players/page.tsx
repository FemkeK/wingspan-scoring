import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { setPlayerActive } from "@/lib/actions/players";
import { getAllScoreDetails } from "@/lib/stats/queries";
import { computePlayerBreakdown } from "@/lib/stats/aggregate";
import { SCORE_CATEGORIES } from "@/lib/constants/categories";
import { AddPlayerForm } from "@/components/AddPlayerForm";
import { PlayerCategoryPie } from "@/components/stats/PlayerCategoryPie";
import { CategoryTrendChart } from "@/components/stats/CategoryTrendChart";
import { Button } from "@/components/ui/Button";

export default async function PlayersPage() {
  const t = await getTranslations("players");
  const tCommon = await getTranslations("common");
  const tCategories = await getTranslations("categories");
  const tStats = await getTranslations("stats");
  const supabase = await createClient();

  const { data: players } = await supabase
    .from("players")
    .select("id, name, is_active")
    .order("name");

  const active = (players ?? []).filter((p) => p.is_active);
  const archived = (players ?? []).filter((p) => !p.is_active);

  const rows = await getAllScoreDetails(supabase);
  const categoryKeys = SCORE_CATEGORIES.map((c) => c.key);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-xl font-semibold text-forest-900">{t("title")}</h1>
        <div className="mt-4">
          <AddPlayerForm />
        </div>
      </div>

      {active.length > 0 && (
        <section>
          <h2 className="text-sm font-medium uppercase tracking-wide text-ink-muted">
            {t("statsTitle")}
          </h2>
          <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {active.map((player) => {
              const breakdown = computePlayerBreakdown(rows, player.id, categoryKeys).filter(
                (b) => b.sampleSize > 0,
              );
              const playerRows = rows.filter((r) => r.playerId === player.id);

              return (
                <div
                  key={player.id}
                  className="flex flex-col gap-6 rounded-lg border border-wood-300/50 bg-parchment p-4 shadow-sm"
                >
                  <h3 className="font-display text-base font-semibold text-forest-900">
                    {player.name}
                  </h3>
                  {breakdown.length === 0 ? (
                    <p className="text-sm text-ink-muted">{t("noGamesYet")}</p>
                  ) : (
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="text-left text-ink-muted">
                          <th className="py-1 font-medium" />
                          <th className="py-1 text-right font-medium">{t("high")}</th>
                          <th className="py-1 text-right font-medium">{t("low")}</th>
                          <th className="py-1 text-right font-medium">{t("average")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-wood-300/40">
                        {breakdown.map((b) => (
                          <tr key={b.key}>
                            <td className="py-1 pr-2 text-ink-muted">
                              {b.key === "total" ? (
                                <span className="font-semibold text-ink">
                                  {tCategories("total")}
                                </span>
                              ) : (
                                tCategories(
                                  SCORE_CATEGORIES.find((c) => c.key === b.key)!.labelKey,
                                )
                              )}
                            </td>
                            <td className="py-1 text-right font-medium text-gold-600">
                              {b.high}
                            </td>
                            <td className="py-1 text-right text-ink-muted">{b.low}</td>
                            <td className="py-1 text-right text-ink-muted">
                              {Math.round(b.average * 10) / 10}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <div>
                    <h4 className="text-sm font-medium uppercase tracking-wide text-ink-muted">
                      {t("distributionTitle")}
                    </h4>
                    <div className="mt-2">
                      <PlayerCategoryPie breakdown={breakdown} categories={SCORE_CATEGORIES} />
                    </div>
                  </div>
                  {playerRows.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium uppercase tracking-wide text-ink-muted">
                        {tStats("perCategory")}
                      </h4>
                      <div className="mt-2">
                        <CategoryTrendChart rows={playerRows} categories={SCORE_CATEGORIES} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-sm font-medium uppercase tracking-wide text-ink-muted">
          {t("active")}
        </h2>
        {active.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">{t("noPlayers")}</p>
        ) : (
          <ul className="mt-2 divide-y divide-wood-300/40 rounded-lg border border-wood-300/50 bg-parchment shadow-sm">
            {active.map((player) => (
              <li key={player.id} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm text-ink">{player.name}</span>
                <form action={setPlayerActive.bind(null, player.id, false)}>
                  <Button type="submit" variant="ghost" size="sm">
                    {tCommon("archive")}
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      {archived.length > 0 && (
        <section>
          <h2 className="text-sm font-medium uppercase tracking-wide text-ink-muted">
            {t("archived")}
          </h2>
          <ul className="mt-2 divide-y divide-wood-300/40 rounded-lg border border-wood-300/50 bg-parchment shadow-sm">
            {archived.map((player) => (
              <li key={player.id} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm text-ink-muted">{player.name}</span>
                <form action={setPlayerActive.bind(null, player.id, true)}>
                  <Button type="submit" variant="ghost" size="sm">
                    {tCommon("unarchive")}
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
