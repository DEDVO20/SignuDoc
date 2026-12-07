import type { Metadata } from "next";
import { connection } from "next/server";

import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { SigningLanguageProvider } from "@/components/signing/signing-language-provider";
import { buildBranding } from "@/lib/branding";
import {
  EU_LIMITS,
  PERMITTED_USE_VERSION,
  US_EXCLUDED_DOCUMENTS,
  WHAT_IT_IS,
  WHAT_IT_IS_NOT,
} from "@/lib/permitted-uses";
import { getBranding, resolveSettings } from "@/lib/settings";
import { getSignerLanguage } from "@/lib/signer-language";
import { signingErrorMessage, signingMessage } from "@/lib/signing-messages";

export function generateMetadata(): Metadata {
  const t = signingMessage.bind(null, getSignerLanguage());
  return {
    description: t("Which documents can be signed here, and what kind of electronic signature this is."),
    title: t("Electronic signatures: what this is for"),
  };
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-6">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

async function loadProductName(): Promise<string> {
  try {
    return (await getBranding()).productName;
  } catch {
    return buildBranding(resolveSettings(null)).productName;
  }
}

// On every install, hosted or not: senders confirm this list before each
// send, and signers can read it.
export default async function ElectronicSignaturesPage() {
  await connection();

  const language = getSignerLanguage();
  const t = signingMessage.bind(null, language);
  const translate = signingErrorMessage.bind(null, language);
  const productName = await loadProductName();

  return (
    <SigningLanguageProvider language={language}>
      <PublicDocumentShell
        description={t(
          "{product} uses SignuDoc to collect electronic signatures. This page says which documents that is meant for, and which it is not.",
          { product: productName },
        )}
        language={language}
        lastUpdated={PERMITTED_USE_VERSION}
        title={t("What this is for")}
      >
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
            {translate(WHAT_IT_IS.heading)}
          </h2>
          <List items={WHAT_IT_IS.items.map(translate)} />
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
            {translate(WHAT_IT_IS_NOT.heading)}
          </h2>
          <List items={WHAT_IT_IS_NOT.items.map(translate)} />
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
            {t("Do not send these documents (United States)")}
          </h2>
          <p>
            {t("The federal ESIGN Act (15 U.S.C. 7003) and the Uniform Electronic Transactions Act adopted by the states leave these out, so an electronic signature may not make them valid:")}
          </p>
          <List items={US_EXCLUDED_DOCUMENTS.map(translate)} />
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
            {t("Take care with these (European Union)")}
          </h2>
          <p>
            {t("eIDAS lets member states decide which documents need a stronger form. Commonly these do:")}
          </p>
          <List items={EU_LIMITS.map(translate)} />
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
            {t("Who decides")}
          </h2>
          <p>
            {t(
              "{product} runs this site and decides what it may be used for. Before each send, the sender confirms the document is not one of the kinds listed here. This page is general information, not legal advice.",
              { product: productName },
            )}
          </p>
        </section>
      </PublicDocumentShell>
    </SigningLanguageProvider>
  );
}
