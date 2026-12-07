import { createHash, randomBytes } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const MERCH_COOKIE = "mukti_merch_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;

export function createMerchToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashMerchToken(token) };
}

export function hashMerchToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createMerchOrderCode() {
  return `MKT-${randomBytes(3).toString("hex").toUpperCase()}`;
}

export function setMerchCookie(response: NextResponse, token: string) {
  response.cookies.set(MERCH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/merch",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearMerchCookie(response: NextResponse) {
  response.cookies.set(MERCH_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/merch",
    maxAge: 0,
  });
}

export async function getMerchOrder(request: NextRequest) {
  const token = request.cookies.get(MERCH_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const tokenHash = hashMerchToken(token);

  return prisma.merchOrder.findFirst({
    where: {
      teamId: null,
      resumeTokenHash: tokenHash,
      resumeTokenExpiresAt: { gt: new Date() },
    },
    include: {
      event: true,
      sizeQuantities: true,
      payment: true,
    },
  });
}
