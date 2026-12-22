"use client";

import { useSigningLanguage, useSigningMessages } from "@/components/signing/signing-language-provider";
import { signingErrorMessage } from "@/lib/signing-messages";

import {
  CheckIcon,
  ClockIcon,
  DownloadIcon,
  FileTextIcon,
  MinusIcon,
  PencilIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Fragment, type ReactNode, useState } from "react";

import { DocumentThumbnail } from "@/components/shared/document-thumbnail";
import { ShellButton } from "@/components/shared/form-shell";
import { LocalTime } from "@/components/shared/local-time";
import { Textarea } from "@/components/ui/textarea";
import { StatusPanel } from "@/components/shared/status-panel";
import { SaveTemplateDialog } from "@/components/templates/save-template-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { describeFilesToKeep, keepPronoun } from "@/lib/files-to-keep";
import type {
  EnvelopeDetailData,
  EnvelopeDetailTimelineItem,
} from "@/lib/envelopes";
import {
  canEditAutomaticReminders,
  describeAutomaticReminders,
  describeCopyRecipientDelivery,
  describeDeadlineDialogNote,
  describeEnvelopeDeadline,
} from "@/lib/envelope-detail-copy";
import type { EnvelopeDelivery } from "@/lib/schemas/envelope";
import { formatReminderInterval } from "@/lib/services/reminders";
import {
  DEFAULT_ENVELOPE_DEADLINE_DAYS,
  ENVELOPE_DEADLINE_DAY_OPTIONS,
  ENVELOPE_REMINDER_DAY_OPTIONS,
} from "@/lib/types/domain";
import { getSignerPalette } from "./signer-palette";

/** A finished envelope an administrator has scheduled to be deleted. */
export type EnvelopeDeletionNotice = {
  /** Unix seconds. */
  deleteAfter: number;
  /** Shown to administrators only. */
  reason: string | null;
  requestedByEmail: string;
};

type EnvelopeDetailShellProps = {
  /** Whether a template saved from this envelope can be shared with teams. */
  canShareTemplates?: boolean;
  /** An administrator may delete a finished envelope. */
  canDeleteFinished?: boolean;
  envelopeId: string;
  initialState?: "error" | "not-found";
  /**
   * Who sent it, when an administrator or a teammate is looking at another
   * member's envelope. They can read it and download its files, and an
   * administrator can delete it once it is finished; the rest stays with
   * its sender.
   */
  ownerLabel?: string;
  /** The dashboard view to go back to from someone else's envelope. */
  ownerListView?: "all" | "team";
  record?: EnvelopeDetailData;
  scheduledDeletion?: EnvelopeDeletionNotice;
};

type EnvelopeStatus = "draft" | "sent" | "completed" | "declined" | "voided";

type SignerStatus = "signed" | "waiting" | "declined" | "pending";

type TimelineTone = "accent" | "danger" | "neutral" | "success";
type DownloadFileType = "evidence" | "signed";

type EnvelopeDetailSigner = {
  color?: string;
  email: string;
  id: string;
  metaLabel: string;
  name: string;
  order: number;
  /** An approver's "signed" is shown as approved, "declined" as rejected. */
  role?: "approver" | "signer";
  status: SignerStatus;
  statusDetail?: { label: string; timestamp?: number };
  /** Signers who share a step sign at the same time. */
  step?: number;
  tint?: string;
};

type EnvelopeDetailRecord = {
  createdAt: number;
  signers: readonly EnvelopeDetailSigner[];
  status: EnvelopeStatus;
  timeline: readonly EnvelopeDetailTimelineItem[];
  title: string;
};

type ModalState =
  | "change-deadline"
  | "change-reminders"
  | "copy-draft"
  | "correct-signer"
  | "cancel-deletion"
  | "delete-draft"
  | "delete-finished"
  | "save-template"
  | "void-envelope"
  | null;

const statusPillClasses: Record<EnvelopeStatus, string> = {
  completed: "pill-success",
  declined: "pill-danger",
  draft: "pill-neutral",
  sent: "pill-accent",
  voided: "pill-neutral",
};

const statusLabelMap: Record<EnvelopeStatus, string> = {
  completed: "Completed",
  declined: "Declined",
  draft: "Draft",
  sent: "Sent",
  voided: "Voided",
};

const signerStatusPillClasses: Record<SignerStatus, string> = {
  declined: "pill-danger",
  pending: "pill-neutral",
  signed: "pill-success",
  waiting: "pill-accent",
};

const signerStatusLabelMap: Record<SignerStatus, string> = {
  declined: "Declined",
  pending: "Pending",
  signed: "Signed",
  waiting: "Waiting",
};

const signerStatusIcons: Record<SignerStatus, LucideIcon> = {
  declined: XIcon,
  pending: MinusIcon,
  signed: CheckIcon,
  waiting: ClockIcon,
};

const timelineToneClasses: Record<TimelineTone, string> = {
  accent: "bg-(--accent)",
  danger: "bg-(--danger)",
  neutral: "bg-(--border-strong)",
  success: "bg-(--success)",
};

