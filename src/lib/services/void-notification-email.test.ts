import assert from "node:assert/strict";
import { test } from "node:test";

import { HOSTED_BRANDING } from "../branding.ts";
import { buildVoidNotificationEmail } from "./void-notification-email.ts";

process.env.APP_URL ??= "https://sign.example.test";

const input = {
  branding: HOSTED_BRANDING,
  envelopeTitle: "Contrato <1>",
  senderName: "Ana",
  signerEmail: "pat@example.com",
  signerName: "Pat",
};

test("the Spanish cancellation notice addresses a signer who already signed", () => {
  const email = buildVoidNotificationEmail({
    ...input,
    language: "es",
    signerSigned: true,
  });

  assert.equal(email.subject, "Ana anuló «Contrato <1>»");
  assert.match(email.textBody, /el documento que firmó no se completará/);
  assert.match(email.htmlBody, /«Contrato &lt;1&gt;»/);
  assert.match(email.htmlBody, /Política de privacidad/);
});

test("the English cancellation notice keeps the original subject and outcome", () => {
  const email = buildVoidNotificationEmail({ ...input, language: "en" });

  assert.equal(email.subject, '"Contrato <1>" was voided by Ana');
  assert.match(email.textBody, /The signing process has been canceled\. No further action is needed\./);
});
