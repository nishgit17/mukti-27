import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

const IP_HASH_SECRET = process.env.CLERK_SECRET_KEY || "mukti-merch-rate-limit";

export function getClientIpHash(request: NextRequest) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const rawIp = forwardedFor?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || "unknown";
  return createHash("sha256").update(`${IP_HASH_SECRET}:${rawIp}`).digest("hex").slice(0, 32);
}

export function isSameOriginRequest(request: NextRequest) {
  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").toLowerCase();
  if (!host) return false;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  return false;
}

export async function consumeRateLimit({
  key,
  limit,
  windowMs,
}: {
  key: string;
  limit: number;
  windowMs: number;
}) {
  const nextResetAt = new Date(Date.now() + windowMs);

  const rows = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "rate_limits" ("key", "count", "resetAt", "updatedAt")
    VALUES (${key}, 1, ${nextResetAt}, NOW())
    ON CONFLICT ("key") DO UPDATE
    SET
      "count" = CASE
        WHEN "rate_limits"."resetAt" <= NOW() THEN 1
        ELSE "rate_limits"."count" + 1
      END,
      "resetAt" = CASE
        WHEN "rate_limits"."resetAt" <= NOW() THEN ${nextResetAt}
        ELSE "rate_limits"."resetAt"
      END,
      "updatedAt" = NOW()
    RETURNING "count", "resetAt"
  `;

  if (Math.random() < 0.01) {
    void prisma.$executeRaw`
      DELETE FROM "rate_limits" WHERE "resetAt" < NOW() - INTERVAL '1 day'
    `.catch(() => undefined);
  }

  const current = rows[0];
  const retryAfterSeconds = current
    ? Math.max(1, Math.ceil((new Date(current.resetAt).getTime() - Date.now()) / 1000))
    : Math.ceil(windowMs / 1000);

  return {
    allowed: (current?.count ?? 1) <= limit,
    count: current?.count ?? 1,
    retryAfterSeconds,
  };
}