export function EnvelopeDetailShell({
  canDeleteFinished = false,
  canShareTemplates = false,
  envelopeId,
  initialState,
  ownerLabel,
  ownerListView = "all",
  record,
  scheduledDeletion,
}: EnvelopeDetailShellProps) {
  const language = useSigningLanguage();
  const t = useSigningMessages();
  const isOwnEnvelope = ownerLabel === undefined;
  const [activeModal, setActiveModal] = useState<ModalState>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isChangingDeadline, setIsChangingDeadline] = useState(false);
  const [isChangingReminders, setIsChangingReminders] = useState(false);
  const [isCopyingDraft, setIsCopyingDraft] = useState(false);
  const [isCorrectingSigner, setIsCorrectingSigner] = useState(false);
  const [isDeletingDraft, setIsDeletingDraft] = useState(false);
  const [isDeletingFinished, setIsDeletingFinished] = useState(false);
  const [isCancellingDeletion, setIsCancellingDeletion] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const [isSendingReminder, setIsSendingReminder] = useState(false);
  const [isVoidingEnvelope, setIsVoidingEnvelope] = useState(false);
  const [correctingSigner, setCorrectingSigner] =
    useState<EnvelopeDetailSigner | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [savedTemplateName, setSavedTemplateName] = useState<string | null>(
    null,
  );

  function handleRetry() {
    window.location.reload();
  }

  if (initialState === "error") {
    return (
      <StatusPanel
        description={t("Couldn't load this envelope. Please try again.")}
        footer={
          <ShellButton onClick={handleRetry} variant="secondary">
            {t("Retry")}
          </ShellButton>
        }
        title={t("Couldn't load this envelope")}
        tone="error"
      />
    );
  }

  if (initialState === "not-found") {
    return (
      <StatusPanel
        action={{ href: "/dashboard", label: t("Back to documents") }}
        description={t("We couldn't find this envelope, or you no longer have access to it.")}
        eyebrow={t("Unavailable")}
        title={t("This envelope is unavailable")}
        tone="error"
      />
    );
  }

  if (!record) {
    return (
      <StatusPanel
        description={t("Couldn't load this envelope. Please try again.")}
        footer={
          <ShellButton onClick={handleRetry} variant="secondary">
            {t("Retry")}
          </ShellButton>
        }
        title={t("Couldn't load this envelope")}
        tone="error"
      />
    );
  }

  const activeRecord: EnvelopeDetailRecord = {
    createdAt: record.createdAt,
    signers: record.signers,
    status: record.status,
    timeline: record.timeline,
    title: record.title,
  };
  const deadline = activeRecord.status === "sent" ? record.deadline : null;
  const isExpired = Boolean(deadline?.expired);
  const manualReminderState = record.manualReminder ?? null;
  const reminderLimited =
    activeRecord.status === "sent" &&
    manualReminderState !== null &&
    !manualReminderState.canSend;
  const reminderHelperText =
    activeRecord.status === "sent" &&
    typeof manualReminderState?.nextAvailableAt === "number" ? (
      <>
        {t("You can send another reminder after")}{" "}
        <LocalTime timestamp={manualReminderState.nextAvailableAt} />.
      </>
    ) : null;
  const deadlineText = !deadline
    ? null
    : describeEnvelopeDeadline({
        delivery: record.delivery,
        expired: isExpired,
        expiresAt:
          deadline.expiresAt === null ? null : (
            <LocalTime timestamp={deadline.expiresAt} />
          ),
      }).map((part, index) => (
        <Fragment key={index}>
          {typeof part === "string" ? signingErrorMessage(language, part) : part}
        </Fragment>
      ));
  const isEmbedded = record.delivery === "embedded";
  const reminderIntervalDays = isEmbedded
    ? null
    : (record.reminderIntervalDays ?? null);
  const canChangeReminders = canEditAutomaticReminders({
    delivery: record.delivery,
    isOwnEnvelope,
  });
  const remindersText = describeAutomaticReminders({
    delivery: record.delivery,
    reminderIntervalDays,
    language,
  });
  // The document as it was sent, before anyone signed: while it is out for
  // signature, and once it was declined or voided. A completed envelope
  // has its signed PDF instead.
  const documentUrl =
    activeRecord.status === "sent" ||
    activeRecord.status === "declined" ||
    activeRecord.status === "voided"
      ? `/api/envelopes/${encodeURIComponent(envelopeId)}/document`
      : null;
  const activeSigner =
    activeRecord.status === "sent"
      ? activeRecord.signers.find((signer) => signer.status === "waiting")
      : null;
  const stepOf = (signer: EnvelopeDetailSigner) => signer.step ?? signer.order;
  const signsAtTheSameTime =
    new Set(activeRecord.signers.map(stepOf)).size <
    activeRecord.signers.length;

  function handleDownload(fileType: DownloadFileType) {
    // This starts a file download from an API route, not a page navigation.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(
      `/api/envelopes/${encodeURIComponent(envelopeId)}/download?type=${fileType}`,
    );
  }

  async function handleSendReminder() {
    if (!activeSigner) {
      return;
    }

    setActionError(null);
    setIsSendingReminder(true);

    try {
      const response = await fetch(`/api/envelopes/${envelopeId}/nudge`, {
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (
        response.ok ||
        response.status === 404 ||
        response.status === 409 ||
        response.status === 429
      ) {
        window.location.reload();
        return;
      }

      setActionError(payload?.error ?? "Unable to send a reminder right now.");
    } finally {
      setIsSendingReminder(false);
    }
  }

  async function handleConfirmChangeDeadline(expiresInDays: number) {
    setActionError(null);
    setIsChangingDeadline(true);

    try {
      const response = await fetch(`/api/envelopes/${envelopeId}/deadline`, {
        body: JSON.stringify({ expiresInDays }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (response.ok || response.status === 404 || response.status === 409) {
        window.location.reload();
        return;
      }

      setActionError(payload?.error ?? "Unable to change the deadline.");
    } catch {
      setActionError("Unable to change the deadline.");
    } finally {
      setIsChangingDeadline(false);
    }
  }

  async function handleConfirmCorrectSigner(next: {
    email: string;
    name: string;
  }) {
    if (!correctingSigner) {
      return;
    }

    setActionError(null);
    setIsCorrectingSigner(true);

    try {
      const response = await fetch(
        `/api/envelopes/${encodeURIComponent(envelopeId)}/signers/${encodeURIComponent(correctingSigner.id)}`,
        {
          body: JSON.stringify(next),
          headers: { "content-type": "application/json" },
          method: "PATCH",
        },
      );
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (response.ok) {
        window.location.reload();
        return;
      }

      setActionError(payload?.error ?? "Unable to correct this signer.");
    } catch {
      setActionError("Unable to correct this signer.");
    } finally {
      setIsCorrectingSigner(false);
    }
  }

  async function handleConfirmChangeReminders(intervalDays: number | null) {
    setActionError(null);
    setIsChangingReminders(true);

    try {
      const response = await fetch(`/api/envelopes/${envelopeId}/reminders`, {
        body: JSON.stringify({ reminderIntervalDays: intervalDays }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (response.ok || response.status === 404 || response.status === 409) {
        window.location.reload();
        return;
      }

      setActionError(payload?.error ?? "Unable to change the reminders.");
    } catch {
      setActionError("Unable to change the reminders.");
    } finally {
      setIsChangingReminders(false);
    }
  }

  async function handleConfirmCopyDraft() {
    setActionError(null);
    setIsCopyingDraft(true);

    try {
      const response = await fetch(`/api/envelopes/${envelopeId}/copy`, {
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        id?: string;
      } | null;

      if (response.ok && typeof payload?.id === "string") {
        // A full page load so the new draft is fetched from the server.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(`/envelopes/${encodeURIComponent(payload.id)}`);
        return;
      }

      if (response.status === 404) {
        window.location.reload();
        return;
      }

      setActionError(payload?.error ?? "Unable to copy this envelope.");
    } catch {
      setActionError("Unable to copy this envelope.");
    } finally {
      setIsCopyingDraft(false);
    }
  }

  async function handleConfirmDeleteDraft() {
    setActionError(null);
    setIsDeletingDraft(true);

    try {
      const response = await fetch(`/api/envelopes/${envelopeId}`, {
        method: "DELETE",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        redirectPath?: string;
      } | null;

      if (!response.ok) {
        setActionError(payload?.error ?? "Unable to delete this draft.");
        return;
      }

      window.location.assign(payload?.redirectPath ?? "/dashboard");
    } finally {
      setIsDeletingDraft(false);
    }
  }

  async function handleConfirmDeleteFinished() {
    setActionError(null);
    setIsDeletingFinished(true);

    try {
      const response = await fetch(`/api/envelopes/${envelopeId}/deletion`, {
        body: JSON.stringify({ reason: deleteReason }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        setActionError(
          payload?.error ?? "Unable to schedule this envelope's deletion.",
        );
        return;
      }

      // The page shows when it will go, and lets it be cancelled.
      window.location.reload();
    } catch {
      // The request may or may not have reached the server.
      setActionError(
        "Could not reach the server. Reload the page to see whether the deletion was scheduled.",
      );
    } finally {
      setIsDeletingFinished(false);
    }
  }

  async function handleConfirmCancelDeletion() {
    setActionError(null);
    setIsCancellingDeletion(true);

    try {
      const response = await fetch(`/api/envelopes/${envelopeId}/deletion`, {
        method: "DELETE",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        setActionError(payload?.error ?? "Unable to cancel this deletion.");
        return;
      }

      window.location.reload();
    } catch {
      setActionError(
        "Could not reach the server. Reload the page to see whether the deletion was cancelled.",
      );
    } finally {
      setIsCancellingDeletion(false);
    }
  }

  async function handleConfirmVoidEnvelope() {
    setActionError(null);
    setIsVoidingEnvelope(true);

    try {
      const response = await fetch(`/api/envelopes/${envelopeId}/void`, {
        body: JSON.stringify({ reason: voidReason }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        redirectPath?: string;
      } | null;

      if (response.ok) {
        window.location.assign(
          payload?.redirectPath ??
            `/envelopes/${encodeURIComponent(envelopeId)}`,
        );
        return;
      }

      if (response.status === 404 || response.status === 409) {
        window.location.reload();
        return;
      }

      setActionError(payload?.error ?? "Unable to void this envelope.");
    } finally {
      setIsVoidingEnvelope(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="panel p-5 sm:p-8" data-animate="enter">
        <Link
          className="inline-flex items-center text-sm font-semibold text-(--secondary) transition hover:text-(--accent-ink)"
          href={
            isOwnEnvelope ? "/dashboard" : `/dashboard?view=${ownerListView}`
          }
        >
          {isOwnEnvelope
            ? t("← Documents")
            : ownerListView === "team"
              ? t("← Team envelopes")
              : t("← All envelopes")}
        </Link>

        <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-5">
            {documentUrl ? (
              <a
                aria-label={t("View {title} (opens in a new tab)", { title: activeRecord.title })}
                className="hidden h-28 shrink-0 items-center justify-center rounded-2xl bg-(--surface) px-4 py-3 outline-none transition hover:bg-(--surface-strong) focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex"
                href={documentUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                <DocumentThumbnail
                  envelopeId={envelopeId}
                  title={activeRecord.title}
                />
              </a>
            ) : (
              <span className="hidden h-28 shrink-0 items-center justify-center rounded-2xl bg-(--surface) px-4 py-3 sm:flex">
                <DocumentThumbnail
                  envelopeId={envelopeId}
                  title={activeRecord.title}
                />
              </span>
            )}
            <div className="min-w-0 space-y-2.5">
              <h1
                className={`text-[clamp(1.5rem,3vw,1.875rem)] font-extrabold leading-tight tracking-[-0.03em] wrap-break-word ${
                  activeRecord.status === "voided"
                    ? "text-(--tertiary)"
                    : "text-(--fg)"
                }`}
              >
                {activeRecord.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span
                  className={`pill ${
                    isExpired
                      ? "pill-danger"
                      : statusPillClasses[activeRecord.status]
                  }`}
                >
                  {isExpired ? t("Expired") : signingErrorMessage(language, statusLabelMap[activeRecord.status])}
                </span>
                <p className="text-sm text-(--secondary)">
                  {t("Created ")}
                  <LocalTime format="date" timestamp={activeRecord.createdAt} />
                </p>
                {ownerLabel ? (
                  <p className="text-sm text-(--secondary)">
                    {t("Sent by {owner}", { owner: ownerLabel })}
                  </p>
                ) : null}
                {record.signatureTypeLabel ? (
                  <span className="pill pill-neutral">
                    {signingErrorMessage(language, record.signatureTypeLabel)}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:justify-end">
            {documentUrl ? (
              <ShellButton href={documentUrl} inNewTab variant="secondary">
                <FileTextIcon
                  aria-hidden="true"
                  className="size-[1.125rem]"
                  strokeWidth={2.2}
                />
                {t("View document")}
              </ShellButton>
            ) : null}

            {isOwnEnvelope && activeRecord.status === "draft" ? (
              <>
                <ShellButton
                  onClick={() => setActiveModal("delete-draft")}
                  variant="secondary"
                >
                  {t("Delete draft")}
                </ShellButton>
                <ShellButton href={`/envelopes/${envelopeId}/prepare`}>
                  {t("Continue editing")}
                </ShellButton>
              </>
            ) : null}

            {isOwnEnvelope && activeRecord.status === "sent" ? (
              <>
                <ShellButton
                  onClick={() => setActiveModal("void-envelope")}
                  variant="secondary"
                >
                  {t("Void envelope")}
                </ShellButton>
                <ShellButton
                  disabled={!activeSigner || reminderLimited}
                  loading={isSendingReminder}
                  onClick={handleSendReminder}
                >
                  {t("Send reminder")}
                </ShellButton>
              </>
            ) : null}

            {activeRecord.status === "completed" ? (
              <>
                <ShellButton
                  onClick={() => handleDownload("evidence")}
                  variant="secondary"
                >
                  {t("Download certificate")}
                </ShellButton>
                <ShellButton onClick={() => handleDownload("signed")}>
                  <DownloadIcon
                    aria-hidden="true"
                    className="size-[1.125rem]"
                    strokeWidth={2.2}
                  />
                  {t("Download signed PDF")}
                </ShellButton>
              </>
            ) : null}

            {activeRecord.status === "declined" ||
            activeRecord.status === "voided" ? (
              <ShellButton
                onClick={() => handleDownload("evidence")}
                variant="secondary"
              >
                {t("Download certificate")}
              </ShellButton>
            ) : null}

            {activeRecord.status !== "draft" ? (
              <>
                {isOwnEnvelope ? (
                  <ShellButton
                    onClick={() => {
                      setActionError(null);
                      setActiveModal("copy-draft");
                    }}
                    variant="secondary"
                  >
                    {t("Copy to new draft")}
                  </ShellButton>
                ) : null}
                <ShellButton
                  onClick={() =>
                    // A file download from an API route, not a page navigation.
                    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                    window.location.assign(
                      `/api/envelopes/${encodeURIComponent(envelopeId)}/audit`,
                    )
                  }
                  variant="secondary"
                >
                  {t("Export audit trail")}
                </ShellButton>
              </>
            ) : null}

            {canDeleteFinished && scheduledDeletion ? (
              <ShellButton
                onClick={() => {
                  setActionError(null);
                  setActiveModal("cancel-deletion");
                }}
                variant="secondary"
              >
                {t("Cancel deletion")}
              </ShellButton>
            ) : null}

            {canDeleteFinished &&
            !scheduledDeletion &&
            (activeRecord.status === "completed" ||
              activeRecord.status === "declined" ||
              activeRecord.status === "voided") ? (
              <ShellButton
                onClick={() => {
                  setActionError(null);
                  setActiveModal("delete-finished");
                }}
                variant="secondary"
              >
                {t("Delete envelope")}
              </ShellButton>
            ) : null}
          </div>
        </div>

        {scheduledDeletion ? (
          <div
            className="mt-4 rounded-xl border border-(--border) bg-(--danger-soft) px-4 py-3 text-sm leading-6 text-(--fg)"
            role="status"
          >
            <p className="font-semibold">
              {t("Scheduled to be deleted on")}{" "}
              <LocalTime
                format="date"
                timestamp={scheduledDeletion.deleteAfter}
              />
            </p>
            <p className="text-(--secondary)">
              {canDeleteFinished
                ? t("{email} asked for it. Any administrator can cancel until then.", { email: scheduledDeletion.requestedByEmail })
                : `An administrator (${scheduledDeletion.requestedByEmail}) asked for it. Download ${describeFilesToKeep(record.status)} before then if you need to keep ${keepPronoun(record.status)}.`}
            </p>
            {scheduledDeletion.reason ? (
              <p className="text-(--secondary)">
                {t("Reason: {reason}", { reason: scheduledDeletion.reason })}
              </p>
            ) : null}
          </div>
        ) : null}

        {reminderHelperText ? (
          <p className="mt-4 text-sm leading-6 text-(--secondary) lg:text-right">
            {reminderHelperText}
          </p>
        ) : null}

        {deadlineText ? (
          <div
            className={`mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${
              isExpired ? "notice notice-danger" : "well px-5 py-3.5"
            }`}
          >
            <p
              className={
                isExpired ? undefined : "text-sm leading-6 text-(--secondary)"
              }
            >
              {deadlineText}
            </p>
            {isOwnEnvelope ? (
              <button
                className="btn-quiet shrink-0"
                onClick={() => {
                  setActionError(null);
                  setActiveModal("change-deadline");
                }}
                type="button"
              >
                {isExpired ? t("Set a new deadline") : t("Change deadline")}
              </button>
            ) : null}
          </div>
        ) : null}

        {deadline ? (
          <div className="well mt-3 flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-6 text-(--secondary)">
              {remindersText}
            </p>
            {canChangeReminders ? (
              <button
                className="btn-quiet shrink-0"
                onClick={() => {
                  setActionError(null);
                  setActiveModal("change-reminders");
                }}
                type="button"
              >
                {t("Change reminders")}
              </button>
            ) : null}
          </div>
        ) : null}

        {savedTemplateName ? (
          <div
            className={`notice notice-success flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between ${
              deadlineText || deadline ? "mt-3" : "mt-5"
            }`}
            role="status"
          >
            <p>{t("Saved as the template “{name}”.", { name: savedTemplateName })}</p>
            <Link
              className="shrink-0 underline underline-offset-4"
              href="/templates"
            >
              {t("View templates")}
            </Link>
          </div>
        ) : isOwnEnvelope && activeRecord.signers.length > 0 ? (
          <div
            className={`well flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
              deadlineText || deadline ? "mt-3" : "mt-5"
            }`}
          >
            <p className="text-sm leading-6 text-(--secondary)">
              {t("Send this kind of document often? Keep its fields and signing order as a template.")}
            </p>
            <button
              className="btn-quiet shrink-0"
              onClick={() => {
                setActionError(null);
                setActiveModal("save-template");
              }}
              type="button"
            >
              {t("Save as template")}
            </button>
          </div>
        ) : null}

        {actionError ? (
          <div className="notice notice-danger mt-5" role="alert">
            {signingErrorMessage(language, actionError)}
          </div>
        ) : null}
      </section>

      <section
        className="grid gap-5 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]"
        data-animate="enter"
        data-animate-delay="1"
      >
        <article className="panel p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-(--fg)">{t("Signers")}</h2>
            <span className="pill pill-neutral">
              {t("{count} total", { count: activeRecord.signers.length })}
            </span>
          </div>

          <ol className="mt-4 space-y-3">
            {activeRecord.signers.map((signer, index) => {
              const palette =
                signer.color && signer.tint
                  ? { color: signer.color, tint: signer.tint }
                  : getSignerPalette(index);
              const StatusIcon = signerStatusIcons[signer.status];

              return (
                <li className="well p-4" key={signer.id}>
                  <div className="flex items-start gap-3.5">
                    <span
                      aria-hidden="true"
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

                        <div className="flex items-center gap-2 sm:flex-col sm:items-end sm:gap-1.5">
                          <span
                            className={`pill ${signerStatusPillClasses[signer.status]}`}
                          >
                            <StatusIcon
                              aria-hidden="true"
                              className="size-3.5"
                              strokeWidth={2.6}
                            />
                            {signer.role === "approver" &&
                            signer.status === "signed"
                              ? t("Approved")
                              : signer.role === "approver" &&
                                  signer.status === "declined"
                                ? t("Rejected")
                                : signingErrorMessage(language, signerStatusLabelMap[signer.status])}
                          </span>
                          {signer.statusDetail ? (
                            <p className="text-xs text-(--tertiary)">
                              {signingErrorMessage(language, signer.statusDetail.label)}
                              {signer.statusDetail.timestamp !== undefined ? (
                                <>
                                  {" "}
                                  <LocalTime
                                    format="shortDate"
                                    timestamp={signer.statusDetail.timestamp}
                                  />
                                </>
                              ) : null}
                            </p>
                          ) : null}
                          {isOwnEnvelope &&
                          activeRecord.status === "sent" &&
                          !record.part11 &&
                          (signer.status === "waiting" ||
                            signer.status === "pending") ? (
                            <button
                              className="btn-quiet inline-flex items-center gap-1.5"
                              onClick={() => {
                                setActionError(null);
                                setCorrectingSigner(signer);
                                setActiveModal("correct-signer");
                              }}
                              type="button"
                            >
                              <PencilIcon
                                aria-hidden="true"
                                className="size-3.5"
                                strokeWidth={2.4}
                              />
                              {t("Change")}
                            </button>
                          ) : null}
                        </div>
                      </div>

                      <p className="mt-2 text-sm leading-6 text-(--secondary)">
                        {signingErrorMessage(language, signer.metaLabel)}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {record.copyRecipients && record.copyRecipients.length > 0 ? (
            <div className="mt-6">
              <h3 className="text-[0.9375rem] font-extrabold text-(--fg)">
                {t("Receives a copy")}
              </h3>
              <p className="mt-1 text-sm leading-6 text-(--secondary)">
                {signingErrorMessage(language, describeCopyRecipientDelivery(activeRecord.status))}
              </p>
              <ul className="mt-3 space-y-2">
                {record.copyRecipients.map((recipient) => (
                  <li className="well px-4 py-3" key={recipient.id}>
                    <p className="truncate text-[0.9375rem] font-bold text-(--fg)">
                      {recipient.name}
                    </p>
                    <p className="truncate text-sm text-(--secondary)">
                      {recipient.email}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </article>

        <article className="panel p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-(--fg)">{t("Timeline")}</h2>
            <span className="pill pill-neutral">
              {t("{count} events", { count: activeRecord.timeline.length })}
            </span>
          </div>

          <ol className="mt-5 space-y-5">
            {activeRecord.timeline.map((event, index) => (
              <li className="relative pl-7" key={event.id}>
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-1.5 size-3 rounded-full ring-4 ring-white ${timelineToneClasses[event.tone]}`}
                />
                {index < activeRecord.timeline.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-[5.5px] top-5 h-[calc(100%+0.5rem)] w-px bg-(--border)"
                  />
                ) : null}
                <p className="text-[0.8125rem] font-semibold text-(--tertiary)">
                  <LocalTime
                    format="shortDateTime"
                    timestamp={event.timestamp}
                  />
                </p>
                <p className="mt-0.5 text-sm leading-6 text-(--fg)">
                  {event.deadlineAt === undefined ? (
                    signingErrorMessage(language, event.description)
                  ) : (
                    <>
                      {t("Deadline set to")} <LocalTime timestamp={event.deadlineAt} />
                    </>
                  )}
                </p>
              </li>
            ))}
          </ol>
        </article>
      </section>

      {activeModal === "change-deadline" ? (
        <DeadlineDialog
          delivery={record.delivery}
          errorMessage={actionError}
          expired={isExpired}
          onCancel={() => setActiveModal(null)}
          onConfirm={handleConfirmChangeDeadline}
          processing={isChangingDeadline}
        />
      ) : null}

      {activeModal === "change-reminders" && canChangeReminders ? (
        <RemindersDialog
          errorMessage={actionError}
          initialIntervalDays={reminderIntervalDays}
          onCancel={() => setActiveModal(null)}
          onConfirm={handleConfirmChangeReminders}
          processing={isChangingReminders}
        />
      ) : null}

      {activeModal === "copy-draft" ? (
        <CopyDraftDialog
          errorMessage={actionError}
          onCancel={() => setActiveModal(null)}
          onConfirm={handleConfirmCopyDraft}
          processing={isCopyingDraft}
        />
      ) : null}

      {activeModal === "correct-signer" && correctingSigner ? (
        <CorrectSignerDialog
          email={correctingSigner.email}
          errorMessage={actionError}
          name={correctingSigner.name}
          onCancel={() => {
            setActiveModal(null);
            setCorrectingSigner(null);
          }}
          onConfirm={handleConfirmCorrectSigner}
          processing={isCorrectingSigner}
        />
      ) : null}

      {activeModal === "save-template" ? (
        <SaveTemplateDialog
          canShare={canShareTemplates}
          envelopeId={envelopeId}
          initialName={activeRecord.title}
          onCancel={() => setActiveModal(null)}
          onSaved={(templateName) => {
            setActiveModal(null);
            setSavedTemplateName(templateName);
          }}
          signers={[...activeRecord.signers]
            .sort((left, right) => left.order - right.order)
            .map((signer) => ({
              id: signer.id,
              name: signer.name,
              role: signer.role,
            }))}
        />
      ) : null}

      {activeModal === "delete-draft" ? (
        <ConfirmationDialog
          confirmLabel={t("Delete draft")}
          description={[
            "This draft has not been sent yet.",
            "Deleting it will permanently remove the draft and its placed fields.",
          ]}
          errorMessage={actionError}
          onCancel={() => setActiveModal(null)}
          onConfirm={handleConfirmDeleteDraft}
          processing={isDeletingDraft}
          title={t("Delete this draft?")}
        />
      ) : null}

      {activeModal === "delete-finished" ? (
        <ConfirmationDialog
          confirmDisabled={record.part11 && deleteReason.trim().length === 0}
          confirmLabel={t("Schedule deletion")}
          description={[
            t("The envelope, {files} and its audit trail will be deleted for good in 14 days. Download links already sent to signers will stop working then.", { files: t(record.status === "completed" ? "its signed PDF, its certificate" : "its certificate") }),
            ...(isOwnEnvelope
              ? []
              : [
                  "Its sender is emailed now, with a link to download what they need to keep.",
                ]),
            "Until then any administrator can cancel. The install's audit log records the request, and the deletion with the document's fingerprints.",
          ]}
          errorMessage={actionError}
          onCancel={() => setActiveModal(null)}
          onConfirm={handleConfirmDeleteFinished}
          processing={isDeletingFinished}
          title={t("Schedule this envelope for deletion?")}
        >
          <label className="grid gap-2 text-sm">
            <span className="text-[0.8125rem] font-semibold text-(--secondary)">
              {record.part11 ? t("Reason (required)") : t("Reason (optional)")}
            </span>
            <Textarea
              disabled={isDeletingFinished}
              maxLength={1000}
              onChange={(event) => setDeleteReason(event.target.value)}
              rows={3}
              value={deleteReason}
            />
            <span className="text-xs leading-5 text-(--tertiary)">
              {t("Kept in the install's audit log.")}
            </span>
          </label>
        </ConfirmationDialog>
      ) : null}

      {activeModal === "cancel-deletion" ? (
        <ConfirmationDialog
          confirmLabel={t("Cancel deletion")}
          description={[
            "The envelope stays as it is and will not be deleted.",
            ...(isOwnEnvelope
              ? []
              : [
                  "If its sender was told it would be deleted, they are told it will not.",
                ]),
          ]}
          errorMessage={actionError}
          onCancel={() => setActiveModal(null)}
          onConfirm={handleConfirmCancelDeletion}
          processing={isCancellingDeletion}
          title={t("Cancel this deletion?")}
        />
      ) : null}

      {activeModal === "void-envelope" ? (
        <ConfirmationDialog
          confirmLabel={t("Void envelope")}
          description={[
            "This will cancel the signing process.",
            "Signers who were sent the envelope, including those who already signed, will be told it was voided.",
            "This action cannot be undone.",
          ]}
          confirmDisabled={record.part11 && voidReason.trim().length === 0}
          errorMessage={actionError}
          onCancel={() => setActiveModal(null)}
          onConfirm={handleConfirmVoidEnvelope}
          processing={isVoidingEnvelope}
          title={t("Void this envelope?")}
        >
          <label className="grid gap-2 text-sm">
            <span className="text-[0.8125rem] font-semibold text-(--secondary)">
              {record.part11 ? t("Reason (required)") : t("Reason (optional)")}
            </span>
            <Textarea
              disabled={isVoidingEnvelope}
              maxLength={1000}
              onChange={(event) => setVoidReason(event.target.value)}
              rows={3}
              value={voidReason}
            />
            <span className="text-xs leading-5 text-(--tertiary)">
              {t("Kept in the envelope's audit trail.")}
            </span>
          </label>
        </ConfirmationDialog>
      ) : null}
    </div>
  );
}

type CopyDraftDialogProps = {
  errorMessage?: string | null;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
  processing?: boolean;
};

function CopyDraftDialog({
  errorMessage,
  onCancel,
  onConfirm,
  processing = false,
}: CopyDraftDialogProps) {
  const language = useSigningLanguage();
  const t = useSigningMessages();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !processing) {
          onCancel();
        }
      }}
    >
      <DialogContent className="max-w-md sm:p-8" showCloseButton={false}>
        <div className="space-y-4">
          <DialogHeader className="space-y-3">
            <DialogTitle>{t("Copy to a new draft")}</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-2 text-sm leading-6 text-(--secondary)">
                <p>
                  {t("This starts a new draft with the same document, the same people and the same fields. Nothing that was filled in is copied.")}
                </p>
                <p>
                  {t("Access codes are not copied: they are stored hashed, so they cannot be brought across. You can set new ones before sending.")}
                </p>
                <p>{t("Nobody is emailed, and this envelope is left as it is.")}</p>
              </div>
            </DialogDescription>
          </DialogHeader>

          {errorMessage ? (
            <div className="notice notice-danger" role="alert">
              <p>{signingErrorMessage(language, errorMessage)}</p>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <ShellButton
              disabled={processing}
              onClick={onCancel}
              variant="secondary"
            >
              {t("Cancel")}
            </ShellButton>
            <ShellButton loading={processing} onClick={onConfirm}>
              {processing ? t("Copying...") : t("Copy to new draft")}
            </ShellButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type DeadlineDialogProps = {
  delivery?: EnvelopeDelivery;
  errorMessage?: string | null;
  expired: boolean;
  onCancel: () => void;
  onConfirm: (expiresInDays: number) => void | Promise<void>;
  processing?: boolean;
};

function DeadlineDialog({
  delivery,
  errorMessage,
  expired,
  onCancel,
  onConfirm,
  processing = false,
}: DeadlineDialogProps) {
  const language = useSigningLanguage();
  const t = useSigningMessages();
  const [days, setDays] = useState<number>(DEFAULT_ENVELOPE_DEADLINE_DAYS);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !processing) {
          onCancel();
        }
      }}
    >
      <DialogContent className="max-w-md sm:p-8" showCloseButton={false}>
        <div className="space-y-4">
          <DialogHeader className="space-y-3">
            <DialogTitle>
              {expired ? t("Set a new deadline") : t("Change the deadline")}
            </DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-2 text-sm leading-6 text-(--secondary)">
                <p>{signingErrorMessage(language, describeDeadlineDialogNote({ delivery, expired }))}</p>
              </div>
            </DialogDescription>
          </DialogHeader>

          <label className="grid gap-1.5">
            <span className="text-[0.8125rem] font-semibold text-(--secondary)">
              {t("Signing deadline")}
            </span>
            <select
              autoFocus
              className="field-input"
              disabled={processing}
              onChange={(event) => setDays(Number(event.target.value))}
              value={days}
            >
              {ENVELOPE_DEADLINE_DAY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {t("{days} days from now", { days: option })}
                </option>
              ))}
            </select>
          </label>

          {errorMessage ? (
            <div className="notice notice-danger" role="alert">
              <p>{signingErrorMessage(language, errorMessage)}</p>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <ShellButton
              disabled={processing}
              onClick={onCancel}
              variant="secondary"
            >
              {t("Cancel")}
            </ShellButton>
            <ShellButton loading={processing} onClick={() => onConfirm(days)}>
              {processing ? t("Saving...") : t("Save deadline")}
            </ShellButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type RemindersDialogProps = {
  errorMessage?: string | null;
  initialIntervalDays: number | null;
  onCancel: () => void;
  onConfirm: (intervalDays: number | null) => void | Promise<void>;
  processing?: boolean;
};

function RemindersDialog({
  errorMessage,
  initialIntervalDays,
  onCancel,
  onConfirm,
  processing = false,
}: RemindersDialogProps) {
  const language = useSigningLanguage();
  const t = useSigningMessages();
  const [intervalDays, setIntervalDays] = useState<number | null>(
    initialIntervalDays,
  );
  // An interval set some other way than these choices is still offered.
  const options = [
    ...new Set([
      ...ENVELOPE_REMINDER_DAY_OPTIONS,
      ...(initialIntervalDays === null ? [] : [initialIntervalDays]),
    ]),
  ].sort((left, right) => left - right);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !processing) {
          onCancel();
        }
      }}
    >
      <DialogContent className="max-w-md sm:p-8" showCloseButton={false}>
        <div className="space-y-4">
          <DialogHeader className="space-y-3">
            <DialogTitle>{t("Automatic reminders")}</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-2 text-sm leading-6 text-(--secondary)">
                <p>
                  {t("A reminder goes to the signer whose turn it is when they have not heard from you for this long. Reminders stop once everyone has signed or the deadline passes.")}
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>

          <label className="grid gap-1.5">
            <span className="text-[0.8125rem] font-semibold text-(--secondary)">
              {t("Send a reminder")}
            </span>
            <select
              autoFocus
              className="field-input"
              disabled={processing}
              onChange={(event) =>
                setIntervalDays(
                  event.target.value === "off"
                    ? null
                    : Number(event.target.value),
                )
              }
              value={intervalDays ?? "off"}
            >
              <option value="off">{formatReminderInterval(null, language)}</option>
              {options.map((option) => (
                <option key={option} value={option}>
                  {formatReminderInterval(option, language)}
                </option>
              ))}
            </select>
          </label>

          {errorMessage ? (
            <div className="notice notice-danger" role="alert">
              <p>{signingErrorMessage(language, errorMessage)}</p>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <ShellButton
              disabled={processing}
              onClick={onCancel}
              variant="secondary"
            >
              {t("Cancel")}
            </ShellButton>
            <ShellButton
              loading={processing}
              onClick={() => onConfirm(intervalDays)}
            >
              {processing ? t("Saving...") : t("Save reminders")}
            </ShellButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type CorrectSignerDialogProps = {
  email: string;
  errorMessage?: string | null;
  name: string;
  onCancel: () => void;
  onConfirm: (next: { email: string; name: string }) => void | Promise<void>;
  processing?: boolean;
};

function CorrectSignerDialog({
  email,
  errorMessage,
  name,
  onCancel,
  onConfirm,
  processing = false,
}: CorrectSignerDialogProps) {
  const language = useSigningLanguage();
  const t = useSigningMessages();
  const [nextName, setNextName] = useState(name);
  const [nextEmail, setNextEmail] = useState(email);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !processing) {
          onCancel();
        }
      }}
    >
      <DialogContent className="max-w-md sm:p-8" showCloseButton={false}>
        <div className="space-y-4">
          <DialogHeader className="space-y-3">
            <DialogTitle>{t("Correct this signer")}</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-2 text-sm leading-6 text-(--secondary)">
                <p>
                  {t("The signing link already sent to this person will stop working. If it is their turn, a new invitation goes to the corrected address.")}
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>

          <label className="grid gap-1.5">
            <span className="text-[0.8125rem] font-semibold text-(--secondary)">
              {t("Name")}
            </span>
            <input
              autoFocus
              className="field-input"
              disabled={processing}
              onChange={(event) => setNextName(event.target.value)}
              value={nextName}
            />
          </label>

          <label className="grid gap-1.5">
            <span className="text-[0.8125rem] font-semibold text-(--secondary)">
              {t("Email")}
            </span>
            <input
              className="field-input"
              disabled={processing}
              onChange={(event) => setNextEmail(event.target.value)}
              type="email"
              value={nextEmail}
            />
          </label>

          {errorMessage ? (
            <div className="notice notice-danger" role="alert">
              <p>{signingErrorMessage(language, errorMessage)}</p>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <ShellButton
              disabled={processing}
              onClick={onCancel}
              variant="secondary"
            >
              {t("Cancel")}
            </ShellButton>
            <ShellButton
              loading={processing}
              onClick={() => onConfirm({ email: nextEmail, name: nextName })}
            >
              {processing ? t("Saving...") : t("Save")}
            </ShellButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type ConfirmationDialogProps = {
  children?: ReactNode;
  confirmDisabled?: boolean;
  confirmLabel: string;
  description: readonly string[];
  errorMessage?: string | null;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
  processing?: boolean;
  title: string;
};

function ConfirmationDialog({
  children,
  confirmDisabled = false,
  confirmLabel,
  description,
  errorMessage,
  onCancel,
  onConfirm,
  processing = false,
  title,
}: ConfirmationDialogProps) {
  const language = useSigningLanguage();
  const t = useSigningMessages();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !processing) {
          onCancel();
        }
      }}
    >
      <DialogContent className="max-w-md sm:p-8" showCloseButton={false}>
        <div className="space-y-4">
          <DialogHeader className="space-y-3">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-2 text-sm leading-6 text-(--secondary)">
                {description.map((line) => (
                  <p key={line}>{signingErrorMessage(language, line)}</p>
                ))}
              </div>
            </DialogDescription>
          </DialogHeader>

          {children}

          {errorMessage ? (
            <div className="notice notice-danger" role="alert">
              <p>{signingErrorMessage(language, errorMessage)}</p>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <ShellButton
              disabled={processing}
              onClick={onCancel}
              variant="secondary"
            >
              {t("Cancel")}
            </ShellButton>
            <ShellButton
              disabled={confirmDisabled}
              loading={processing}
              onClick={onConfirm}
              variant="danger"
            >
              {processing ? `${confirmLabel}...` : confirmLabel}
            </ShellButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
