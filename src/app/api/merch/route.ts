import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { Prisma } from "@prisma/client";
import {
  MAX_MERCH_PURCHASES_PER_ACCOUNT,
  MERCH_COOKIE,
  clearMerchCookie,
  createMerchOrderCode,
  createMerchToken,
  getMerchOrder,
  getUserCompletedMerchOrders,
  setMerchCookie,
} from "@/lib/merch-session";
import { prisma } from "@/lib/prisma";
import { merchOrderInputSchema, merchOrderPatchSchema } from "@/lib/merch-validation";
import { consumeRateLimit, getClientIpHash, isSameOriginRequest } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EVENT_SLUG = "showdownn-2-0";
const DEFAULT_UNIT_PRICE_PAISE = 32900;

const rupeesToPaise = (rupees: number) => rupees * 100;

class MerchLimitError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function jsonError(message: string, status: number, extraHeaders?: Record<string, string>) {
  return NextResponse.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store", ...extraHeaders } },
  );
}

async function readJsonBody(request: NextRequest) {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > 16_384) return null;
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) return null;
  const raw = await request.text();
  if (Buffer.byteLength(raw, "utf8") > 16_384) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function isUniqueConflict(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function getAuthenticatedUserId() {
  if (!process.env.CLERK_SECRET_KEY) return { userId: null, configured: false };
  const { userId } = auth();
  return { userId, configured: true };
}

function toClientMerchOrder(order: NonNullable<Awaited<ReturnType<typeof getMerchOrder>>>) {
  const sizeCounts = { S: 0, M: 0, L: 0, XL: 0, XXL: 0 };
  for (const item of order.sizeQuantities) sizeCounts[item.size] = item.quantity;

  const paymentStatus = order.payment?.status ?? "PENDING";
  const orderComplete = order.status === "PAYMENT_SUBMITTED" || order.status === "PAID";

  return {
    orderCode: order.orderCode ?? "",
    buyerName: order.buyerName ?? "",
    buyerEmail: order.buyerEmail ?? "",
    buyerPhone: order.buyerPhone ?? "",
    collegeName: order.collegeName ?? "",
    quantity: order.quantity,
    sizeCounts,
    unitPricePaise: rupeesToPaise(order.unitPriceRupees),
    totalPaise: rupeesToPaise(order.totalRupees),
    status: order.status,
    paymentStatus,
    upiReference: order.payment?.upiReference ?? "",
    step: orderComplete ? 3 : 2,
    orderComplete,
    paymentVerificationPending: orderComplete && paymentStatus !== "VERIFIED",
  };
}

export async function GET(request: NextRequest) {
  const { userId, configured } = getAuthenticatedUserId();
  if (!configured) return jsonError("Authentication is not configured yet.", 503);
  if (!userId) return jsonError("Sign in to access your merch orders.", 401);

  try {
    const readLimit = await consumeRateLimit({
      key: `merch:get:user:${userId}`,
      limit: 60,
      windowMs: 60_000,
    });
    if (!readLimit.allowed) {
      return jsonError("Too many requests. Please wait a moment and try again.", 429, {
        "Retry-After": String(readLimit.retryAfterSeconds),
      });
    }

    const [order, completedOrders, event] = await Promise.all([
      getMerchOrder(request, userId),
      getUserCompletedMerchOrders(userId),
      prisma.event.findUnique({ where: { slug: EVENT_SLUG }, select: { merchUnitPriceRupees: true } }),
    ]);

    const purchaseCount = completedOrders.length;
    const remainingPurchases = Math.max(0, MAX_MERCH_PURCHASES_PER_ACCOUNT - purchaseCount);

    return NextResponse.json(
      {
        order: order ? toClientMerchOrder(order) : null,
        completedOrders: completedOrders.map(toClientMerchOrder),
        purchaseCount,
        maxPurchases: MAX_MERCH_PURCHASES_PER_ACCOUNT,
        remainingPurchases,
        unitPricePaise: order
          ? rupeesToPaise(order.unitPriceRupees)
          : event
            ? rupeesToPaise(event.merchUnitPriceRupees)
            : DEFAULT_UNIT_PRICE_PAISE,
      },
      { headers: { "Cache-Control": "no-store, private" } },
    );
  } catch (error) {
    console.error("Merch order lookup failed.", error);
    return jsonError("Merch order services are temporarily unavailable. Please try again.", 503);
  }
}

export async function POST(request: NextRequest) {
  const { userId, configured } = getAuthenticatedUserId();
  if (!configured) return jsonError("Authentication is not configured yet.", 503);
  if (!userId) return jsonError("Sign in before placing a merch order.", 401);
  if (!isSameOriginRequest(request)) return jsonError("Invalid request origin.", 403);

  const parsed = merchOrderInputSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return jsonError("Check your T-shirt sizes and buyer details and try again.", 400);

  const input = parsed.data;

  try {
    const ipHash = getClientIpHash(request);
    const [userLimit, ipLimit, globalLimit] = await Promise.all([
      consumeRateLimit({ key: `merch:post:user:${userId}`, limit: 12, windowMs: 10 * 60_000 }),
      consumeRateLimit({ key: `merch:post:ip:${ipHash}`, limit: 30, windowMs: 15 * 60_000 }),
      consumeRateLimit({ key: "merch:post:global", limit: 300, windowMs: 60 * 60_000 }),
    ]);
    const blocked = [userLimit, ipLimit, globalLimit].find((item) => !item.allowed);
    if (blocked) {
      return jsonError("Too many merch order attempts. Please wait and try again.", 429, {
        "Retry-After": String(blocked.retryAfterSeconds),
      });
    }

    const currentSession = await getMerchOrder(request, userId).catch(() => null);
    if (currentSession && (currentSession.status === "PAYMENT_SUBMITTED" || currentSession.status === "PAID")) {
      return jsonError("This merch order has already entered payment review and can no longer be edited here.", 409);
    }

    const event = await prisma.event.findUnique({
      where: { slug: EVENT_SLUG },
      select: { id: true, merchUnitPriceRupees: true },
    });
    if (!event) return jsonError("Merch ordering is currently unavailable.", 409);

    const session = currentSession?.resumeTokenHash
      ? { token: request.cookies.get(MERCH_COOKIE)?.value ?? "", tokenHash: currentSession.resumeTokenHash }
      : createMerchToken();

    const sizeQuantities = Object.entries(input.sizes)
      .filter(([, quantity]) => quantity > 0)
      .map(([size, quantity]) => ({ size: size as "S" | "M" | "L" | "XL" | "XXL", quantity }));

    const unitPriceRupees = event.merchUnitPriceRupees;
    const totalRupees = unitPriceRupees * input.quantity;
    const orderData = {
      eventId: event.id,
      clerkUserId: userId,
      buyerName: input.buyerName,
      buyerEmail: input.buyerEmail,
      buyerEmailNormalized: input.buyerEmail.toLowerCase(),
      buyerPhone: input.buyerPhone,
      collegeName: input.collegeName,
      quantity: input.quantity,
      unitPriceRupees,
      totalRupees,
      status: "AWAITING_PAYMENT" as const,
      resumeTokenHash: session.tokenHash,
      resumeTokenExpiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    };

    const result = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`merch:${userId}`}))`;

      const completedCount = await tx.merchOrder.count({
        where: {
          teamId: null,
          clerkUserId: userId,
          status: { in: ["PAYMENT_SUBMITTED", "PAID"] },
        },
      });
      if (completedCount >= MAX_MERCH_PURCHASES_PER_ACCOUNT) {
        throw new MerchLimitError(
          `Purchase limit reached. Each account can place at most ${MAX_MERCH_PURCHASES_PER_ACCOUNT} merch orders.`,
          403,
        );
      }

      const existingDraft = currentSession ?? await tx.merchOrder.findFirst({
        where: {
          teamId: null,
          clerkUserId: userId,
          status: "AWAITING_PAYMENT",
        },
        orderBy: { updatedAt: "desc" },
      });

      let orderId: string;
      if (existingDraft) {
        orderId = existingDraft.id;
        await tx.merchSizeQuantity.deleteMany({ where: { merchOrderId: orderId } });
        await tx.merchOrder.update({
          where: { id: orderId },
          data: {
            ...orderData,
            orderCode: existingDraft.orderCode ?? createMerchOrderCode(),
            sizeQuantities: { create: sizeQuantities },
          },
        });
        await tx.payment.upsert({
          where: { merchOrderId: orderId },
          update: {
            amountRupees: totalRupees,
            status: "PENDING",
            upiReference: null,
            submittedAt: null,
          },
          create: {
            merchOrderId: orderId,
            purpose: "MERCH",
            amountRupees: totalRupees,
          },
        });
      } else {
        const created = await tx.merchOrder.create({
          data: {
            ...orderData,
            orderCode: createMerchOrderCode(),
            sizeQuantities: { create: sizeQuantities },
            payment: {
              create: {
                purpose: "MERCH",
                amountRupees: totalRupees,
              },
            },
          },
          select: { id: true },
        });
        orderId = created.id;
      }

      const savedOrder = await tx.merchOrder.findUnique({
        where: { id: orderId },
        include: { sizeQuantities: true, payment: true },
      });

      return { savedOrder, completedCount };
    });

    if (!result.savedOrder) return jsonError("We could not load the saved merch order. Please try again.", 500);

    const response = NextResponse.json(
      {
        order: toClientMerchOrder(result.savedOrder),
        purchaseCount: result.completedCount,
        maxPurchases: MAX_MERCH_PURCHASES_PER_ACCOUNT,
        remainingPurchases: Math.max(0, MAX_MERCH_PURCHASES_PER_ACCOUNT - result.completedCount),
      },
      { headers: { "Cache-Control": "no-store, private" } },
    );
    setMerchCookie(response, session.token);
    return response;
  } catch (error) {
    if (error instanceof MerchLimitError) return jsonError(error.message, error.status);
    if (isUniqueConflict(error)) return jsonError("Could not reserve a unique order code. Please try again.", 409);
    console.error("Merch order save failed.", error);
    return jsonError("We could not save your merch order. Please try again.", 503);
  }
}

export async function PATCH(request: NextRequest) {
  const { userId, configured } = getAuthenticatedUserId();
  if (!configured) return jsonError("Authentication is not configured yet.", 503);
  if (!userId) return jsonError("Sign in before confirming your merch order.", 401);
  if (!isSameOriginRequest(request)) return jsonError("Invalid request origin.", 403);

  const parsed = merchOrderPatchSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return jsonError("The submitted payment reference is invalid.", 400);

  try {
    const ipHash = getClientIpHash(request);
    const [userLimit, ipLimit] = await Promise.all([
      consumeRateLimit({ key: `merch:patch:user:${userId}`, limit: 10, windowMs: 10 * 60_000 }),
      consumeRateLimit({ key: `merch:patch:ip:${ipHash}`, limit: 25, windowMs: 15 * 60_000 }),
    ]);
    const blocked = [userLimit, ipLimit].find((item) => !item.allowed);
    if (blocked) {
      return jsonError("Too many payment confirmation attempts. Please wait and try again.", 429, {
        "Retry-After": String(blocked.retryAfterSeconds),
      });
    }

    const sessionOrder = await getMerchOrder(request, userId).catch(() => null);
    if (!sessionOrder) return jsonError("Your saved merch order could not be found. Please start again.", 401);

    const outcome = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`merch:${userId}`}))`;

      const order = await tx.merchOrder.findFirst({
        where: { id: sessionOrder.id, teamId: null, clerkUserId: userId },
        include: { sizeQuantities: true, payment: true },
      });
      if (!order) throw new MerchLimitError("Your saved merch order could not be found. Please start again.", 401);

      if (order.status === "PAYMENT_SUBMITTED" || order.status === "PAID") {
        if (order.payment?.upiReference === parsed.data.upiReference) {
          const completedCount = await tx.merchOrder.count({
            where: { teamId: null, clerkUserId: userId, status: { in: ["PAYMENT_SUBMITTED", "PAID"] } },
          });
          return { savedOrder: order, completedCount };
        }
        throw new MerchLimitError("This merch order has already been submitted and is locked for verification.", 409);
      }

      const completedCount = await tx.merchOrder.count({
        where: {
          teamId: null,
          clerkUserId: userId,
          status: { in: ["PAYMENT_SUBMITTED", "PAID"] },
        },
      });
      if (completedCount >= MAX_MERCH_PURCHASES_PER_ACCOUNT) {
        throw new MerchLimitError(
          `Purchase limit reached. Each account can place at most ${MAX_MERCH_PURCHASES_PER_ACCOUNT} merch orders.`,
          403,
        );
      }

      const payment = order.payment;
      if (!payment) throw new MerchLimitError("The payment record for this merch order could not be found.", 409);
      if (payment.status === "VERIFIED") throw new MerchLimitError("This merch payment is already verified.", 409);

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          upiReference: parsed.data.upiReference,
          status: "SUBMITTED",
          submittedAt: new Date(),
        },
      });
      await tx.merchOrder.update({
        where: { id: order.id },
        data: {
          status: "PAYMENT_SUBMITTED",
          submittedAt: new Date(),
        },
      });

      const savedOrder = await tx.merchOrder.findUnique({
        where: { id: order.id },
        include: { sizeQuantities: true, payment: true },
      });
      return { savedOrder, completedCount: completedCount + 1 };
    });

    if (!outcome.savedOrder) return jsonError("We could not load the saved merch order. Please try again.", 500);

    return NextResponse.json(
      {
        order: toClientMerchOrder(outcome.savedOrder),
        purchaseCount: outcome.completedCount,
        maxPurchases: MAX_MERCH_PURCHASES_PER_ACCOUNT,
        remainingPurchases: Math.max(0, MAX_MERCH_PURCHASES_PER_ACCOUNT - outcome.completedCount),
      },
      { headers: { "Cache-Control": "no-store, private" } },
    );
  } catch (error) {
    if (error instanceof MerchLimitError) return jsonError(error.message, error.status);
    if (isUniqueConflict(error)) return jsonError("This UPI transaction reference has already been submitted.", 409);
    console.error("Merch payment submission failed.", error);
    return jsonError("We could not submit this payment reference. Please try again.", 503);
  }
}

export async function DELETE(request: NextRequest) {
  const { userId, configured } = getAuthenticatedUserId();
  if (!configured) return jsonError("Authentication is not configured yet.", 503);
  if (!userId) return jsonError("Sign in to manage your merch session.", 401);
  if (!isSameOriginRequest(request)) return jsonError("Invalid request origin.", 403);

  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store, private" } });
  clearMerchCookie(response);
  return response;
}
