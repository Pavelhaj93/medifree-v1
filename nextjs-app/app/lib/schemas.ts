import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().min(1, "Jméno je povinné"),
  email: z.string().email("Neplatný email"),
  message: z.string().min(1, "Zpráva je povinná"),
  terms: z.boolean().refine((v) => v === true, {
    message: "Musíte souhlasit se zpracováním osobních údajů",
  }),
});

export type ContactFormValues = z.infer<typeof contactSchema>;

// Online withdrawal from a contract (§ 1830a OZ). The same schema validates the form and the API.
export const WITHDRAWAL_SCOPES = {
  whole: "Celá objednávka",
  partial: "Jen některé položky",
} as const;

export const withdrawalSchema = z
  .object({
    name: z.string().trim().min(1, "Jméno je povinné").max(200),
    email: z.string().trim().email("Neplatný email").max(200),
    order: z
      .string()
      .trim()
      .min(1, "Uveďte číslo objednávky nebo datum nákupu")
      .max(100),
    scope: z.enum(["whole", "partial"]),
    items: z.string().trim().max(2000).optional(),
    reason: z.string().trim().max(2000).optional(),
    /** Honeypot: hidden from people, bots fill it in. */
    website: z.string().optional(),
  })
  .refine((v) => v.scope === "whole" || !!v.items, {
    path: ["items"],
    message: "Napište, kterých položek se odstoupení týká",
  });

export type WithdrawalFormValues = z.infer<typeof withdrawalSchema>;
