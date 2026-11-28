import crypto from "node:crypto";

const SESSION_COOKIE = "bsid";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const VIEW_DEDUP_SECONDS = 60 * 60 * 24;

const isProduction = process.env.NODE_ENV === "production";

const COMMON_COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: isProduction,
  path: "/",
};

const viewKey = (blogId: string) => `bv_${blogId}`;
const favoriteKey = (blogId: string) => `bf_${blogId}`;

export interface ElysiaCookieJar {
  [key: string]:
    | {
        value?: unknown;
        set: (opts: Record<string, unknown>) => void;
        remove: () => void;
      }
    | undefined;
}

export function getOrCreateSessionId(cookie: ElysiaCookieJar): string {
  const existing = cookie[SESSION_COOKIE]?.value;
  if (typeof existing === "string" && existing.length > 0) return existing;

  const fresh = crypto.randomUUID();
  cookie[SESSION_COOKIE]?.set({
    value: fresh,
    ...COMMON_COOKIE_OPTS,
    maxAge: ONE_YEAR_SECONDS,
  });
  return fresh;
}

export function markViewedOnce(cookie: ElysiaCookieJar, blogId: string): boolean {
  const key = viewKey(blogId);
  if (cookie[key]?.value) return true;

  cookie[key]?.set({
    value: "1",
    ...COMMON_COOKIE_OPTS,
    maxAge: VIEW_DEDUP_SECONDS,
  });
  return false;
}

export function hasFavorited(cookie: ElysiaCookieJar, blogId: string): boolean {
  return Boolean(cookie[favoriteKey(blogId)]?.value);
}

export function toggleFavorite(cookie: ElysiaCookieJar, blogId: string): boolean {
  const key = favoriteKey(blogId);
  if (cookie[key]?.value) {
    cookie[key]?.set({
      value: "",
      ...COMMON_COOKIE_OPTS,
      maxAge: 0,
    });
    return false;
  }

  cookie[key]?.set({
    value: "1",
    ...COMMON_COOKIE_OPTS,
    maxAge: ONE_YEAR_SECONDS,
  });
  return true;
}

export function hashIdentifier(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex").slice(0, 32);
}

export function getRequestIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  return "unknown";
}
