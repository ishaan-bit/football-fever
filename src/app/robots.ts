import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

/**
 * robots.txt.
 *
 * Replaces the previous `public/robots.txt`, which said `User-agent: * / Allow: /` and pointed at
 * a relative `Sitemap: /sitemap.xml`. Both lines were problems. The first invited crawlers into
 * `/api/**`; the second is not valid per the sitemap protocol, which requires the `Sitemap:`
 * directive to carry a fully-qualified URL, so the line was being ignored and the sitemap was
 * only ever found by luck. Moving to the App Router convention lets the URL be built from
 * `env.appUrl` — the same value `metadataBase` and the sitemap already use — so it is correct on
 * a preview deployment as well as in production.
 *
 * The old static file is deleted in the same change: a `public/robots.txt` shadows `app/robots.ts`
 * and the two must not both exist.
 *
 * ## Why this matters beyond tidiness
 *
 * Vercel bills Fluid compute by **Active CPU** — CPU time, not wall-clock time spent waiting on
 * I/O — and the account this deploys to has been soft-blocked with `FAIR_USE_LIMITS_EXCEEDED` on
 * `fluidCpuDuration`. Measured on this account with `process.cpuUsage()`:
 *
 *   - `firebase-admin` module initialisation      1032 ms CPU, paid on every cold start
 *   - a typical API route's whole import graph    1688 ms CPU, paid on every cold start
 *   - the work a warm route actually exists to do    9 ms CPU
 *
 * A cold start costs roughly **180 times** what serving a warm request costs. `Allow: /` on an
 * application with seven `force-dynamic` API routes is an invitation to pay that repeatedly for
 * responses no crawler can use. Note that `noindex` in page metadata would not have helped: it
 * is an instruction about what to do with a response, which a crawler can only obey after the
 * server has already rendered one. Only `robots.txt` prevents the fetch.
 *
 * ## What is disallowed
 *
 *   - `/api/` — all seven handlers are `export const dynamic = "force-dynamic"` on the `nodejs`
 *     runtime: matches, people, room status, room messages, room presence, the notification scan
 *     and health. They return JSON, so there is nothing here for a search result or a link
 *     preview, and closing them costs the application nothing. There is no `opengraph-image`
 *     route, no `/api/og` route and no `openGraph.images` entry in `src/`, so no link unfurler
 *     needs a path through `/api/`.
 *   - `/offline` — the service worker's offline fallback. It is statically prerendered so it is
 *     free to serve, but it is a stub that says the network is gone, and an indexed copy of it
 *     is worse than no copy.
 *
 * ## What is deliberately left crawlable, and why
 *
 * `/match/[id]` is the expensive one: it is a `ƒ` dynamic route, one per World Cup fixture, and
 * `generateMetadata` calls `loadMatches()` against the live feed on every request. Blocking it
 * would be the largest single CPU saving available here — and it is not taken, because a match
 * room's URL is the thing people share, and its `generateMetadata` title and description are the
 * unfurl payload. Facebook, Twitter/X and Slack all consult `robots.txt` before fetching a page
 * to preview it, so `Disallow: /match/` would silently turn every shared room link into a bare
 * URL. That trades the growth loop for compute, which is the wrong way round for a watch-party
 * product.
 *
 * What is done instead is narrower and has no such cost: `src/app/sitemap.ts` no longer lists the
 * per-match URLs. Crawlers are no longer handed the full fixture list as an explicit invitation
 * to render every room; they can still reach a room by following a link, and an unfurler can
 * still fetch one directly. If match-room crawling later proves to be the dominant line in the
 * CPU bill, the follow-up is a per-user-agent rule that closes `/match/` to the indexing crawlers
 * while leaving the preview fetchers open — which is worth doing from measurements rather than
 * from a guess, since a mistyped user-agent token fails silently in whichever direction hurts.
 *
 * Every other page is a `"use client"` component and prerenders to a static shell at build, so it
 * is served from the CDN and costs no Active CPU at all. Those are exactly the pages worth
 * having indexed.
 */
export default function robots(): MetadataRoute.Robots {
  const base = env.appUrl.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/offline"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
