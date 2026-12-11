import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AquaSentry — Hyderabad HMWSSB Water Intelligence & SCADA Digital Twin",
  description:
    "AquaSentry — Hyderabad HMWSSB Water Intelligence & SCADA Digital Twin for Non-Revenue Water (NRW) reduction, FAVAD hydraulic optimization, and Isolation Forest leak detection across the 12,304 km metro network.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} antialiased bg-[#020b18] text-[#e8f4fd]`}>{children}</body>
    </html>
  );
}
