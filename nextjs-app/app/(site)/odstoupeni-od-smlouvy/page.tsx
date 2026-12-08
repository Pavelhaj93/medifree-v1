import type { Metadata } from "next";
import Link from "next/link";
import { sanityFetch } from "@/sanity/lib/live";
import { companyQuery } from "@/sanity/queries/shop";
import WithdrawalForm from "@/app/components/sections/withdrawal/WithdrawalForm";

export const metadata: Metadata = {
  title: "Odstoupit od smlouvy",
  description: "Odstoupení od kupní smlouvy uzavřené v e-shopu Medifree online, bez tisku a podpisu.",
};

export default async function WithdrawalPage() {
  const { data: company } = await sanityFetch({ query: companyQuery, stega: false });
  const contactEmail = company?.email || "info@medifree.cz";

  return (
    <div className="bg-gray-50">
      <div className="container mx-auto max-w-3xl px-4 md:px-10 py-10 md:py-16">
        <h1 className="text-3xl md:text-4xl mb-4">Odstoupit od smlouvy</h1>
        <div className="space-y-3 text-gray-700 mb-8">
          <p>
            Od smlouvy uzavřené v našem e-shopu můžete odstoupit do 14 dnů od převzetí zboží, u služeb a
            dárkových poukazů do 14 dnů od uzavření smlouvy. Stačí vyplnit formulář a odstoupení potvrdit. Hned potom
            vám pošleme e-mail s jeho obsahem a časem přijetí.
          </p>
          <p>
            Peníze vrátíme do 14 dnů stejným způsobem, jakým jste platili. Výjimky (například u digitálního
            obsahu) a podrobnosti najdete v{" "}
            <Link href="/ochrana-osobnich-udaju" className="text-primary underline">
              obchodních podmínkách
            </Link>
            .
          </p>
        </div>
        <WithdrawalForm contactEmail={contactEmail} />
      </div>
    </div>
  );
}
