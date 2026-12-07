export type SignerLanguage = "en" | "es";

export function getSignerLanguage(
  configuredLanguage = process.env.SIGNUDOC_SIGNER_LANGUAGE,
): SignerLanguage {
  return configuredLanguage?.trim().toLowerCase() === "es" ? "es" : "en";
}
