import type { Metadata } from "next";

import { LegalInlineText } from "@/components/layout/legal-inline-text";
import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { requireHostedMode } from "@/lib/hosted-pages";
import { buildLegalContactParts } from "@/lib/legal";
import { findPublicSupportAddress } from "@/lib/public-contact";
import { getRequestLanguage } from "@/lib/request-language";
import { signingMessage } from "@/lib/signing-messages";

export async function generateMetadata(): Promise<Metadata> {
  const language = await getRequestLanguage();

  return {
    description: signingMessage(
      language,
      "Read how SignuDoc collects, uses, shares, retains, and protects information for its public U.S. e-signature service.",
    ),
    title: signingMessage(language, "Privacy Policy | SignuDoc"),
  };
}

export default async function PrivacyPage() {
  await requireHostedMode();

  const privacyAddress = await findPublicSupportAddress();
  const language = await getRequestLanguage();
  const t = signingMessage.bind(null, language);

  return (
    <PublicDocumentShell
      description={t(
        "This Privacy Policy describes the categories of information SignuDoc collects, how we use and share that information, the rights available to users, and how to contact us with privacy requests.",
      )}
      lastUpdated={t("March 25, 2026")}
      title={t("Privacy Policy")}
    >
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("1. Scope and service design")}
        </h2>
        <p>
          {t(
            "SignuDoc is a U.S.-focused electronic-signature service designed for ordinary business agreements and similar commercial workflows. This Privacy Policy applies to account holders, signers, website visitors, and support contacts who interact with SignuDoc.",
          )}
        </p>
        <p>
          {t(
            "SignuDoc is not intended for legally required consumer disclosure workflows that need a separate E-SIGN consumer-consent process. If a sender uses SignuDoc outside that scope, the sender remains responsible for making sure the workflow is legally appropriate.",
          )}
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("2. Information we collect")}
        </h2>
        <p>{t("We may collect the following categories of information:")}</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>{t("Account information")}</strong>
            {t(
              ", such as name, email address, password credentials, email-verification status, session data, and profile updates.",
            )}
          </li>
          <li>
            <strong>{t("Document and workflow data")}</strong>
            {t(
              ", such as uploaded PDFs, document titles, page counts, placed fields, signer routing order, envelope status, and related metadata.",
            )}
          </li>
          <li>
            <strong>{t("Signer and signature data")}</strong>
            {t(
              ", such as signer names and email addresses, typed signature values, drawn signature images, dates, text entries, checkbox selections, and decline reasons.",
            )}
          </li>
          <li>
            <strong>{t("Audit and security data")}</strong>
            {t(
              ", such as IP address, browser or device information, timestamps, token identifiers, record access events, sending events, reminder events, signing events, and system-generated audit trails.",
            )}
          </li>
          <li>
            <strong>{t("Support and communications data")}</strong>
            {t(
              ", such as emails you send to SignuDoc, account-closure requests, privacy requests, and feedback about accessibility or product issues.",
            )}
          </li>
          <li>
            <strong>{t("Cookies and local state")}</strong>
            {t(
              ", such as authentication cookies, session information, and limited browser-side data needed to operate the application securely.",
            )}
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("3. Where the information comes from")}
        </h2>
        <p>{t("We collect information directly from you when you:")}</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>{t("create or use an account;")}</li>
          <li>{t("upload or send a document;")}</li>
          <li>{t("complete, decline, or download a signing package;")}</li>
          <li>
            {t("communicate with us by email or through support channels; or")}
          </li>
          <li>{t("browse or interact with the website.")}</li>
        </ul>
        <p>
          {t(
            "We also generate information automatically when SignuDoc records audit events, sends transactional emails, secures sessions, enforces rate limits, or stores completed records.",
          )}
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("4. How we use information")}
        </h2>
        <p>{t("We may use information to:")}</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>{t("create and manage accounts;")}</li>
          <li>
            {t("deliver signing workflows and completed document packages;")}
          </li>
          <li>
            {t("verify email addresses and send transactional messages;")}
          </li>
          <li>
            {t("maintain envelope history, audit trails, and security logs;")}
          </li>
          <li>{t("prevent fraud, abuse, and unauthorized access;")}</li>
          <li>
            {t("respond to support, privacy, and accessibility requests;")}
          </li>
          <li>
            {t(
              "comply with legal obligations, enforce agreements, and resolve disputes; and",
            )}
          </li>
          <li>
            {t(
              "improve the reliability, security, and usability of the service.",
            )}
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("5. How we share information")}
        </h2>
        <p>
          {t(
            "We may share information with service providers that help us operate SignuDoc, such as providers for authentication, cloud storage, email delivery, hosting, infrastructure, logging, security, and customer support.",
          )}
        </p>
        <p>
          {t(
            "We may also disclose information when reasonably necessary to comply with law, respond to legal process, protect the rights or safety of SignuDoc, users, or the public, or in connection with a merger, acquisition, financing, or asset sale.",
          )}
        </p>
        <p>
          {t(
            "SignuDoc is not built as an advertising-supported service. If that changes, we will update this Privacy Policy before using personal information in a materially different way.",
          )}
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("6. Retention")}
        </h2>
        <p>
          {t(
            "Unsent draft envelopes and their uploaded source documents may be deleted after a period of inactivity, such as 30 days without sender activity.",
          )}
        </p>
        <p>
          {t(
            "Completed, declined, and voided envelopes remain available while your account is active so you can access signed documents and audit history. We also keep related audit and security records for as long as reasonably necessary to operate the service, prevent abuse, comply with legal obligations, resolve disputes, and enforce agreements.",
          )}
        </p>
        <p>
          {t(
            "If you close your account, we may provide a limited export window and then delete stored document files and related envelope records, except limited information we need for security, fraud prevention, legal compliance, or dispute resolution.",
          )}
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("7. Security")}
        </h2>
        <p>
          {t(
            "SignuDoc uses administrative, technical, and physical safeguards that are designed to protect personal information, including authenticated access controls, audit logging, rate limiting, security headers, and cloud-storage controls. No system is perfectly secure, and we cannot guarantee absolute security.",
          )}
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("8. Your privacy rights")}
        </h2>
        <p>
          {t(
            "Depending on where you live and the nature of your relationship with SignuDoc, you may have rights to:",
          )}
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            {t("know or access the personal information we hold about you;")}
          </li>
          <li>{t("request correction of inaccurate information;")}</li>
          <li>
            {t(
              "request deletion of information, subject to legal exceptions;",
            )}
          </li>
          <li>
            {t(
              "receive a copy of certain information we can provide manually;",
            )}
          </li>
          <li>
            {t(
              "withdraw consent where a processing activity depends on consent; and",
            )}
          </li>
          <li>
            {t(
              "be free from discrimination for exercising applicable privacy rights.",
            )}
          </li>
        </ul>
        <p>
          {t(
            "California residents may also have rights to request the categories and specific pieces of personal information we collected about them, request correction of inaccurate personal information, and request deletion, subject to applicable exemptions.",
          )}
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("9. How to exercise your rights")}
        </h2>
        <p>
          <LegalInlineText
            parts={buildLegalContactParts("privacy_rights", privacyAddress)}
          />
        </p>
        <p>
          {t(
            "We may ask you to verify your identity before we act on a request. For example, we may ask you to confirm control of the relevant email address, identify recent account activity, or provide envelope details sufficient to locate the records you want us to review.",
          )}
        </p>
        <p>
          {t(
            "Where California law applies, we aim to respond within 45 calendar days of a verifiable request and may extend once by another 45 days where permitted by law. Where GDPR or similar laws apply, we aim to respond within one month, subject to lawful extensions for complex or numerous requests.",
          )}
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("10. Cookies and local storage")}
        </h2>
        <p>
          {t(
            "SignuDoc uses cookies and similar technologies primarily for authentication, session continuity, security, and basic application state. We may also store limited local settings needed to make the app usable, such as interface preferences and page state for active workflows. For sender workflows, draft PDF previews may be cached locally in the browser (IndexedDB) for up to 24 hours to improve document preparation performance.",
          )}
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("11. Children and international use")}
        </h2>
        <p>
          {t(
            "SignuDoc is not directed to children under 13, and we do not knowingly collect personal information from children through the service. If you believe a child provided personal information to us, contact us so we can review and address the issue.",
          )}
        </p>
        <p>
          {t(
            "SignuDoc is operated for U.S.-focused business use. If you access the service from outside the United States, you understand that information may be processed and stored in the United States or other locations where our service providers operate.",
          )}
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("12. Changes and contact")}
        </h2>
        <p>
          {t(
            "We may update this Privacy Policy from time to time by posting a revised version on this page. Material changes will apply when posted unless a later date is stated.",
          )}
        </p>
        <p>
          <LegalInlineText
            parts={buildLegalContactParts("privacy_contact", privacyAddress)}
          />
        </p>
      </section>
    </PublicDocumentShell>
  );
}
