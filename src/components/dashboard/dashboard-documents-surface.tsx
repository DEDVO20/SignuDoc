import { PlusIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import type { ChangeEventHandler, ReactNode } from "react";

import type { SignerLanguage } from "@/lib/signer-language";
import { signingMessage, type SigningTranslator } from "@/lib/signing-messages";
import { cn } from "@/lib/cn";
import type { DashboardEnvelopeListItem } from "@/lib/envelopes";
import {
  DocumentThumbnail,
  SampleDocumentPage,
} from "@/components/shared/document-thumbnail";
import { ShellButton, StaticShellButton } from "@/components/shared/form-shell";
import { PageHeader } from "@/components/shared/page-header";

export type DashboardShellState = "default" | "empty" | "error";

/**
 * Whose envelopes the dashboard lists: one's own, one's teams' too, or, for
 * an administrator, everyone's.
 */
export type DashboardView = "all" | "mine" | "team";

const dashboardViews: readonly DashboardView[] = ["mine", "team", "all"];

const viewLabels = {
  all: "Everyone's",
  mine: "Mine",
  team: "My team",
} as const;

/** The view named in the address, or one's own envelopes. */
export function parseDashboardView(value: string): DashboardView {
  return dashboardViews.find((view) => view === value) ?? "mine";
}

/** The dashboard's address for one view. */
export function dashboardViewHref(view: DashboardView): string {
  return view === "mine" ? "/dashboard" : `/dashboard?view=${view}`;
}

/** Links to the pages before and after this one, when there are any. */
export type DashboardPagination = {
  newerHref?: string;
  olderHref?: string;
};

export type DashboardFilter =
  "All" | "Draft" | "Sent" | "Completed" | "Declined" | "Voided";

type EnvelopeStatus = "draft" | "sent" | "completed" | "declined" | "voided";

export const filterOptions: readonly DashboardFilter[] = [
  "All",
  "Draft",
  "Sent",
  "Completed",
  "Declined",
  "Voided",
];

export const dashboardStatusFilterMap: Record<
  Exclude<DashboardFilter, "All">,
  EnvelopeStatus
> = {
  Completed: "completed",
  Declined: "declined",
  Draft: "draft",
  Sent: "sent",
  Voided: "voided",
};

const documentsDescription =
  "Track drafts, sent envelopes, and completed agreements in one place.";

const statusLabelMap = {
  completed: "Completed",
  declined: "Declined",
  draft: "Draft",
  sent: "Sent",
  voided: "Voided",
} as const;

const statusPillClasses: Record<EnvelopeStatus, string> = {
  completed: "pill-success",
  declined: "pill-danger",
  draft: "pill-neutral",
  sent: "pill-accent",
  voided: "pill-neutral",
};

type DashboardDocumentsHeaderProps = {
  language?: SignerLanguage;
  interactive?: boolean;
  /** Shown when there is more than one view to choose from. */
  view?: DashboardView;
  /** The views this person can choose from. */
  views?: readonly DashboardView[];
};

type DashboardDocumentsPanelProps = {
  language?: SignerLanguage;
  envelopes: readonly DashboardEnvelopeListItem[];
  filteredEnvelopes: readonly DashboardEnvelopeListItem[];
  interactive?: boolean;
  isError?: boolean;
  onFilterChange?: (filter: DashboardFilter) => void;
  onReset?: () => void;
  onRetry?: () => void;
  onSearchChange?: ChangeEventHandler<HTMLInputElement>;
  pagination?: DashboardPagination;
  searchValue: string;
  selectedFilter: DashboardFilter;
  view?: DashboardView;
};

type EnvelopeGridProps = {
  t: SigningTranslator;
  envelopes: readonly DashboardEnvelopeListItem[];
  interactive: boolean;
};

type NoResultsStateProps = {
  t: SigningTranslator;
  interactive: boolean;
  onReset?: () => void;
};

type ErrorBannerProps = {
  t: SigningTranslator;
  interactive: boolean;
  onRetry?: () => void;
};

export function DashboardDocumentsHeader({
  interactive = true,
  language = "en",
  view,
  views = [],
}: DashboardDocumentsHeaderProps) {
  const t = signingMessage.bind(null, language);
  const label = (
    <>
      <PlusIcon
        aria-hidden="true"
        className="size-[1.125rem]"
        strokeWidth={2.4}
      />
      {t("New envelope")}
    </>
  );

  return (
    <>
      <PageHeader
        action={
          interactive ? (
            <ShellButton href="/envelopes/new">{label}</ShellButton>
          ) : (
            <StaticShellButton>{label}</StaticShellButton>
          )
        }
        description={
          view === "all"
            ? t("Every envelope in your organization, whoever sent it.")
            : view === "team"
              ? t("Your envelopes, and the ones your teammates have sent.")
              : t(documentsDescription)
        }
        title={
          view === "all"
            ? t("All envelopes")
            : view === "team"
              ? t("Team envelopes")
              : t("Documents")
        }
      />
      {view && interactive && views.length > 1 ? (
        <nav aria-label={t("Whose envelopes")} className="segmented self-start">
          {views.map((option) => (
            <Link
              aria-current={view === option ? "page" : undefined}
              className="segmented-item"
              data-active={view === option}
              href={dashboardViewHref(option)}
              key={option}
            >
              {t(viewLabels[option])}
            </Link>
          ))}
        </nav>
      ) : null}
    </>
  );
}

export function DashboardDocumentsPanel({
  envelopes,
  filteredEnvelopes,
  interactive = true,
  language = "en",
  isError = false,
  onFilterChange,
  onReset,
  onRetry,
  onSearchChange,
  pagination,
  searchValue,
  selectedFilter,
  view,
}: DashboardDocumentsPanelProps) {
  const t = signingMessage.bind(null, language);
  const hasSeededEnvelopes = envelopes.length > 0;

  return (
    <section className="space-y-4" data-animate="enter" data-animate-delay="1">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          aria-label={t("Filter documents")}
          className="segmented self-start"
          role="group"
        >
          {filterOptions.map((filter) => {
            const isActive = filter === selectedFilter;

            if (!interactive) {
              return (
                <span
                  className="segmented-item"
                  data-active={isActive}
                  key={filter}
                >
                  {t(filter)}
                </span>
              );
            }

            return (
              <button
                aria-pressed={isActive}
                className="segmented-item"
                key={filter}
                onClick={() => onFilterChange?.(filter)}
                type="button"
              >
                {t(filter)}
              </button>
            );
          })}
        </div>

        {/* Typing narrows what is shown; Enter searches every envelope,
            not only this page. */}
        <SearchForm interactive={interactive}>
          {view && view !== "mine" ? (
            <input name="view" type="hidden" value={view} />
          ) : null}
          <label className="flex min-h-[2.625rem] w-full items-center gap-2.5 rounded-xl bg-white px-3.5 text-(--tertiary) transition focus-within:ring-3 focus-within:ring-ring/50">
            <SearchIcon aria-hidden="true" className="size-4 shrink-0" />
            <input
              aria-label={t("Search by title or email...")}
              className="min-w-0 flex-1 bg-transparent py-2 text-sm text-(--fg) outline-none placeholder:text-(--placeholder)"
              name="q"
              onChange={interactive ? onSearchChange : undefined}
              placeholder={t("Search by title or email...")}
              readOnly={!interactive}
              tabIndex={interactive ? undefined : -1}
              type="search"
              value={searchValue}
            />
          </label>
        </SearchForm>
      </div>

      {isError ? (
        <ErrorBanner t={t} interactive={interactive} onRetry={onRetry} />
      ) : null}

      {filteredEnvelopes.length > 0 ? (
        <EnvelopeGrid t={t} envelopes={filteredEnvelopes} interactive={interactive} />
      ) : hasSeededEnvelopes || searchValue || pagination?.newerHref ? (
        <NoResultsState t={t} interactive={interactive} onReset={onReset} />
      ) : null}

      {!isError && (hasSeededEnvelopes || pagination?.newerHref) ? (
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <p className="text-[0.8125rem] text-(--tertiary)">
            {t("Showing {shown} of {total} envelopes", { shown: filteredEnvelopes.length, total: envelopes.length })}
            {pagination?.newerHref || pagination?.olderHref
              ? t(" on this page")
              : ""}
          </p>
          {interactive && (pagination?.newerHref || pagination?.olderHref) ? (
            <nav aria-label={t("Pages")} className="flex items-center gap-2">
              {pagination.newerHref ? (
                <ShellButton href={pagination.newerHref} variant="secondary">
                  {t("Newer")}
                </ShellButton>
              ) : null}
              {pagination.olderHref ? (
                <ShellButton href={pagination.olderHref} variant="secondary">
                  {t("Older")}
                </ShellButton>
              ) : null}
            </nav>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/** A real form on the dashboard; in the landing page's picture, a box. */
function SearchForm({
  children,
  interactive,
}: {
  children: ReactNode;
  interactive: boolean;
}) {
  const className = "w-full lg:w-[19rem]";

  if (!interactive) {
    return <div className={className}>{children}</div>;
  }

  return (
    <form action="/dashboard" className={className} method="get" role="search">
      {children}
    </form>
  );
}

function ErrorBanner({ interactive, onRetry, t }: ErrorBannerProps) {
  return (
    <div
      className="flex flex-col gap-4 rounded-2xl bg-(--danger-soft) px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      role="alert"
    >
      <p className="text-sm font-semibold text-(--danger)">
        {t("We couldn't load your documents. Please try again.")}
      </p>
      {interactive ? (
        <ShellButton onClick={onRetry} variant="secondary">
          {t("Retry")}
        </ShellButton>
      ) : (
        <StaticShellButton variant="secondary">{t("Retry")}</StaticShellButton>
      )}
    </div>
  );
}

function EnvelopeGrid({ envelopes, interactive, t }: EnvelopeGridProps) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
      {envelopes.map((envelope) => (
        <li className="min-w-0" key={envelope.id}>
          <EnvelopeCard t={t} envelope={envelope} interactive={interactive} />
        </li>
      ))}
      <li className="min-w-0">
        <UploadCard t={t} interactive={interactive} />
      </li>
    </ul>
  );
}

function EnvelopeCard({
  envelope,
  interactive,
  t,
}: {
  envelope: DashboardEnvelopeListItem;
  t: SigningTranslator;
  interactive: boolean;
}) {
  const content = (
    <>
      <span className="flex h-52 items-center justify-center rounded-2xl bg-(--surface) p-3.5 transition group-hover:bg-[#f0f0f6]">
        {interactive ? (
          <DocumentThumbnail envelopeId={envelope.id} title={envelope.title} />
        ) : (
          <SampleDocumentPage seed={envelope.id} />
        )}
      </span>

      <span className="block min-w-0 space-y-1 px-1">
        <span
          className={cn(
            "block truncate text-[0.9375rem] font-bold leading-snug",
            envelope.status === "voided" ? "text-(--tertiary)" : "text-(--fg)",
          )}
          role="heading"
          aria-level={2}
        >
          {envelope.title}
        </span>
        {envelope.senderLabel ? (
          <span className="block truncate text-[0.8125rem] text-(--secondary)">
            <span className="sr-only">{t("Sent by ")}</span>
            {envelope.senderLabel}
          </span>
        ) : null}
        <span className="block truncate text-[0.8125rem] text-(--tertiary)">
          {envelope.contextLine}
        </span>
      </span>

      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-1 pb-0.5">
        <span
          aria-label={`${t("Status")}: ${t(envelope.expired ? "Expired" : statusLabelMap[envelope.status])}`}
          className={cn(
            "pill",
            envelope.expired
              ? "pill-danger"
              : statusPillClasses[envelope.status],
          )}
        >
          {envelope.statusLabel}
        </span>
        <span className="text-xs text-(--tertiary)">
          <span className="sr-only">{t("Created ")}</span>
          {envelope.createdAtLabel}
        </span>
      </span>
    </>
  );
  const className =
    "group panel flex h-full flex-col gap-3.5 rounded-[1.25rem] p-3.5";

  if (!interactive) {
    return <div className={className}>{content}</div>;
  }

  return (
    <Link
      className={cn(
        className,
        "transition hover:-translate-y-0.5 hover:shadow-(--shadow-lift)",
      )}
      href={`/envelopes/${envelope.id}`}
    >
      {content}
    </Link>
  );
}

/** The last tile in the grid: the way to add the next document. */
function UploadCard({ interactive, t }: { interactive: boolean; t: SigningTranslator }) {
  const content = (
    <>
      <span className="inline-flex size-11 items-center justify-center rounded-[0.875rem] bg-(--accent-soft) text-(--accent)">
        <PlusIcon aria-hidden="true" className="size-5" strokeWidth={2.4} />
      </span>
      {t("Upload a PDF")}
    </>
  );
  const className =
    "flex h-full min-h-[17.5rem] flex-col items-center justify-center gap-2.5 rounded-[1.25rem] border-2 border-dashed border-(--border-strong) text-sm font-bold text-(--secondary)";

  if (!interactive) {
    return <div className={className}>{content}</div>;
  }

  return (
    <Link
      className={cn(
        className,
        "transition hover:border-(--accent) hover:bg-(--accent-softer) hover:text-(--accent-ink)",
      )}
      href="/envelopes/new"
    >
      {content}
    </Link>
  );
}

function NoResultsState({ interactive, onReset, t }: NoResultsStateProps) {
  return (
    <div className="panel px-6 py-12 text-center">
      <div className="mx-auto max-w-md space-y-3">
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          {t("No documents match your search")}
        </h2>
        <p className="text-sm leading-6 text-(--secondary)">
          {t("Try a different title, signer email, or status filter.")}
        </p>
        <div className="flex justify-center pt-2">
          {interactive ? (
            <ShellButton onClick={onReset} variant="secondary">
              {t("Reset filters")}
            </ShellButton>
          ) : (
            <StaticShellButton variant="secondary">
              {t("Reset filters")}
            </StaticShellButton>
          )}
        </div>
      </div>
    </div>
  );
}
