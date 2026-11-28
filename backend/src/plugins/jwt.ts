import { jwt } from "@elysiajs/jwt";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { users } from "../db/schema";

export const SESSION_COOKIE = "dedypry_session";
export const AUTH_SECRET =
  process.env.AUTH_SECRET || "dev-only-dedypry-secret-change-in-production";

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

const isProduction = process.env.NODE_ENV === "production";

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: isProduction,
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
};

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string | null;
  role: "ADMIN" | "EDITOR";
  avatarUrl: string | null;
}

export interface JwtSigner {
  sign: (payload: Record<string, string | number>) => Promise<string>;
  verify: (
    token?: string
  ) => Promise<false | Record<string, string | number | undefined>>;
}

export const jwtPlugin = jwt({
  name: "jwt",
  secret: AUTH_SECRET,
});

export async function getAuthenticatedUser(
  cookieMap: Record<string, { value?: unknown } | undefined>,
  jwtSigner: JwtSigner
): Promise<AuthenticatedUser | null> {
  const token = cookieMap[SESSION_COOKIE]?.value;
  if (typeof token !== "string" || !token) return null;

  const payload = await jwtSigner.verify(token);
  if (!payload || typeof payload.sub !== "string") return null;

  const user = await db.query.users.findFirst({
    where: eq(users.id, payload.sub),
    columns: {
      id: true,
      email: true,
      name: true,
      role: true,
      avatarUrl: true,
    },
  });

  return user ?? null;
}
