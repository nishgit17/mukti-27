import { createHmac, timingSafeEqual } from "node:crypto";

export function razorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret || keyId.includes("replace_") || keySecret.includes("replace_")) {
    throw new Error("Razorpay Test Mode keys are not configured.");
  }
  return { keyId, keySecret };
}

export async function createRazorpayOrder(amountRupees: number, receipt: string, notes: Record<string, string>) {
  const { keyId, keySecret } = razorpayConfig();
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: amountRupees * 100, currency: "INR", receipt: receipt.slice(0, 40), notes }),
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok || typeof data.id !== "string") throw new Error("Razorpay could not create the payment order.");
  return { id: data.id as string, amount: data.amount as number };
}

export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
  const { keySecret } = razorpayConfig();
  const expected = createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest();
  let received: Buffer;
  try { received = Buffer.from(signature, "hex"); } catch { return false; }
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function fetchRazorpayPayment(paymentId: string) {
  const { keyId, keySecret } = razorpayConfig();
  const response = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}` }, cache: "no-store",
  });
  if (!response.ok) throw new Error("Could not confirm payment status with Razorpay.");
  return response.json() as Promise<{ id: string; order_id: string; amount: number; currency: string; status: string }>;
}

export async function ensureRazorpayPaymentCaptured(paymentId: string, expectedAmountPaise: number) {
  let payment = await fetchRazorpayPayment(paymentId);
  if (payment.amount !== expectedAmountPaise || payment.currency !== "INR") return payment;
  if (payment.status === "authorized") {
    const { keyId, keySecret } = razorpayConfig();
    const captureResponse = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/capture`, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: expectedAmountPaise, currency: "INR" }),
      cache: "no-store",
    });
    if (captureResponse.ok) payment = await captureResponse.json();
    else {
      // Auto-capture may have completed between the status lookup and capture request.
      payment = await fetchRazorpayPayment(paymentId);
    }
  }
  return payment;
}
