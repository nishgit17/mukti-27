import { NextRequest, NextResponse } from "next/server";
import { getRegistration } from "@/lib/registration-session";
import { prisma } from "@/lib/prisma";
import { createRazorpayOrder, ensureRazorpayPaymentCaptured, razorpayConfig, verifyCheckoutSignature } from "@/lib/razorpay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: NextRequest) {
  try {
    const team = await getRegistration(request);
    if (!team) return fail("Saved registration not found.", 401);
    const payment = team.payments.find((item) => item.purpose === "REGISTRATION");
    if (!payment || payment.status === "VERIFIED") return fail("This registration payment is unavailable or already paid.", 409);
    const existing = payment.providerOrderId;
    const order = existing ? { id: existing, amount: payment.amountRupees * 100 } : await createRazorpayOrder(payment.amountRupees, `reg_${team.id}`, { teamId: team.id, purpose: "REGISTRATION" });
    if (!existing) await prisma.payment.update({ where: { id: payment.id }, data: { providerOrderId: order.id } });
    return NextResponse.json({ keyId: razorpayConfig().keyId, orderId: order.id, amount: order.amount, currency: "INR", name: "MUKTI · Showdownn 2.0", description: `Registration · ${team.name}` });
  } catch (error) { console.error("Razorpay registration order failed", error); return fail(error instanceof Error ? error.message : "Could not start checkout.", 503); }
}

export async function PATCH(request: NextRequest) {
  try {
    const team = await getRegistration(request);
    if (!team) return fail("Saved registration not found.", 401);
    const body = await request.json() as { orderId?: string; paymentId?: string; signature?: string };
    const payment = team.payments.find((item) => item.purpose === "REGISTRATION");
    if (!payment || payment.providerOrderId !== body.orderId || !body.paymentId || !body.signature) return fail("Payment does not match this registration.", 400);
    if (!verifyCheckoutSignature(body.orderId!, body.paymentId, body.signature)) return fail("Razorpay signature verification failed.", 400);
    const verified = await ensureRazorpayPaymentCaptured(body.paymentId, payment.amountRupees * 100);
    if (verified.order_id !== payment.providerOrderId || verified.amount !== payment.amountRupees * 100 || verified.currency !== "INR" || verified.status !== "captured") return fail("Payment is not captured for the expected amount.", 402);
    await prisma.$transaction([
      prisma.payment.update({ where: { id: payment.id }, data: { providerPaymentId: verified.id, status: "VERIFIED", verifiedAt: new Date(), verificationNote: "Razorpay signature and captured amount verified" } }),
      prisma.team.update({ where: { id: team.id }, data: { status: "REGISTRATION_PAYMENT_SUBMITTED" } }),
    ]);
    return NextResponse.json({ verified: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { console.error("Razorpay registration verification failed", error); return fail("Payment verification is temporarily unavailable. Do not pay again; refresh and check your registration.", 503); }
}
