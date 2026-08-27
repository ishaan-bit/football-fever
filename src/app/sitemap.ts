import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

/**
 * sitemap.xml.
 *
 * Lists only routes that are statically prerendered at build and served from the CDN. Every URL
 * below is a `"use client"` page whose shell costs no Active CPU to serve, so inviting a crawler
 * to fetch all of them costs nothing.
 *
 * ## Why the per-match URLs were removed
 *
 * This previously appended one entry per `BASE_MATCHES` fixture — the full World Cup calendar —
 * pointing at `/match/{id}`. That route is `ƒ` dynamic: `generateMetadata` calls `loadMatches()`
 * against the live feed on every request, so each of those URLs is a server render.
 *
 * Vercel bills Fluid compute by **Active CPU**, and on this account the dominant term is the
 * module graph a cold start evaluates rather than the work a route does. Measured with
 * `process.cpuUsage()`: `firebase-admin` initialisation is 1032 ms of CPU, a typical route's
 * whole import graph is 1688 ms, and the work a warm route exists to do is about 9 ms — so a
 * cold start costs roughly 180 times a warm request. Handing a crawler an explicit, complete
 * list of dynamic URLs is an invitation to pay that price once per fixture, for pages whose
 * bodies are a client-rendered watch-party room that an index cannot use anyway. The account is
 * currently soft-blocked with `FAIR_USE_LIMITS_EXCEEDED` on `fluidCpuDuration`.
 *
 * Removing them from the sitemap does not block them. `/match/[id]` stays crawlable in
 * `src/app/robots.ts`, deliberately: a match room's URL is what people share, and its
 * `generateMetadata` output is the unfurl payload that Facebook, Twitter/X and Slack fetch. What
 * changes is only that crawlers are no longer handed the whole fixture list up front.
 *
 * Dropping the import also takes `src/lib/data/fixtures.ts` out of this route's module graph.
 * That module simulates every knockout tie at module scope to build `BASE_MATCHES`, which is
 * real work this file had no need of.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = env.appUrl.replace(/\/$/, "");
  return [
    "",
    "/fixtures",
    "/oracle",
    "/predictions",
    "/games",
    "/trash-talk",
    "/betting",
    "/leaderboard",
  ].map((path) => ({ url: `${base}${path}`, lastModified: new Date("2026-06-30") }));
}
