export type SignerLanguage = "en" | "es";

export const LANGUAGE_COOKIE_NAME = "signudoc_lang";

export function getSignerLanguage(
  configuredLanguage = process.env.SIGNUDOC_SIGNER_LANGUAGE,
): SignerLanguage {
  return configuredLanguage?.trim().toLowerCase() === "es" ? "es" : "en";
}
