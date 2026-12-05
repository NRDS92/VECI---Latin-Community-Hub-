const {spawn} = require("node:child_process");
const {createServer} = require("node:http");
const path = require("node:path");

const host = "127.0.0.1";
const webPort = 3100;
const proxyPort = 5100;
const webOrigin = `http://${host}:${webPort}`;
const productionOrigin = "https://veci-api-pm1e.onrender.com";

const lists = new Map([
  ["/api/v1/discover", "type city category search date lat lng page limit"],
  ["/api/v1/discover/categories", ""],
  ["/api/v1/discover/suggestions", "search query q type city limit"],
  ["/api/v1/public/events", "cityId category excludeEntityId limit"],
  ["/api/v1/public/businesses", "cityId category excludeEntityId limit"],
  ["/api/v1/freelancers", "cityId category search cursor limit"],
  ["/api/v1/communities/discover", "cityId interest cursor limit"],
]);

const p7Path = "/api/v1/communities/v2/discover";
const p7MediaType = "application/vnd.veci.community-discover.p7+json";

function publicRead(target, p7Enabled) {
  const match = /^(\/api\/v1\/[a-zA-Z0-9/_-]+)(?:\?([^#]*))?$/.exec(target);
  if (!match || target.length > 2000) return null;
  const [, pathname, query] = match;
  const slug = "[a-zA-Z0-9_-]+";
  let fields = lists.get(pathname);
  if (p7Enabled && pathname === p7Path) fields = "cityId categoryId scopeKind search cursor limit";
  if (new RegExp(`^/api/v1/(public/content|communities/slug|freelancers/slug)/${slug}$`).test(pathname)) fields = "";
  if (/^\/api\/v1\/public\/communities\/[a-fA-F0-9]{24}\/events$/.test(pathname)) fields = "limit";
  if (fields === undefined) return null;
  const allowed = new Set(fields.split(" ").filter(Boolean));
  const upstream = new URL(pathname, productionOrigin);
  for (const [key, value] of new URLSearchParams(query)) {
    if (!allowed.has(key) || upstream.searchParams.has(key) || value.length > 200) return null;
    upstream.searchParams.set(key, value);
  }
  return upstream;
}

function createPreviewProxy(requestUpstream = fetch, p7Enabled = false) {
  return createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const fail = (status, message) => {
      res.statusCode = status;
      res.end(JSON.stringify({success: false, message}));
    };

    const origin = req.headers.origin;
    if (origin && origin !== webOrigin) return fail(403, "Preview origin is not allowed");
    if (origin) {
      res.setHeader("Access-Control-Allow-Origin", webOrigin);
      res.setHeader("Vary", "Origin");
    }
    if (req.method !== "GET") return fail(405, "Production preview allows public GET requests only");
    const url = publicRead(req.url ?? "", p7Enabled);
    if (!url) return fail(404, "This operation is unavailable in production preview");

    try {
      const p7 = url.pathname === p7Path;
      const upstream = await requestUpstream(url, {
        method: "GET",
        headers: {Accept: p7 ? p7MediaType : "application/json"},
        redirect: "error",
        credentials: "omit",
        signal: AbortSignal.timeout(45000),
      });
      const mediaType = upstream.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
      const expected = p7 && upstream.ok ? p7MediaType : "application/json";
      if (mediaType !== expected) return fail(502, "Production returned an unexpected representation");
      const payload = await upstream.json();
      res.setHeader("Content-Type", expected + "; charset=utf-8");
      res.statusCode = upstream.status;
      res.end(JSON.stringify(payload));
    } catch {
      fail(502, "Public production API is temporarily unavailable");
    }
  });
}

async function main() {
  const web = path.resolve(__dirname, "../apps/web");
  let p7Enabled = false;
  if (process.env.VECI_PREVIEW_ENABLE_P7 === "1") {
    const {CommunityDiscoverP7ResponseSchema} = require("@ndrs92/contracts");
    const url = new URL(p7Path, productionOrigin);
    url.searchParams.set("limit", "1");
    const check = async () => {
      const response = await fetch(url, {
        method: "GET", headers: {Accept: p7MediaType}, redirect: "error", credentials: "omit",
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok || response.headers.get("content-type")?.split(";")[0].trim() !== p7MediaType) {
        throw new Error("Production P7 is unavailable");
      }
      return CommunityDiscoverP7ResponseSchema.parse(await response.json()).data;
    };
    try {
      const page = await check();
      url.searchParams.set("search", Array.from(page.items[0]?.name ?? "veci").slice(0, 40).join(""));
      await check();
      p7Enabled = true;
    } catch {
      console.warn("Production P7 could not be verified. The legacy Communities directory remains available.");
    }
  }
  const proxy = createPreviewProxy(fetch, p7Enabled);
  await new Promise((resolve, reject) => {
    proxy.once("error", reject);
    proxy.listen(proxyPort, host, resolve);
  });
  const env = {
    ...process.env,
    NODE_ENV: "production",
    NEXT_PUBLIC_API_URL: `http://${host}:${proxyPort}/api/v1`,
    NEXT_PUBLIC_PRODUCTION_PREVIEW: "true",
    NEXT_PUBLIC_COMMUNITY_DISCOVER_ENABLED: String(p7Enabled),
    NEXT_PUBLIC_GEOAPIFY_API_KEY: "",
    NEXT_PUBLIC_GOOGLE_CLIENT_ID: "",
    NEXT_PUBLIC_GA_MEASUREMENT_ID: "",
    NEXT_TELEMETRY_DISABLED: "1",
  };
  const next = require.resolve("next/dist/bin/next", {paths: [web]});
  let child;
  const run = args => new Promise((resolve, reject) => {
    child = spawn(process.execPath, [next, ...args], {cwd: web, env, stdio: "inherit", windowsHide: true});
    child.once("error", reject);
    child.once("exit", code => resolve(code ?? 1));
  });
  const stop = () => { child?.kill(); proxy.close(); };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  try {
    const built = await run(["build", "--webpack"]);
    if (built) { process.exitCode = built; return; }
    console.log(`Read-only production preview: ${webOrigin}/en`);
    process.exitCode = await run(["start", "--hostname", host, "--port", String(webPort)]);
  } finally { proxy.close(); }
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });

module.exports = {createPreviewProxy};
