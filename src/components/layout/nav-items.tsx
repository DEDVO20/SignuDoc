import type { SigningTranslator } from "@/lib/signing-messages";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type ShellNavItem = {
  href: string;
  label: Parameters<SigningTranslator>[0];
};

export const primaryNavItems: ShellNavItem[] = [
  { href: "/dashboard", label: "Documents" },
  { href: "/templates", label: "Templates" },
  { href: "/envelopes/new", label: "New envelope" },
  { href: "/settings", label: "Settings" },
];

export const ChevronLeftIcon = ChevronLeft;

export const ChevronRightIcon = ChevronRight;
