import type { Branding } from "../branding.ts";
import { getSignerLanguage, type SignerLanguage } from "../signer-language.ts";
import { signingMessage } from "../signing-messages.ts";
import { escapeHtml } from "../utils/html.ts";
import { withUserEmailLegalFooter } from "./email-legal-footer.ts";

export function buildVoidNotificationEmail(input: {
  branding: Branding;
  envelopeTitle: string;
  language?: SignerLanguage;
  senderName: string;
  signerEmail: string;
  signerName: string;
  signerSigned?: boolean;
}) {
  const language = input.language ?? getSignerLanguage();
  const t = signingMessage.bind(null, language);
  const values = {
    title: input.envelopeTitle,
    sender: input.senderName,
    product: input.branding.productName,
  };
  const greeting = t("Hi {name},", { name: input.signerName });
  const outcome = input.signerSigned
    ? t("The signing process has been canceled, so the document you signed will not be completed. No further action is needed.")
    : t("The signing process has been canceled. No further action is needed.");
  const introduction = t("{sender} voided “{title}” in {product}.", values);
  const textIntroduction = language === "en"
    ? `${values.sender} voided "${values.title}" in ${values.product}.`
    : introduction;
  const body = withUserEmailLegalFooter(
    {
      htmlBody: [greeting, introduction, outcome]
        .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
        .join(""),
      textBody: [greeting, "", textIntroduction, outcome].join("\n"),
    },
    input.branding,
    undefined,
    language,
  );
  return {
    ...body,
    subject: t('"{title}" was voided by {sender}', values),
    template: "void_notification" as const,
    to: input.signerEmail,
  };
}
