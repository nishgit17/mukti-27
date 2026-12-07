import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import {
  MERCH_COOKIE,
  clearMerchCookie,
  createMerchOrderCode,
  createMerchToken,
  getMerchOrder,
  setMerchCookie,
} from "@/lib/merch-session";
import { prisma } from "@/lib/prisma";
import { merchOrderInputSchema, merchOrderPatchSchema } from "@/lib/merch-validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EVENT_SLUG = "showdownn-2-0";
const DEFAULT_UNIT_PRICE_PAISE = 35000;

const rupeesToPaise = (rupees: number) => rupees * 100;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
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
  try {
    const [order, event] = await Promise.all([
      getMerchOrder(request),
      prisma.event.findUnique({ where: { slug: EVENT_SLUG }, select: { merchUnitPriceRupees: true } }),
    ]);

    return NextResponse.json(
      {
        order: order ? toClientMerchOrder(order) : null,
        unitPricePaise: order ? rupeesToPaise(order.unitPriceRupees) : event ? rupeesToPaise(event.merchUnitPriceRupees) : DEFAULT_UNIT_PRICE_PAISE,
      },
      { headers: { "Cache-Control": "no-store, private" } },
    );
  } catch (error) {
    console.error("Merch order lookup failed.", error);
    return jsonError("Merch order services are temporarily unavailable. Please try again.", 503);
  }
}

export async function POST(request: NextRequest) {
  const parsed = merchOrderInputSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return jsonError("Check your T-shirt sizes and buyer details and try again.", 400);

  const input = parsed.data;
  const currentSession = await getMerchOrder(request).catch(() => null);
  if (currentSession && (currentSession.status === "PAYMENT_SUBMITTED" || currentSession.status === "PAID")) {
    return jsonError("This merch order has already entered payment review and can no longer be edited here.", 409);
  }

  try {
    const event = await prisma.event.findUnique({ where: { slug: EVENT_SLUG }, select: { id: true, merchUnitPriceRupees: true } });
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

    let orderId: string;
    if (currentSession) {
      orderId = currentSession.id;
      await prisma.$transaction(async (tx) => {
        await tx.merchSizeQuantity.deleteMany({ where: { merchOrderId: orderId } });
        await tx.merchOrder.update({
          where: { id: orderId },
          data: {
            ...orderData,
            orderCode: currentSession.orderCode ?? createMerchOrderCode(),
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
      });
    } else {
      const created = await prisma.merchOrder.create({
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

    const savedOrder = await prisma.merchOrder.findUnique({
      where: { id: orderId },
      include: { sizeQuantities: true, payment: true },
    });
    if (!savedOrder) return jsonError("We could not load the saved merch order. Please try again.", 500);

    const response = NextResponse.json(
      { order: toClientMerchOrder(savedOrder) },
      { headers: { "Cache-Control": "no-store, private" } },
    );
    setMerchCookie(response, session.token);
    return response;
  } catch (error) {
    if (isUniqueConflict(error)) return jsonError("Could not reserve a unique order code. Please try again.", 409);
    console.error("Merch order save failed.", error);
    return jsonError("We could not save your merch order. Please try again.", 503);
  }
}

export async function PATCH(request: NextRequest) {
  const parsed = merchOrderPatchSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return jsonError("The submitted payment reference is invalid.", 400);

  const order = await getMerchOrder(request).catch(() => null);
  if (!order) return jsonError("Your saved merch order could not be found. Please start again.", 401);

  if (order.status === "PAYMENT_SUBMITTED" || order.status === "PAID") {
    if (order.payment?.upiReference === parsed.data.upiReference) {
      return NextResponse.json(
        { order: toClientMerchOrder(order) },
        { headers: { "Cache-Control": "no-store, private" } },
      );
    }
    return jsonError("This merch order has already been submitted and is locked for verification.", 409);
  }

  try {
    const payment = order.payment;
    if (!payment) return jsonError("The payment record for this merch order could not be found.", 409);
    if (payment.status === "VERIFIED") return jsonError("This merch payment is already verified.", 409);

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          upiReference: parsed.data.upiReference,
          status: "SUBMITTED",
          submittedAt: new Date(),
        },
      }),
      prisma.merchOrder.update({
        where: { id: order.id },
        data: {
          status: "PAYMENT_SUBMITTED",
          submittedAt: new Date(),
        },
      }),
    ]);

    const savedOrder = await prisma.merchOrder.findUnique({
      where: { id: order.id },
      include: { sizeQuantities: true, payment: true },
    });
    if (!savedOrder) return jsonError("We could not load the saved merch order. Please try again.", 500);

    return NextResponse.json(
      { order: toClientMerchOrder(savedOrder) },
      { headers: { "Cache-Control": "no-store, private" } },
    );
  } catch (error) {
    if (isUniqueConflict(error)) return jsonError("This UPI transaction reference has already been submitted.", 409);
    console.error("Merch payment submission failed.", error);
    return jsonError("We could not submit this payment reference. Please try again.", 503);
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store, private" } });
  clearMerchCookie(response);
  return response;
}
