import type { Metadata } from "next";

import { ContactForm } from "@/components/contact/contact-form";
import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { SigningLanguageProvider } from "@/components/signing/signing-language-provider";
import { requireHostedMode } from "@/lib/hosted-pages";
import { getRequestLanguage } from "@/lib/request-language";
import { signingMessage } from "@/lib/signing-messages";

export async function generateMetadata(): Promise<Metadata> {
  const language = await getRequestLanguage();

  return {
    description: signingMessage(
      language,
      "Get in touch with SignuDoc for support, privacy questions, accessibility requests, or legal inquiries.",
    ),
    title: signingMessage(language, "Contact | SignuDoc"),
  };
}

export default async function ContactPage() {
  await requireHostedMode();
  const language = await getRequestLanguage();
  const t = signingMessage.bind(null, language);

  return (
    <SigningLanguageProvider language={language}>
      <PublicDocumentShell
        description={t(
          "Use the form below for product support, privacy requests, accessibility accommodations, legal notices, or questions about a document sent through SignuDoc.",
        )}
        lastUpdated={t("March 23, 2026")}
        title={t("Contact")}
      >
        <div className="mx-auto w-full max-w-[52rem]">
          <ContactForm />
        </div>
      </PublicDocumentShell>
    </SigningLanguageProvider>
  );
}
