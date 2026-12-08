import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getRegistration, createRegistrationToken, setRegistrationCookie } from "@/lib/registration-session";
import { prisma } from "@/lib/prisma";
import {
  merchPurchaseSchema,
  registrationInputSchema,
  registrationUpdateSchema,
} from "@/lib/registration-validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EVENT_SLUG = "showdownn-2-0";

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

function getPayment(team: NonNullable<Awaited<ReturnType<typeof getRegistration>>>, purpose: "REGISTRATION" | "MERCH") {
  return team.payments.find((payment) => payment.purpose === purpose);
}

function toClientRegistration(team: NonNullable<Awaited<ReturnType<typeof getRegistration>>>) {
  const registrationPayment = getPayment(team, "REGISTRATION");
  const merchPayment = getPayment(team, "MERCH");
  const registrationPaymentSubmitted = registrationPayment?.status === "SUBMITTED" || registrationPayment?.status === "VERIFIED";
  const registrationComplete = team.status === "SUBMITTED_FOR_REVIEW" || team.status === "CONFIRMED";
  const paymentVerificationPending = team.payments.some((payment) => payment.status !== "VERIFIED");
  const sizeCounts = { S: 0, M: 0, L: 0, XL: 0, XXL: 0 };
  for (const item of team.merchOrder?.sizeQuantities ?? []) sizeCounts[item.size] = item.quantity;

  return {
    teamName: team.name,
    collegeName: team.collegeName,
    collegeAisheCode: team.collegeAisheCode,
    collegeCity: team.collegeCity,
    collegeState: team.collegeState,
    domain: team.domain === "FINTECH" ? "fintech" : team.domain === "LOGISTICS" ? "logistics" : "",
    members: team.participants.map(({ name, email, phone }) => ({ name, email, phone })),
    teamSize: team.participants.length,
    step: registrationComplete ? 3 : registrationPaymentSubmitted ? 3 : 2,
    registrationPaymentSubmitted,
    registrationPaymentStatus: registrationPayment?.status ?? "PENDING",
    merchPaymentSubmitted: merchPayment?.status === "SUBMITTED" || merchPayment?.status === "VERIFIED",
    merchUpiReference: merchPayment?.upiReference ?? "",
    merchOrderCode: team.merchOrder?.orderCode ?? (team.merchOrder ? `SDW-${team.merchOrder.id.slice(0, 6).toUpperCase()}` : ""),
    merchTotalPaise: ((team.merchOrder?.totalRupees ?? (team.merchOrder?.quantity ?? 0) * team.event.merchUnitPriceRupees) * 100),
    merchChoice: team.merchChoice.toLowerCase(),
    merchQuantity: team.merchOrder?.quantity ?? 1,
    merchSizeCounts: sizeCounts,
    registrationFeeRupees: team.event.registrationFeeRupees,
    merchUnitPriceRupees: team.event.merchUnitPriceRupees,
    registrationComplete,
    paymentVerificationPending: registrationComplete && paymentVerificationPending,
  };
}

export async function GET(request: NextRequest) {
  try {
    const team = await getRegistration(request);
    return NextResponse.json(
      { registration: team ? toClientRegistration(team) : null },
      { headers: { "Cache-Control": "no-store, private" } },
    );
  } catch (error) {
    console.error("Registration resume lookup failed.", error);
    return jsonError("Registration services are temporarily unavailable. Please try again.", 503);
  }
}

