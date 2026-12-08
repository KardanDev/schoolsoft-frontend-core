import type { Metadata } from "next";
import { Providers } from "./providers";
import { OfflineNotice } from "./components/offline-notice";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SchoolSoft", template: "%s · SchoolSoft" },
  description: "SchoolSoft organization workspace",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="antialiased">
      <body>
        <OfflineNotice />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
