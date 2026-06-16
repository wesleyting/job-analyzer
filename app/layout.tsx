import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Job Market Analyzer",
  description: "Analyze, filter, and export job market research."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
