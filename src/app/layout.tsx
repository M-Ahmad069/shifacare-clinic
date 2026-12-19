import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Inter_Tight } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const interTight = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"], style: ["normal", "italic"] });

const description = "Book, move or cancel appointments at ShifaCare Family Clinic, Islamabad, by chatting in English or Roman Urdu. Nothing changes until you confirm.";

export const metadata: Metadata = {
  title: { default: "ShifaCare — Appointments, just by asking", template: "%s · ShifaCare" },
  description,
  applicationName: "ShifaCare",
  authors: [{ name: "Team Elaviqo" }],
  openGraph: { type: "website", siteName: "ShifaCare", title: "ShifaCare — Appointments, just by asking.", description, locale: "en_PK" },
  twitter: { card: "summary_large_image", title: "ShifaCare — Appointments, just by asking.", description },
  appleWebApp: { title: "ShifaCare" },
};

export const viewport: Viewport = { themeColor: "#0e0c0a", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${interTight.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
