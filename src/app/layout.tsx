import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";

import { TooltipProvider } from "@/components/ui/tooltip";
import { getRequestLanguage } from "@/lib/request-language";
import { signingMessage } from "@/lib/signing-messages";

import "./globals.css";
import { notoSansThai } from "./fonts";

const plusJakartaSans = Plus_Jakarta_Sans({
  display: "swap",
  subsets: ["latin"],
  variable: "--font-ui",
  weight: ["400", "500", "600", "700", "800"],
});

export async function generateMetadata(): Promise<Metadata> {
  const language = await getRequestLanguage();

  return {
    title: "SignuDoc",
    description: signingMessage(
      language,
      "Free e-signature software for small businesses. Upload, send, sign — no enterprise circus required.",
    ),
    icons: {
      icon: "/icon.svg",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const language = await getRequestLanguage();

  return (
    <html lang={language}>
      <body
        className={`${plusJakartaSans.variable} ${notoSansThai.variable} antialiased`}
      >
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
