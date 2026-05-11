import type { Metadata } from "next";
import { Fraunces } from "next/font/google";
import { Nav } from "@/components/nav";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AI Restaurant Pack",
  description: "A team of AI employees for your restaurant — drafts only, owner approves before anything goes live.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fraunces.variable}>
      <body className="min-h-screen bg-stone-50 antialiased">
        <Nav />
        {children}
      </body>
    </html>
  );
}
