"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { Input } from "@/app/components/ui/Input";
import { Textarea } from "@/app/components/ui/Textarea";
import { Button } from "@/app/components/ui/Button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/app/components/ui/Form";
import { WITHDRAWAL_SCOPES, withdrawalSchema, type WithdrawalFormValues } from "@/app/lib/schemas";

type Step = "form" | "confirm" | "done";

const inputClass = "h-11 rounded-lg border-gray-200 focus:border-primary focus:ring-primary";

function formatReceivedAt(iso: string) {
  return new Intl.DateTimeFormat("cs-CZ", {
    timeZone: "Europe/Prague",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default function WithdrawalForm({ contactEmail }: { contactEmail: string }) {
  const [step, setStep] = useState<Step>("form");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  const [receivedAt, setReceivedAt] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const form = useForm<WithdrawalFormValues>({
    resolver: zodResolver(withdrawalSchema),
    defaultValues: { name: "", email: "", order: "", scope: "whole", items: "", reason: "", website: "" },
  });
  const scope = form.watch("scope");

  // Each step replaces the content: move focus to its heading so screen readers follow.
  useEffect(() => {
    if (step !== "form") headingRef.current?.focus();
  }, [step]);

  const confirm = async () => {
    setSending(true);
    setError(false);
    try {
      const res = await fetch("/api/withdrawal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form.getValues()),
      });
      if (!res.ok) throw new Error(String(res.status));
      const body = (await res.json()) as { receivedAt: string };
      setReceivedAt(body.receivedAt);
      setStep("done");
    } catch {
      setError(true);
    } finally {
      setSending(false);
    }
  };

  if (step === "done") {
    return (
      <div className="rounded-2xl bg-white p-6 md:p-8 shadow-xl" role="status">
        <CheckCircle2 className="h-10 w-10 text-primary mb-4" aria-hidden />
        <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-medium mb-3 outline-none scroll-mt-32">
          Odstoupení od smlouvy jsme přijali
        </h2>
        <p className="text-gray-700">
          Přijato {receivedAt ? formatReceivedAt(receivedAt) : ""}. Potvrzení s obsahem odstoupení jsme
          poslali na <strong>{form.getValues("email")}</strong>. Pokud vám nepřišlo, podívejte se do spamu
          nebo nám napište na{" "}
          <a href={`mailto:${contactEmail}`} className="text-primary underline">
            {contactEmail}
          </a>
          .
        </p>
      </div>
    );
  }

  if (step === "confirm") {
    const v = form.getValues();
    const rows: [string, string][] = [
      ["Jméno a příjmení", v.name],
      ["E-mail", v.email],
      ["Objednávka", v.order],
      ["Rozsah", WITHDRAWAL_SCOPES[v.scope]],
      ...(v.scope === "partial" && v.items ? [["Položky", v.items] as [string, string]] : []),
      ...(v.reason ? [["Důvod", v.reason] as [string, string]] : []),
    ];
    return (
      <div className="rounded-2xl bg-white p-6 md:p-8 shadow-xl">
        <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-medium mb-2 outline-none scroll-mt-32">
          Zkontrolujte a potvrďte odstoupení
        </h2>
        <p className="text-gray-600 mb-6">
          Odstoupení odešleme až po potvrzení. Potom vám přijde e-mail s jeho obsahem a časem přijetí.
        </p>
        <dl className="divide-y divide-gray-100 mb-6">
          {rows.map(([label, value]) => (
            <div key={label} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr]">
              <dt className="text-sm text-gray-600">{label}</dt>
              <dd className="whitespace-pre-line break-words">{value}</dd>
            </div>
          ))}
        </dl>
        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
            Odstoupení se nepodařilo odeslat. Zkuste to prosím znovu, nebo nám ho pošlete e-mailem na{" "}
            <a href={`mailto:${contactEmail}`} className="underline">
              {contactEmail}
            </a>
            .
          </p>
        )}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" size="lg" className="h-11" onClick={() => setStep("form")} disabled={sending}>
            Upravit
          </Button>
          <Button type="button" size="lg" className="h-11" onClick={confirm} disabled={sending}>
            {sending ? "Odesílám…" : "Potvrdit odstoupení od smlouvy"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-6 md:p-8 shadow-xl">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(() => setStep("confirm"))} className="space-y-5" noValidate>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Jméno a příjmení *</FormLabel>
                <FormControl>
                  <Input autoComplete="name" className={inputClass} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>E-mail *</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" className={inputClass} {...field} />
                </FormControl>
                <p className="text-sm text-gray-600">Ideálně ten, na který přišlo potvrzení objednávky.</p>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="order"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Číslo objednávky nebo datum nákupu *</FormLabel>
                <FormControl>
                  <Input placeholder="např. 7KQ2M9XA nebo 3. 12. 2026" className={inputClass} {...field} />
                </FormControl>
                <p className="text-sm text-gray-600">Číslo objednávky najdete v potvrzovacím e-mailu.</p>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="scope"
            render={({ field }) => (
              <FormItem>
                <fieldset>
                  <legend className="text-sm font-medium mb-2">Od čeho odstupujete *</legend>
                  <div className="flex flex-col gap-1 sm:flex-row sm:gap-6">
                    {(Object.keys(WITHDRAWAL_SCOPES) as (keyof typeof WITHDRAWAL_SCOPES)[]).map((value) => (
                      <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name={field.name}
                          value={value}
                          checked={field.value === value}
                          onChange={() => field.onChange(value)}
                          className="h-4 w-4 accent-primary"
                        />
                        {WITHDRAWAL_SCOPES[value]}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </FormItem>
            )}
          />
          {scope === "partial" && (
            <FormField
              control={form.control}
              name="items"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Kterých položek se odstoupení týká *</FormLabel>
                  <FormControl>
                    <Textarea className="rounded-lg border-gray-200 min-h-24" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          <FormField
            control={form.control}
            name="reason"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Důvod (nepovinné)</FormLabel>
                <FormControl>
                  <Textarea className="rounded-lg border-gray-200 min-h-24" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {/* Honeypot for bots: hidden from people and from screen readers. */}
          <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>
              Web
              <input type="text" tabIndex={-1} autoComplete="off" {...form.register("website")} />
            </label>
          </div>
          <Button type="submit" size="lg" className="h-11 w-full sm:w-auto">
            Pokračovat ke kontrole
          </Button>
        </form>
      </Form>
    </div>
  );
}
