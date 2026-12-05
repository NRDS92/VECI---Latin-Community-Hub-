const {spawn, execFileSync} = require("node:child_process");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const host = "127.0.0.1";
const apiPort = Number(process.env.VECI_LOCAL_API_PORT ?? 5000);
if (!Number.isInteger(apiPort) || apiPort < 1024 || apiPort > 65535) throw new Error("Invalid local API port");
const api = `http://${host}:${apiPort}`;
const web = `http://${host}:3000`;
const apps = ["backend", "web", "admin", "mobile"];
const selected = process.argv.slice(2);
if (selected.some(app => !apps.includes(app))) {
  throw new Error("Choose backend, web, admin or mobile");
}
const targets = selected.length ? [...new Set(selected)] : apps;
const children = [];
const env = {
  ...process.env,
  NODE_ENV: "development",
  NEXT_PUBLIC_PRODUCTION_PREVIEW: "false",
  NEXT_PUBLIC_COMMUNITY_DISCOVER_ENABLED: "true",
  VECI_LOCAL_API_PORT: String(apiPort),
  NEXT_PUBLIC_API_URL: `${api}/api/v1`,
  EXPO_PUBLIC_API_URL: api,
  LANDING_BASE_URL: web,
  PUBLIC_SITE_URL: web,
  NEXT_PUBLIC_GOOGLE_CLIENT_ID: "local-fixture.apps.googleusercontent.com",
  NEXT_PUBLIC_GEOAPIFY_API_KEY: "",
  EXPO_PUBLIC_GEOAPIFY_API_KEY: "",
  NEXT_PUBLIC_GA_MEASUREMENT_ID: "",
  EXPO_OFFLINE: "1",
  EXPO_NO_TELEMETRY: "1",
  NEXT_TELEMETRY_DISABLED: "1",
};

let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill();
}
function launch(args, cwd = root) {
  const child = spawn(process.execPath, args, {cwd, env, stdio: "inherit", windowsHide: true});
  children.push(child);
  child.on("error", error => { console.error(error); stop(1); });
  child.on("exit", code => stop(code ?? 1));
}
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

if (targets.includes("backend")) {
  execFileSync(process.execPath, [require.resolve("typescript/bin/tsc")], {cwd: root, stdio: "inherit"});
  launch([path.join(__dirname, "dev-backend.cjs")]);
}
for (const [app, port] of [["web", "3000"], ["admin", "3001"]]) {
  if (!targets.includes(app)) continue;
  const cwd = path.join(root, "apps", app);
  launch([require.resolve("next/dist/bin/next", {paths: [cwd]}), "dev", "--webpack", "--hostname", host, "--port", port], cwd);
}
if (targets.includes("mobile")) {
  const cwd = path.join(root, "apps", "mobile");
  console.log(`For Android, run adb reverse tcp:${apiPort} tcp:${apiPort} and adb reverse tcp:8081 tcp:8081.`);
  launch([require.resolve("expo/bin/cli", {paths: [cwd]}), "start", "--localhost", "--port", "8081"], cwd);
}
