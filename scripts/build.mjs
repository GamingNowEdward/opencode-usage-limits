// Compiles the TUI source into `dist/tui.js`, the entrypoint that npm consumers load.
//
// Why a build step exists at all:
// OpenCode only runs its Solid Babel transform (generate: "universal", moduleName
// "@opentui/solid") on plugin files that live *outside* node_modules. An
// npm-installed `.tsx` is therefore transpiled by Bun alone, which injects an
// `@opentui/solid/jsx-dev-runtime` import that is resolved natively relative to
// the package — and fails, because `@opentui/solid` is an optional peer that npm
// never installs next to the package. Shipping pre-compiled JS removes the
// injected import entirely: the output imports `@opentui/solid` directly, and the
// host rewrites that specifier to its own runtime copy.
//
// Usage:
//   node scripts/build.mjs           one-off build
//   node scripts/build.mjs --watch   rebuild dist/tui.js on source changes
import { readFile } from "node:fs/promises"
import { transformAsync } from "@babel/core"
import presetSolid from "babel-preset-solid"
import presetTypeScript from "@babel/preset-typescript"
import { build, context } from "esbuild"

/** Packages the host provides; they must stay as imports so the host can map them. */
const HOST_RUNTIME = ["@opencode/plugin/tui", "@opentui/solid", "solid-js"]

/** Babel pass: TypeScript + Solid JSX, matching the transform OpenCode applies to local plugins. */
const solidPlugin = {
  name: "opencode-solid",
  setup(builder) {
    builder.onLoad({ filter: /\.[cm]?[jt]sx?$/ }, async (args) => {
      const source = await readFile(args.path, "utf8")
      const result = await transformAsync(source, {
        filename: args.path,
        configFile: false,
        babelrc: false,
        sourceMaps: false,
        presets: [
          [presetTypeScript, { allowDeclareFields: true }],
          [presetSolid, { generate: "universal", moduleName: "@opentui/solid" }],
        ],
      })
      return { contents: result?.code ?? source, loader: "js" }
    })
  },
}

const options = {
  entryPoints: ["tui.tsx"],
  outfile: "dist/tui.js",
  bundle: true,
  format: "esm",
  platform: "node",
  target: "esnext",
  // The host rewrites these specifiers to its own copies; bundling them would
  // create a second Solid instance and break rendering.
  external: [...HOST_RUNTIME, ...HOST_RUNTIME.map((specifier) => `${specifier}/*`)],
  plugins: [solidPlugin],
  legalComments: "none",
  logLevel: "info",
}

if (process.argv.includes("--watch")) {
  const ctx = await context(options)
  await ctx.watch()
  console.log("watching tui.tsx -> dist/tui.js")
} else {
  await build(options)
  await assertPublishable()
}

/**
 * Guard the two properties the host depends on: the bundle must import the
 * runtime packages by name (so they can be rewritten) and must not contain any
 * leftover JSX runtime call, which is what broke 0.3.1 on npm installs.
 */
async function assertPublishable() {
  const output = await readFile("dist/tui.js", "utf8")
  const problems = []
  if (!/from\s*"@opentui\/solid"/.test(output)) problems.push(`no "@opentui/solid" import`)
  if (!/from\s*"solid-js"/.test(output)) problems.push(`no "solid-js" import`)
  if (!/from\s*"@opencode\/plugin\/tui"/.test(output)) problems.push(`no "@opencode/plugin/tui" import`)
  if (/jsx-dev-runtime|jsx-runtime|_jsx\(|jsxDEV/.test(output)) problems.push("contains a JSX runtime call")
  if (!/\bexport\s*\{[\s\S]*\bdefault\b/.test(output)) problems.push("no default export")
  if (problems.length > 0) {
    throw new Error(`dist/tui.js is not publishable: ${problems.join("; ")}`)
  }
  console.log("dist/tui.js verified")
}

