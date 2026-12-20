"use client";

import type { CSSProperties, FormEvent } from "react";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { SignIn, SignOutButton, UserButton, useUser } from "@clerk/nextjs";
import { ArrowLeft, ArrowRight, ArrowUpRight, Download, Lock, LogOut, Minus, Plus, ShieldCheck } from "lucide-react";
import MerchOrderPass, { downloadMerchPassPng } from "@/components/merch/MerchOrderPass";
import MerchImageZoom from "@/components/merch/MerchImageZoom";
import "./merch-buy.css";

type MerchSize = "S" | "M" | "L" | "XL" | "XXL";
type FieldErrors = Record<string, string>;

type SavedOrder = {
  orderCode: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  collegeName: string;
  quantity: number;
  sizeCounts: Record<MerchSize, number>;
  unitPricePaise: number;
  totalPaise: number;
  upiReference: string;
  step: 1 | 2 | 3;
  orderComplete: boolean;
  paymentVerificationPending: boolean;
};

const at = (i: number) => ({ "--i": i }) as CSSProperties;
const formatINR = (paise: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);
const merchSizes: { label: MerchSize; value: number }[] = [
  { label: "S", value: 38 },
  { label: "M", value: 40 },
  { label: "L", value: 42 },
  { label: "XL", value: 44 },
  { label: "XXL", value: 46 },
];
const emptySizes = (): Record<MerchSize, number> => ({ S: 0, M: 0, L: 0, XL: 0, XXL: 0 });
const textNamePattern = /^[\p{L}\p{M}]+(?:[ .’'-][\p{L}\p{M}]+)*$/u;
const collegeNamePattern = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,&()/'’-]*$/u;
const emailPattern = /^[A-Z0-9.!#$%&'*+/=?^_{|}~-]+@(?:[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?\.)+[A-Z]{2,}$/i;

const upiReferencePattern = /^\d{12}$/;
const validateUpiReference = (value: string) =>
  upiReferencePattern.test(value) ? "" : "Enter the 12-digit UPI transaction ID (UTR) from your payment app.";

const flowSteps = [
  { title: "Choose sizes.", note: "Select quantity, sizes & details" },
  { title: "Place order.", note: "Review summary & pay via UPI" },
  { title: "Order confirmed.", note: "Saved with your order code" },
];

function AuthenticatedMerchWizard() {
  const { isLoaded, isSignedIn, user } = useUser();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [unitPricePaise, setUnitPricePaise] = useState(32900);
  const [quantity, setQuantity] = useState(1);
  const [sizeCounts, setSizeCounts] = useState<Record<MerchSize, number>>(emptySizes);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [orderCode, setOrderCode] = useState("");
  const [upiReference, setUpiReference] = useState("");
  const [submittedUpiReference, setSubmittedUpiReference] = useState("");
  const [orderComplete, setOrderComplete] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [paymentVerificationPending, setPaymentVerificationPending] = useState(false);
  const [purchaseCount, setPurchaseCount] = useState(0);
  const [maxPurchases, setMaxPurchases] = useState(5);
  const [completedOrders, setCompletedOrders] = useState<SavedOrder[]>([]);
  const [restored, setRestored] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serviceMessage, setServiceMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [referenceError, setReferenceError] = useState("");

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setRestored(true);
      return;
    }

    if (user) {
      const fullName = user.fullName?.trim() || "";
      const email = user.primaryEmailAddress?.emailAddress?.trim() || "";
      if (fullName) setBuyerName((current) => current || fullName);
      if (email) setBuyerEmail((current) => current || email);
    }

    let cancelled = false;
    setRestored(false);
    const restore = async () => {
      try {
        const response = await fetch("/api/merch", { cache: "no-store", credentials: "same-origin" });
        if (!response.ok) {
          const errPayload = await response.json().catch(() => null) as { error?: string } | null;
          throw new Error(errPayload?.error || "Could not load merch order state.");
        }
        const payload = await response.json() as {
          unitPricePaise?: number;
          purchaseCount?: number;
          maxPurchases?: number;
          completedOrders?: SavedOrder[];
          order: null | SavedOrder;
        };
        if (cancelled) return;
        if (payload.unitPricePaise) setUnitPricePaise(payload.unitPricePaise);
        if (typeof payload.purchaseCount === "number") setPurchaseCount(payload.purchaseCount);
        if (typeof payload.maxPurchases === "number") setMaxPurchases(payload.maxPurchases);
        if (Array.isArray(payload.completedOrders)) setCompletedOrders(payload.completedOrders);

        const saved = payload.order;
        if (!saved) return;
        setOrderCode(saved.orderCode);
        setBuyerName(saved.buyerName);
        setBuyerEmail(saved.buyerEmail);
        setBuyerPhone(saved.buyerPhone);
        setCollegeName(saved.collegeName);
        setQuantity(saved.quantity);
        setSizeCounts(saved.sizeCounts);
        setUnitPricePaise(saved.unitPricePaise);
        setSubmittedUpiReference(saved.upiReference);
        setStep(saved.step);
        setOrderComplete(saved.orderComplete);
        setPaymentVerificationPending(saved.paymentVerificationPending);
      } catch (error) {
        if (!cancelled) {
          setServiceMessage(
            error instanceof Error
              ? error.message
              : "We couldn’t reach merch order storage. Your order will not be placed until the connection is restored.",
          );
        }
      } finally {
        if (!cancelled) setRestored(true);
      }
    };
    void restore();
    return () => { cancelled = true; };
  }, [isLoaded, isSignedIn, user]);

  const sizeTotal = Object.values(sizeCounts).reduce((total, count) => total + count, 0);
  const assignedSizes = merchSizes.filter(({ label }) => sizeCounts[label] > 0);
  const limitReached = purchaseCount >= maxPurchases && !orderComplete;

  const updateSize = (size: MerchSize, delta: number) => {
    setSizeCounts((current) => {
      const currentTotal = Object.values(current).reduce((total, count) => total + count, 0);
      if (delta > 0 && currentTotal >= quantity) return current;
      return { ...current, [size]: Math.max(0, current[size] + delta) };
    });
    clearFieldError("sizes");
  };

  const updateQuantity = (delta: number) => {
    setQuantity((current) => {
      const next = Math.max(1, Math.min(20, current + delta));
      return next < sizeTotal ? current : next;
    });
    clearFieldError("sizes");
  };

  const clearFieldError = (key: string) => setFieldErrors((current) => (current[key] ? { ...current, [key]: "" } : current));

  const validateField = (value: string, kind: "name" | "email" | "phone" | "college") => {
    const normalized = value.normalize("NFKC").trim();
    if (kind === "college") {
      if (!normalized) return "";
      if (normalized.length < 2 || normalized.length > 120 || !collegeNamePattern.test(normalized)) {
        return "Enter a valid institution name using letters, numbers, and common punctuation.";
      }
      return "";
    }
    if (!normalized) return "This field is required.";
    if (kind === "name" && (normalized.length < 2 || normalized.length > 80 || !textNamePattern.test(normalized))) {
      return "Enter a valid name using letters, spaces, apostrophes, periods, or hyphens.";
    }
    if (kind === "email" && (normalized.length > 254 || !emailPattern.test(normalized))) {
      return "Enter a valid email address.";
    }
    if (kind === "phone") {
      const digits = normalized.replace(/\D/g, "");
      if (!/^\+?\d[\d ()-]*$/.test(normalized) || digits.length < 8 || digits.length > 15) {
        return "Enter a valid phone number with 8–15 digits.";
      }
    }
    return "";
  };

  const proceedToPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = buyerName.normalize("NFKC").trim();
    const cleanEmail = buyerEmail.normalize("NFKC").trim();
    const cleanPhone = buyerPhone.normalize("NFKC").trim();
    const cleanCollege = collegeName.normalize("NFKC").trim();

    const errors: FieldErrors = {
      buyerName: validateField(cleanName, "name"),
      buyerEmail: validateField(cleanEmail, "email"),
      buyerPhone: validateField(cleanPhone, "phone"),
      collegeName: validateField(cleanCollege, "college"),
      sizes: sizeTotal === quantity ? "" : `Assign sizes for all ${quantity} ${quantity === 1 ? "T-shirt" : "T-shirts"}.`,
    };

    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    setSaving(true);
    setServiceMessage("");
    try {
      const response = await fetch("/api/merch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          buyerName: cleanName,
          buyerEmail: cleanEmail,
          buyerPhone: cleanPhone,
          collegeName: cleanCollege || null,
          quantity,
          sizes: sizeCounts,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "We could not save your merch order.");
      setBuyerName(payload.order.buyerName);
      setBuyerEmail(payload.order.buyerEmail);
      setBuyerPhone(payload.order.buyerPhone);
      setCollegeName(payload.order.collegeName);
      setOrderCode(payload.order.orderCode);
      setUnitPricePaise(payload.order.unitPricePaise);
      if (typeof payload.purchaseCount === "number") setPurchaseCount(payload.purchaseCount);
      if (typeof payload.maxPurchases === "number") setMaxPurchases(payload.maxPurchases);
      setOrderComplete(false);
      setCelebrate(false);
      setPaymentVerificationPending(false);
      setStep(2);
    } catch (error) {
      setServiceMessage(error instanceof Error ? error.message : "We could not save your merch order. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const confirmMerchOrder = async () => {
    const referenceProblem = validateUpiReference(upiReference);
    if (referenceProblem) {
      setReferenceError(referenceProblem);
      return;
    }
    setSaving(true);
    setServiceMessage("");
    try {
      const response = await fetch("/api/merch", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "submit-payment", upiReference: upiReference.trim() }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "We could not confirm your merch order.");
      setOrderCode(payload.order.orderCode);
      setSubmittedUpiReference(payload.order.upiReference);
      setOrderComplete(payload.order.orderComplete);
      setPaymentVerificationPending(payload.order.paymentVerificationPending);
      if (typeof payload.purchaseCount === "number") setPurchaseCount(payload.purchaseCount);
      if (typeof payload.maxPurchases === "number") setMaxPurchases(payload.maxPurchases);
      setCompletedOrders((current) => [
        payload.order,
        ...current.filter((item) => item.orderCode !== payload.order.orderCode),
      ]);
      setCelebrate(true);
      setStep(3);
    } catch (error) {
      setServiceMessage(error instanceof Error ? error.message : "We could not confirm your merch order. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const startNewOrder = async () => {
    setSaving(true);
    setServiceMessage("");
    try {
      await fetch("/api/merch", { method: "DELETE", credentials: "same-origin" });
      setOrderCode("");
      setQuantity(1);
      setSizeCounts(emptySizes());
      setUpiReference("");
      setReferenceError("");
      setSubmittedUpiReference("");
      setOrderComplete(false);
      setCelebrate(false);
      setPaymentVerificationPending(false);
      setFieldErrors({});
      setStep(1);
    } catch {
      setServiceMessage("Could not reset the session. Please refresh and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="register-page merch-buy-page">
      <div className="register-bg" aria-hidden="true">
        <span className="register-aurora register-aurora--a" />
        <span className="register-aurora register-aurora--b" />
        <span className="register-grid" />
        <span className="register-stars" />
        <span className="register-stars register-stars--far" />
        <span className="register-meteor" />
      </div>

      <header className="register-nav register-reveal" style={at(0)}>
        <Link href="/#merch" className="register-brand" aria-label="Back to MUKTI Merch">
          <img src="/images/mukti.svg" alt="" />
          <span>MUKTI <b>MERCH</b></span>
        </Link>
        <div className="merch-nav-actions">
          {isSignedIn && (
            <>
              <UserButton afterSignOutUrl="/merch/buy" />
              <SignOutButton redirectUrl="/merch/buy">
                <button type="button" className="register-back merch-signout-btn">
                  <LogOut size={14} /> <span>Sign out</span>
                </button>
              </SignOutButton>
            </>
          )}
          <Link href="/#merch" className="register-back"><ArrowLeft size={15} /> <span>Back to MUKTI</span></Link>
        </div>
      </header>

      <section className={`register-main${restored ? "" : " is-restoring"}`} aria-labelledby="merch-order-title" aria-busy={!restored}>
        {!restored && isSignedIn && <p className="register-restoring" role="status">Restoring your saved merch order…</p>}

        <div className="register-intro">
          <span className="register-kicker register-reveal" style={at(1)}><i /> OFFICIAL MERCH · MUKTI 2027</span>
          <h1 id="merch-order-title">
            <span className="register-line register-reveal" style={at(2)}>Wear</span>{" "}
            <span className="register-line register-reveal" style={at(3)}>the</span>{" "}
            <span className="register-line register-reveal" style={at(4)}><em>signal.</em></span>
          </h1>
          <p className="register-reveal" style={at(5)}>
            Order the official MUKTI 2027 × Showdownn tee. Sign in to link your orders—capped at {maxPurchases} orders per account.
          </p>
          <ol className="register-steps">
            {flowSteps.map((item, i) => (
              <li className={`register-step-item register-reveal${step === i + 1 ? " is-active" : step > i + 1 ? " is-complete" : ""}`} style={at(6 + i)} key={item.title}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <div><b>{item.title}</b><small>{item.note}</small></div>
              </li>
            ))}
          </ol>
        </div>

        <div className="register-card register-reveal register-reveal--card" style={at(3)}>
          {!isLoaded ? (
            <div className="merch-auth-gate">
              <span className="register-step">CHECKING ACCOUNT</span>
              <p>Loading authentication…</p>
            </div>
          ) : !isSignedIn ? (
            <div className="merch-auth-gate">
              <span className="register-step"><ShieldCheck size={14} style={{ display: "inline", verticalAlign: "-2px", marginRight: 6 }} /> ACCOUNT VERIFICATION</span>
              <h2>Sign in to buy merch</h2>
              <p>Sign in with Clerk to place your order. Each account is limited to {maxPurchases} merch orders to keep the drop fair.</p>
              <div className="merch-auth-widget">
                <SignIn
                  routing="hash"
                  forceRedirectUrl="/merch/buy"
                  fallbackRedirectUrl="/merch/buy"
                  signUpForceRedirectUrl="/merch/buy"
                  signUpFallbackRedirectUrl="/merch/buy"
                  appearance={{
                    elements: {
                      rootBox: { width: "100%", display: "flex", justifyContent: "center" },
                      cardBox: { width: "100%", maxWidth: "400px", margin: "0 auto" },
                      card: { width: "100%", maxWidth: "100%" },
                    },
                  }}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="register-card-head">
                <div>
                  <span className="register-step">STEP 0{step} / 03</span>
                  <h2>{limitReached ? "Order limit reached" : step === 1 ? "Choose sizes" : step === 2 ? "Place order" : "Order confirmed"}</h2>
                </div>
                <span className={`merch-quota-pill${purchaseCount >= maxPurchases ? " is-exhausted" : ""}`}>
                  {purchaseCount} / {maxPurchases} orders
                </span>
              </div>

              <div className="register-progress" role="progressbar" aria-label="Merch order progress" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step} aria-valuetext={`Step ${step} of 3`}>
                {[1, 2, 3].map((n) => <i className={step >= n ? "is-filled" : ""} key={n} />)}
              </div>
              {serviceMessage && <p className="register-api-message" role="alert">{serviceMessage}</p>}

              {limitReached ? (
                <div className="register-merch-step">
                  <div className="merch-limit-banner" role="status">
                    <b><Lock size={14} style={{ display: "inline", verticalAlign: "-2px", marginRight: 6 }} />Maximum 5 merch orders reached</b>
                    <p>This account has placed {purchaseCount} of {maxPurchases} allowed merch orders. You can still download your existing passes below.</p>
                  </div>

                  {completedOrders.length > 0 && (
                    <div className="merch-past-orders">
                      <div className="merch-past-orders-head">
                        <span>Your orders ({completedOrders.length})</span>
                      </div>
                      {completedOrders.map((past) => {
                        const pastSizes = merchSizes
                          .filter(({ label }) => past.sizeCounts[label] > 0)
                          .map(({ label }) => ({ label, count: past.sizeCounts[label] }));
                        return (
                          <div className="merch-past-order-item" key={past.orderCode}>
                            <div className="merch-past-order-top">
                              <b>{past.orderCode}</b>
                              <span>₹{formatINR(past.totalPaise)} · {past.paymentVerificationPending ? "Pending verification" : "Verified"}</span>
                            </div>
                            <div className="merch-size-chips">
                              {pastSizes.map(({ label, count }) => (
                                <span className="merch-size-chip" key={label}>{label} × {count}</span>
                              ))}
                            </div>
                            <button
                              type="button"
                              className="register-secondary"
                              onClick={() => void downloadMerchPassPng({
                                orderCode: past.orderCode,
                                buyerName: past.buyerName,
                                subtitle: past.collegeName ? `${past.buyerEmail} · ${past.collegeName}` : past.buyerEmail,
                                quantity: past.quantity,
                                totalPaise: past.totalPaise,
                                assignedSizes: pastSizes,
                                upiReference: past.upiReference,
                              })}
                            >
                              <Download size={14} /> Download pass
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {step === 1 && (
                    <form noValidate onSubmit={proceedToPayment} className="register-merch-step">
                      <div className="register-merch-looks" aria-label="MUKTI 2027 T-shirt front and back views">
                        <figure className="register-merch-look">
                          <div className="register-merch-art"><MerchImageZoom src="/images/merch-front.png" alt="MUKTI 2027 T-shirt, front view" imageClassName="object-contain" /></div>
                          <figcaption><span>01</span> FRONT VIEW</figcaption>
                        </figure>
                        <figure className="register-merch-look">
                          <div className="register-merch-art"><MerchImageZoom src="/images/merch-back.png" alt="MUKTI 2027 T-shirt, back view" imageClassName="object-contain" /></div>
                          <figcaption><span>02</span> BACK VIEW</figcaption>
                        </figure>
                      </div>

                      <div className="register-merch-order">
                        <div className="register-merch-quantity">
                          <div>
                            <b>How many T-shirts?</b>
                            <small><s className="merch-strike-price">₹379</s> ₹{formatINR(unitPricePaise)} per T-shirt · Black Edition</small>
                          </div>
                          <div className="register-quantity-control">
                            <button type="button" aria-label="Remove one T-shirt" disabled={quantity <= Math.max(1, sizeTotal)} onClick={() => updateQuantity(-1)}>
                              <Minus size={15} />
                            </button>
                            <output aria-live="polite">{quantity}</output>
                            <button type="button" aria-label="Add one T-shirt" disabled={quantity >= 20} onClick={() => updateQuantity(1)}>
                              <Plus size={15} />
                            </button>
                          </div>
                        </div>

                        <div className="register-size-chooser" role="group" aria-label="T-shirt sizes and quantities">
                          <div className="register-size-heading">
                            <b>Choose a size for each T-shirt</b>
                            <span>{sizeTotal} / {quantity} assigned</span>
                          </div>
                          <div className="register-size-list">
                            {merchSizes.map(({ label, value }) => (
                              <div className="register-size-row" key={label}>
                                <div className="register-size-name"><b>{label}</b><span>{value}</span></div>
                                <div className="register-quantity-control register-size-control">
                                  <button type="button" aria-label={`Remove one size ${label}`} disabled={sizeCounts[label] === 0} onClick={() => updateSize(label, -1)}>
                                    <Minus size={13} />
                                  </button>
                                  <output aria-live="polite">{sizeCounts[label]}</output>
                                  <button type="button" aria-label={`Add one size ${label}`} disabled={sizeTotal >= quantity} onClick={() => updateSize(label, 1)}>
                                    <Plus size={13} />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                          <p className="register-size-status" id="merch-size-status" role="status">
                            {sizeTotal === quantity
                              ? "All T-shirt sizes assigned."
                              : `Choose ${quantity - sizeTotal} more ${quantity - sizeTotal === 1 ? "size" : "sizes"} before continuing.`}
                          </p>
                          {fieldErrors.sizes && <small className="register-field-error" role="alert">{fieldErrors.sizes}</small>}
                        </div>

                        <div className="register-total register-merch-total">
                          <span>{quantity} × <s className="merch-strike-price">₹379</s> ₹{formatINR(unitPricePaise)}</span>
                          <strong>₹{formatINR(quantity * unitPricePaise)}</strong>
                        </div>
                      </div>

                      <div className="merch-buy-divider" aria-hidden="true" />

                      <div className="register-fields">
                        <label className="register-field register-field--wide" htmlFor="buyer-name">
                          <span>Full name</span>
                          <input
                            id="buyer-name"
                            name="buyer-name"
                            value={buyerName}
                            onChange={(e) => { setBuyerName(e.target.value); clearFieldError("buyerName"); }}
                            onBlur={() => setFieldErrors((current) => ({ ...current, buyerName: validateField(buyerName, "name") }))}
                            placeholder="Your full name"
                            autoComplete="name"
                            maxLength={80}
                            aria-invalid={Boolean(fieldErrors.buyerName)}
                            aria-describedby={fieldErrors.buyerName ? "buyer-name-error" : undefined}
                            required
                          />
                          {fieldErrors.buyerName && <small className="register-field-error" id="buyer-name-error" role="alert">{fieldErrors.buyerName}</small>}
                        </label>

                        <label className="register-field" htmlFor="buyer-email">
                          <span>Email address</span>
                          <input
                            id="buyer-email"
                            name="buyer-email"
                            type="email"
                            value={buyerEmail}
                            onChange={(e) => { setBuyerEmail(e.target.value); clearFieldError("buyerEmail"); }}
                            onBlur={() => setFieldErrors((current) => ({ ...current, buyerEmail: validateField(buyerEmail, "email") }))}
                            placeholder="you@college.edu"
                            autoComplete="email"
                            maxLength={254}
                            aria-invalid={Boolean(fieldErrors.buyerEmail)}
                            aria-describedby={fieldErrors.buyerEmail ? "buyer-email-error" : undefined}
                            required
                          />
                          {fieldErrors.buyerEmail && <small className="register-field-error" id="buyer-email-error" role="alert">{fieldErrors.buyerEmail}</small>}
                        </label>

                        <label className="register-field" htmlFor="buyer-phone">
                          <span>Phone number</span>
                          <input
                            id="buyer-phone"
                            name="buyer-phone"
                            type="tel"
                            value={buyerPhone}
                            onChange={(e) => { setBuyerPhone(e.target.value); clearFieldError("buyerPhone"); }}
                            onBlur={() => setFieldErrors((current) => ({ ...current, buyerPhone: validateField(buyerPhone, "phone") }))}
                            placeholder="+91 00000 00000"
                            autoComplete="tel"
                            inputMode="tel"
                            maxLength={20}
                            aria-invalid={Boolean(fieldErrors.buyerPhone)}
                            aria-describedby={fieldErrors.buyerPhone ? "buyer-phone-error" : undefined}
                            required
                          />
                          {fieldErrors.buyerPhone && <small className="register-field-error" id="buyer-phone-error" role="alert">{fieldErrors.buyerPhone}</small>}
                        </label>

                        <label className="register-field register-field--wide" htmlFor="buyer-college">
                          <span>College / institution <small>(optional)</small></span>
                          <input
                            id="buyer-college"
                            name="buyer-college"
                            value={collegeName}
                            onChange={(e) => { setCollegeName(e.target.value); clearFieldError("collegeName"); }}
                            onBlur={() => setFieldErrors((current) => ({ ...current, collegeName: validateField(collegeName, "college") }))}
                            placeholder="NIT Durgapur or your organisation"
                            autoComplete="organization"
                            maxLength={120}
                            aria-invalid={Boolean(fieldErrors.collegeName)}
                            aria-describedby={fieldErrors.collegeName ? "buyer-college-error" : undefined}
                          />
                          {fieldErrors.collegeName && <small className="register-field-error" id="buyer-college-error" role="alert">{fieldErrors.collegeName}</small>}
                        </label>
                      </div>

                      <button className="register-submit" type="submit" disabled={saving || !restored || sizeTotal !== quantity}>
                        <span>{saving ? "Saving order details…" : `Place order · ₹${formatINR(quantity * unitPricePaise)}`}</span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>

                      {completedOrders.length > 0 && (
                        <div className="merch-past-orders">
                          <div className="merch-past-orders-head">
                            <span>Previous orders on this account ({completedOrders.length})</span>
                          </div>
                          {completedOrders.map((past) => {
                            const pastSizes = merchSizes
                              .filter(({ label }) => past.sizeCounts[label] > 0)
                              .map(({ label }) => ({ label, count: past.sizeCounts[label] }));
                            return (
                              <div className="merch-past-order-item" key={past.orderCode}>
                                <div className="merch-past-order-top">
                                  <b>{past.orderCode}</b>
                                  <span>₹{formatINR(past.totalPaise)}</span>
                                </div>
                                <div className="merch-size-chips">
                                  {pastSizes.map(({ label, count }) => (
                                    <span className="merch-size-chip" key={label}>{label} × {count}</span>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </form>
                  )}

                  {step === 2 && (
                    <div className="register-payment">
                      <p className="register-note">Review your T-shirt order below, complete the UPI payment, and submit your transaction reference to confirm.</p>

                      <div className="merch-order-summary">
                        <div className="merch-order-summary-row"><span>Order ref</span><b>{orderCode || "Pending"}</b></div>
                        <div className="merch-order-summary-row"><span>Buyer</span><b>{buyerName}</b></div>
                        <div className="merch-order-summary-row"><span>Contact</span><b>{buyerEmail} · {buyerPhone}</b></div>
                        {collegeName && <div className="merch-order-summary-row"><span>Institution</span><b>{collegeName}</b></div>}
                        <div className="merch-size-chips" aria-label="Selected sizes">
                          {assignedSizes.map(({ label }) => (
                            <span className="merch-size-chip" key={label}>{label} × {sizeCounts[label]}</span>
                          ))}
                        </div>
                      </div>

                      <div className="register-total">
                        <span>{quantity} {quantity === 1 ? "T-shirt" : "T-shirts"} × <s className="merch-strike-price">₹379</s> ₹{formatINR(unitPricePaise)}</span>
                        <strong>₹{formatINR(quantity * unitPricePaise)}</strong>
                      </div>

                      <div className="register-payment-qr-wrap register-merch-qr">
                        <Image className="register-payment-qr" src="/images/mukti-upi-payment-qr.png" alt="UPI payment QR for Nishant Pandey" width={800} height={800} sizes="(max-width: 520px) 100vw, 360px" />
                        <b>Pay Nishant Pandey</b>
                        <p>UPI ID: <strong>nishantpandey1709@okhdfcbank</strong><br />Scan and pay ₹{formatINR(quantity * unitPricePaise)}, then enter your UTR below.</p>
                      </div>

                      <label className="register-reference-field" htmlFor="standalone-merch-upi">
                        <span>UPI transaction ID (12-digit UTR)</span>
                        <input
                          id="standalone-merch-upi"
                          value={upiReference}
                          onChange={(event) => {
                            setUpiReference(event.target.value.replace(/\D/g, "").slice(0, 12));
                            setReferenceError("");
                          }}
                          onBlur={() => setReferenceError(validateUpiReference(upiReference))}
                          autoComplete="off"
                          inputMode="numeric"
                          pattern="\d{12}"
                          maxLength={12}
                          placeholder="Enter the 12-digit UTR after paying"
                          aria-invalid={Boolean(referenceError)}
                          aria-describedby={referenceError ? "standalone-merch-upi-error" : undefined}
                        />
                        {referenceError && (
                          <small className="register-field-error" id="standalone-merch-upi-error" role="alert">
                            {referenceError}
                          </small>
                        )}
                        <small>Your reference is saved in the database for organiser verification.</small>
                        <small>For any issues contact: <a href="mailto:mukti2k27@gmail.com">mukti2k27@gmail.com</a></small>
                      </label>

                      <div className="register-payment-actions">
                        <button className="register-secondary" type="button" disabled={saving} onClick={() => setStep(1)}>
                          <ArrowLeft size={15} /> Back
                        </button>
                        <button
                          className="register-submit"
                          type="button"
                          disabled={saving || !upiReferencePattern.test(upiReference)}
                          onClick={() => void confirmMerchOrder()}
                        >
                          <span>{saving ? "Confirming order…" : `Confirm order · ₹${formatINR(quantity * unitPricePaise)}`}</span>
                          <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}

                  {step === 3 && orderComplete && (
                    <MerchOrderPass
                      orderCode={orderCode}
                      buyerName={buyerName}
                      subtitle={collegeName ? `${buyerEmail} · ${collegeName}` : buyerEmail}
                      quantity={quantity}
                      totalPaise={quantity * unitPricePaise}
                      assignedSizes={assignedSizes.map(({ label }) => ({ label, count: sizeCounts[label] }))}
                      upiReference={submittedUpiReference}
                      paymentVerificationPending={paymentVerificationPending}
                      celebrate={celebrate}
                      saving={saving}
                      canStartNewOrder={purchaseCount < maxPurchases}
                      onStartNewOrder={() => void startNewOrder()}
                    />
                  )}
                </>
              )}
            </>
          )}
        </div>
      </section>

      <footer className="register-footer register-reveal" style={at(12)}>
        <span><i aria-hidden="true" /><img className="register-footer-logo" src="/images/nit-dgp-logo.png" alt="NIT Durgapur" /> GNU/LINUX USERS’ GROUP · NIT DURGAPUR</span>
        <Link href="/showdown">EXPLORE SHOWDOWNN <ArrowUpRight size={12} aria-hidden="true" /></Link>
      </footer>
    </main>
  );
}

export default function MerchOrderWizard({ clerkEnabled = false }: { clerkEnabled?: boolean }) {
  if (!clerkEnabled) {
    return (
      <main className="register-page merch-buy-page">
        <header className="register-nav">
          <Link href="/#merch" className="register-brand" aria-label="Back to MUKTI Merch">
            <img src="/images/mukti.svg" alt="" />
            <span>MUKTI <b>MERCH</b></span>
          </Link>
          <Link href="/#merch" className="register-back"><ArrowLeft size={15} /> <span>Back to MUKTI</span></Link>
        </header>
        <section className="register-main">
          <div className="register-card">
            <div className="merch-auth-gate">
              <span className="register-step">AUTHENTICATION REQUIRED</span>
              <h2>Clerk setup needed</h2>
              <p>Add <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and <code>CLERK_SECRET_KEY</code> to <code>.env</code> to enable merch ordering.</p>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return <AuthenticatedMerchWizard />;
}
