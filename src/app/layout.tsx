import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TokenTrim: cut your LLM API bill",
  description:
    "Free tool that shows what you spend on LLM APIs and how much you could save with cheaper models, prompt caching, batch pricing and routing.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
