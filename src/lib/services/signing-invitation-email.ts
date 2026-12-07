import { type Branding } from "../branding.ts";
import { formatDeadline } from "../envelope-deadline.ts";
import { getSignerLanguage, type SignerLanguage } from "../signer-language.ts";
import { escapeHtml } from "../utils/html.ts";
import { withUserEmailLegalFooter } from "./email-legal-footer.ts";
import type { TransactionalEmailMessage } from "./email.ts";

type SigningInvitationEmailInput = {
  branding: Branding;
  envelopeTitle: string;
  /** The envelope's deadline, when it has one. */
  expiresAt?: number | null;
  language?: SignerLanguage;
  reminder?: "automatic" | "manual";
  /**
   * Sent in Part 11 mode: the signer opens it with their own account, so
   * the email must not say no account is needed.
   */
  part11?: boolean;
  /** An approver is asked to approve, not to sign. A signer by default. */
  role?: "approver" | "signer";
  senderName: string;
  /**
   * Another signer of the envelope has the same email address, such as a
   * couple with one inbox. The email then names who it is for, in its
   * subject and its text, so each person opens their own link.
   */
  sharedAddress?: boolean;
  signerEmail: string;
  signerName: string;
  signingUrl: string;
};

/** "This request expires on …", or nothing for an envelope with no deadline. */
export function buildDeadlineLine(
  expiresAt: number | null | undefined,
): string | null {
  return typeof expiresAt === "number"
    ? `This request expires on ${formatDeadline(expiresAt)}.`
    : null;
}

/** What the person is asked to do, in the invitation and the reminders. */
export function describeRequestedAction(
  role: "approver" | "signer" = "signer",
) {
  return role === "approver"
    ? {
        accountLine: "approve",
        linkText: "Review and approve or reject the document",
        noun: "approval",
        verb: "approve",
      }
    : {
        accountLine: "sign",
        linkText: "Review and sign the document",
        noun: "signature",
        verb: "sign",
      };
}

/**
 * The line about accounts. An ordinary envelope needs none. A Part 11
 * envelope is opened with the signer's own account (docs/part11, SIG-01).
 */
export function buildAccountLine(
  productName: string,
  accountLine: string,
  part11 = false,
): string {
  return part11
    ? `You will be asked for the email address and password of your own ${productName} account to ${accountLine}.`
    : `You do not need a ${productName} account to ${accountLine}.`;
}

/**
 * A subject that starts with the person's name when their address is
 * shared with another signer, so each finds their own email in the inbox.
 */
export function subjectForSigner(
  subject: string,
  signerName: string,
  sharedAddress = false,
): string {
  return sharedAddress ? `For ${signerName}: ${subject}` : subject;
}

/** Tells people who share an address which link is whose, or nothing. */
export function buildSharedAddressLine(
  signerName: string,
  sharedAddress = false,
): string | null {
  return sharedAddress
    ? `This link is for ${signerName} only. Anyone else who shares this email address gets their own link.`
    : null;
}

