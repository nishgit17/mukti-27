import { z } from "zod";

const cleanText = (min: number, max: number) => z.string()
  .trim()
  .min(min)
  .max(max)
  .refine((value) => !/[\u0000-\u001f\u007f]/u.test(value), "Control characters are not allowed.");

const normalizedText = (min: number, max: number) => cleanText(min, max)
  .transform((value) => value.normalize("NFKC").trim());

const memberSchema = z.object({
  name: normalizedText(2, 80).pipe(z.string().regex(/^[\p{L}\p{M}]+(?:[ .’'-][\p{L}\p{M}]+)*$/u)),
  email: normalizedText(3, 254).pipe(z.string().email()).transform((value) => value.toLowerCase()),
  phone: normalizedText(8, 20).pipe(z.string().regex(/^\+?[0-9][0-9 ()-]{6,18}[0-9]$/u)),
}).strict();

export const registrationInputSchema = z.object({
  teamName: normalizedText(2, 60).pipe(z.string().regex(/^[\p{L}\p{M}\p{N}](?:[\p{L}\p{M}\p{N} ._'’-]*[\p{L}\p{M}\p{N}])?$/u)),
  collegeName: normalizedText(2, 120).pipe(z.string().regex(/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,&()/'’-]*$/u)),
  collegeAisheCode: z.string().trim().max(24).optional().nullable(),
  collegeCity: z.string().trim().max(80).optional().nullable(),
  collegeState: z.string().trim().max(80).optional().nullable(),
  domain: z.enum(["healthcare", "finance"]).optional().nullable(),
  members: z.array(memberSchema).min(2).max(4),
}).strict().superRefine((value, context) => {
  const emails = value.members.map(({ email }) => email);
  if (new Set(emails).size !== emails.length) {
    context.addIssue({ code: "custom", path: ["members"], message: "Each participant must use a different email address." });
  }
});

const upiReferenceSchema = cleanText(6, 80).pipe(z.string().regex(/^[A-Za-z0-9._/-]+$/u, "Enter a valid UPI transaction reference."));

export const registrationPaymentSchema = z.object({
  action: z.literal("registration-payment"),
  upiReference: upiReferenceSchema,
}).strict();

export const merchSkipSchema = z.object({ action: z.literal("merch-skip") }).strict();

export const merchPurchaseSchema = z.object({
  action: z.literal("merch-purchase"),
  quantity: z.number().int().min(1).max(20),
  sizes: z.object({
    S: z.number().int().min(0).max(20),
    M: z.number().int().min(0).max(20),
    L: z.number().int().min(0).max(20),
    XL: z.number().int().min(0).max(20),
    XXL: z.number().int().min(0).max(20),
  }).strict(),
  upiReference: upiReferenceSchema,
}).strict();

export const registrationUpdateSchema = z.discriminatedUnion("action", [
  registrationPaymentSchema,
  merchSkipSchema,
  merchPurchaseSchema,
]);
