import type { Metadata } from "next";

import { LegalInlineText } from "@/components/layout/legal-inline-text";
import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { SigningLanguageProvider } from "@/components/signing/signing-language-provider";
import { getSignerLanguage } from "@/lib/signer-language";
import { signingMessage } from "@/lib/signing-messages";
import { requireHostedMode } from "@/lib/hosted-pages";
import { buildLegalContactParts } from "@/lib/legal";
import { findPublicSupportAddress } from "@/lib/public-contact";

export function generateMetadata(): Metadata {
  const t = signingMessage.bind(null, getSignerLanguage());
  return {
    description: t("Read SignuDoc's accessibility statement, current accessibility features, known limitations, and how to request assistance."),
    title: t("Accessibility Statement | SignuDoc"),
  };
}

export default async function AccessibilityPage() {
  await requireHostedMode();

  const language = getSignerLanguage();
  const t = signingMessage.bind(null, language);
  const supportAddress = await findPublicSupportAddress();

  return (
    <SigningLanguageProvider language={language}>
      <PublicDocumentShell
        description={t("SignuDoc is committed to improving accessibility for people with disabilities. This statement describes what is currently supported, the known limitations in our launch-stage product, and how to request assistance or accommodation.")}
        language={language}
        lastUpdated={t("March 25, 2026")}
        title={t("Accessibility Statement")}
      >
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
            {t("Commitment")}
          </h2>
          <p>
            {t("We want SignuDoc to be usable by as many people as possible, including people who rely on keyboard navigation, screen readers, zoom, or other assistive technologies. We use accessibility best practices and treat accessibility feedback as a product priority.")}
          </p>
          <p>
            {t("SignuDoc is still a launch-stage product, and some parts of the experience are more accessible than others. This statement is intended to be candid about the current state of the product and the help that is available right now.")}
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
            {t("What currently works best")}
          </h2>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              {t("Account creation, log in, dashboard, settings, and most non-canvas forms use semantic controls and are intended to be keyboard navigable.")}
            </li>
            <li>
              {t("The signing experience uses keyboard-focusable HTML inputs and buttons layered over the PDF preview, and includes a sidebar summary of assigned fields.")}
            </li>
            <li>
              {t("Status messages, buttons, and form labels are designed to expose meaningful text to assistive technology.")}
            </li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
            {t("Known limitations")}
          </h2>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              {t("The PDF preview is rendered on a canvas and is therefore not a fully semantic representation of the source document for screen readers.")}
            </li>
            <li>
              {t("Sender-side document preparation currently relies heavily on drag-and-drop and pointer-based field placement, which is not yet a fully accessible workflow for blind users or some keyboard-only users.")}
            </li>
            <li>
              {t("Some uploaded PDFs may contain scanned images, complex layouts, or third-party accessibility issues that SignuDoc cannot fully correct at display time.")}
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
            {t("Alternative assistance")}
          </h2>
          <p>
            <LegalInlineText
              language={language}
              parts={buildLegalContactParts(
                "accessibility_assistance",
                supportAddress,
              )}
            />{" "}
            {t("Tell us what part of the workflow you are trying to complete, what assistive technology you use if you are comfortable sharing it, and what kind of accommodation would help.")}
          </p>
          <p>
            {t("Depending on the situation, we may be able to provide manual assistance, an alternative communication path, or another supported way to complete the workflow.")}
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
            {t("Standards and ongoing work")}
          </h2>
          <p>
            {t("We use WCAG 2.2 Level AA as a practical reference point when planning improvements, but we do not claim that every part of SignuDoc fully conforms today.")}
          </p>
          <p>
            {t("Our near-term focus includes improving the accessibility of the canvas-based PDF experience, strengthening modal focus behavior, reducing pointer-only interactions, and continuing to expand keyboard-friendly alternatives.")}
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
            {t("Feedback")}
          </h2>
          <p>
            <LegalInlineText
              language={language}
              parts={buildLegalContactParts(
                "accessibility_feedback",
                supportAddress,
              )}
            />
          </p>
        </section>
      </PublicDocumentShell>
    </SigningLanguageProvider>
  );
}
