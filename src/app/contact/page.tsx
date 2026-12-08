import type { Metadata } from "next";

import { ContactForm } from "@/components/contact/contact-form";
import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { requireHostedMode } from "@/lib/hosted-pages";
import { getSignerLanguage } from "@/lib/signer-language";
import { signingMessage } from "@/lib/signing-messages";

export const metadata: Metadata = {
  description:
    "Get in touch with SignuDoc for support, privacy questions, accessibility requests, or legal inquiries.",
  title: "Contact | SignuDoc",
};

export default async function ContactPage() {
  await requireHostedMode();
  const language = getSignerLanguage();
  const t = signingMessage.bind(null, language);

  return (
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
  );
}
