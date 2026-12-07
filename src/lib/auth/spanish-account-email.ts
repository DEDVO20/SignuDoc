import type { Branding } from "../branding.ts";
import { withUserEmailLegalFooter } from "../services/email-legal-footer.ts";
import { escapeHtml } from "../utils/html.ts";

export function buildSpanishAccountEmail(
  template: "email_verification" | "password_reset",
  { branding, name, url }: { branding: Branding; name: string; url: string },
) {
  const { productName } = branding;
  const verify = template === "email_verification";
  const greeting = `Hola, ${name}:`;
  const instruction = verify
    ? `Verifique su correo para terminar de configurar su cuenta de remitente en ${productName}.`
    : `Use este enlace para restablecer su contraseña de ${productName}.`;
  const label = verify ? "Verificar mi correo" : "Restablecer mi contraseña";
  const ignore = verify
    ? "Si no solicitó esta verificación, puede ignorar este mensaje."
    : "Si no solicitó restablecer la contraseña, puede ignorar este mensaje.";

  return {
    ...withUserEmailLegalFooter(
      {
        htmlBody: [
          `<p>${escapeHtml(greeting)}</p>`,
          `<p>${escapeHtml(instruction)}</p>`,
          `<p><a href="${escapeHtml(url)}">${escapeHtml(label)}</a></p>`,
          `<p>${escapeHtml(ignore)}</p>`,
        ].join(""),
        textBody: [greeting, instruction, url, ignore].join("\n\n"),
      },
      branding,
      undefined,
      "es",
    ),
    subject: verify
      ? `Verifique su correo en ${productName}`
      : `Restablezca su contraseña de ${productName}`,
    template,
  };
}
