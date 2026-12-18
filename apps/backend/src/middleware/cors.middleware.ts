import cors from "cors";

const productionOrigins = [
  "https://www.veci-latin.com",
  "https://veci-latin.com",
  "https://veci-web-app.vercel.app",
  "https://veci-admin-eta.vercel.app",
  "https://veci-admin-git-main-ndrss-projects.vercel.app",
];

const localOrigins = [3000, 3001, 3200, 8081].flatMap(port => [
  `http://localhost:${port}`,
  `http://127.0.0.1:${port}`,
]);

const configuredOrigins = (process.env.CORS_ALLOWED_ORIGINS ?? "").split(",").map(value => value.trim()).filter(value => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.origin === value;
  } catch {
    return false;
  }
});

export const apiCors = cors({
  origin: [...productionOrigins, ...localOrigins, ...configuredOrigins],
  exposedHeaders: ["Retry-After"],
});
