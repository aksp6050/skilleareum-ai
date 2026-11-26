import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/components/LanguageProvider";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import type { Lang } from "@/lib/i18n";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Skilleareum.AI — Learn AI your way, in 37 days",
  description:
    "A personalized AI learning platform: 13 daily mini-games, 20 real AI tools, an AI mentor, and a blockchain career passport.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Logged-in users get their saved language server-side; visitors fall back
  // to localStorage inside LanguageProvider.
  let initialLang: Lang | undefined;
  try {
    const session = await auth();
    const id = (session?.user as { id?: string } | undefined)?.id;
    if (id) {
      const user = await db.user.findUnique({ where: { id: Number(id) } });
      if (user?.lang === "en" || user?.lang === "es") initialLang = user.lang;
    }
  } catch {
    // no session — fine
  }

  return (
    <html lang={initialLang ?? "en"}>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <LanguageProvider initialLang={initialLang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