export async function POST(request: NextRequest) {
  const parsed = registrationInputSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return jsonError("Check the team and participant details and try again.", 400);

  const input = parsed.data;
  const currentSession = await getRegistration(request).catch(() => null);
  if (currentSession && ["REGISTRATION_PAYMENT_SUBMITTED", "SUBMITTED_FOR_REVIEW", "CONFIRMED"].includes(currentSession.status)) {
    return jsonError("This registration has already entered payment review and can no longer be edited here.", 409);
  }

  try {
    const event = await prisma.event.findUnique({ where: { slug: EVENT_SLUG } });
    if (!event || !event.registrationOpen) return jsonError("Showdownn registration is currently closed.", 409);

    const session = currentSession
      ? { token: request.cookies.get("mukti_registration_session")?.value ?? "", tokenHash: currentSession.resumeTokenHash! }
      : createRegistrationToken();
    const emailConflict = await prisma.participant.findFirst({
      where: {
        eventId: event.id,
        emailNormalized: { in: input.members.map((member) => member.email) },
        ...(currentSession ? { teamId: { not: currentSession.id } } : {}),
      },
      select: { id: true },
    });
    if (emailConflict) return jsonError("One of these email addresses is already registered for this event.", 409);

    const teamData = {
      name: input.teamName,
      nameNormalized: input.teamName.normalize("NFKC").trim().toLocaleLowerCase("en-IN"),
      collegeName: input.collegeName,
      collegeAisheCode: input.collegeAisheCode || null,
      collegeCity: input.collegeCity || null,
      collegeState: input.collegeState || null,
      domain: input.domain ? input.domain.toUpperCase() as "FINTECH" | "LOGISTICS" : null,
      status: "AWAITING_REGISTRATION_PAYMENT" as const,
      merchChoice: "UNDECIDED" as const,
      resumeTokenHash: session.tokenHash,
      resumeTokenExpiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    };

    let teamId: string;
    if (currentSession) {
      teamId = currentSession.id;
      await prisma.$transaction(async (tx) => {
        await tx.participant.deleteMany({ where: { teamId } });
        await tx.team.update({ where: { id: teamId }, data: { ...teamData, eventId: event.id } });
        await tx.participant.createMany({
          data: input.members.map((member, index) => ({
            teamId,
            eventId: event.id,
            name: member.name,
            email: member.email,
            emailNormalized: member.email.toLowerCase(),
            phone: member.phone,
            isTeamLead: index === 0,
          })),
        });
        await tx.payment.upsert({
          where: { teamId_purpose: { teamId, purpose: "REGISTRATION" } },
          update: { amountRupees: event.registrationFeeRupees * input.members.length, status: "PENDING", upiReference: null, submittedAt: null },
          create: { teamId, purpose: "REGISTRATION", amountRupees: event.registrationFeeRupees * input.members.length },
        });
      });
    } else {
      const created = await prisma.team.create({
        data: {
          eventId: event.id,
          ...teamData,
          participants: {
            create: input.members.map((member, index) => ({
              event: { connect: { id: event.id } },
              name: member.name,
              email: member.email,
              emailNormalized: member.email.toLowerCase(),
              phone: member.phone,
              isTeamLead: index === 0,
            })),
          },
          payments: {
            create: {
              purpose: "REGISTRATION",
              amountRupees: event.registrationFeeRupees * input.members.length,
            },
          },
        },
        select: { id: true },
      });
      teamId = created.id;
    }

    const savedTeam = await prisma.team.findUnique({
      where: { id: teamId },
      include: { event: true, participants: { orderBy: [{ isTeamLead: "desc" }, { createdAt: "asc" }] }, payments: true, merchOrder: { include: { sizeQuantities: true } } },
    });
    if (!savedTeam) return jsonError("We could not load the saved registration. Please try again.", 500);

    const response = NextResponse.json({ registration: toClientRegistration(savedTeam) }, { headers: { "Cache-Control": "no-store, private" } });
    setRegistrationCookie(response, session.token);
    return response;
  } catch (error) {
    if (isUniqueConflict(error)) return jsonError("That team name or participant email is already registered. Review the details and try again.", 409);
    console.error("Registration save failed.", error);
    return jsonError("We could not save your registration. Please try again.", 503);
  }
}

