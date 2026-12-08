import { cookies } from "next/headers";

import {
  getSignerLanguage,
  LANGUAGE_COOKIE_NAME,
  type SignerLanguage,
} from "./signer-language.ts";

export { LANGUAGE_COOKIE_NAME };

export function parseSignerLanguage(
  value: string | null | undefined,
): SignerLanguage | null {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "es" || normalized === "en") {
    return normalized;
  }
  return null;
}

/**
 * Resolves the UI language for the current HTTP request:
 * 1. User's explicit cookie preference (`signudoc_lang`), if valid.
 * 2. Configured default (`SIGNUDOC_SIGNER_LANGUAGE` via `getSignerLanguage()`).
 */
export async function getRequestLanguage(): Promise<SignerLanguage> {
  try {
    const store = await cookies();
    const fromCookie = parseSignerLanguage(
      store.get(LANGUAGE_COOKIE_NAME)?.value,
    );
    if (fromCookie) {
      return fromCookie;
    }
  } catch {
    // Outside a Next.js request context, fall back to the configured default.
  }

  return getSignerLanguage();
}
