import type { Metadata } from "next";
import { DM_Sans, Sora } from "next/font/google";
import { connection } from "next/server";
import { SessionProvider } from "@/components/providers/SessionProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { FormMessages } from "@/components/forms/FormMessages";
import { InlineScript } from "@/components/InlineScript";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { getAppSettings } from "@/lib/settings";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "StockDesk | Inventory Management",
  description: "Elegant inventory management with roles, permissions, and branding",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Read the Admin's color scheme on every request, never at build time.
  await connection();
  const { colorScheme } = await getAppSettings();

  return (
    <html
      lang="en"
      data-scheme={colorScheme}
      className={`${dmSans.variable} ${sora.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        <InlineScript html={THEME_INIT_SCRIPT} />
      </head>
      <body className="min-h-full antialiased" suppressHydrationWarning>
        <ThemeProvider>
          <SessionProvider>{children}</SessionProvider>
          <FormMessages />
        </ThemeProvider>
      </body>
    </html>
  );
}
