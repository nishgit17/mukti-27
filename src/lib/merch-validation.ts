import { z } from "zod";

const cleanText = (min: number, max: number) => z.string()
  .trim()
  .min(min)
  .max(max)
  .refine((value) => !/[\u0000-\u001f\u007f]/u.test(value), "Control characters are not allowed.");

const normalizedText = (min: number, max: number) => cleanText(min, max)
  .transform((value) => value.normalize("NFKC").trim());

const upiReferenceSchema = cleanText(6, 80)
  .pipe(z.string().regex(/^[A-Za-z0-9._/-]+$/u, "Enter a valid UPI transaction reference."));

export const merchSizesSchema = z.object({
  S: z.number().int().min(0).max(20),
  M: z.number().int().min(0).max(20),
  L: z.number().int().min(0).max(20),
  XL: z.number().int().min(0).max(20),
  XXL: z.number().int().min(0).max(20),
}).strict();

export const merchOrderInputSchema = z.object({
  buyerName: normalizedText(2, 80).pipe(z.string().regex(/^[\p{L}\p{M}]+(?:[ .’'-][\p{L}\p{M}]+)*$/u)),
  buyerEmail: normalizedText(3, 254).pipe(z.string().email()).transform((value) => value.toLowerCase()),
  buyerPhone: normalizedText(8, 20).pipe(z.string().regex(/^\+?[0-9][0-9 ()-]{6,18}[0-9]$/u)),
  collegeName: z.union([
    z.literal(""),
    normalizedText(2, 120).pipe(z.string().regex(/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,&()/'’-]*$/u)),
  ]).optional().nullable().transform((value) => (value ? value : null)),
  quantity: z.number().int().min(1).max(20),
  sizes: merchSizesSchema,
}).strict().superRefine((value, context) => {
  const total = Object.values(value.sizes).reduce((sum, count) => sum + count, 0);
  if (total !== value.quantity) {
    context.addIssue({
      code: "custom",
      path: ["sizes"],
      message: "The size quantities must equal the T-shirt quantity.",
    });
  }
});

export const merchOrderPatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("submit-payment"),
    upiReference: upiReferenceSchema,
  }).strict(),
]);
