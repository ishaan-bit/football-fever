/**
 * Archive mode — the World Cup is over and the app is frozen at its end state.
 *
 * Everything a visitor can touch still works (fixtures, results, bracket,
 * predictions, markets, squad mode, the Lounge, install-to-home). What stops is
 * every *background* task that ran on a schedule while the tournament was live:
 *
 *  - no upstream worldcup26.ir requests — the bundled dataset is the record
 *    (their API moved on and now 404s `/get/games`, so this changes no data),
 *  - no client polling of `/api/matches` every 20s,
 *  - no alert scanning and no Web Push dispatch,
 *  - the GitHub Actions cron (`.github/workflows/match-alerts.yml`) and the
 *    Vercel cron (`vercel.json`) are switched off, so neither burns minutes.
 *
 * Nothing was deleted: set `NEXT_PUBLIC_ARCHIVE_MODE=0` (and restore the two
 * cron schedules) to wake it all up for the next tournament.
 */
const flag = (process.env.NEXT_PUBLIC_ARCHIVE_MODE ?? "").trim().toLowerCase();

/** True unless explicitly switched off — archived is the resting state now. */
export const archived = !(flag === "0" || flag === "false" || flag === "off");
