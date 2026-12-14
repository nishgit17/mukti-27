import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  const raw = await request.text();
  if (!secret || secret.startsWith("replace_") || Buffer.byteLength(raw) > 1_000_000) return NextResponse.json({ error: "Webhook unavailable" }, { status: 503 });
  const expected = createHmac("sha256", secret).update(raw).digest();
  let received: Buffer;
  try { received = Buffer.from(signature, "hex"); } catch { return NextResponse.json({ error: "Invalid signature" }, { status: 400 }); }
  if (received.length !== expected.length || !timingSafeEqual(expected, received)) return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  try {
    const event = JSON.parse(raw) as { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number; currency?: string; status?: string } } } };
    if (event.event !== "payment.captured") return NextResponse.json({ ok: true });
    const p = event.payload?.payment?.entity;
    if (!p?.id || !p.order_id || !p.amount || p.currency !== "INR" || p.status !== "captured") return NextResponse.json({ error: "Invalid payment payload" }, { status: 400 });
    const row = await prisma.payment.findUnique({ where: { providerOrderId: p.order_id }, include: { team: true, merchOrder: true } });
    if (!row || row.amountRupees * 100 !== p.amount) return NextResponse.json({ error: "Order mismatch" }, { status: 400 });
    if (row.status !== "VERIFIED") {
      await prisma.$transaction(async (tx) => {
        await tx.payment.update({ where: { id: row.id }, data: { providerPaymentId: p.id, status: "VERIFIED", verifiedAt: new Date(), verificationNote: "Verified from signed Razorpay payment.captured webhook" } });
        if (row.teamId) await tx.team.update({ where: { id: row.teamId }, data: row.purpose === "MERCH" ? { merchChoice: "BUY", status: "SUBMITTED_FOR_REVIEW", submittedAt: new Date() } : { status: "REGISTRATION_PAYMENT_SUBMITTED" } });
        if (row.merchOrderId) await tx.merchOrder.update({ where: { id: row.merchOrderId }, data: { status: "PAID", submittedAt: new Date() } });
      });
    }
    return NextResponse.json({ ok: true });
  } catch (error) { console.error("Razorpay webhook processing failed", error); return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 }); }
}
