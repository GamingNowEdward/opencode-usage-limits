# Changelog

All notable changes to `usage-limits` are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/).

[English](./CHANGELOG.md) · [简体中文](./CHANGELOG.zh-CN.md)

## 0.4.0 - 2026-12-16

### Added

- **Command Code (`commandcode`) support.** Selecting a Command Code model now shows its three usage
  windows in the sidebar:
  - **5 hours / Weekly** come from `GET /alpha/billing/credits` (`windowLimits.fiveHour` / `.weekly`,
    `used / cap`, reset at `resetAt`, and the `exceeded` flag rendered as `limited`).
  - **Monthly** is derived from the remaining included credits (`credits.monthlyCredits`) plus the
    billing-period spend in `GET /alpha/usage/summary` (`totalMonthlyCredits`), with the reset time from
    `GET /alpha/billing/subscriptions` (`currentPeriodEnd`). No plan-id table is hard-coded, so tier changes
    cannot make the denominator stale.
  - **Percentages only**, like OpenCode Go: Command Code credits are usage-value units rather than dollars
    on several plans, so no `$` amounts are shown.
  - Org accounts pass the `orgId` returned by `GET /alpha/whoami`; identity and subscription metadata are
    cached for 6 hours. If the monthly inputs are unavailable the panel falls back to the 5-hour + weekly
    windows and flags partial data.
- `COMMAND_CODE_API_KEY` is accepted as an environment variable alias (the generic `COMMANDCODE_API_KEY`
  keeps working).
- `toMs` now treats numeric timestamps below `1e12` as epoch seconds and converts them to milliseconds.
- `preview.mjs` defaults to every configured provider and catches per-provider errors instead of aborting;
  `node preview.mjs commandcode` previews the new source.

### Notes

- Command Code's usage endpoints are its CLI's internal `/alpha` routes, not the documented Provider API;
  they may change without notice.
- On Command Code's **Go** plan the included credits do not pay for Provider API requests (API calls need
  extra credits), so the panel is mainly meaningful for GOAT / Pro / Max / Team plans.

## 0.3.4 - 2026-12-01

### Removed

- **Removed the OpenCode Go per-model allowance line.** The official monthly allowances per model change
  too often — several rows moved within November 2026 alone — so a hard-coded table is always one release
  behind and a stale dollar figure is worse than none. OpenCode Go now shows **percentages, progress bars
  and reset countdowns only**. ClinePass keeps `used / limit`, because those caps are read live from
  `/users/me/plan` and never hard-coded.
- Dropped the supporting code: `GO_MODEL_ALLOWANCE`, `PlanTier`, `modelAllowance()` and their rendering in
  both the TUI and the offline preview. The `model` CLI argument of `preview.mjs` is gone with it.

### Docs

- Repository docs now default to **English**: `README.md` and `CHANGELOG.md` are English, with
  `README.zh-CN.md` and `CHANGELOG.zh-CN.md` as the Simplified Chinese translations.

## 0.3.3 - 2026-11-05

### Changed

