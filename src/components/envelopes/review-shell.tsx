"use client";

import { useSigningLanguage, useSigningMessages } from "@/components/signing/signing-language-provider";
import { signingErrorMessage, type SigningTranslator } from "@/lib/signing-messages";

import { useEffect, useRef, useState } from "react";

import { DocumentThumbnail } from "@/components/shared/document-thumbnail";
import { ShellButton } from "@/components/shared/form-shell";
import { PageHeader } from "@/components/shared/page-header";
import { StatusPanel } from "@/components/shared/status-panel";
import { StepIndicator } from "@/components/shared/step-indicator";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ReviewEnvelopeData } from "@/lib/envelopes";
import { PERMITTED_USE_PATH } from "@/lib/permitted-uses";
import { formatReminderInterval } from "@/lib/services/reminders";
import { describeSigningOrderCount } from "@/lib/signing-steps";
import {
  DEFAULT_ENVELOPE_DEADLINE_DAYS,
  DEFAULT_ENVELOPE_REMINDER_DAYS,
  ENVELOPE_DEADLINE_DAY_OPTIONS,
  ENVELOPE_REMINDER_DAY_OPTIONS,
} from "@/lib/types/domain";
import { getSignerPalette } from "./signer-palette";

const envelopeSteps = ["Upload", "Signers", "Place fields", "Review"] as const;
const redirectDelayMs = 1200;
const defaultSendErrorMessage = "Failed to send. Please try again.";

type ReviewShellProps = {
  envelopeId: string;
  initialState?: "error";
  record?: ReviewEnvelopeData;
};

type ReviewRecordView = {
  copyRecipients: readonly { email: string; id: string; name: string }[];
  filename: string;
  pageCount: number;
  signers: readonly ReviewSigner[];
  sizeLabel: string;
  title: string;
};

type ReviewFieldSummaryLabel =
  | "Dropdown"
  | "Number"
  | "Radio group"
  | "Checkbox"
  | "Date"
  | "Initials"
  | "Name"
  | "Signature"
  | "Text";

type ReviewSigner = {
  color?: string;
  email: string;
  fieldSummaries: readonly ReviewFieldSummaryLabel[];
  id: string;
  name: string;
  order: number;
  /** An approver approves or rejects, with no fields. */
  role?: "approver" | "signer";
  /** Signers who share a step sign at the same time. */
  step?: number;
  tint?: string;
};

type SendPhase = "error" | "idle" | "sending";

type SignatureLevel = "advanced" | "qualified" | "simple";

function describeSignatureLevel(level: SignatureLevel, providerName: string, t: SigningTranslator) {
  switch (level) {
    case "advanced":
      return t("Advanced electronic signatures through {provider}", { provider: providerName });
    case "qualified":
      return t("Qualified electronic signatures through {provider}", { provider: providerName });
    default:
      return t("SignuDoc signatures");
  }
}

