import Pusher from "pusher";

let cached: Pusher | null | undefined;

export function getPusherServer(): Pusher | null {
  if (cached !== undefined) return cached;

  const appId = process.env.PUSHER_APP_ID;
  const key = process.env.PUSHER_KEY || process.env.NEXT_PUBLIC_PUSHER_KEY;
  const secret = process.env.PUSHER_SECRET;
  const cluster =
    process.env.PUSHER_CLUSTER || process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

  if (!appId || !key || !secret || !cluster) {
    cached = null;
    return null;
  }

  cached = new Pusher({
    appId,
    key,
    secret,
    cluster,
    useTLS: true,
  });
  return cached;
}

export const blogChannel = (slug: string) => `blog-${slug}`;

export const PUSHER_EVENTS = {
  COMMENT_NEW: "comment:new",
  COMMENT_REJECTED: "comment:rejected",
} as const;