export async function PATCH(request: NextRequest) {
  const parsed = registrationUpdateSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return jsonError("The submitted information is incomplete or invalid.", 400);
  const team = await getRegistration(request).catch(() => null);
  if (!team) return jsonError("Your saved registration could not be found. Please start again.", 401);

  if (team.status === "SUBMITTED_FOR_REVIEW" || team.status === "CONFIRMED") {
    const registrationPayment = getPayment(team, "REGISTRATION");
    const merchPayment = getPayment(team, "MERCH");
    const sameRegistrationReference = parsed.data.action === "registration-payment"
      && registrationPayment?.upiReference === parsed.data.upiReference;
    const sameSkip = parsed.data.action === "merch-skip" && team.merchChoice === "SKIP";
    const sameMerchSubmission = parsed.data.action === "merch-purchase"
      && team.merchChoice === "BUY"
      && merchPayment?.upiReference === parsed.data.upiReference
      && team.merchOrder?.quantity === parsed.data.quantity
      && team.merchOrder.sizeQuantities.every(({ size, quantity }) => parsed.data.action === "merch-purchase" && parsed.data.sizes[size] === quantity)
      && Object.values(parsed.data.sizes).reduce((sum, quantity) => sum + quantity, 0) === team.merchOrder.quantity;

    if (sameRegistrationReference || sameSkip || sameMerchSubmission) {
      return NextResponse.json({ registration: toClientRegistration(team) }, { headers: { "Cache-Control": "no-store, private" } });
    }
    return jsonError("This registration has already been submitted and is locked for organiser review.", 409);
  }

  try {
    if (parsed.data.action === "registration-payment") {
      const payment = getPayment(team, "REGISTRATION");
      if (!payment) return jsonError("The registration payment record could not be found.", 409);
      if (payment.status === "VERIFIED") return jsonError("This registration payment is already verified.", 409);
      if (payment.status === "SUBMITTED" && payment.upiReference !== parsed.data.upiReference) {
        return jsonError("A payment reference is already under review for this registration.", 409);
      }

      await prisma.$transaction([
        prisma.payment.update({
          where: { id: payment.id },
          data: { upiReference: parsed.data.upiReference, status: "SUBMITTED", submittedAt: new Date() },
        }),
        prisma.team.update({ where: { id: team.id }, data: { status: "REGISTRATION_PAYMENT_SUBMITTED" } }),
      ]);
    } else if (parsed.data.action === "merch-skip") {
      const registrationPayment = getPayment(team, "REGISTRATION");
      if (!registrationPayment || !["SUBMITTED", "VERIFIED"].includes(registrationPayment.status)) {
        return jsonError("Submit the registration payment reference before continuing.", 409);
      }
      await prisma.team.update({
        where: { id: team.id },
        data: { merchChoice: "SKIP", status: "SUBMITTED_FOR_REVIEW", submittedAt: new Date() },
      });
    } else if (parsed.data.action === "merch-purchase") {
      const registrationPayment = getPayment(team, "REGISTRATION");
      if (!registrationPayment || !["SUBMITTED", "VERIFIED"].includes(registrationPayment.status)) {
        return jsonError("Submit the registration payment reference before continuing.", 409);
      }
      const input = merchPurchaseSchema.parse(parsed.data);
      const sizeTotal = Object.values(input.sizes).reduce((total, quantity) => total + quantity, 0);
      if (sizeTotal !== input.quantity) return jsonError("The size quantities must equal the T-shirt quantity.", 400);
      const sizeQuantities = Object.entries(input.sizes)
        .filter(([, quantity]) => quantity > 0)
        .map(([size, quantity]) => ({ size: size as "S" | "M" | "L" | "XL" | "XXL", quantity }));
      const unitPriceRupees = team.event.merchUnitPriceRupees;
      const totalRupees = unitPriceRupees * input.quantity;

      await prisma.$transaction(async (tx) => {
        await tx.merchOrder.upsert({
          where: { teamId: team.id },
          update: {
            ...(team.merchOrder?.orderCode ? {} : { orderCode: `SDW-${randomBytes(3).toString("hex").toUpperCase()}` }),
            quantity: input.quantity,
            unitPriceRupees,
            totalRupees,
            status: "PAYMENT_SUBMITTED",
            sizeQuantities: { deleteMany: {}, create: sizeQuantities },
          },
          create: {
            eventId: team.eventId,
            teamId: team.id,
            orderCode: `SDW-${randomBytes(3).toString("hex").toUpperCase()}`,
            quantity: input.quantity,
            unitPriceRupees,
            totalRupees,
            status: "PAYMENT_SUBMITTED",
            sizeQuantities: { create: sizeQuantities },
          },
        });
        await tx.payment.upsert({
          where: { teamId_purpose: { teamId: team.id, purpose: "MERCH" } },
          update: { amountRupees: totalRupees, upiReference: input.upiReference, status: "SUBMITTED", submittedAt: new Date() },
          create: { teamId: team.id, purpose: "MERCH", amountRupees: totalRupees, upiReference: input.upiReference, status: "SUBMITTED", submittedAt: new Date() },
        });
        await tx.team.update({
          where: { id: team.id },
          data: { merchChoice: "BUY", status: "SUBMITTED_FOR_REVIEW", submittedAt: new Date() },
        });
      });
    }

    const savedTeam = await prisma.team.findUnique({
      where: { id: team.id },
      include: { event: true, participants: { orderBy: [{ isTeamLead: "desc" }, { createdAt: "asc" }] }, payments: true, merchOrder: { include: { sizeQuantities: true } } },
    });
    if (!savedTeam) return jsonError("We could not load the saved registration. Please try again.", 500);
    return NextResponse.json({ registration: toClientRegistration(savedTeam) }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) {
    if (isUniqueConflict(error)) return jsonError("This UPI transaction reference has already been submitted.", 409);
    console.error("Registration update failed.", error);
    return jsonError("We could not update the registration. Please try again.", 503);
  }
}
