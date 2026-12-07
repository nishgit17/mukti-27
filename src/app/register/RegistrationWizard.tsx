"use client";

import type { CSSProperties, FormEvent } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, HeartPulse, Landmark, Minus, Plus, QrCode, Sparkles } from "lucide-react";
import "./register.css";

type Member = { name: string; email: string; phone: string };
type MerchSize = "S" | "M" | "L" | "XL" | "XXL";
type FieldErrors = Record<string, string>;
const newMember = (): Member => ({ name: "", email: "", phone: "" });
const at = (i: number) => ({ "--i": i }) as CSSProperties;
const REGISTRATION_STORAGE_KEY = "showdown-registration-progress-v1";
const merchSizes: { label: MerchSize; value: number }[] = [
  { label: "S", value: 38 }, { label: "M", value: 40 }, { label: "L", value: 42 },
  { label: "XL", value: 44 }, { label: "XXL", value: 46 },
];
const unsafeFieldSyntax = /[<>`\\\u0000-\u001f\u007f]|javascript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=|=>|\b(?:alert|prompt|confirm|eval|function|Function|fetch|import|require|document|window|globalThis|console|localStorage|sessionStorage|setTimeout|setInterval)\b\s*(?:\(|\.)|\b(?:const|let|var)\s+\w+\s*=|--|\/\*|\*\/|;|\b(?:union\s+select|select\s+[^]*?\s+from|insert\s+into|update\s+[^]*?\s+set|delete\s+from|drop\s+(?:table|database)|alter\s+(?:table|database)|truncate\s+table|create\s+(?:table|database|user|index)|exec(?:ute)?\s+(?:xp_|sp_))\b/i;
const textNamePattern = /^[\p{L}\p{M}]+(?:[ .’'-][\p{L}\p{M}]+)*$/u;
const teamNamePattern = /^[\p{L}\p{M}\p{N}](?:[\p{L}\p{M}\p{N} ._'’-]*[\p{L}\p{M}\p{N}])?$/u;
const collegeNamePattern = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,&()/'’-]*$/u;
const emailPattern = /^[A-Z0-9.!#$%&'*+/=?^_{|}~-]+@(?:[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?\.)+[A-Z]{2,}$/i;
const flowSteps = [
  { title: "Team details.", note: "Teams of 2–4 participants" },
  { title: "Complete payment.", note: "₹250 per participant" },
  { title: "Official merch.", note: "Add the Showdownn tee to your order" },
];

export default function RegistrationWizard() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [teamSize, setTeamSize] = useState(2);
  const [teamName, setTeamName] = useState("");
  const [college, setCollege] = useState("");
  const [domain, setDomain] = useState("");
  const [members, setMembers] = useState<Member[]>([newMember(), newMember()]);
  const [merchChoice, setMerchChoice] = useState<"undecided" | "buy" | "skip">("undecided");
  const [merchQuantity, setMerchQuantity] = useState(1);
  const [merchSizeCounts, setMerchSizeCounts] = useState<Record<MerchSize, number>>({ S: 0, M: 0, L: 0, XL: 0, XXL: 0 });
  const [registrationPaid, setRegistrationPaid] = useState(false);
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [restored, setRestored] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(REGISTRATION_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Record<string, unknown>;
        const savedSizeIsValid = Number.isInteger(saved.teamSize) && Number(saved.teamSize) >= 2 && Number(saved.teamSize) <= 4;
        const size = savedSizeIsValid ? Number(saved.teamSize) : 2;
        const storedMembers = Array.isArray(saved.members) ? saved.members : [];
        setTeamSize(size);
        setMembers(Array.from({ length: size }, (_, i) => {
            const item = storedMembers[i] as Partial<Member> | undefined;
            return {
              name: typeof item?.name === "string" ? item.name : "",
              email: typeof item?.email === "string" ? item.email : "",
              phone: typeof item?.phone === "string" ? item.phone : "",
            };
        }));
        if (savedSizeIsValid && (saved.step === 1 || saved.step === 2 || saved.step === 3)) setStep(saved.step);
        else setStep(1);
        if (typeof saved.teamName === "string") setTeamName(saved.teamName);
        if (typeof saved.college === "string") setCollege(saved.college);
        if (saved.domain === "healthcare" || saved.domain === "finance") setDomain(saved.domain);
        if (saved.merchChoice === "undecided" || saved.merchChoice === "buy" || saved.merchChoice === "skip") setMerchChoice(saved.merchChoice);
        const savedMerchQuantity = Number.isInteger(saved.merchQuantity) && Number(saved.merchQuantity) > 0 ? Number(saved.merchQuantity) : 1;
        setMerchQuantity(savedMerchQuantity);
        if (saved.merchSizeCounts && typeof saved.merchSizeCounts === "object") {
          const storedCounts = saved.merchSizeCounts as Partial<Record<MerchSize, unknown>>;
          let available = savedMerchQuantity;
          const safeCounts = Object.fromEntries(merchSizes.map(({ label }) => {
            const rawCount = Number(storedCounts[label]);
            const count = Number.isFinite(rawCount) ? Math.min(available, Math.max(0, Math.floor(rawCount))) : 0;
            available -= count;
            return [label, count];
          })) as Record<MerchSize, number>;
          setMerchSizeCounts(safeCounts);
        }
        if (typeof saved.registrationPaid === "boolean") setRegistrationPaid(saved.registrationPaid);
        if (typeof saved.registrationComplete === "boolean") setRegistrationComplete(saved.registrationComplete);
      }
    } catch {
      // Keep the form usable if saved browser data is unavailable or malformed.
    }
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      window.localStorage.setItem(REGISTRATION_STORAGE_KEY, JSON.stringify({
        step, teamSize, teamName, college, domain, members, merchChoice,
        merchQuantity, merchSizeCounts, registrationPaid, registrationComplete,
      }));
    } catch {
      // Storage may be disabled; current-session registration still works.
    }
  }, [restored, step, teamSize, teamName, college, domain, members, merchChoice, merchQuantity, merchSizeCounts, registrationPaid, registrationComplete]);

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
    if (unsafeFieldSyntax.test(normalized)) return "Code or query syntax isn’t allowed here.";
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

  const proceedToPayment = (event: FormEvent<HTMLFormElement>) => {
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
    if (Object.values(errors).every((error) => !error)) {
      setTeamName(cleanTeamName);
      setCollege(cleanCollege);
      setMembers(cleanMembers);
      setStep(2);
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
                        <input className="register-sr" type="radio" name="domain" value="healthcare" checked={domain === "healthcare"} onChange={() => setDomain("healthcare")} />
                        <span><HeartPulse size={18} aria-hidden="true" /><b>Healthcare</b></span>
                      </label>
                      <label className="register-domain" style={{ "--accent": "#7c5cff" } as CSSProperties}>
                        <input className="register-sr" type="radio" name="domain" value="finance" checked={domain === "finance"} onChange={() => setDomain("finance")} />
                        <span><Landmark size={18} aria-hidden="true" /><b>Finance</b></span>
                      </label>
                    </div>
                  </fieldset>

                  {members.map((member, i) => (
                    <fieldset className="register-member register-field--wide" key={i}>
                      <legend><span>Participant {String(i + 1).padStart(2, "0")}</span>{i === 0 && <small>Team lead</small>}</legend>
                      <div className="register-member-fields">
                        <label className="register-field" htmlFor={`member-${i}-name`}>
                          <span>Full name</span>
                          <input id={`member-${i}-name`} name={`members[${i}][name]`} value={member.name} onChange={(e) => { updateMember(i, "name", e.target.value); clearFieldError(`member-${i}-name`); }} onBlur={() => setFieldErrors((current) => ({ ...current, [`member-${i}-name`]: validateField(member.name, "name") }))} placeholder="Participant name" autoComplete={i === 0 ? "name" : "off"} maxLength={80} aria-invalid={Boolean(fieldErrors[`member-${i}-name`])} aria-describedby={fieldErrors[`member-${i}-name`] ? `member-${i}-name-error` : undefined} required />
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
                <button className="register-submit" type="submit"><span>Proceed to payment</span><ArrowRight size={16} aria-hidden="true" /></button>
                <p className="register-status">Team size: {teamSize} · Payment due in Step 2: ₹{teamSize * 250}</p>
              </form>
            </>
          )}

          {step === 2 && (
            <div className="register-payment">
              <p className="register-note">Payment is ₹250 per participant. Your total updates from the team size selected in Step 1.</p>
              <div className="register-total">
                <span>{teamSize} participants × ₹250</span>
                <strong>₹{teamSize * 250}</strong>
              </div>
              <div className="register-qr-pending" role="status">
                <span className="register-qr-icon"><QrCode size={42} strokeWidth={1.2} /></span>
                <b>Official UPI QR pending</b>
                <small>The payment QR will appear here once supplied by the organisers.</small>
              </div>
              <div className="register-payment-actions">
                <button className="register-secondary" type="button" onClick={() => setStep(1)}><ArrowLeft size={15} /> Back</button>
                <button className="register-submit" type="button" onClick={() => { setRegistrationPaid(true); setStep(3); }}><span>I’ve paid ₹{teamSize * 250} · Continue</span><ArrowRight size={16} /></button>
              </div>
            </div>
          )}

          {step === 3 && (
            registrationComplete && registrationPaid ? (
              <div className="register-complete" role="status" aria-live="polite">
                <span className="register-complete-mark"><Sparkles size={21} /></span>
                <span className="register-step">SHOWDOWNN 2.0 · REGISTRATION COMPLETE</span>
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
                <small className="register-complete-preview">Preview only · payment is self-confirmed; registration details aren’t sent or saved yet.</small>
                <button className="register-secondary" type="button" onClick={() => setRegistrationComplete(false)}><ArrowLeft size={15} /> Review official merch</button>
              </div>
            ) : <div className="register-merch-step">
              <div className="register-merch-heading">
                <span className="register-step">STEP 03 / 03 · OFFICIAL MERCH</span>
                <h3>Get the<br /><em>Showdownn tee.</em></h3>
                <p>The official Showdownn tee. One design, two sides, made for the ones who build.</p>
              </div>

              <div className="register-merch-looks" aria-label="Showdownn T-shirt front and back views">
                <figure className="register-merch-look">
                  <div className="register-merch-art"><img src="/images/merch-front.png" alt="Showdownn T-shirt, front view" loading="lazy" /></div>
                  <figcaption><span>01</span> FRONT VIEW</figcaption>
                </figure>
                <figure className="register-merch-look">
                  <div className="register-merch-art"><img src="/images/merch-back.png" alt="Showdownn T-shirt, back view" loading="lazy" /></div>
                  <figcaption><span>02</span> BACK VIEW</figcaption>
                </figure>
              </div>

              <button className={`register-merch-buy${merchChoice === "buy" ? " is-selected" : ""}`} type="button" aria-pressed={merchChoice === "buy"} onClick={() => setMerchChoice("buy")}>
                <span className="register-merch-buy-icon"><Sparkles size={18} /></span>
                <span className="register-merch-buy-copy"><small>MAKE IT YOURS · ₹350 / T-SHIRT</small><b>Buy the merch. Bring a special vibe to Mukti.</b></span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>

              {merchChoice === "buy" && (
                <div className="register-merch-order">
                  <div className="register-merch-quantity">
                    <div><b>How many T-shirts?</b><small>₹350 per T-shirt</small></div>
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
                  <div className="register-total register-merch-total"><span>{merchQuantity} × ₹350</span><strong>₹{merchQuantity * 350}</strong></div>
                  <div className="register-qr-pending register-merch-qr" role="status">
                    <span className="register-qr-icon"><QrCode size={38} strokeWidth={1.2} /></span>
                    <b>Separate merch payment QR pending</b>
                    <small>The merch QR will be added here when you provide it. It is separate from the registration payment.</small>
                  </div>
                  <button className="register-submit register-merch-confirm" type="button" disabled={merchSizeTotal !== merchQuantity} aria-describedby="merch-size-status" onClick={() => { setMerchChoice("buy"); setRegistrationComplete(true); }}>
                    <span>I’ve paid for the merch · Complete registration</span><ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              )}

              <button className={`register-merch-skip${merchChoice === "skip" ? " is-selected" : ""}`} type="button" aria-pressed={merchChoice === "skip"} onClick={() => { setMerchChoice("skip"); setRegistrationComplete(true); }}>
                Continue without merch <ArrowRight size={15} aria-hidden="true" />
              </button>
              <button className="register-secondary register-merch-back" type="button" onClick={() => setStep(2)}><ArrowLeft size={15} /> Back to payment</button>
            </div>
          )}
        </div>
      </section>

      <footer className="register-footer register-reveal" style={at(12)}>
        <span><i aria-hidden="true" /> GNU/LINUX USERS’ GROUP · NIT DURGAPUR</span>
        <Link href="/showdown">EXPLORE SHOWDOWNN <ArrowUpRight size={12} aria-hidden="true" /></Link>
      </footer>
    </main>
  );
}
