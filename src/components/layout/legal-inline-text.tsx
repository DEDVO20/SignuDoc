import Link from "next/link";
import { Fragment } from "react";

import type { LegalInlinePart } from "@/lib/legal";
import type { SignerLanguage } from "@/lib/signer-language";
import { signingErrorMessage } from "@/lib/signing-messages";

const legalLinkClassName =
  "font-semibold text-(--accent-ink) underline decoration-[rgb(var(--accent-rgb)/0.35)] underline-offset-4";

export function LegalInlineText({
  language = "en",
  parts,
}: {
  language?: SignerLanguage;
  parts: readonly LegalInlinePart[];
}) {
  return (
    <>
      {parts.map((part, index) => {
        if (part.type === "text") {
          return (
            <Fragment key={index}>
              {signingErrorMessage(language, part.text)}
            </Fragment>
          );
        }

        if (part.type === "email") {
          return (
            <a className={legalLinkClassName} href={part.href} key={index}>
              {part.address}
            </a>
          );
        }

        return (
          <Link className={legalLinkClassName} href={part.href} key={index}>
            {signingErrorMessage(language, part.label)}
          </Link>
        );
      })}
    </>
  );
}