export function buildSigningInvitationEmail(
  input: SigningInvitationEmailInput,
): TransactionalEmailMessage {
  if ((input.language ?? getSignerLanguage()) === "es") {
    return buildSpanishInvitation(input);
  }

  const { productName } = input.branding;
  const action = describeRequestedAction(input.role);
  const subject = subjectForSigner(
    `${input.senderName} requested your ${action.noun} on "${input.envelopeTitle}"`,
    input.signerName,
    input.sharedAddress,
  );
  const sharedAddressLine = buildSharedAddressLine(
    input.signerName,
    input.sharedAddress,
  );
  const deadlineLine = buildDeadlineLine(input.expiresAt);
  const accountLine = buildAccountLine(
    productName,
    action.accountLine,
    input.part11,
  );
  const textBody = [
    `Hi ${input.signerName},`,
    "",
    `${input.senderName} sent you "${input.envelopeTitle}" through ${productName}.`,
    "",
    `${action.linkText} here:`,
    input.signingUrl,
    ...(sharedAddressLine ? ["", sharedAddressLine] : []),
    ...(deadlineLine ? ["", deadlineLine] : []),
    "",
    accountLine,
    "If you receive a newer invitation or reminder link, use the newest one.",
  ].join("\n");
  const htmlBody = [
    `<p>Hi ${escapeHtml(input.signerName)},</p>`,
    `<p>${escapeHtml(input.senderName)} sent you &ldquo;${escapeHtml(input.envelopeTitle)}&rdquo; through ${escapeHtml(productName)}.</p>`,
    `<p><a href="${escapeHtml(input.signingUrl)}">${escapeHtml(action.linkText)}</a></p>`,
    sharedAddressLine ? `<p>${escapeHtml(sharedAddressLine)}</p>` : "",
    deadlineLine ? `<p>${escapeHtml(deadlineLine)}</p>` : "",
    `<p>${escapeHtml(accountLine)}</p>`,
    "<p>If you receive a newer invitation or reminder link, use the newest one.</p>",
  ].join("");
  const legalFooter = withUserEmailLegalFooter(
    {
      htmlBody,
      textBody,
    },
    input.branding,
  );

  return {
    htmlBody: legalFooter.htmlBody,
    subject,
    template: "signing_invitation",
    textBody: legalFooter.textBody,
    to: input.signerEmail,
  };
}

function buildSpanishInvitation(
  input: SigningInvitationEmailInput,
): TransactionalEmailMessage {
  const { productName } = input.branding;
  const approve = input.role === "approver";
  const action = approve ? "aprobar" : "firmar";
  const requested = approve ? "aprobación" : "firma";
  const link = approve
    ? "Revise y apruebe o rechace el documento"
    : "Revise y firme el documento";
  const paragraphs = [
    `Hola, ${input.signerName}:`,
    input.reminder === "automatic"
      ? `${input.senderName} sigue esperando su ${requested} para «${input.envelopeTitle}», enviado a través de ${productName}.`
      : input.reminder === "manual"
        ? `${input.senderName} le recuerda que debe ${action} «${input.envelopeTitle}» a través de ${productName}.`
        : `${input.senderName} le envió «${input.envelopeTitle}» a través de ${productName}.`,
  ];
  const notices = [
    ...(input.sharedAddress
      ? [`Este enlace es solo para ${input.signerName}. Las demás personas que comparten este correo reciben su propio enlace.`]
      : []),
    ...(typeof input.expiresAt === "number"
      ? [`Esta solicitud vence el ${formatDeadline(input.expiresAt, "es")}.`]
      : []),
    input.part11
      ? `Para ${action}, se le pedirán el correo y la contraseña de su propia cuenta de ${productName}.`
      : `No necesita una cuenta de ${productName} para ${action}.`,
    "Si recibe otra invitación o recordatorio, use el enlace más reciente.",
  ];
  const paragraph = (copy: string) => `<p>${escapeHtml(copy)}</p>`;
  const bodies = withUserEmailLegalFooter(
    {
      htmlBody: [
        ...paragraphs.map(paragraph),
        `<p><a href="${escapeHtml(input.signingUrl)}">${escapeHtml(link)}</a></p>`,
        ...notices.map(paragraph),
      ].join(""),
      textBody: [...paragraphs, `${link}:\n${input.signingUrl}`, ...notices].join(
        "\n\n",
      ),
    },
    input.branding,
    undefined,
    "es",
  );
  const subject = input.reminder
    ? `Recordatorio de ${requested}: «${input.envelopeTitle}»`
    : `${input.senderName} solicitó su ${requested} para «${input.envelopeTitle}»`;
  return {
    ...bodies,
    subject: input.sharedAddress
      ? `Para ${input.signerName}: ${subject}`
      : subject,
    template: "signing_invitation",
    to: input.signerEmail,
  };
}
