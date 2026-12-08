import { NextResponse } from "next/server";
import { studioUrl } from "@/sanity/lib/api";
import { getWriteClient } from "@/sanity/lib/writeClient";
import { sendMail, shopAdminEmail } from "@/app/lib/email";
import { withdrawalSchema } from "@/app/lib/schemas";
import {
  withdrawalAdminEmail,
  withdrawalCustomerEmail,
  type WithdrawalEmailData,
} from "@/app/lib/shop/emails";

// Online withdrawal from a contract (§ 1830a OZ). Every valid submission is accepted, whether or
// not the order is found: the law does not let us refuse it, and the response must not reveal
// which orders exist. The customer's e-mail confirmation is the legal requirement, so a Sanity
// failure only gets logged; a failed customer e-mail fails the request.

const ORDER_BY_NUMBER = `*[_type == "order" && orderNumber == $orderNumber && lower(customer.email) == $email][0]._id`;

async function findOrderId(order: string, email: string) {
  const orderNumber = order.replace(/^#/, "").trim().toUpperCase();
  if (!/^[A-Z0-9]{4,20}$/.test(orderNumber)) return null;
  return getWriteClient().fetch<string | null>(ORDER_BY_NUMBER, {
    orderNumber,
    email: email.toLowerCase(),
  });
}

export async function POST(req: Request) {
  const parsed = withdrawalSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const form = parsed.data;
  const receivedAt = new Date().toISOString();

  // Bots fill in the hidden field; pretend success so they don't retry.
  if (form.website) {
    return NextResponse.json({ receivedAt });
  }

  const items = form.scope === "partial" ? form.items || null : null;
  const reason = form.reason || null;

  let documentId: string | null = null;
  try {
    const orderId = await findOrderId(form.order, form.email);
    const doc = await getWriteClient().create({
      _type: "withdrawal",
      receivedAt,
      status: "new",
      customer: { name: form.name, email: form.email },
      orderNumber: form.order,
      ...(orderId ? { order: { _type: "reference", _ref: orderId, _weak: true } } : {}),
      scope: form.scope,
      items,
      reason,
    });
    documentId = doc._id;
  } catch (error) {
    console.error("Withdrawal: saving to Sanity failed", error);
  }

  const data: WithdrawalEmailData = {
    name: form.name,
    email: form.email,
    order: form.order,
    scope: form.scope,
    items,
    reason,
    receivedAt,
    siteUrl: process.env.NEXT_PUBLIC_BASE_URL || "https://www.medifree.cz",
    // Same guard as order e-mails: no localhost links in production mail.
    studioUrl:
      !documentId || (process.env.NODE_ENV === "production" && studioUrl.includes("localhost"))
        ? null
        : `${studioUrl.replace(/\/$/, "")}/intent/edit/id=${documentId};type=withdrawal/`,
  };

  try {
    const customerMail = withdrawalCustomerEmail(data);
    await sendMail({
      to: form.email,
      replyTo: shopAdminEmail(),
      subject: customerMail.subject,
      html: customerMail.html,
    });
  } catch (error) {
    console.error("Withdrawal: customer e-mail failed", error);
    return NextResponse.json({ error: "email" }, { status: 500 });
  }

  try {
    const adminMail = withdrawalAdminEmail(data);
    await sendMail({
      to: shopAdminEmail(),
      replyTo: form.email,
      subject: adminMail.subject,
      html: adminMail.html,
    });
  } catch (error) {
    // The customer already has the confirmation; Medifree still sees the document in Studio.
    console.error("Withdrawal: admin e-mail failed", error);
  }

  return NextResponse.json({ receivedAt });
}
