import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getRegistration } from "@/lib/registration-session";
import { merchSizesSchema } from "@/lib/merch-validation";
import { prisma } from "@/lib/prisma";
import { createRazorpayOrder, ensureRazorpayPaymentCaptured, razorpayConfig, verifyCheckoutSignature } from "@/lib/razorpay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: NextRequest) {
  try {
    const team = await getRegistration(request);
    if (!team) return fail("Saved registration not found.", 401);
    if (team.payments.find((payment) => payment.purpose === "REGISTRATION")?.status !== "VERIFIED") return fail("Verify the registration payment before ordering merch.", 409);
    if (team.payments.find((payment) => payment.purpose === "MERCH")?.status === "VERIFIED" || team.status === "SUBMITTED_FOR_REVIEW" || team.status === "CONFIRMED") return fail("This registration and merch order are already complete.", 409);
    const raw = await request.json() as { quantity?: unknown; sizes?: unknown };
    const quantity = raw.quantity;
    const sizesResult = merchSizesSchema.safeParse(raw.sizes);
    if (!Number.isInteger(quantity) || Number(quantity) < 1 || Number(quantity) > 20 || !sizesResult.success || Object.values(sizesResult.data).reduce((sum, n) => sum + n, 0) !== quantity) return fail("Choose a valid quantity and assign a size to every T-shirt.");
    const event = team.event;
    const totalRupees = event.merchUnitPriceRupees * Number(quantity);
    const sizes = Object.entries(sizesResult.data).filter(([, count]) => count > 0).map(([size, count]) => ({ size: size as "S" | "M" | "L" | "XL" | "XXL", quantity: count }));
    const saved = await prisma.$transaction(async (tx) => {
      const merchOrder = await tx.merchOrder.upsert({
        where: { teamId: team.id },
        update: { quantity: Number(quantity), unitPriceRupees: event.merchUnitPriceRupees, totalRupees, status: "AWAITING_PAYMENT", submittedAt: null, sizeQuantities: { deleteMany: {}, create: sizes } },
        create: { eventId: team.eventId, teamId: team.id, orderCode: `SDW-${team.id.slice(0, 6).toUpperCase()}`, quantity: Number(quantity), unitPriceRupees: event.merchUnitPriceRupees, totalRupees, status: "AWAITING_PAYMENT", sizeQuantities: { create: sizes } },
      });
      const payment = await tx.payment.upsert({
        where: { teamId_purpose: { teamId: team.id, purpose: "MERCH" } },
        update: { amountRupees: totalRupees, status: "PENDING", providerOrderId: null, providerPaymentId: null, upiReference: null, submittedAt: null, verifiedAt: null },
        create: { teamId: team.id, purpose: "MERCH", amountRupees: totalRupees },
      });
      await tx.team.update({ where: { id: team.id }, data: { merchChoice: "BUY" } });
      return { merchOrder, payment };
    });
    const gatewayOrder = await createRazorpayOrder(totalRupees, `regmerch_${team.id}`, { teamId: team.id, merchOrderId: saved.merchOrder.id, purpose: "MERCH" });
    await prisma.payment.update({ where: { id: saved.payment.id }, data: { providerOrderId: gatewayOrder.id } });
    return NextResponse.json({ keyId: razorpayConfig().keyId, orderId: gatewayOrder.id, amount: gatewayOrder.amount, currency: "INR", name: "MUKTI · Official Merch", description: `T-shirts · ${team.name}` });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) console.error("Registration merch checkout database error", error.code);
    else console.error("Registration merch checkout failed", error);
    return fail("Could not start merch checkout. Please try again.", 503);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const team = await getRegistration(request);
    if (!team) return fail("Saved registration not found.", 401);
    const body = await request.json() as { orderId?: string; paymentId?: string; signature?: string };
    const payment = team.payments.find((item) => item.purpose === "MERCH");
    if (!payment || !body.orderId || payment.providerOrderId !== body.orderId || !body.paymentId || !body.signature) return fail("Payment does not match this merch order.", 400);
    if (!verifyCheckoutSignature(body.orderId, body.paymentId, body.signature)) return fail("Razorpay signature verification failed.", 400);
    const verified = await ensureRazorpayPaymentCaptured(body.paymentId, payment.amountRupees * 100);
    if (verified.order_id !== payment.providerOrderId || verified.amount !== payment.amountRupees * 100 || verified.currency !== "INR" || verified.status !== "captured") return fail("Payment is not captured for the expected amount.", 402);
    await prisma.$transaction([
      prisma.payment.update({ where: { id: payment.id }, data: { providerPaymentId: verified.id, status: "VERIFIED", verifiedAt: new Date(), verificationNote: "Razorpay signature and captured amount verified" } }),
      prisma.merchOrder.update({ where: { teamId: team.id }, data: { status: "PAID", submittedAt: new Date() } }),
      prisma.team.update({ where: { id: team.id }, data: { merchChoice: "BUY", status: "SUBMITTED_FOR_REVIEW", submittedAt: new Date() } }),
    ]);
    return NextResponse.json({ verified: true, orderCode: team.merchOrder?.orderCode ?? "" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { console.error("Registration merch payment verification failed", error); return fail("Payment verification is temporarily unavailable. Do not pay again; refresh and check your registration.", 503); }
}
