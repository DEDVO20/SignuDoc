"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

import type { SignerLanguage } from "@/lib/signer-language";
import { signingMessage } from "@/lib/signing-messages";

const SigningLanguageContext = createContext<SignerLanguage>("en");

export function SigningLanguageProvider({
  children,
  language,
}: {
  children: ReactNode;
  language: SignerLanguage;
}) {
  return (
    <SigningLanguageContext.Provider value={language}>
      <div className="contents" lang={language}>
        {children}
      </div>
    </SigningLanguageContext.Provider>
  );
}

export function useSigningLanguage() {
  return useContext(SigningLanguageContext);
}

export function useSigningMessages() {
  const language = useSigningLanguage();
  return useMemo(() => signingMessage.bind(null, language), [language]);
}
