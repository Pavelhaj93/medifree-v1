import { describe, expect, it } from "vitest";
import { withdrawalSchema } from "@/app/lib/schemas";
import {
  customerOrderEmail,
  formatCzechDateTime,
  withdrawalAdminEmail,
  withdrawalCustomerEmail,
  withdrawalUrl,
  type OrderEmailData,
  type WithdrawalEmailData,
} from "./emails";

const valid = { name: "Jana Nováková", email: "jana@example.cz", order: "7KQ2M9XA", scope: "whole" as const };

describe("withdrawalSchema", () => {
  it("accepts a whole-order withdrawal without items or reason", () => {
    expect(withdrawalSchema.safeParse(valid).success).toBe(true);
  });

  it("requires name, a valid e-mail and the order", () => {
    const result = withdrawalSchema.safeParse({ ...valid, name: " ", email: "jana@", order: "" });
    expect(result.success).toBe(false);
    const fields = result.error!.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["name", "email", "order"]));
  });

  it("requires the items when withdrawing from part of the order", () => {
    const result = withdrawalSchema.safeParse({ ...valid, scope: "partial", items: "" });
    expect(result.success).toBe(false);
    expect(result.error!.issues[0].path).toEqual(["items"]);
    expect(withdrawalSchema.safeParse({ ...valid, scope: "partial", items: "Senzor" }).success).toBe(true);
  });
});

describe("formatCzechDateTime", () => {
  it("uses Prague time regardless of the server time zone", () => {
    // 13:05 UTC in winter = 14:05 in Prague
    expect(formatCzechDateTime("2026-12-08T13:05:00.000Z")).toBe("8. prosince 2026 v 14:05");
  });
});

const data: WithdrawalEmailData = {
  name: "<b>Jana</b>",
  email: "jana@example.cz",
  order: "7KQ2M9XA",
  scope: "partial",
  items: "Senzor\n<script>alert(1)</script>",
  reason: null,
  receivedAt: "2026-12-08T13:05:00.000Z",
  siteUrl: "https://www.medifree.cz/",
  studioUrl: "https://medifree.sanity.studio/intent/edit/id=abc;type=withdrawal/",
};

describe("withdrawal e-mails", () => {
  it("confirm receipt with the content and the date and time", () => {
    const mail = withdrawalCustomerEmail(data);
    expect(mail.subject).toContain("7KQ2M9XA");
    expect(mail.html).toContain("8. prosince 2026 v 14:05");
    expect(mail.html).toContain("Jen některé položky");
    expect(mail.html).toContain("Senzor<br>");
    expect(mail.html).not.toContain("Otevřít v Sanity");
  });

  it("escape everything the customer typed", () => {
    for (const mail of [withdrawalCustomerEmail(data), withdrawalAdminEmail(data)]) {
      expect(mail.html).not.toContain("<script>");
      expect(mail.html).not.toContain("<b>Jana</b>");
      expect(mail.html).toContain("&lt;b&gt;Jana&lt;/b&gt;");
    }
  });

  it("link Medifree to the document in Studio", () => {
    expect(withdrawalAdminEmail(data).html).toContain("Otevřít v Sanity");
    expect(withdrawalAdminEmail({ ...data, studioUrl: null }).html).not.toContain("Otevřít v Sanity");
  });

  it("are linked from the order confirmation", () => {
    expect(withdrawalUrl("https://www.medifree.cz/")).toBe("https://www.medifree.cz/odstoupeni-od-smlouvy");
    const order: OrderEmailData = {
      orderNumber: "7KQ2M9XA",
      customer: { email: "jana@example.cz" },
      lines: [{ title: "E-book", kind: "digital", quantity: 1, unitPrice: 290 }],
      total: 290,
      downloads: [],
      vouchers: [],
      legalDocuments: [],
      siteUrl: "https://www.medifree.cz",
    };
    expect(customerOrderEmail(order).html).toContain("https://www.medifree.cz/odstoupeni-od-smlouvy");
  });
});
