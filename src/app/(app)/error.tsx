"use client";

import { useSigningMessages } from "@/components/signing/signing-language-provider";
import { StatusPanel } from "@/components/shared/status-panel";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useSigningMessages();

  return (
    <StatusPanel
      description={t(
        "Something went wrong while loading this page. Please try again.",
      )}
      footer={
        <button
          className="btn-quiet min-h-11 px-5"
          onClick={reset}
          type="button"
        >
          {t("Try again")}
        </button>
      }
      title={t("We couldn't load this page.")}
      tone="error"
    />
  );
}
