"use client";

import { useState } from "react";

import {
  useSigningLanguage,
  useSigningMessages,
} from "@/components/signing/signing-language-provider";
import { FieldShell, ShellButton } from "@/components/shared/form-shell";
import { signingErrorMessage } from "@/lib/signing-messages";

// Answers a signer who asks what is stored about them, or for it to be
// erased. Administrators only.

type ErasureResult = {
  deletedEnvelopes: number;
  deletedWebhookDeliveries?: number;
  removedFromDrafts: number;
  keptPart11?: { id: string; title: string }[];
  skippedInProgress: { id: string; title: string }[];
};

export function SignerDataPanel() {
  const language = useSigningLanguage();
  const t = useSigningMessages();
  const [email, setEmail] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [isErasing, setIsErasing] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    tone: "error" | "success";
  } | null>(null);
  const trimmed = email.trim();
  const exportHref = `/api/admin/signer-data?email=${encodeURIComponent(trimmed)}`;

  async function erase() {
    setIsErasing(true);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/signer-data", {
        body: JSON.stringify({ confirmation, email: trimmed }),
        headers: { "content-type": "application/json" },
        method: "DELETE",
      });
      const payload = (await response.json().catch(() => null)) as
        (ErasureResult & { error?: string }) | null;

      if (!response.ok || !payload) {
        setMessage({
          text: payload?.error ?? "That request could not be completed.",
          tone: "error",
        });
        return;
      }

      const webhookDeliveries = payload.deletedWebhookDeliveries
        ? ` ${
            payload.deletedWebhookDeliveries === 1
              ? t("Deleted {count} stored webhook delivery.", {
                  count: payload.deletedWebhookDeliveries,
                })
              : t("Deleted {count} stored webhook deliveries.", {
                  count: payload.deletedWebhookDeliveries,
                })
          }`
        : "";
      const skipped = payload.skippedInProgress.length
        ? ` ${t(
            "{count} envelope(s) still out for signature were left alone: void them first, then erase again.",
            { count: payload.skippedInProgress.length },
          )}`
        : "";
      const kept = payload.keptPart11?.length
        ? ` ${t(
            "{count} Part 11 record(s) were kept: they are deleted by hand only, once the rules that apply to them allow it.",
            { count: payload.keptPart11.length },
          )}`
        : "";

      setMessage({
        text: `${t(
          "Deleted {deleted} finished envelope(s) and removed the signer from {drafts} draft(s).",
          {
            deleted: payload.deletedEnvelopes,
            drafts: payload.removedFromDrafts,
          },
        )}${webhookDeliveries}${skipped}${kept}`,
        tone: "success",
      });
      setConfirmation("");
    } catch {
      setMessage({
        text: "That request could not be completed.",
        tone: "error",
      });
    } finally {
      setIsErasing(false);
    }
  }

  return (
    <div className="space-y-5 border-t border-(--border) pt-8">
      <div className="space-y-2">
        <h3 className="text-lg font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("Signer data requests")}
        </h3>
        <p className="max-w-2xl text-sm leading-6 text-(--secondary)">
          {t(
            "When a signer asks what you hold about them, download it here. When they ask for it to be erased, you can delete every finished envelope they signed, with its files, audit trail and stored webhook deliveries. Signed records are often ones you must keep, so erase only when no law or open dispute requires them.",
          )}
        </p>
      </div>
      <div className="grid max-w-xl gap-4">
        <FieldShell
          label={t("Signer's email")}
          name="signer-data-email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="jane@company.com"
          readOnly={false}
          type="email"
          value={email}
        />
        <a
          aria-disabled={trimmed.length === 0}
          className={`btn-quiet min-h-12 w-fit px-5 text-sm ${
            trimmed.length === 0 ? "pointer-events-none" : ""
          }`}
          download
          href={exportHref}
        >
          {t("Download their data (JSON)")}
        </a>
        <FieldShell
          helper={t(
            "Type the email again to confirm erasure. This cannot be undone.",
          )}
          label={t("Confirm erasure")}
          name="signer-data-confirm"
          onChange={(event) => setConfirmation(event.target.value)}
          readOnly={false}
          value={confirmation}
        />
        <ShellButton
          className="w-fit border-[rgba(180,35,24,0.35)] text-(--danger) hover:border-(--danger) hover:bg-(--danger-soft) hover:text-(--danger)"
          disabled={
            trimmed.length === 0 ||
            confirmation.trim().toLowerCase() !== trimmed.toLowerCase()
          }
          loading={isErasing}
          onClick={erase}
          variant="secondary"
        >
          {t("Erase this signer's records")}
        </ShellButton>
        {message ? (
          <p
            className={`notice ${
              message.tone === "error" ? "notice-danger" : "notice-success"
            }`}
            role={message.tone === "error" ? "alert" : "status"}
          >
            {message.tone === "error"
              ? signingErrorMessage(language, message.text)
              : message.text}
          </p>
        ) : null}
      </div>
    </div>
  );
}
