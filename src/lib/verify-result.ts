// Shared public result types and verdict formatting for /verify. Kept free of
// database imports so the Verify form can format verdicts directly on the
// client while unit tests cover the exact wording in Node.

import type { SignerLanguage } from "./signer-language.ts";

export type VerifyFileKind = "signed-document" | "certificate";

export type VerifyEnvelopeStatus = "completed" | "declined" | "voided";

export type VerifyResult =
  | { match: false }
  | {
      /** People who approved or rejected instead of signing. */
      approverCount: number;
      envelopeDeleted: false;
      envelopeId: string;
      fileKind: VerifyFileKind;
      finishedAt: number | null;
      match: true;
      signerCount: number;
      status: VerifyEnvelopeStatus;
      title: string;
    }
  | {
      deletedAt: number | null;
      envelopeDeleted: true;
      envelopeId: string | null;
      fileKind: VerifyFileKind;
      finishedAt: number | null;
      match: true;
      status: VerifyEnvelopeStatus | null;
      title: string | null;
    };

export type VerifyVerdict = {
  detail: string;
  heading: string;
  tone: "danger" | "success";
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "UTC",
});

const spanishDateFormatter = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "UTC",
});

const STATUS_WORDS: Record<VerifyEnvelopeStatus, string> = {
  completed: "completed",
  declined: "declined",
  voided: "voided",
};

function formatUtcTimestamp(timestamp: number): string {
  return `${dateFormatter.format(new Date(timestamp * 1000))} UTC`;
}

export function formatVerifyVerdict(
  result: VerifyResult,
  language: SignerLanguage = "en",
): VerifyVerdict {
  if (language === "es") {
    return formatSpanishVerdict(result);
  }

  if (!result.match) {
    return {
      detail:
        "This site has no record of this exact file. It may be an unsigned copy, have been changed or saved again by another program, come from somewhere else, or belong to a record that has been removed. Check the digital seal in a PDF reader, or ask the sender for their copy.",
      heading: "No match.",
      tone: "danger",
    };
  }

  const fileLabel =
    result.fileKind === "signed-document"
      ? "signed document"
      : "audit certificate";

  if (result.envelopeDeleted) {
    const heading = result.title
      ? `This file is unchanged. It is the ${fileLabel} this site produced for \u201c${result.title}\u201d.`
      : `This file is unchanged. It is the ${fileLabel} this site produced.`;
    const details: string[] = [];

    if (result.status) {
      details.push(
        `The envelope was ${STATUS_WORDS[result.status]}${
          result.finishedAt !== null
            ? ` on ${formatUtcTimestamp(result.finishedAt)}`
            : ""
        }.`,
      );
    }

    details.push(
      result.deletedAt !== null
        ? `Its envelope record was deleted from this site on ${formatUtcTimestamp(result.deletedAt)}.`
        : "Its envelope record has since been deleted from this site.",
    );

    if (result.envelopeId) {
      details.push(`Envelope ID ${result.envelopeId}.`);
    }

    return {
      detail: details.join(" "),
      heading,
      tone: "success",
    };
  }

  return {
    detail: `The envelope was ${STATUS_WORDS[result.status]}${
      result.finishedAt !== null
        ? ` on ${formatUtcTimestamp(result.finishedAt)}`
        : ""
    } with ${result.signerCount} signer${result.signerCount === 1 ? "" : "s"}${
      result.approverCount
        ? ` and ${result.approverCount} approver${result.approverCount === 1 ? "" : "s"}`
        : ""
    }. Envelope ID ${result.envelopeId}.`,
    heading: `This file is unchanged. It is the ${fileLabel} this site produced for \u201c${result.title}\u201d.`,
    tone: "success",
  };
}

function formatSpanishVerdict(result: VerifyResult): VerifyVerdict {
  if (!result.match) {
    return {
      detail:
        "Este sitio no tiene registro de este archivo exacto. Puede ser una copia sin firmar, un archivo modificado o guardado de nuevo, un archivo de otro sitio o un archivo cuyo registro se eliminó. Compruebe el sello digital en un lector de PDF o pida una copia al remitente.",
      heading: "El archivo no coincide.",
      tone: "danger",
    };
  }

  const file = result.fileKind === "signed-document"
    ? "el documento firmado"
    : "el certificado de auditoría";
  const heading = `El archivo está intacto. Es ${file} que generó este sitio${result.title ? ` para «${result.title}»` : ""}.`;
  const timestamp = (seconds: number) =>
    `${spanishDateFormatter.format(new Date(seconds * 1000))} UTC`;
  const status = { completed: "completó", declined: "rechazó", voided: "anuló" };
  const details: string[] = [];

  if (result.status) {
    const date = result.finishedAt === null ? "" : ` el ${timestamp(result.finishedAt)}`;
    details.push(`El sobre se ${status[result.status]}${date}.`);
  }

  if (result.envelopeDeleted) {
    details.push(
      result.deletedAt === null
        ? "El registro del sobre se eliminó de este sitio."
        : `El registro del sobre se eliminó de este sitio el ${timestamp(result.deletedAt)}.`,
    );
  } else {
    const people = [`${result.signerCount} ${result.signerCount === 1 ? "firmante" : "firmantes"}`];
    if (result.approverCount > 0) {
      people.push(`${result.approverCount} ${result.approverCount === 1 ? "aprobador" : "aprobadores"}`);
    }
    details.push(`Participantes del sobre: ${people.join(" y ")}.`);
  }

  if (result.envelopeId) {
    details.push(`ID del sobre: ${result.envelopeId}.`);
  }

  return { detail: details.join(" "), heading, tone: "success" };
}
