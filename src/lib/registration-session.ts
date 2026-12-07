import { createHash, randomBytes } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const REGISTRATION_COOKIE = "mukti_registration_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;

export function createRegistrationToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashRegistrationToken(token) };
}

export function hashRegistrationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function setRegistrationCookie(response: NextResponse, token: string) {
  response.cookies.set(REGISTRATION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/registration",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function getRegistration(request: NextRequest) {
  const token = request.cookies.get(REGISTRATION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const tokenHash = hashRegistrationToken(token);

  return prisma.team.findFirst({
    where: { resumeTokenHash: tokenHash, resumeTokenExpiresAt: { gt: new Date() } },
    include: {
      event: true,
      participants: { orderBy: [{ isTeamLead: "desc" }, { createdAt: "asc" }] },
      payments: true,
      merchOrder: { include: { sizeQuantities: true } },
    },
  });
}

