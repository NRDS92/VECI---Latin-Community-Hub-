const assert = require("node:assert/strict");
const {once} = require("node:events");
const {test} = require("node:test");
const {createPreviewProxy} = require("./dev-preview.cjs");

test("preview forwards only anonymous public reads to the fixed production origin", async () => {
  const calls = [];
  const server = createPreviewProxy(async (url, options) => {
    calls.push({url: String(url), options});
    return Response.json({success: true, data: []});
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const route = "/api/v1/public/events";
    for (const method of ["POST", "PUT", "PATCH", "DELETE", "OPTIONS"]) {
      assert.equal((await fetch(base + route, {method})).status, 405);
    }
    for (const denied of [
      "/api/v1/verify/token", "/api/v1/admin/events", "/api/v1/events/id/view",
      "/api/v1/communities/v2/discover", "/api/v1/users/me", route + "?_method=POST",
      route + "?limit=1&limit=2", "/api/v1/public/content/%2f..%2fadmin",
    ]) {
      assert.equal((await fetch(base + denied)).status, 404);
    }
    assert.equal((await fetch(base + route, {headers: {Origin: "https://example.test"}})).status, 403);
    assert.equal(calls.length, 0);
    const response = await fetch(base + route + "?limit=2", {headers: {
      Origin: "http://127.0.0.1:3100", Authorization: "Bearer fixture", Cookie: "token=fixture",
      "X-HTTP-Method-Override": "DELETE",
    }});
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("access-control-allow-origin"), "http://127.0.0.1:3100");
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "https://veci-api-pm1e.onrender.com/api/v1/public/events?limit=2");
    assert.equal(calls[0].options.method, "GET");
    assert.equal(calls[0].options.redirect, "error");
    assert.equal(calls[0].options.credentials, "omit");
    assert.deepEqual(calls[0].options.headers, {Accept: "application/json"});
  } finally {
    server.close();
    await once(server, "close");
  }
});

test("opted-in preview requires upstream P7 and uses the fixed media type", async () => {
  const media = "application/vnd.veci.community-discover.p7+json";
  const accepted = [];
  const server = createPreviewProxy(async (url, options) => {
    accepted.push(options.headers.Accept);
    return new Response("{}", {headers: {"content-type": url.searchParams.has("search") ? "application/json" : media}});
  }, true);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const url = `http://127.0.0.1:${server.address().port}/api/v1/communities/v2/discover`;
    const valid = await fetch(url);
    assert.equal(valid.headers.get("content-type").split(";")[0], media);
    assert.equal((await fetch(url + "?search=preview")).status, 502);
    assert.deepEqual(accepted, [media, media]);
  } finally {
    server.close();
    await once(server, "close");
  }
});