export function ReviewShell({
  envelopeId,
  initialState,
  record,
}: ReviewShellProps) {
  const language = useSigningLanguage();
  const t = useSigningMessages();
  const [deadlineDays, setDeadlineDays] = useState<number>(
    DEFAULT_ENVELOPE_DEADLINE_DAYS,
  );
  const [reminderDays, setReminderDays] = useState<number | null>(
    DEFAULT_ENVELOPE_REMINDER_DAYS,
  );
  const [signatureLevel, setSignatureLevel] =
    useState<SignatureLevel>("simple");
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [sendPhase, setSendPhase] = useState<SendPhase>("idle");
  const [sendError, setSendError] = useState<string | null>(null);
  // Set when the sender is a signer who can sign straight away.
  const [signNow, setSignNow] = useState<{
    emailed: boolean;
    redirectPath: string;
    signNowPath: string;
  } | null>(null);
  const sendTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (sendTimeoutRef.current) {
        window.clearTimeout(sendTimeoutRef.current);
      }
    };
  }, []);

  function closeConfirmation() {
    if (sendPhase === "sending") {
      return;
    }

    setSendPhase("idle");
    setIsConfirmationOpen(false);
  }

  function openConfirmation() {
    setNotice(null);
    setSendError(null);
    setSendPhase("idle");
    setIsConfirmationOpen(true);
  }

  async function handleConfirmSend() {
    if (sendPhase === "sending") {
      return;
    }

    if (sendTimeoutRef.current) {
      window.clearTimeout(sendTimeoutRef.current);
      sendTimeoutRef.current = null;
    }

    setSendError(null);
    setSendPhase("sending");

    try {
      const response = await fetch(`/api/envelopes/${envelopeId}/send`, {
        body: JSON.stringify({
          expiresInDays: deadlineDays,
          permittedUseConfirmed: true,
          reminderIntervalDays: reminderDays,
          ...(record?.signingProvider ? { signatureLevel } : {}),
        }),
        headers: {
          "content-type": "application/json",
        },
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        notifiedSignerName?: string;
        redirectPath?: string;
        signNowEmailed?: boolean;
        signNowPath?: string;
      } | null;

      if (!response.ok) {
        setSendError(payload?.error ?? defaultSendErrorMessage);
        setSendPhase("error");
        return;
      }

      const notifiedSignerName =
        payload?.notifiedSignerName?.trim() ||
        firstSigner?.name ||
        t("Signer {order}", { order: 1 });
      const redirectPath = payload?.redirectPath || `/envelopes/${envelopeId}`;

      setIsConfirmationOpen(false);
      setNotice(t("Envelope sent. {name} has been notified.", { name: notifiedSignerName }));
      setSendPhase("idle");

      // The sender waits for no email: they choose to sign now or later.
      if (payload?.signNowPath?.startsWith("/sign/")) {
        setSignNow({
          emailed: payload.signNowEmailed !== false,
          redirectPath,
          signNowPath: payload.signNowPath,
        });
        return;
      }

      sendTimeoutRef.current = window.setTimeout(() => {
        window.location.assign(redirectPath);
      }, redirectDelayMs);
    } catch {
      setSendError(defaultSendErrorMessage);
      setSendPhase("error");
    }
  }

  if (initialState === "error") {
    return (
      <div className="space-y-5">
        <PageHeader
          description={t("Step 4 of 4 - Review and send")}
          title={t("New envelope")}
        />
        <StepIndicator current={4} steps={envelopeSteps} />
        <StatusPanel
          footer={
            <ShellButton
              onClick={() => window.location.reload()}
              variant="secondary"
            >
              {t("Retry")}
            </ShellButton>
          }
          description={t("We couldn't load this draft summary. Try again after checking the earlier steps.")}
          title={t("Couldn't load the review summary")}
          tone="error"
        />
      </div>
    );
  }

  if (!record || record.isEmpty) {
    return (
      <div className="space-y-5">
        <PageHeader
          description={t("Step 4 of 4 - Review and send")}
          title={t("New envelope")}
        />
        <StepIndicator current={4} steps={envelopeSteps} />
        <StatusPanel
          action={{
            href: `/envelopes/${envelopeId}/prepare`,
            label: t("Back to prepare"),
          }}
          description={t("Add signers and place fields before you review the final summary for this envelope.")}
          eyebrow={t("Incomplete draft")}
          title={t("Nothing to review yet")}
        />
      </div>
    );
  }

  const activeRecord: ReviewRecordView = {
    copyRecipients: record.copyRecipients ?? [],
    filename: record.filename,
    pageCount: record.pageCount,
    signers: record.signers.map((signer) => ({ ...signer })),
    sizeLabel: record.sizeLabel,
    title: record.title,
  };
  const disabledReason = record.disabledReason ?? null;
  const firstSigner = activeRecord.signers[0];
  const stepOf = (signer: ReviewSigner) => signer.step ?? signer.order;
  const firstStep = firstSigner ? stepOf(firstSigner) : 1;
  // Everyone in the first step is invited when the envelope is sent.
  const firstStepNames = activeRecord.signers
    .filter((signer) => stepOf(signer) === firstStep)
    .map((signer) => signer.name);
  const signsAtTheSameTime =
    new Set(activeRecord.signers.map(stepOf)).size <
    activeRecord.signers.length;
  // A signature in a signer's own name goes on top of the one before it, so
  // those signers cannot sign at the same time.
  const providerLevelBlocked =
    signsAtTheSameTime && signatureLevel !== "simple";
  const canSend = Boolean(record.canSend) && !providerLevelBlocked;

  return (
    <div className="space-y-5">
      <PageHeader
        description={t("Step 4 of 4 - Review and send")}
        title={t("New envelope")}
      />

      <StepIndicator current={4} steps={envelopeSteps} />

      {notice ? (
        <section className="notice notice-success" role="status">
          <p>{notice}</p>
          <p className="mt-0.5 font-medium text-(--secondary)">
            {t("Opening the envelope detail view...")}
          </p>
        </section>
      ) : null}

      <section
        className="panel p-5 sm:p-8"
        data-animate="enter"
        data-animate-delay="2"
      >
        <div className="grid gap-5 lg:grid-cols-[minmax(0,0.4fr)_minmax(0,0.6fr)]">
          <article className="well flex flex-col gap-5 p-5 sm:p-6">
            <p className="section-eyebrow">{t("Document")}</p>
            <div className="flex h-56 items-center justify-center">
              <DocumentThumbnail
                envelopeId={envelopeId}
                title={activeRecord.title}
              />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-[1.375rem] font-extrabold leading-tight text-(--fg)">
                {activeRecord.title}
              </h2>
              <p className="text-sm leading-6 text-(--secondary)">
                {t("{filename} - {count} pages - {size}", { filename: activeRecord.filename, count: activeRecord.pageCount, size: activeRecord.sizeLabel })}
              </p>
            </div>
          </article>

          <article className="min-w-0">
            <div className="flex items-center justify-between gap-3 px-1">
              <h2 className="text-lg font-extrabold text-(--fg)">
                {t("Signing order")}
              </h2>
              <span className="pill pill-neutral">
                {describeSigningOrderCount(activeRecord.signers, language)}
              </span>
            </div>

            <ol className="mt-4 space-y-3">
              {activeRecord.signers.map((signer, index) => {
                const palette =
                  signer.color && signer.tint
                    ? { color: signer.color, tint: signer.tint }
                    : getSignerPalette(index);

                return (
                  <li className="well p-4" key={signer.id}>
                    <div className="flex items-start gap-3.5">
                      <span
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                        style={{
                          backgroundColor: palette.tint,
                          color: palette.color,
                        }}
                      >
                        {signsAtTheSameTime ? stepOf(signer) : signer.order}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <p className="truncate text-[0.9375rem] font-bold text-(--fg)">
                              {signer.name}
                            </p>
                            <p className="truncate text-sm text-(--secondary)">
                              {signer.email}
                            </p>
                          </div>
                          <span
                            className="pill w-fit"
                            style={{
                              backgroundColor: palette.tint,
                              color: palette.color,
                            }}
                          >
                            <span
                              aria-hidden="true"
                              className="size-2 rounded-full"
                              style={{ backgroundColor: palette.color }}
                            />
                            {t("Signer {order}", { order: signer.order })}
                            {signer.role === "approver" ? ` · ${t("Approver")}` : ""}
                          </span>
                        </div>

                        {signer.role === "approver" ? (
                          <p className="mt-2 text-sm leading-6 text-(--tertiary)">
                            {t("Approves or rejects the document. No fields.")}
                          </p>
                        ) : (
                          <p
                            className={`mt-2 text-sm leading-6 ${
                              signer.fieldSummaries.includes("Signature")
                                ? "text-(--tertiary)"
                                : "font-semibold text-(--danger)"
                            }`}
                          >
                            {formatSignerFieldSummary(signer.fieldSummaries, t)}
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>

            {activeRecord.copyRecipients.length > 0 ? (
              <div className="well mt-3 p-4">
                <p className="text-[0.9375rem] font-bold text-(--fg)">
                  {t("Copies when everyone has signed")}
                </p>
                <ul className="mt-2 space-y-1 text-sm leading-6 text-(--secondary)">
                  {activeRecord.copyRecipients.map((recipient) => (
                    <li className="truncate" key={recipient.id}>
                      {recipient.name} · {recipient.email}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <p className="notice notice-accent mt-4 font-medium">
              {signsAtTheSameTime
                ? t("After you send, everyone numbered 1 receives an email with a link to sign. Signers with the same number sign at the same time, and the next number is invited once they have all signed.")
                : t("After you send, Signer 1 will receive an email with a link to sign. Each signer is notified in order after the previous signer completes.")}
            </p>

            <div className="well mt-4 p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5">
                  <span className="text-[0.8125rem] font-semibold text-(--secondary)">
                    {t("Signing deadline")}
                  </span>
                  <select
                    className="field-input"
                    disabled={sendPhase === "sending" || Boolean(notice)}
                    onChange={(event) =>
                      setDeadlineDays(Number(event.target.value))
                    }
                    value={deadlineDays}
                  >
                    {ENVELOPE_DEADLINE_DAY_OPTIONS.map((days) => (
                      <option key={days} value={days}>
                        {t("{days} days", { days })}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1.5">
                  <span className="text-[0.8125rem] font-semibold text-(--secondary)">
                    {t("Automatic reminders")}
                  </span>
                  <select
                    className="field-input"
                    disabled={sendPhase === "sending" || Boolean(notice)}
                    onChange={(event) =>
                      setReminderDays(
                        event.target.value === "off"
                          ? null
                          : Number(event.target.value),
                      )
                    }
                    value={reminderDays ?? "off"}
                  >
                    <option value="off">{t("Off")}</option>
                    {ENVELOPE_REMINDER_DAY_OPTIONS.map((days) => (
                      <option key={days} value={days}>
                        {formatReminderInterval(days, language)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="mt-3 text-sm leading-6 text-(--secondary)">
                {t("Signing links stop working at the deadline. Reminders go to the signer whose turn it is until they sign. You can change both later from the envelope.")}
              </p>
            </div>

            {record.signingProvider ? (
              <div className="well mt-4 p-4">
                <label className="grid gap-1.5">
                  <span className="text-[0.8125rem] font-semibold text-(--secondary)">
                    {t("Signature type")}
                  </span>
                  <select
                    className="field-input"
                    disabled={sendPhase === "sending" || Boolean(notice)}
                    onChange={(event) =>
                      setSignatureLevel(event.target.value as SignatureLevel)
                    }
                    value={signatureLevel}
                  >
                    {(["simple", "advanced", "qualified"] as const).map(
                      (level) => (
                        <option key={level} value={level}>
                          {describeSignatureLevel(
                            level,
                            record.signingProvider!.name,
                            t,
                          )}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <p className="mt-3 text-sm leading-6 text-(--secondary)">
                  {signatureLevel === "simple"
                    ? t("Signers sign here, and the finished PDF is sealed by this install.")
                    : [t("Each signer proves who they are at {provider} and signs with a certificate in their own name.", { provider: record.signingProvider.name }), ...(signatureLevel === "qualified" ? [t("A qualified signature needs a qualified certificate, which not every signer has.")] : []), t("Which type a document needs is a legal question; this is not legal advice.")].join(" ")}
                </p>
                {providerLevelBlocked ? (
                  <p className="notice notice-danger mt-3" role="alert">
                    {t("These signatures are added one after another, so signers cannot sign at the same time. Give each signer their own step, or choose SignuDoc signatures.")}
                  </p>
                ) : null}
              </div>
            ) : null}
          </article>
        </div>

        {disabledReason ? (
          <div className="notice notice-danger mt-5" role="alert">
            <p>{signingErrorMessage(language, disabledReason)}</p>
          </div>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <ShellButton
            href={`/envelopes/${envelopeId}/prepare`}
            variant="secondary"
          >
            {t("← Back")}
          </ShellButton>
          <ShellButton disabled={!canSend} onClick={openConfirmation}>
            {t("Send envelope")}
          </ShellButton>
        </div>
      </section>

      {isConfirmationOpen ? (
        <SendConfirmationDialog
          deadlineDays={deadlineDays}
          errorMessage={sendPhase === "error" ? sendError : null}
          firstSignerName={
            firstStepNames.length > 1
              ? t("{list} and {last}", {
                  list: firstStepNames.slice(0, -1).join(", "),
                  last: firstStepNames[firstStepNames.length - 1],
                })
              : (firstSigner?.name ?? t("Signer {order}", { order: 1 }))
          }
          firstStepSize={firstStepNames.length}
          isSending={sendPhase === "sending"}
          onCancel={closeConfirmation}
          onConfirm={handleConfirmSend}
          signatureType={
            record.signingProvider && signatureLevel !== "simple"
              ? describeSignatureLevel(
                  signatureLevel,
                  record.signingProvider.name,
                  t,
                )
              : null
          }
          approverCount={
            activeRecord.signers.filter((signer) => signer.role === "approver")
              .length
          }
          signerCount={
            activeRecord.signers.filter((signer) => signer.role !== "approver")
              .length
          }
          title={activeRecord.title}
        />
      ) : null}

      {signNow ? (
        <SignNowDialog
          emailed={signNow.emailed}
          onLater={() => window.location.assign(signNow.redirectPath)}
          onSignNow={() => window.location.assign(signNow.signNowPath)}
        />
      ) : null}
    </div>
  );
}

type SignNowDialogProps = {
  /** False when the sender's own invitation could not be emailed. */
  emailed: boolean;
  onLater: () => void;
  onSignNow: () => void;
};

/**
 * Shown once the envelope is sent, when the sender is one of its signers
 * and may sign now. Either way their invitation has already been emailed.
 */
function SignNowDialog({ emailed, onLater, onSignNow }: SignNowDialogProps) {
  const language = useSigningLanguage();
  const t = useSigningMessages();
  const [isLeaving, setIsLeaving] = useState(false);

  function leave(action: () => void) {
    if (isLeaving) {
      return;
    }

    setIsLeaving(true);
    action();
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          leave(onLater);
        }
      }}
    >
      <DialogContent className="max-w-md sm:p-8" showCloseButton={false}>
        <div className="space-y-4">
          <DialogHeader className="space-y-3">
            <DialogTitle>{t("You are a signer on this document")}</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-3 text-sm leading-6 text-(--secondary)">
                {emailed ? (
                  <p>
                    {t("Sign it now in this browser, or later from the signing email we sent you. Signing now asks for the same checks as the emailed link.")}
                  </p>
                ) : (
                  <p>
                    {t("We could not email you your signing link. Sign it now in this browser, or send yourself a reminder later from the envelope page. Signing now asks for the same checks as an emailed link.")}
                  </p>
                )}
              </div>
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <ShellButton
              disabled={isLeaving}
              onClick={() => leave(onLater)}
              variant="secondary"
            >
              {language === "es" ? "Más tarde" : "Later"}
            </ShellButton>
            <ShellButton disabled={isLeaving} onClick={() => leave(onSignNow)}>
              {t("Sign now")}
            </ShellButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type SendConfirmationDialogProps = {
  /** Approvers in the signing order, who approve or reject. */
  approverCount: number;
  deadlineDays: number;
  errorMessage: string | null;
  firstSignerName: string;
  /** How many signers are invited at once when it is sent. */
  firstStepSize: number;
  isSending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  /** Set when signers sign through the install's signing provider. */
  signatureType: string | null;
  /** Signers in the signing order, not counting approvers. */
  signerCount: number;
  title: string;
};

/** "1 signer", "2 signers and 1 approver" and so on. */
function describeSigningOrderPeople(
  signerCount: number,
  approverCount: number,
  t: SigningTranslator,
): string {
  const signers = t(signerCount === 1 ? "{count} signer" : "{count} signers", { count: signerCount });

  return approverCount > 0
    ? t("{list} and {last}", { list: signers, last: t(approverCount === 1 ? "{count} approver" : "{count} approvers", { count: approverCount }) })
    : signers;
}

function SendConfirmationDialog({
  approverCount,
  deadlineDays,
  errorMessage,
  firstSignerName,
  firstStepSize,
  isSending,
  onCancel,
  onConfirm,
  signatureType,
  signerCount,
  title,
}: SendConfirmationDialogProps) {
  const language = useSigningLanguage();
  const t = useSigningMessages();
  const [isPermittedUseConfirmed, setIsPermittedUseConfirmed] = useState(false);
  const peopleCount = signerCount + approverCount;
  const firstLabel = approverCount > 0 ? "person" : "signer";

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isSending) {
          onCancel();
        }
      }}
    >
      <DialogContent className="max-w-md sm:p-8" showCloseButton={false}>
        <div className="space-y-4">
          <DialogHeader className="space-y-3">
            <DialogTitle>{t("Send this envelope?")}</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-3 text-sm leading-6 text-(--secondary)">
                <p>
                  {t('"{title}" will be sent to {people}.', { title, people: describeSigningOrderPeople(signerCount, approverCount, t) })}{" "}
                  {peopleCount === 1
                    ? t("{name} will be notified immediately.", { name: firstSignerName })
                    : firstStepSize > 1
                      ? t("{names} will be notified immediately, {action} at the same time.", { names: firstSignerName, action: t(approverCount > 0 ? "to act" : "to sign") })
                      : t("The first {role} ({name}) will be notified immediately.", { role: firstLabel, name: firstSignerName })}{" "}
                  {t("The request expires in {days} days.", { days: deadlineDays })}
                </p>
                {signatureType ? (
                  <p>
                    {t("Signature type: {type}. It cannot be changed once the envelope is sent.", { type: signatureType })}
                  </p>
                ) : null}
              </div>
            </DialogDescription>
          </DialogHeader>

          <label className="well block px-4 py-4">
            <span className="flex items-start gap-3">
              <Checkbox
                autoFocus
                checked={isPermittedUseConfirmed}
                className="mt-1"
                disabled={isSending}
                onCheckedChange={(checked) =>
                  setIsPermittedUseConfirmed(checked === true)
                }
              />
              <span className="text-sm leading-6 text-(--secondary)">
                {t("By sending, you confirm this document is an ordinary business agreement and not a will, court order, legally required consumer disclosure, or other")}{" "}
                <a
                  className="font-semibold text-(--accent-ink) underline decoration-[rgb(var(--accent-rgb)/0.35)] underline-offset-4"
                  href={PERMITTED_USE_PATH}
                  rel="noreferrer"
                  target="_blank"
                >
                  {t("document that cannot be signed electronically")}
                </a>
                .
              </span>
            </span>
          </label>

          {errorMessage ? (
            <div className="notice notice-danger" role="alert">
              <p>{signingErrorMessage(language, errorMessage)}</p>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <ShellButton
              disabled={isSending}
              onClick={onCancel}
              variant="secondary"
            >
              {t("Cancel")}
            </ShellButton>
            <ShellButton
              disabled={!isPermittedUseConfirmed}
              loading={isSending}
              onClick={onConfirm}
            >
              {isSending ? t("Sending...") : t("Send now")}
            </ShellButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function formatSignerFieldSummary(fields: readonly ReviewFieldSummaryLabel[], t: SigningTranslator) {
  const fieldCount = fields.length;

  if (fieldCount === 0) {
    return t("No fields placed yet (0 fields)");
  }

  return t(fieldCount === 1 ? "({count} field)" : "({count} fields)", { count: fieldCount });
}
