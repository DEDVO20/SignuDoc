import assert from "node:assert/strict";
import { test } from "node:test";

import { HOSTED_BRANDING } from "../branding.ts";
import { buildSpanishAccountEmail } from "./spanish-account-email.ts";

test("Spanish account emails preserve their action link and escape HTML", () => {
  const input = {
    branding: HOSTED_BRANDING,
    name: "Ana <1>",
    url: "https://sign.example.test/login?token=example&a=1",
  };
  process.env.APP_URL ??= "https://sign.example.test";

  const verification = buildSpanishAccountEmail("email_verification", input);
  const reset = buildSpanishAccountEmail("password_reset", input);
  assert.match(verification.subject, /Verifique su correo/);
  assert.match(reset.subject, /Restablezca su contraseña/);
  assert.ok(reset.textBody.includes(input.url));
  assert.match(reset.htmlBody, /Ana &lt;1&gt;/);
  assert.match(reset.htmlBody, /token=example&amp;a=1/);
  assert.match(reset.htmlBody, /Política de privacidad/);
});
