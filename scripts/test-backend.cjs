const {spawnSync} = require("node:child_process");
const {randomBytes} = require("node:crypto");

const result = spawnSync(process.execPath, [require.resolve("jest/bin/jest"), ...process.argv.slice(2)], {
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: "test",
    MONGO_URI: "",
    JWT_SECRET: randomBytes(32).toString("hex"),
    RESEND_API_KEY: "re_test_only_no_network",
    LANDING_BASE_URL: "http://127.0.0.1:3000",
  },
  windowsHide: true,
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
