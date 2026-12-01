const INSTAGRAM_HOSTS = new Set(["instagram.com", "www.instagram.com"]);

export function getSafeInstagramUrl(value?: string): string | undefined {
  const input = value?.trim();
  if (!input) return undefined;

  if (/^https?:\/\//i.test(input)) {
    try {
      const url = new URL(input);
      return url.protocol === "https:" && INSTAGRAM_HOSTS.has(url.hostname.toLowerCase())
        ? url.toString()
        : undefined;
    } catch {
      return undefined;
    }
  }

  const handle = input.replace(/^@/, "");
  if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) return undefined;
  return `https://www.instagram.com/${encodeURIComponent(handle)}/`;
}
