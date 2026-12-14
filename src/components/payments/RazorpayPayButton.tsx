"use client";

import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => { open: () => void }; } }
type Props = { endpoint: string; label: string; onVerified: (data?: Record<string, unknown>) => void; onError: (message: string) => void; className?: string; orderPayload?: Record<string, unknown> };

async function loadCheckout() {
  if (window.Razorpay) return;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(); script.onerror = () => reject(new Error("Could not load Razorpay Checkout."));
    document.head.appendChild(script);
  });
}

export default function RazorpayPayButton({ endpoint, label, onVerified, onError, className = "register-submit", orderPayload }: Props) {
  const [busy, setBusy] = useState(false);
  const pay = async () => {
    setBusy(true);
    try {
      await loadCheckout();
      const orderResponse = await fetch(endpoint, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(orderPayload ?? {}) });
      const order = await orderResponse.json();
      if (!orderResponse.ok) throw new Error(order.error || "Could not start checkout.");
      if (!window.Razorpay) throw new Error("Razorpay Checkout is unavailable.");
      const checkout = new window.Razorpay({ key: order.keyId, order_id: order.orderId, amount: order.amount, currency: order.currency, name: order.name, description: order.description,
        handler: async (result: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            const response = await fetch(endpoint, { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ orderId: result.razorpay_order_id, paymentId: result.razorpay_payment_id, signature: result.razorpay_signature }) });
            const data = await response.json(); if (!response.ok || !data.verified) throw new Error(data.error || "Payment verification is pending. Refresh shortly; do not pay again.");
            onVerified(data as Record<string, unknown>);
          } catch (error) { onError(error instanceof Error ? error.message : "Payment verification failed."); }
          finally { setBusy(false); }
        }, modal: { ondismiss: () => setBusy(false) }, theme: { color: "#7c5cff" }, retry: { enabled: true },
      });
      checkout.open();
    } catch (error) { setBusy(false); onError(error instanceof Error ? error.message : "Could not start payment."); }
  };
  return <button type="button" className={className} disabled={busy} onClick={() => void pay()}>{busy ? <><Loader2 size={16} className="animate-spin" /><span>Verifying payment…</span></> : <><span>{label}</span><ArrowRight size={16} /></>}</button>;
}
