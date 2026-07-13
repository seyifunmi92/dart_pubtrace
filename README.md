# PubTrace

**pub.dev shows you 30 days. See your whole year.**

PubTrace is a free, open-source analytics lens for [pub.dev](https://pub.dev) packages. It charts the full 52-week download history that pub.dev's API exposes but its UI never shows — cumulative downloads, weekly trends, per-version adoption, and multi-package portfolios. Live, verifiable, no accounts, no database.

🔗 **[pubtrace.dev](https://pubtrace.dev)**

---

## Why this exists

Every new pub.dev package goes through the same heartbreak. You launch, downloads spike, the counter climbs… and about 30 days later the number suddenly *collapses*. 201 becomes 55 overnight. Nothing broke — pub.dev's UI only displays a **rolling 30-day download count**, so the moment your launch week ages out of the window, your public number nosedives while your real adoption keeps growing.

The data to tell the true story exists. pub.dev's public API returns the last **52 weeks** of download counts for every package — it just never charts them. PubTrace does.

```
What pub.dev shows:      201 → 120 → 55   📉  "is my package dying?"
What actually happened:  146 → 176 → 201  📈  steady growth
```

## What it does

- **Cumulative download chart** — the past 12 months of downloads, summed week by week, so growth looks like growth
- **The honest comparison** — see the rolling 30-day metric overlaid against the cumulative truth
- **Per-version adoption** — which versions your users are actually installing, and how they migrate
- **Package stats at a glance** — likes, pub points, platforms, publisher, 30-day and 12-month downloads
- **Portfolio view** — combine any number of packages into one aggregated dashboard (total downloads, likes, combined trend), shareable as a single URL
- **Evidence export** — a dated, print-ready report with every API call listed, built for CVs, portfolios, and visa/talent applications
- **Verify everything** — every chart links to the exact `curl` command that reproduces its numbers

## The trust model

PubTrace stores nothing and asks you to trust nothing. Every number on every page is:

1. Fetched **live** from pub.dev's public API at view time
2. Computed with **open-source** arithmetic (sum of the weekly array — that's it)
3. **Reproducible by anyone** in one command:

```bash
curl -s https://pub.dev/api/packages/dio/metrics \
  | jq '[.scorecard.weeklyVersionDownloads.totalWeeklyDownloads[]] | add'
```

If you can't verify a metric yourself, PubTrace doesn't display it. That's also why the headline metric is honestly labeled **"downloads — past 12 months"**: pub.dev's public API exposes exactly 52 trailing weeks, nothing older, so no tool can truthfully claim all-time totals. PubTrace shows you everything that's verifiable — and tells you where the data ends.

## Tech stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS, Framer Motion, Recharts
- Deployed on Vercel — all pub.dev calls happen server-side with short-lived caching
- No database. No auth. No tracking.

## Running locally

```bash
git clone https://github.com/seyifunmi92/pubtrace.git
cd pubtrace
npm install
npm run dev        # http://localhost:3000
```

## Testing

```bash
npm test               # unit + API tests (Vitest + MSW, fixture-based)
npm run test:coverage  # coverage report — domain logic is held at 100%
npm run test:contract  # live contract tests against pub.dev (also runs weekly in CI)
```

The contract suite exists because the `/metrics` endpoint is undocumented — if pub.dev ever changes its shape, a scheduled CI job fails loudly before users notice.

## Contributing

Issues and PRs welcome. If you're adding logic, add the test in the same PR — fixture-based, using the real payloads in `tests/fixtures/`.

## Disclaimer

PubTrace is not affiliated with Google or the Dart team. Flutter and Dart are trademarks of Google LLC. All data is fetched live from the public pub.dev API and remains subject to pub.dev's own terms.

## Author

Built by **Oluwaseyi Fatunmole** — a Dart package author who watched his own download count "vanish," and went digging.

🌐 [oluwaseyifatunmole.dev](https://oluwaseyifatunmole.dev) · ✉️ [foluwaseyi.dev@gmail.com](mailto:foluwaseyi.dev@gmail.com) · 🐙 [github.com/seyifunmi92](https://github.com/seyifunmi92)

## License

MIT