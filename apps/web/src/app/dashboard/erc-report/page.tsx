import type { Metadata } from "next";
import { ErcReportClient } from "@/components/ErcReportClient";

export const metadata: Metadata = {
  title: "ERC System Loss Segregation Report — Blackstart",
};

export default function ErcReportPage() {
  return <ErcReportClient />;
}