- **Go allowance table synced with the official 2026-11 table**
  ([docs](https://opencode.ai/v2/docs/console/go/)): **DeepSeek V4.1 Flash is now $100/month**
  (Go Plus $200, up from $80/$160) — the only price change in this release.
- **Six models added**: `gemini-4-argon` ($30/$120), `kimi-k3.1-pro` ($15/$60),
  `minimax-m3.1-flash` ($20/$80), `hy4` ($60/$240), plus `beam-free` and `iceman-contributor-free` (free).
- **`step-5-preview-free` corrected to `step-5-preview`**: the model is paid now ($15/$60), so showing `∞`
  was wrong.
- **Six delisted models removed**: `grok-4.6`, `space-bunny`, `minimax-m2.7`, `deepseek-v4-flash`,
  `deepseek-v4-flash-vision-exp`, `longcat-2.5-preview-free`. Unknown models keep rendering `—`.
- The table is now **sorted by model ID** so it can be diffed against the docs page; the source link in
  the comment points at `https://opencode.ai/v2/docs/console/go/`.
- Go Teams (Go + $5 per model) is not part of the reference line, which keeps showing `$Go/$Go Plus`.

## 0.3.2 - 2026-11-05

### Fixed

- **The plugin failed to load entirely when installed from npm**
  ([#2](https://github.com/GamingNowEdward/opencode-usage-limits/issues/2)): 0.3.1 shipped raw `.tsx`
  source, but OpenCode only runs its own Solid Babel transform on plugin files that live **outside**
  `node_modules`. In an npm-installed plugin directory the source is transpiled by Bun alone, which
  injects an `@opentui/solid/jsx-dev-runtime` import from the `@jsxImportSource` pragma. That injection
  happens *after* the host rewrote the source imports, so it falls back to Bun's native resolution —
  and `@opentui/solid` is an optional peer that npm never installs. The result was a `stage=load`
  failure: no sidebar block and no entry in the plugin list. The package now ships **compiled output**:
  `tui.tsx` is compiled with `babel-preset-solid { generate: "universal", moduleName: "@opentui/solid" }`
  and bundled into `dist/tui.js`, which `exports["./tui"]` points at. The artifact only contains explicit
  `@opentui/solid` / `solid-js` / `@opencode/plugin/tui` imports, which the host rewrites to its own runtime.

### Changed

- Added `scripts/build.mjs` (`npm run build`; `npm run dev` watches), run automatically before publishing
  through `prepack`.
- The published package no longer contains `tui.tsx` / `tui.ts` / `core.ts`, only `dist/tui.js` and
  `index.ts`. The `.tsx` source stays in the repository for local development.

### Thanks

- Thanks to [@third774](https://github.com/third774) for reporting the problem, pinpointing the injected
  JSX runtime path, and verifying the compiled-output approach — 0.3.2 adopts that option.

## 0.3.1 - 2026-10-26

### Fixed

- **The panel broke once OpenCode v2.1 moved credentials**: v2 migrated login credentials from
  `auth.json` to the `credential` table in `opencode.db`, but the plugin still read `auth.json`, so
  selecting OpenCode Go always showed `API key not found`. Keys are now read through
  `context.client.credential.list()`, with `auth.json` as a fallback only.
- **Prefer the host usage endpoint**: when the host exposes `GET /api/experimental/usage/limits`,
  OpenCode Go uses that payload directly (no key at all); older releases fall back to the Zen endpoint.
- `preview.mjs` now reads credentials from `opencode.db` too, so the panel can be verified without the TUI.

## 0.3.0 - 2026-10-13

### Changed

- **OpenCode Go now shows percentages only.** The official allowances are **per model** ($15–$80, plus a
  Go Plus tier), so the old flat `$12/$30/$60` no longer holds. Measurement also shows the percentage
  cannot be turned into dollars: 84% monthly corresponded to $49.27 of actual 30-day spend, implying a
  ~$59 allowance rather than $80. The `used / limit` row is therefore gone for Go.
- **New allowance reference line** at the bottom of the panel, showing the selected model and its
  allowance (`deepseek-v4.1-flash  $80/$160`) so you can tell how expensive the model is. The built-in
  table covers the official **31 models**; unknown models show `—` and free models show `∞`. This line is
  purely informational and takes no part in any calculation.
- The `limits` option is narrowed to a **ClinePass-only fallback** (used when the plan read fails);
  OpenCode Go no longer accepts dollar budgets.
- **ClinePass is unchanged**: caps are still read live from `/users/me/plan` and `used / limit` stays accurate.

### Fixed

- `formatUsd` threw `Cannot read properties of undefined` when a window had no limit; the amount text is
  now computed safely instead of relying on a `<Show>` guard to prevent evaluation.

## 0.2.1 - 2026-10-06

### Docs

- Added npm version / downloads / license / OpenCode version badges to the README.
- Added a "Requirements" section (OpenCode v2.0.0+, a connected subscription, reachable usage endpoints).
- This release is the first automated publish through GitHub Actions + OIDC trusted publishing.

## 0.2.0 - 2026-10-06

### Added

- Added the [MIT](./LICENSE) license file.
- **ClinePass spend display**: reads `inferenceCapThreshold` from `GET /users/me/plan` and shows
  `used / limit` like OpenCode Go. The unit was calibrated against live data: caps and `costUsd`
  share a unit, **1 unit = 1e-8 USD** ($10 / $25 / $50). Caps are cached for 6 hours and a failed
  read never affects the usage reading itself.
- **Partial-data notice**: shows `partial data · N/3 windows` when fewer windows are returned.
- **Rate-limit backoff**: 429 / 5xx / network failures back off exponentially (capped at 5 minutes) and
  the error line shows `retry in Ns`; auth and shape errors are not retried. Polling moved from a fixed
  `setInterval` to result-driven `setTimeout` scheduling.
- **Configurable budgets**: a new `limits` option overrides the built-in budgets
  (e.g. `{ "opencode-go": { "monthly": 100 } }`); it is also the fallback when a ClinePass plan read fails.
- **Minimal re-render**: the window list moved from `<For>` to `<Index>`, so a usage refresh no longer
  destroys and rebuilds the three rows; the tick moved from every second to **minute boundaries**
  (second-precision only while a retry countdown is on screen); countdown and age text are wrapped in
  `createMemo` so unchanged text is never written to the DOM; the title row's right side is now a
  **fixed-width cell**, removing the layout jitter on each refresh. Update frequency drops from 4 spots
  per second to once a minute.
- **Freshness only shown when stale**: the title row's right cell stays blank while data is fresh; the
  age (`2m` / `5m`) appears only once the reading is older than 2.5 polling intervals (~75s), in the
  warning colour. The previously always-on `now` label is gone.

### Fixed

- **Usage request dropped when switching models**: the in-flight guard is now tracked
  **per provider** instead of a single global boolean. Previously, if a request was still in
  flight, the request for the newly selected provider was skipped and the panel only refreshed on
  the next poll (up to 30 seconds later). It now fires immediately, and the stale response is
  dropped by the provider check so it cannot pollute the panel.
- **Window status ignored**: each OpenCode Go window carries a `status` field that was previously
  read as a percentage only. A non-`ok` status now forces the danger colour and prints the status
  word, instead of showing a disabled window as healthy.
- **Missing windows silently dropped**: if one of the three windows was absent the row simply
  disappeared with no warning; incomplete readings are now called out explicitly.
- **Multiple credentials**: `extractKey` only handled a single credential object, so an `auth.json`
  holding an array (several accounts/connections) resolved to no key at all; it now takes the first
  usable one.

## 0.1.0 - 2026-10-06

Initial release.

### Added

- Sidebar usage block supporting **OpenCode Go** (`opencode-go`) and **ClinePass** (`cline-pass`).
- Three rolling windows: **5 hours / weekly / monthly**, with percentage, progress bar and reset countdown.
- OpenCode Go additionally shows the `used / limit` amount ($12 / $30 / $60).
- Green / yellow / red usage indication: < 50% green, 50–79% yellow, ≥ 80% red.
- Collapsible panel: click the title row to collapse to one line, toggle via the command palette
  command **Toggle usage panel**; the state is persisted.
- The API key is read live from OpenCode's `auth.json`; the plugin stores no credentials.
- `refreshMs` option (default 30000 ms).
- Nothing is rendered for other providers, so the sidebar is never taken up needlessly.
- Offline preview script [`preview.mjs`](./preview.mjs).

### Changed

- The sidebar claim now uses `prepend`, placing the block between the cache stats, Context and MCP.
- The normal state colour moved from the theme's primary colour to the theme's `success` (green),
  giving a consistent semantic green / yellow / red set.
- The unfilled progress track moved from `background.raised.base` to `border.base`, so it no longer
  blends into the panel background.
- The reset countdown label is uniformly `↻ ` (a single space after the glyph).
- Thresholds changed from 70 / 90 to **50 / 80**.

### Notes

- The usage endpoints are provider **undocumented** APIs and their fields may change at any time;
  on error the block shows an error line and keeps the last data.
- The ClinePass endpoint returns percentages only, so no dollar amount is shown.