/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS launcher for the Vitest preload. */
const {spawnSync} = require("node:child_process");
const {dirname, join} = require("node:path");

const preload = join(__dirname, "use-app-react.cjs").replaceAll("\\", "/");
const cli = join(dirname(require.resolve("vitest/package.json")), "vitest.mjs");
const result = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_OPTIONS: [process.env.NODE_OPTIONS, `--require="${preload}"`].filter(Boolean).join(" "),
  },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
