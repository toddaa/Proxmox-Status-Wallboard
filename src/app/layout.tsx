import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const TITLE = process.env.NEXT_PUBLIC_TITLE || "Proxmox Wallboard";

// Self-hosted at build time, so the Pi never needs to reach a font CDN at runtime.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: TITLE,
  description: "Homelab monitoring wallboard for Proxmox VE",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
