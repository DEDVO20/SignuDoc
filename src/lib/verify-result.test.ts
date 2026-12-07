import assert from "node:assert/strict";
import { test } from "node:test";

import { formatVerifyVerdict } from "./verify-result.ts";

test("the Spanish verdict distinguishes unknown files from verified documents", () => {
  assert.equal(formatVerifyVerdict({ match: false }, "es").heading, "El archivo no coincide.");

  const verdict = formatVerifyVerdict({
    approverCount: 2,
    envelopeDeleted: false,
    envelopeId: "env-1",
    fileKind: "signed-document",
    finishedAt: Date.UTC(2026, 11, 12, 21, 20) / 1000,
    match: true,
    signerCount: 1,
    status: "completed",
    title: "Contrato",
  }, "es");

  assert.equal(verdict.tone, "success");
  assert.match(verdict.heading, /documento firmado.*«Contrato»/);
  assert.match(verdict.detail, /12 de diciembre de 2026.*UTC/);
  assert.match(verdict.detail, /1 firmante y 2 aprobadores/);
});

test("a verified certificate with a deleted envelope can omit its title and dates", () => {
  const verdict = formatVerifyVerdict({
    deletedAt: null,
    envelopeDeleted: true,
    envelopeId: null,
    fileKind: "certificate",
    finishedAt: null,
    match: true,
    status: null,
    title: null,
  }, "es");

  assert.match(verdict.heading, /certificado de auditoría/);
  assert.equal(verdict.detail, "El registro del sobre se eliminó de este sitio.");
  assert.equal(formatVerifyVerdict({ match: false }).heading, "No match.");
});
