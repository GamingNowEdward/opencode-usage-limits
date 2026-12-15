# AGENTS.md

Development conventions for the `usage-limits` plugin, shared by humans and AI agents.

## Overview

An **OpenCode V2 TUI plugin** that shows the usage limits of the subscription behind the currently
selected model (5-hour / weekly / monthly) in the right sidebar, using each provider's official
usage endpoint.

- Supported providers: `opencode-go`, `cline-pass`, `commandcode`
- Shape: CLI/TUI plugin (`@opencode/plugin/tui`), Solid JSX source compiled to `dist/tui.js`
- **The published entry is compiled.** OpenCode only applies its Solid Babel transform to plugin files
  outside `node_modules`; an npm-installed `.tsx` would be transpiled by Bun alone and fail to resolve
  the injected `@opentui/solid/jsx-dev-runtime` (issue #2). `dist/tui.js` is committed and published, and
  `exports["./tui"]` points at it.

## Layout

```
usage-limits/
├─ tui.tsx        TUI plugin: slot registration, collapse, rendering, polling
├─ tui.ts         Local discovery entrypoint, re-exports tui.tsx (repo only, not published)
├─ index.ts       Server entrypoint (no-op) so either discovery path resolves
├─ core.ts        Pure logic: auth, API client, formatting, thresholds (no JSX)
├─ scripts/
│  └─ build.mjs   Compiles + bundles tui.tsx into dist/tui.js
├─ dist/
│  └─ tui.js      Built artifact; published as exports["./tui"] and committed to git
├─ preview.mjs    Offline preview: real key, real API, ANSI output
├─ package.json   exports map
├─ AGENTS.md      This file
├─ README.md      English README (default, also rendered on npm)
├─ README.zh-CN.md Simplified Chinese README
├─ CHANGELOG.md   Changelog (English)
├─ CHANGELOG.zh-CN.md Changelog (Simplified Chinese)
└─ LICENSE        MIT
```

Published files: `index.ts`, `dist/tui.js`, the READMEs, the CHANGELOGs and `LICENSE`. The `.tsx`
sources, `preview.mjs` and `scripts/` stay in the repository only.

## Technical constraints

- **The build step is mandatory and deliberately narrow.** `scripts/build.mjs` runs
  `babel-preset-solid { generate: "universal", moduleName: "@opentui/solid" }` over `tui.tsx`, then bundles
  with esbuild. Do not replace it with `esbuild --jsx=automatic`, and do not inline `solid-js` /
  `@opentui/solid` / `@opencode/plugin/tui` into the bundle: the host rewrites those *source-level*
  specifiers to its own runtime copies, and a second Solid instance breaks rendering.
- **Never publish `.tsx` again.** Files inside `node_modules` do not get the host's Solid transform, so any
  JSX in the published entry reintroduces issue #2. Run `npm run build` and commit `dist/tui.js`.
- **Do not use `@opencode-ai/plugin` (V1).** V2 uses `@opencode/plugin`.
- Stick to conservative `<box>` / `<text>` in the render layer. `<box>` supports `backgroundColor`,
  `flexGrow`, `onMouseUp`, and more; colours come from `context.theme` (`ResolvedTheme`).
- `core.ts` **must not** import JSX or Solid, so the preview script keeps running under plain Node.

## Implementation notes

| Concern | Convention |
| --- | --- |
| Ordering | `context.ui.slot({ prepend: "sidebar.content" })`; same-anchor claims coexist in plugin enable order |
| Colours | Green/yellow/red from the theme's semantic colours `text.feedback.{success,warning,error}.base` |
| Thresholds | `WARN_AT = 50`, `DANGER_AT = 80`, defined in `core.ts` |
| Window status | A provider status other than `ok` forces the danger colour and prints the status word next to the label |
| Partial readings | Fewer than `WINDOW_COUNT` windows renders `partial data · N/3` instead of silently dropping rows |
| ClinePass caps | Read live from `/users/me/plan` (`inferenceCapThreshold`); cached for 6h; never fails the usage fetch |
| Cap unit | Caps and `costUsd` share a unit: **1 unit = 1e-8 USD** (`CLINE_CAP_UNIT_USD`), calibrated against live data |
| OpenCode Go | Percentages only. The API reports percentages with no model context, and the official per-model dollar allowances change too often to hard-code: a stale table is worse than none, so this plugin deliberately ships no allowance data |
| Command Code | Percentages only. 5h/weekly come from `/alpha/billing/credits`; monthly is derived from `/alpha/usage/summary` (`totalMonthlyCredits`) plus `credits.monthlyCredits`, reset from `/alpha/billing/subscriptions`; `orgId` from `/alpha/whoami`; identity + subscription cached 6h; no hard-coded plan-id table (tiers change too often and credits are not dollars on every plan) |
| Limit overrides | `options.limits.<providerID>` is only a fallback for ClinePass when the plan read fails; OpenCode Go no longer takes dollar budgets |
| Credentials | `extractKey` accepts one credential object or an array (multiple accounts); `keyFromCredentials` picks the active entry for a provider and falls back to the first match |
| Transient failures | 429 / 5xx / network failures back off (double, capped at 5 min) and show `retry in Ns`; auth and shape errors do not |
| Freshness | The title row's right cell stays blank while data is fresh; the age (`2m`) appears in the warning colour only once the reading is older than 2.5 polling intervals (it shares the fixed-width cell with the spinner) |
| Progress track | The unfilled colour uses `theme.border.base` (`background.raised.base` matches the panel and disappears) |
| Collapse | Persisted via `context.storage.store("usage-limits.panel")`; title row `onMouseUp` + a command-palette command |
| Countdown | `↻ ` followed by the time, with a single space after the glyph |
| API key | Read live through `context.client.credential.list()` (v2 keeps credentials in `opencode.db`), with `auth.json` as a fallback; **never** write it to the repo or logs |
| Host usage API | If `context.client.experimental.usage.limits` exists, OpenCode Go uses it and needs no key; older hosts fall back to the Zen endpoint |

## Commands

```powershell
# Build the published bundle (also runs automatically on `npm pack` / `npm publish`)
npm run build
npm run dev          # rebuild on save

# Offline preview (real key, real endpoint, coloured output)
node preview.mjs
node preview.mjs cline-pass
node preview.mjs commandcode

# Config hot reload (local plugin edits may need a TUI restart)
opencode service restart
```

Log: `~/.local/share/opencode/log/opencode.log`, filter by `role=cli` and `plugin`.

## Release

Published to npm as `opencode-usage-limits` via **trusted publishing (OIDC)** — no npm token is stored
in the repository.

1. Bump `version` in `package.json` and turn the CHANGELOG's current section into a new dated one
   (`CHANGELOG.md` **and** `CHANGELOG.zh-CN.md`).
2. Run `npm run build` and commit `dist/tui.js` with the release commit — `prepack` rebuilds it during
   `npm publish`, and the workflow fails if the committed artifact is stale.
3. Commit, then tag and push:

   ```sh
   git tag vX.Y.Z
   git push origin main --tags
   ```

4. `.github/workflows/publish.yml` checks the tag against `package.json`, then runs `npm publish`
   over OIDC. Provenance is generated automatically.
5. After a successful publish the same workflow creates a GitHub Release for the tag with
   `--generate-notes` (it leaves an existing Release untouched, so a manual one is never overwritten).
   Replace the generated notes with a summary written from
   [`.github/release-notes-template.md`](./.github/release-notes-template.md): English block first,
   `---`, then the Simplified Chinese block. The job needs `contents: write` for this step.

   ```sh
   gh release edit vX.Y.Z --notes-file path/to/notes.md
   ```

Manual publishing still works (`npm publish --otp=…`), but **granular access tokens with bypass-2FA
no longer publish**; npm is retiring that path (target January 2027) in favour of trusted publishing.

## Change notes

- **The entrypoint a consumer loads is `dist/tui.js`, not `tui.tsx`.** The host resolves `<pkg>/tui`
  through `exports`, so a source edit has no effect until the bundle is rebuilt. During local development
  run `npm run dev`; the rebuilt `dist/tui.js` is the file the host watches.
- Saving the **bundle** hot reloads the plugin. OpenCode watches the local plugin path configured in
  `cli.json`: a change to `dist/tui.js` triggers a `plugin reconciliation` and reloads the module,
  so **no TUI restart is needed**. Verified against `~/.local/share/opencode/log/opencode.log`
  (file mtime matches the reconciliation timestamp to the second).
- Touching `cli.json` is *not* what triggers a reload; the plugin file save itself does.
- A TUI restart is only needed when the **module graph changes** (adding a new import to `tui.tsx` is fine —
  esbuild inlines it — but a change to the `external` list in `scripts/build.mjs` is not) or when a host
  API changes.
- Reloading re-runs `setup()`, so it also refetches usage on every save; module-level caches (e.g. the
  ClinePass cap cache and the Command Code metadata cache) are cleared by a reload.
- When changing an API field or the provider list, update `PROVIDERS` in `core.ts` and both READMEs.
- Every behaviour change must be recorded in **both** `CHANGELOG.md` and `CHANGELOG.zh-CN.md`, and the
  rebuilt `dist/tui.js` must be committed in the same change.

## Documentation

- Keep documents **bilingual as two files**, English first: `X.md` (English, default) + `X.zh-CN.md`
  (Simplified Chinese). `README.md` is also what npm renders on the package page, so English is the
  default everywhere. Link the two files to each other at the top and keep the content aligned.
- **When one artifact must carry both languages** (GitHub Release notes, issue replies, announcements),
  never alternate Chinese and English line by line. Split it into language blocks:
  - `## English` first, then `---`, then `## 简体中文`;
  - section headings in the matching language (`### Changed` / `### 变更`, `### Upgrade` / `### 升级`);
  - list several values as a nested bullet list instead of one long sentence;
  - write money as `$A / $B` with one space on each side of the slash;
  - finish with `**Full Changelog**: <compare link>`.
- Release notes must follow [`.github/release-notes-template.md`](./.github/release-notes-template.md).
- Link external references and keep original identifiers (provider IDs, endpoint paths) untranslated.

## Links

- [OpenCode V2 docs](https://opencode.ai/v2/docs/)
- [Build plugins](https://opencode.ai/v2/docs/build/plugins)
- [CLI plugins](https://opencode.ai/v2/docs/build/plugins/cli)
- [Configure plugins](https://opencode.ai/v2/docs/plugins)