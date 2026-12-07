import { getSignerLanguage } from "./signer-language.ts";
import { signingMessage } from "./signing-messages.ts";
import { type DbExecutor, getDb } from "./db/connection.ts";
import {
  renewRecipientDownloadLinks,
  type RenewedDownloadLinks,
} from "./downloads.ts";
import { getBranding } from "./settings.ts";
import { recordEmailSent } from "./services/audit.ts";
import { createEmailService, type EmailService } from "./services/email.ts";
import { withUserEmailLegalFooter } from "./services/email-legal-footer.ts";
import { RECIPIENT_DOWNLOAD_LINK_TTL_SECONDS } from "./types/domain.ts";
import { escapeHtml } from "./utils/html.ts";

const TTL_DAYS = RECIPIENT_DOWNLOAD_LINK_TTL_SECONDS / (24 * 60 * 60);

/** Sends fresh download links to the signer an expired link belonged to. */
export async function sendFreshDownloadLinks(
  token: string,
  {
    database = getDb(),
    emailService = createEmailService(),
  }: { database?: DbExecutor; emailService?: EmailService } = {},
): Promise<RenewedDownloadLinks> {
  const branding = await getBranding();

  return renewRecipientDownloadLinks(token, {
    database,
    async sendLinks({ envelope, evidenceUrl, signedUrl, signer }) {
      const language = getSignerLanguage();
      const t = signingMessage.bind(null, language);
      const subject = t('New download links for "{title}"', { title: envelope.title });
      const greeting = t("Hi {name},", { name: signer.name });
      const introduction = t(
        'Here are new download links for "{title}" in {product}. They work for {days} days.',
        { title: envelope.title, product: branding.productName, days: TTL_DAYS },
      );
      const keep = t("Download and keep the files: they are your copy of the record.");
      const textBody = [
        greeting,
        "",
        introduction,
        "",
        ...(signedUrl ? [`${t("Signed PDF")}: ${signedUrl}`] : []),
        `${t("Certificate")}: ${evidenceUrl}`,
        "",
        keep,
      ].join("\n");
      const htmlBody = [
        `<p>${escapeHtml(greeting)}</p>`,
        `<p>${escapeHtml(introduction)}</p>`,
        "<p>",
        signedUrl
          ? `<a href="${escapeHtml(signedUrl)}">${t("Download signed PDF")}</a><br />`
          : "",
        `<a href="${escapeHtml(evidenceUrl)}">${t("Download certificate")}</a></p>`,
        `<p>${escapeHtml(keep)}</p>`,
      ].join("");
      const body = withUserEmailLegalFooter({ htmlBody, textBody }, branding, undefined, language);
      const delivery = await emailService.send({
        htmlBody: body.htmlBody,
        subject,
        template: "download_links",
        textBody: body.textBody,
        to: signer.email,
      });

      await recordEmailSent(
        {
          envelopeId: envelope.id,
          messageId: delivery.messageId,
          recipient: signer.email,
          signerId: signer.id,
          template: "download_links",
        },
        database,
      );
    },
  });
}
