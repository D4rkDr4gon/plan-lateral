// Compiles tui.tsx to tui.js: opencode does not compile JSX inside node_modules, where an installed plugin lives.
import { readFileSync, writeFileSync } from "node:fs"
import { transformSync } from "@babel/core"
import solid from "babel-preset-solid"
import typescript from "@babel/preset-typescript"

const source = new URL("./tui.tsx", import.meta.url)
const { code } = transformSync(readFileSync(source, "utf8"), {
  filename: "tui.tsx",
  babelrc: false,
  configFile: false,
  presets: [[solid, { moduleName: "@opentui/solid", generate: "universal" }], [typescript]],
})
writeFileSync(new URL("./tui.js", import.meta.url), `// Generated from tui.tsx by "npm run compile". Do not edit.\n${code}\n`)
