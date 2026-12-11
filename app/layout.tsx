import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { OfflineNotice } from "./components/offline-notice";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SchoolSoft", template: "%s · SchoolSoft" },
  description: "SchoolSoft organization workspace",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html lang={locale} className="antialiased">
      <body>
        <OfflineNotice />
        {children}
      </body>
    </html>
  );
}
