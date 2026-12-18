import dotenv from "dotenv";

dotenv.config();

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import app from "./app";
import { apiCors } from "./middleware/cors.middleware";
import { connectDB, databaseConnected, pingDatabase } from "./config/database";

const STARTUP_TIMEOUT_MS = 60_000;

function health(request: IncomingMessage, response: ServerResponse, status: number, message: string) {
  apiCors(request, response, () => {
    response.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    response.end(JSON.stringify({ message }));
  });
}

export function createStartupServer({
  initialize = connectDB,
  connected = databaseConnected,
  ping = pingDatabase,
  timeoutMs = STARTUP_TIMEOUT_MS,
} = {}) {
  let initialized = false;
  const server = createServer((request, response) => {
    const path = request.url?.split("?")[0];
    const isProbe = request.method === "GET" || request.method === "HEAD";
    if (isProbe && path === "/livez") return health(request, response, 200, "Process listening");

    if (!initialized || !connected()) return health(request, response, 503, "Database not ready");
    if (isProbe && (path === "/readyz" || path === "/")) {
      void ping().then(
        () => path === "/" ? app(request, response) : health(request, response, 200, "Database ready"),
        () => health(request, response, 503, "Database not ready"),
      );
      return;
    }
    app(request, response);
  });

  async function initializeDatabase() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.resolve().then(initialize),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            console.error(`[startup] Database and required index initialization exceeded ${timeoutMs} ms`);
            reject(new Error("Database startup deadline exceeded"));
          }, timeoutMs);
        }),
      ]);
      initialized = true;
    } finally {
      clearTimeout(timer);
    }
  }

  return { server, initializeDatabase };
}

if (require.main === module) {
  const port = Number(process.env.PORT ?? 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error("[startup] PORT must be an integer from 1 to 65535");
    process.exit(1);
  }

  const { server, initializeDatabase } = createStartupServer();
  server.once("error", (error: NodeJS.ErrnoException) => {
    console.error("[startup] HTTP listener failed", { code: error.code ?? "unknown" });
    process.exit(1);
  });
  server.listen(port, "0.0.0.0", () => {
    console.log(`[startup] HTTP listening on 0.0.0.0:${port}. Waiting for database readiness`);
    void initializeDatabase().then(
      () => console.log("[startup] Database and required indexes ready"),
      () => {
        console.error("[startup] Database initialization failed. See preceding startup phase");
        process.exit(1);
      },
    );
  });
}
