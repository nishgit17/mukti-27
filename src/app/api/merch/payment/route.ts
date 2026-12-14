import { NextRequest, NextResponse } from "next/server";
import { getMerchOrder } from "@/lib/merch-session";
import { prisma } from "@/lib/prisma";
import { createRazorpayOrder, ensureRazorpayPaymentCaptured, razorpayConfig, verifyCheckoutSignature } from "@/lib/razorpay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: NextRequest) {
  try {
    const order = await getMerchOrder(request);
    if (!order) return fail("Saved merch order not found.", 401);
    if (!order.payment || order.payment.status === "VERIFIED" || order.status === "PAID") return fail("This merch order is unavailable or already paid.", 409);
    const providerOrder = order.payment.providerOrderId
      ? { id: order.payment.providerOrderId, amount: order.payment.amountRupees * 100 }
      : await createRazorpayOrder(order.payment.amountRupees, `merch_${order.id}`, { orderId: order.id, purpose: "MERCH" });
    if (!order.payment.providerOrderId) await prisma.payment.update({ where: { id: order.payment.id }, data: { providerOrderId: providerOrder.id, status: "PENDING", providerPaymentId: null, verifiedAt: null } });
    return NextResponse.json({ keyId: razorpayConfig().keyId, orderId: providerOrder.id, amount: providerOrder.amount, currency: "INR", name: "MUKTI · Official Merch", description: `T-shirt order · ${order.orderCode ?? "MUKTI"}` });
  } catch (error) { console.error("Razorpay merch order creation failed", error); return fail("Could not start Razorpay Checkout. Please try again.", 503); }
}

export async function PATCH(request: NextRequest) {
  try {
    const order = await getMerchOrder(request);
    if (!order?.payment) return fail("Saved merch order not found.", 401);
    const body = await request.json() as { orderId?: string; paymentId?: string; signature?: string };
    const payment = order.payment;
    if (!body.orderId || payment.providerOrderId !== body.orderId || !body.paymentId || !body.signature) return fail("Payment does not match this merch order.", 400);
    if (!verifyCheckoutSignature(body.orderId, body.paymentId, body.signature)) return fail("Razorpay signature verification failed.", 400);
    const verified = await ensureRazorpayPaymentCaptured(body.paymentId, payment.amountRupees * 100);
    if (verified.order_id !== payment.providerOrderId || verified.amount !== payment.amountRupees * 100 || verified.currency !== "INR" || verified.status !== "captured") return fail("Payment is not captured for the expected amount.", 402);
    await prisma.$transaction([
      prisma.payment.update({ where: { id: payment.id }, data: { providerPaymentId: verified.id, status: "VERIFIED", verifiedAt: new Date(), verificationNote: "Razorpay signature and captured amount verified" } }),
      prisma.merchOrder.update({ where: { id: order.id }, data: { status: "PAID", submittedAt: new Date() } }),
    ]);
    return NextResponse.json({ verified: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { console.error("Razorpay merch payment verification failed", error); return fail("Payment verification is temporarily unavailable. Do not pay again; refresh and check your order.", 503); }
}
