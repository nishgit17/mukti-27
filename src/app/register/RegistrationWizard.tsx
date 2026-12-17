"use client";

import type { CSSProperties, FormEvent } from "react";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Download, Landmark, Minus, Plus, Sparkles, Truck } from "lucide-react";
import { MerchPassCard, SignalBurst, downloadMerchPassPng } from "@/components/merch/MerchOrderPass";
import MerchImageZoom from "@/components/merch/MerchImageZoom";
import "./register.css";

type Member = { name: string; email: string; phone: string };
type MerchSize = "S" | "M" | "L" | "XL" | "XXL";
type FieldErrors = Record<string, string>;
const newMember = (): Member => ({ name: "", email: "", phone: "" });
const at = (i: number) => ({ "--i": i }) as CSSProperties;
const formatINR = (rupees: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(rupees);
const merchSizes: { label: MerchSize; value: number }[] = [
  { label: "S", value: 38 }, { label: "M", value: 40 }, { label: "L", value: 42 },
  { label: "XL", value: 44 }, { label: "XXL", value: 46 },
];
const textNamePattern = /^[\p{L}\p{M}]+(?:[ .’'-][\p{L}\p{M}]+)*$/u;
const teamNamePattern = /^[\p{L}\p{M}\p{N}](?:[\p{L}\p{M}\p{N} ._'’-]*[\p{L}\p{M}\p{N}])?$/u;
const collegeNamePattern = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,&()/'’-]*$/u;
const emailPattern = /^[A-Z0-9.!#$%&'*+/=?^_{|}~-]+@(?:[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?\.)+[A-Z]{2,}$/i;
const flowSteps = [
  { title: "Team details.", note: "Teams of 2–4 participants" },
  { title: "Complete payment.", note: "Per participant" },
  { title: "Official merch.", note: "Add the Showdownn tee to your order" },
];

export default function RegistrationWizard() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [teamSize, setTeamSize] = useState(2);
  const [registrationFeeRupees, setRegistrationFeeRupees] = useState(250);
  const [merchUnitPriceRupees, setMerchUnitPriceRupees] = useState(329);
  const [teamName, setTeamName] = useState("");
  const [college, setCollege] = useState("");
  const [domain, setDomain] = useState("");
  const [members, setMembers] = useState<Member[]>([newMember(), newMember()]);
  const [merchChoice, setMerchChoice] = useState<"undecided" | "buy" | "skip">("undecided");
  const [merchQuantity, setMerchQuantity] = useState(1);
  const [merchSizeCounts, setMerchSizeCounts] = useState<Record<MerchSize, number>>({ S: 0, M: 0, L: 0, XL: 0, XXL: 0 });
  const [registrationPaymentSubmitted, setRegistrationPaymentSubmitted] = useState(false);
  const [registrationPaymentStatus, setRegistrationPaymentStatus] = useState("PENDING");
  const [paymentVerificationPending, setPaymentVerificationPending] = useState(false);
  const [registrationUpiReference, setRegistrationUpiReference] = useState("");
  const [merchUpiReference, setMerchUpiReference] = useState("");
  const [savedMerchUpiReference, setSavedMerchUpiReference] = useState("");
  const [merchOrderCode, setMerchOrderCode] = useState("");
  const [celebrateMerch, setCelebrateMerch] = useState(false);
  const [downloadingPass, setDownloadingPass] = useState(false);
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [restored, setRestored] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serviceMessage, setServiceMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      try {
        // Remove participant details left by the previous localStorage-only wizard.
        try { window.localStorage.removeItem("showdown-registration-progress-v1"); } catch { /* Browser storage can be disabled. */ }
        const response = await fetch("/api/registration", { cache: "no-store", credentials: "same-origin" });
        if (!response.ok) throw new Error("Could not restore saved registration.");
        const payload = await response.json() as { registration: null | {
          teamName: string; collegeName: string; domain: string; members: Member[]; teamSize: number;
          step: 1 | 2 | 3; registrationPaymentSubmitted: boolean; registrationPaymentStatus: string;
          merchChoice: "undecided" | "buy" | "skip"; merchQuantity: number;
          merchSizeCounts: Record<MerchSize, number>; merchOrderCode?: string; merchUpiReference?: string;
          registrationComplete: boolean; paymentVerificationPending: boolean;
          registrationFeeRupees: number; merchUnitPriceRupees: number;
        } };
        if (cancelled || !payload.registration) return;
        const saved = payload.registration;
        setTeamName(saved.teamName);
        setCollege(saved.collegeName);
        setDomain(saved.domain);
        setTeamSize(saved.teamSize);
        setRegistrationFeeRupees(saved.registrationFeeRupees);
        setMerchUnitPriceRupees(saved.merchUnitPriceRupees);
        setMembers(saved.members);
        setStep(saved.step);
        setRegistrationPaymentSubmitted(saved.registrationPaymentSubmitted);
        setRegistrationPaymentStatus(saved.registrationPaymentStatus);
        setPaymentVerificationPending(saved.paymentVerificationPending);
        setMerchChoice(saved.merchChoice);
        setMerchQuantity(saved.merchQuantity);
        setMerchSizeCounts(saved.merchSizeCounts);
        setMerchOrderCode(saved.merchOrderCode ?? "");
        setSavedMerchUpiReference(saved.merchUpiReference ?? "");
        setRegistrationComplete(saved.registrationComplete);
      } catch {
        if (!cancelled) setServiceMessage("We couldn’t reach registration storage. Your details will not be submitted until the connection is restored.");
      } finally {
        if (!cancelled) setRestored(true);
      }
    };
    void restore();
    return () => { cancelled = true; };
  }, []);

  const merchSizeTotal = Object.values(merchSizeCounts).reduce((total, count) => total + count, 0);
  const updateMerchSize = (size: MerchSize, delta: number) => {
    setMerchSizeCounts((current) => {
      const currentTotal = Object.values(current).reduce((total, count) => total + count, 0);
      if (delta > 0 && currentTotal >= merchQuantity) return current;
      return { ...current, [size]: Math.max(0, current[size] + delta) };
    });
  };
  const updateMerchQuantity = (delta: number) => {
    setMerchQuantity((current) => {
      const next = Math.max(1, current + delta);
      return next < merchSizeTotal ? current : next;
    });
  };

  const handleTeamSize = (size: number) => {
    setTeamSize(size);
    setMembers((current) => Array.from({ length: size }, (_, i) => current[i] ?? newMember()));
  };

  const updateMember = (index: number, key: keyof Member, value: string) => {
    setMembers((current) => current.map((member, i) => i === index ? { ...member, [key]: value } : member));
  };
  const clearFieldError = (key: string) => setFieldErrors((current) => current[key] ? { ...current, [key]: "" } : current);

  const validateField = (value: string, kind: "team" | "college" | "name" | "email" | "phone") => {
    const normalized = value.normalize("NFKC").trim();
    if (!normalized) return "This field is required.";
    if (kind === "team" && (normalized.length < 2 || normalized.length > 60 || !teamNamePattern.test(normalized))) return "Use 2–60 letters, numbers, spaces, dots, underscores, or hyphens.";
    if (kind === "college" && (normalized.length < 2 || normalized.length > 120 || !collegeNamePattern.test(normalized))) return "Enter a valid institution name using letters, numbers, and common punctuation.";
    if (kind === "name" && (normalized.length < 2 || normalized.length > 80 || !textNamePattern.test(normalized))) return "Enter a valid name using letters, spaces, apostrophes, periods, or hyphens.";
    if (kind === "email" && (normalized.length > 254 || !emailPattern.test(normalized))) return "Enter a valid email address.";
    if (kind === "phone") {
      const digits = normalized.replace(/\D/g, "");
      if (!/^\+?\d[\d ()-]*$/.test(normalized) || digits.length < 8 || digits.length > 15) return "Enter a valid phone number with 8–15 digits.";
    }
    return "";
  };

  const proceedToPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanTeamName = teamName.normalize("NFKC").trim();
    const cleanCollege = college.normalize("NFKC").trim();
    const cleanMembers = members.map((member) => ({
      name: member.name.normalize("NFKC").trim(),
      email: member.email.normalize("NFKC").trim(),
      phone: member.phone.normalize("NFKC").trim(),
    }));
    const errors: FieldErrors = {
      teamName: validateField(cleanTeamName, "team"),
      college: validateField(cleanCollege, "college"),
    };
    cleanMembers.forEach((member, i) => {
      errors[`member-${i}-name`] = validateField(member.name, "name");
      errors[`member-${i}-email`] = validateField(member.email, "email");
      errors[`member-${i}-phone`] = validateField(member.phone, "phone");
    });
    if (teamSize < 2 || teamSize > 4) errors.teamSize = "Choose a team size from 2 to 4.";
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    setSaving(true);
    setServiceMessage("");
    try {
      const response = await fetch("/api/registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ teamName: cleanTeamName, collegeName: cleanCollege, domain: domain || null, members: cleanMembers }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "We could not save your registration.");
      setTeamName(cleanTeamName);
      setCollege(cleanCollege);
      setMembers(cleanMembers);
      setRegistrationPaymentSubmitted(false);
      setPaymentVerificationPending(false);
      setRegistrationComplete(false);
      setStep(2);
    } catch (error) {
      setServiceMessage(error instanceof Error ? error.message : "We could not save your registration. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const submitRegistrationPayment = async () => {
    setSaving(true);
    setServiceMessage("");
    try {
      const response = await fetch("/api/registration", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
        body: JSON.stringify({ action: "registration-payment", upiReference: registrationUpiReference }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "We could not submit this payment reference.");
      setRegistrationPaymentSubmitted(true);
      setRegistrationPaymentStatus("SUBMITTED");
      setPaymentVerificationPending(true);
      setStep(3);
    } catch (error) {
      setServiceMessage(error instanceof Error ? error.message : "We could not submit this payment reference.");
    } finally {
      setSaving(false);
    }
  };

  const submitMerchChoice = async (choice: "buy" | "skip") => {
    setSaving(true);
    setServiceMessage("");
    try {
      const body = choice === "skip"
        ? { action: "merch-skip" }
        : { action: "merch-purchase", quantity: merchQuantity, sizes: merchSizeCounts, upiReference: merchUpiReference };
      const response = await fetch("/api/registration", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "We could not complete your registration.");
      setMerchChoice(choice);
      setMerchOrderCode(payload.registration.merchOrderCode ?? "");
      setSavedMerchUpiReference(payload.registration.merchUpiReference ?? "");
      setCelebrateMerch(choice === "buy");
      setRegistrationComplete(true);
      setRegistrationPaymentSubmitted(payload.registration.registrationPaymentSubmitted);
      setPaymentVerificationPending(payload.registration.paymentVerificationPending);
    } catch (error) {
      setServiceMessage(error instanceof Error ? error.message : "We could not complete your registration.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="register-page">
      <div className="register-bg" aria-hidden="true">
        <span className="register-aurora register-aurora--a" />
        <span className="register-aurora register-aurora--b" />
        <span className="register-grid" />
        <span className="register-stars" />
        <span className="register-stars register-stars--far" />
        <span className="register-meteor" />
      </div>

      <header className="register-nav register-reveal" style={at(0)}>
        <Link href="/showdown" className="register-brand" aria-label="Back to Showdownn">
          <img src="/showdown-logo.png" alt="" />
          <span>SHOWDOWNN <b>2.0</b></span>
        </Link>
        <Link href="/showdown" className="register-back"><ArrowLeft size={15} /> <span>Back to event</span></Link>
      </header>


      <section className={`register-main${restored ? "" : " is-restoring"}`} aria-labelledby="register-title" aria-busy={!restored}>
        {!restored && <p className="register-restoring" role="status">Restoring your saved registration…</p>}
        <div className="register-intro">
          <span className="register-kicker register-reveal" style={at(1)}><i /> PARTICIPANT INTAKE · 2027</span>
          <h1 id="register-title">
            <span className="register-line register-reveal" style={at(2)}>Join</span>{" "}
            <span className="register-line register-reveal" style={at(3)}>the</span>{" "}
            <span className="register-line register-reveal" style={at(4)}><em>mission.</em></span>
          </h1>
          <p className="register-reveal" style={at(5)}>Register your team for Showdownn 2.0. Add every participant, then review the team payment.</p>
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
          <div className="register-card-head">
            <div>
              <span className="register-step">STEP 0{step} / 03</span>
              <h2>{step === 1 ? "Team details" : step === 2 ? "Payment" : registrationComplete ? "Registration complete" : "Official merch"}</h2>
            </div>
            <span className="register-orbit" aria-hidden="true"><i /></span>
          </div>

          <div className="register-progress" role="progressbar" aria-label="Registration progress" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step} aria-valuetext={`Step ${step} of 3`}>
            {[1, 2, 3].map((n) => <i className={step >= n ? "is-filled" : ""} key={n} />)}
          </div>
          {serviceMessage && <p className="register-api-message" role="alert">{serviceMessage}</p>}

          {step === 1 && (
            <>
              <p className="register-note">Enter each participant’s contact information. Your selected team size controls the per-person payment total in Step 2.</p>
              <form noValidate onSubmit={proceedToPayment}>
                <div className="register-fields">
                  <label className="register-field register-field--wide" htmlFor="team-name">
                    <span>Team name</span>
                    <input id="team-name" name="team-name" value={teamName} onChange={(e) => { setTeamName(e.target.value); clearFieldError("teamName"); }} onBlur={() => setFieldErrors((current) => ({ ...current, teamName: validateField(teamName, "team") }))} placeholder="Your team’s name" autoComplete="organization" maxLength={60} aria-invalid={Boolean(fieldErrors.teamName)} aria-describedby={fieldErrors.teamName ? "team-name-error" : undefined} required />
                    {fieldErrors.teamName && <small className="register-field-error" id="team-name-error" role="alert">{fieldErrors.teamName}</small>}
                  </label>
                  <label className="register-field register-field--wide" htmlFor="college">
                    <span>College / institution</span>
                    <input id="college" name="college" value={college} onChange={(e) => { setCollege(e.target.value); clearFieldError("college"); }} onBlur={() => setFieldErrors((current) => ({ ...current, college: validateField(college, "college") }))} placeholder="Your institution" autoComplete="organization" maxLength={120} aria-invalid={Boolean(fieldErrors.college)} aria-describedby={fieldErrors.college ? "college-error" : undefined} required />
                    {fieldErrors.college && <small className="register-field-error" id="college-error" role="alert">{fieldErrors.college}</small>}
                  </label>

                  <fieldset className="register-fieldset">
                    <legend>Team size <small>2–4 participants</small></legend>
                    <div className="register-pills">
                      {[2, 3, 4].map((n) => (
                        <label className="register-pill" key={n}>
                          <input className="register-sr" type="radio" name="team-size" value={n} checked={teamSize === n} onChange={() => handleTeamSize(n)} />
                          <span>{n}</span>
                        </label>
                      ))}
                    </div>
                    {fieldErrors.teamSize && <small className="register-field-error" role="alert">{fieldErrors.teamSize}</small>}
                  </fieldset>

                  <fieldset className="register-fieldset register-field--wide">
                    <legend>Problem domain <small>Optional for now</small></legend>
                    <div className="register-domains">
                      <label className="register-domain" style={{ "--accent": "#5ce1ff" } as CSSProperties}>
                        <input className="register-sr" type="radio" name="domain" value="fintech" checked={domain === "fintech"} onChange={() => setDomain("fintech")} />
                        <span><Landmark size={18} aria-hidden="true" /><b>Fintech</b></span>
                      </label>
                      <label className="register-domain" style={{ "--accent": "#7c5cff" } as CSSProperties}>
                        <input className="register-sr" type="radio" name="domain" value="logistics" checked={domain === "logistics"} onChange={() => setDomain("logistics")} />
                        <span><Truck size={18} aria-hidden="true" /><b>Logistics</b></span>
                      </label>
                    </div>
                  </fieldset>

                  {members.map((member, i) => (
                    <fieldset className={`register-member register-field--wide${i === 0 ? " is-lead" : ""}`} key={i}>
                      <legend className={i === 0 ? "register-sr" : undefined}>
                        <span>Participant {String(i + 1).padStart(2, "0")}</span>
                        {i === 0 && <small>Team Lead</small>}
                      </legend>
                      {i === 0 && (
                        <>
                          <div className="register-member-head">
                            <span>Participant 01</span>
                            <small className="register-lead-badge">Team Lead</small>
                          </div>
                          <p className="register-lead-note">
                            Enter the team leader’s details first — official shortlist updates and coordination go to this contact.
                          </p>
                        </>
                      )}
                      <div className="register-member-fields">
                        <label className="register-field" htmlFor={`member-${i}-name`}>
                          <span>Full name</span>
                          <input id={`member-${i}-name`} name={`members[${i}][name]`} value={member.name} onChange={(e) => { updateMember(i, "name", e.target.value); clearFieldError(`member-${i}-name`); }} onBlur={() => setFieldErrors((current) => ({ ...current, [`member-${i}-name`]: validateField(member.name, "name") }))} placeholder={i === 0 ? "Team lead full name" : "Participant name"} autoComplete={i === 0 ? "name" : "off"} maxLength={80} aria-invalid={Boolean(fieldErrors[`member-${i}-name`])} aria-describedby={fieldErrors[`member-${i}-name`] ? `member-${i}-name-error` : undefined} required />
                          {fieldErrors[`member-${i}-name`] && <small className="register-field-error" id={`member-${i}-name-error`} role="alert">{fieldErrors[`member-${i}-name`]}</small>}
                        </label>
                        <label className="register-field" htmlFor={`member-${i}-email`}>
                          <span>Email address</span>
                          <input id={`member-${i}-email`} name={`members[${i}][email]`} type="email" value={member.email} onChange={(e) => { updateMember(i, "email", e.target.value); clearFieldError(`member-${i}-email`); }} onBlur={() => setFieldErrors((current) => ({ ...current, [`member-${i}-email`]: validateField(member.email, "email") }))} placeholder="you@college.edu" autoComplete={i === 0 ? "email" : "off"} maxLength={254} aria-invalid={Boolean(fieldErrors[`member-${i}-email`])} aria-describedby={fieldErrors[`member-${i}-email`] ? `member-${i}-email-error` : undefined} required />
                          {fieldErrors[`member-${i}-email`] && <small className="register-field-error" id={`member-${i}-email-error`} role="alert">{fieldErrors[`member-${i}-email`]}</small>}
                        </label>
                        <label className="register-field" htmlFor={`member-${i}-phone`}>
                          <span>Phone number</span>
                          <input id={`member-${i}-phone`} name={`members[${i}][phone]`} type="tel" value={member.phone} onChange={(e) => { updateMember(i, "phone", e.target.value); clearFieldError(`member-${i}-phone`); }} onBlur={() => setFieldErrors((current) => ({ ...current, [`member-${i}-phone`]: validateField(member.phone, "phone") }))} placeholder="+91 00000 00000" autoComplete={i === 0 ? "tel" : "off"} inputMode="tel" maxLength={20} aria-invalid={Boolean(fieldErrors[`member-${i}-phone`])} aria-describedby={fieldErrors[`member-${i}-phone`] ? `member-${i}-phone-error` : undefined} required />
                          {fieldErrors[`member-${i}-phone`] && <small className="register-field-error" id={`member-${i}-phone-error`} role="alert">{fieldErrors[`member-${i}-phone`]}</small>}
                        </label>
                      </div>
                    </fieldset>
                  ))}
                </div>
                <button className="register-submit" type="submit" disabled={saving || !restored}><span>{saving ? "Saving team details…" : "Proceed to payment"}</span><ArrowRight size={16} aria-hidden="true" /></button>
                <p className="register-status">Team size: {teamSize} · Payment due in Step 2: ₹{formatINR(teamSize * registrationFeeRupees)}</p>
              </form>
            </>
          )}

          {step === 2 && (
            <div className="register-payment">
              <p className="register-note">Payment is ₹{formatINR(registrationFeeRupees)} per participant. Your total updates from the team size selected in Step 1.</p>
              <div className="register-total">
                <span>{teamSize} participants × ₹{formatINR(registrationFeeRupees)}</span>
                <strong>₹{formatINR(teamSize * registrationFeeRupees)}</strong>
              </div>
              <div className="register-payment-qr-wrap">
                <Image className="register-payment-qr" src="/images/mukti-upi-payment-qr.png" alt="UPI payment QR for Nishant Pandey" width={800} height={800} sizes="(max-width: 520px) 100vw, 360px" priority />
                <b>Pay Nishant Pandey</b>
                <p>UPI ID: <strong>nishantpandey1709@okhdfcbank</strong><br />Scan and pay ₹{formatINR(teamSize * registrationFeeRupees)} using any UPI app, then enter your UTR below.</p>
              </div>
              {registrationPaymentSubmitted ? (
                <div className="register-payment-submitted" role="status">
                  <b>{registrationPaymentStatus === "VERIFIED" ? "Payment verified" : "Payment reference submitted"}</b>
                  <span>{registrationPaymentStatus === "VERIFIED" ? "Your registration payment is confirmed." : "An organiser will verify this payment before confirming your registration."}</span>
                  <button className="register-submit" type="button" onClick={() => { setServiceMessage(""); setStep(3); }}><span>Continue to official merch</span><ArrowRight size={16} /></button>
                </div>
              ) : (
                <>
                  <label className="register-reference-field" htmlFor="registration-upi-reference">
                    <span>UPI transaction reference / UTR</span>
                    <input id="registration-upi-reference" value={registrationUpiReference} onChange={(event) => setRegistrationUpiReference(event.target.value)} autoComplete="off" inputMode="text" maxLength={80} placeholder="Enter the reference after paying" />
                    <small>Your reference is saved for organiser verification. This does not automatically confirm payment.</small>
                  </label>
                  <div className="register-payment-actions">
                    <button className="register-secondary" type="button" disabled={saving} onClick={() => setStep(1)}><ArrowLeft size={15} /> Back</button>
                    <button className="register-submit" type="button" disabled={saving || registrationUpiReference.trim().length < 6} onClick={() => void submitRegistrationPayment()}><span>{saving ? "Submitting reference…" : `Submit payment reference · ₹${formatINR(teamSize * registrationFeeRupees)}`}</span><ArrowRight size={16} /></button>
                  </div>
                </>
              )}
            </div>
          )}

          {step === 3 && (
            registrationComplete ? (
              <div className="register-complete merch-complete-stage" role="status" aria-live="polite">
                <SignalBurst active={celebrateMerch && merchChoice === "buy"} />
                <span className="register-complete-mark"><Sparkles size={21} /></span>
                <span className="register-step">SHOWDOWNN 2.0 · REGISTRATION RECEIVED</span>
                <h3>You’re ready to<br /><em>compete.</em></h3>
                <p>See you in-house at NIT Durgapur on 23rd Jan.</p>
                <div className="register-complete-team">
                  <span>TEAM</span>
                  <b>{teamName}</b>
                </div>
                <div className="register-complete-team register-complete-members">
                  <span>TEAM MEMBERS</span>
                  <ul>{members.map((member, i) => <li key={i}>{member.name}</li>)}</ul>
                </div>
                {merchChoice === "buy" && (
                  <>
                    <MerchPassCard
                      orderCode={merchOrderCode || "SDW-MERCH"}
                      buyerName={teamName}
                      subtitle={college ? `${members[0]?.name ? `${members[0].name} · ` : ""}${college}` : members[0]?.email ?? ""}
                      quantity={merchQuantity}
                      totalPaise={merchQuantity * merchUnitPriceRupees * 100}
                      assignedSizes={merchSizes.filter(({ label }) => merchSizeCounts[label] > 0).map(({ label }) => ({ label, count: merchSizeCounts[label] }))}
                      upiReference={savedMerchUpiReference || merchUpiReference}
                      passLabel="SHOWDOWNN 2.0 · MERCH PASS"
                    />
                    <div className="merch-complete-actions">
                      <button
                        className="register-submit merch-download-btn"
                        type="button"
                        disabled={downloadingPass}
                        onClick={() => {
                          setDownloadingPass(true);
                          void downloadMerchPassPng({
                            orderCode: merchOrderCode || "SDW-MERCH",
                            buyerName: teamName,
                            subtitle: college ? `${members[0]?.name ? `${members[0].name} · ` : ""}${college}` : members[0]?.email ?? "",
                            quantity: merchQuantity,
                            totalPaise: merchQuantity * merchUnitPriceRupees * 100,
                            assignedSizes: merchSizes.filter(({ label }) => merchSizeCounts[label] > 0).map(({ label }) => ({ label, count: merchSizeCounts[label] })),
                            upiReference: savedMerchUpiReference || merchUpiReference,
                            passLabel: "SHOWDOWNN 2.0 · MERCH PASS",
                          }).finally(() => setDownloadingPass(false));
                        }}
                      >
                        <Download size={15} />
                        <span>{downloadingPass ? "Preparing pass…" : "Download merch pass"}</span>
                      </button>
                    </div>
                  </>
                )}
                <small className="register-complete-preview">Your team details are saved. {paymentVerificationPending ? "Payment confirmation is pending organiser verification." : "All submitted payments are verified."}</small>
              </div>
            ) : <div className="register-merch-step">
              <div className="register-merch-heading">
                <span className="register-step">STEP 03 / 03 · OFFICIAL MERCH</span>
                <h3>Get the<br /><em>Showdownn tee.</em></h3>
                <p>The official Showdownn tee. One design, two sides, made for the ones who build.</p>
              </div>

              <div className="register-merch-looks" aria-label="Showdownn T-shirt front and back views">
                <figure className="register-merch-look">
                  <div className="register-merch-art"><MerchImageZoom src="/images/merch-front.png" alt="Showdownn T-shirt, front view" imageClassName="object-contain" /></div>
                  <figcaption><span>01</span> FRONT VIEW</figcaption>
                </figure>
                <figure className="register-merch-look">
                  <div className="register-merch-art"><MerchImageZoom src="/images/merch-back.png" alt="Showdownn T-shirt, back view" imageClassName="object-contain" /></div>
                  <figcaption><span>02</span> BACK VIEW</figcaption>
                </figure>
              </div>

              <button className={`register-merch-buy${merchChoice === "buy" ? " is-selected" : ""}`} type="button" aria-pressed={merchChoice === "buy"} onClick={() => setMerchChoice("buy")}>
                <span className="register-merch-buy-icon"><Sparkles size={18} /></span>
                <span className="register-merch-buy-copy"><small>MAKE IT YOURS · <s className="merch-strike-price">₹379</s> ₹{formatINR(merchUnitPriceRupees)} / T-SHIRT</small><b>Buy the merch. Bring a special vibe to Mukti.</b></span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>

              {merchChoice === "buy" && (
                <div className="register-merch-order">
                  <div className="register-merch-quantity">
                    <div><b>How many T-shirts?</b><small><s className="merch-strike-price">₹379</s> ₹{formatINR(merchUnitPriceRupees)} per T-shirt</small></div>
                    <div className="register-quantity-control">
                      <button type="button" aria-label="Remove one T-shirt" disabled={merchQuantity <= Math.max(1, merchSizeTotal)} onClick={() => updateMerchQuantity(-1)}><Minus size={15} /></button>
                      <output aria-live="polite">{merchQuantity}</output>
                      <button type="button" aria-label="Add one T-shirt" onClick={() => updateMerchQuantity(1)}><Plus size={15} /></button>
                    </div>
                  </div>
                  <div className="register-size-chooser" role="group" aria-label="T-shirt sizes and quantities">
                    <div className="register-size-heading"><b>Choose a size for each T-shirt</b><span>{merchSizeTotal} / {merchQuantity} assigned</span></div>
                    <div className="register-size-list">
                      {merchSizes.map(({ label, value }) => (
                        <div className="register-size-row" key={label}>
                          <div className="register-size-name"><b>{label}</b><span>{value}</span></div>
                          <div className="register-quantity-control register-size-control">
                            <button type="button" aria-label={`Remove one size ${label}`} disabled={merchSizeCounts[label] === 0} onClick={() => updateMerchSize(label, -1)}><Minus size={13} /></button>
                            <output aria-live="polite">{merchSizeCounts[label]}</output>
                            <button type="button" aria-label={`Add one size ${label}`} disabled={merchSizeTotal >= merchQuantity} onClick={() => updateMerchSize(label, 1)}><Plus size={13} /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="register-size-status" id="merch-size-status" role="status">{merchSizeTotal === merchQuantity ? "All T-shirt sizes assigned." : `Choose ${merchQuantity - merchSizeTotal} more ${merchQuantity - merchSizeTotal === 1 ? "size" : "sizes"}. Size totals cannot exceed your T-shirt quantity.`}</p>
                  </div>
                  <div className="register-total register-merch-total"><span>{merchQuantity} × <s className="merch-strike-price">₹379</s> ₹{formatINR(merchUnitPriceRupees)}</span><strong>₹{formatINR(merchQuantity * merchUnitPriceRupees)}</strong></div>
                  <div className="register-payment-qr-wrap register-merch-qr">
                    <Image className="register-payment-qr" src="/images/mukti-upi-payment-qr.png" alt="UPI payment QR for Nishant Pandey" width={800} height={800} sizes="(max-width: 520px) 100vw, 360px" />
                    <b>Pay Nishant Pandey</b>
                    <p>UPI ID: <strong>nishantpandey1709@okhdfcbank</strong><br />Scan and pay ₹{formatINR(merchQuantity * merchUnitPriceRupees)} for merch, then enter the UTR below.</p>
                  </div>
                  <label className="register-reference-field" htmlFor="merch-upi-reference">
                    <span>Merch UPI transaction reference / UTR</span>
                    <input id="merch-upi-reference" value={merchUpiReference} onChange={(event) => setMerchUpiReference(event.target.value)} autoComplete="off" inputMode="text" maxLength={80} placeholder="Enter the reference after paying" />
                    <small>This is recorded separately from the registration payment.</small>
                  </label>
                  <button className="register-submit register-merch-confirm" type="button" disabled={saving || merchSizeTotal !== merchQuantity || merchUpiReference.trim().length < 6} aria-describedby="merch-size-status" onClick={() => void submitMerchChoice("buy")}>
                    <span>{saving ? "Saving merch order…" : "Submit merch payment · Complete registration"}</span><ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              )}

              <button className={`register-merch-skip${merchChoice === "skip" ? " is-selected" : ""}`} type="button" aria-pressed={merchChoice === "skip"} disabled={saving} onClick={() => void submitMerchChoice("skip")}>
                {saving && merchChoice === "skip" ? "Saving registration…" : "Continue without merch"} <ArrowRight size={15} aria-hidden="true" />
              </button>
              <button className="register-secondary register-merch-back" type="button" onClick={() => setStep(2)}><ArrowLeft size={15} /> Back to payment</button>
            </div>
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
