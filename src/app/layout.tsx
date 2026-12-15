import type { Metadata, Viewport } from "next";
import { Figtree, Fraunces } from "next/font/google";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz", "SOFT"] });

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

export const viewport: Viewport = { themeColor: "#f4f0e6", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${figtree.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
