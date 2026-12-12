import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { RbacProvider } from "@/lib/rbac";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Blackstart — Grid Capital Governance",
    template: "%s | Blackstart",
  },
  description:
    "Loss disaggregation, liquidity stress modeling, and performance-gated capital governance for Philippine rural electric cooperatives.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-obsidian text-text-primary antialiased">
        <RbacProvider>
          <AppShell>{children}</AppShell>
        </RbacProvider>
      </body>
    </html>
  );
}
