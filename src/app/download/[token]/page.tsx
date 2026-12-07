import type { Metadata } from "next";

import { RenewDownloadButton } from "@/components/downloads/renew-download-button";
import { PublicDocumentShell } from "@/components/layout/public-document-shell";
import { SigningLanguageProvider } from "@/components/signing/signing-language-provider";
import { getSignerLanguage } from "@/lib/signer-language";
import { signingMessage } from "@/lib/signing-messages";

export function generateMetadata(): Metadata {
  return {
    robots: { follow: false, index: false },
    title: signingMessage(getSignerLanguage(), "Download link expired"),
  };
}

type ExpiredDownloadPageProps = {
  params: Promise<{ token: string }>;
};

export default async function ExpiredDownloadPage({
  params,
}: ExpiredDownloadPageProps) {
  const { token } = await params;
  const language = getSignerLanguage();
  const t = signingMessage.bind(null, language);

  return (
    <SigningLanguageProvider language={language}>
      <PublicDocumentShell
        description={t(
          "Download links work for a limited time. You can have new ones sent to the email address this document was sent to.",
        )}
        title={t("This download link has expired")}
      >
        <div className="mx-auto w-full max-w-[52rem]">
          <RenewDownloadButton token={token} />
        </div>
      </PublicDocumentShell>
    </SigningLanguageProvider>
  );
}
