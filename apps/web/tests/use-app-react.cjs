/* eslint-disable @typescript-eslint/no-require-imports -- Synchronous preload for hoisted CommonJS dependencies. */
const {createRequire, registerHooks} = require("node:module");
const {join} = require("node:path");
const {pathToFileURL} = require("node:url");

const appRequire = createRequire(join(__dirname, "..", "package.json"));
const endpoints = [
  "react", "react/jsx-runtime", "react/jsx-dev-runtime",
  "react-dom", "react-dom/client", "react-dom/server", "react-dom/test-utils",
];
const routes = new Map(endpoints.map(name => [name, appRequire.resolve(name)]));
registerHooks({
  resolve(specifier, context, nextResolve) {
    // Hoisted CommonJS dependencies need the same actual module as the app and renderer.
    const filename = routes.get(specifier);
    if (!filename) return nextResolve(specifier, context);
    return nextResolve(context.conditions.includes("require") ? filename : pathToFileURL(filename).href, context);
  },
});
