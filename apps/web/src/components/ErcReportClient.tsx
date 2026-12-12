"use client";

import { useEffect, useId, useState } from "react";
import { Download, FileText, Lock, Printer, ShieldCheck } from "lucide-react";
import { ErcSignoffPanel } from "@/components/ErcSignoffPanel";
import { buildErcReport, currentManilaReportPeriod } from "@/lib/erc-report";
import {
  formatManilaTimestamp,
  formatPHP,
  formatPHPCompact,
  MERALCO_BENCHMARK_DSL_PCT,
} from "@/lib/ph-format";
import { useBlackstartRbac } from "@/lib/rbac";

function dominantDriverBadgeClass(driver: string): string {
  if (driver === "NON_TECHNICAL_PILFERAGE") {
    return "border-amber-alert/35 bg-amber-alert/10 text-amber-alert";
  }
  if (driver === "TECHNICAL_OVERLOAD") {
    return "border-cyan-live/35 bg-cyan-live/12 text-cyan-live";
  }
  return "border-emerald-stable/35 bg-emerald-stable/10 text-emerald-stable";
}

export function ErcReportClient() {
  const headingId = useId();
  const { user } = useBlackstartRbac();
  const [generatedAt, setGeneratedAt] = useState<string>("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setGeneratedAt(formatManilaTimestamp(new Date()));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const {
    rows,
    topFeeders,
    tranches,
    portfolioPurchased,
    portfolioMonthlyBleed,
    portfolioDsl,
    lockedAllocation,
  } = buildErcReport();

  function handleExportFilingJson(): void {
    const reportPeriod = currentManilaReportPeriod();
    const payload = {
      reportPeriod,
      generatedAtManila: formatManilaTimestamp(new Date()),
      preparedFor: user?.organizationName ?? "Distribution Utility Portfolio Sponsor",
      posture: "read-only-air-gapped",
      complianceStandard: "ERC Distribution System Loss Segregation & RA 10173",
      portfolioSummary: {
        portfolioPurchasedKwh: Math.round(portfolioPurchased),
        portfolioDslPct: Number(portfolioDsl.toFixed(2)),
        meralcoBenchmarkDslPct: MERALCO_BENCHMARK_DSL_PCT,
        aboveCapMonthlyPhp: Math.round(portfolioMonthlyBleed),
        aboveCapAnnualPhp: Math.round(portfolioMonthlyBleed * 12),
        lockedTrancheAllocationPhp: lockedAllocation,
      },
      ecSegregation: rows,
      topFeeders,
      tranches: tranches.map((item) => ({
        ecCode: item.ecCode,
        trancheNumber: item.trancheNumber,
        milestoneName: item.milestoneName,
        allocatedPhp: item.allocatedPhp,
        rolling3MoDslPct: item.rolling3MoDslPct,
        targetDslPct: item.targetDslPct,
        dataConfidenceScore: item.dataConfidenceScore,
        collectionEfficiencyPct: item.collectionEfficiencyPct,
        gateStatus: item.gate.status,
        gateReasons: item.gate.reasons,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `blackstart-erc-loss-segregation-${reportPeriod}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const cell =
    "border-b border-r last:border-r-0 border-[rgba(148,163,184,0.12)] px-3 py-2.5 print:border-gray-400";
  const head =
    "border-b border-r last:border-r-0 border-[rgba(148,163,184,0.14)] bg-surface-elevated px-3 py-2.5 font-mono text-[11px] font-medium tracking-wider text-text-muted print:border-gray-400 print:bg-gray-100 print:text-black";

  return (
    <article aria-labelledby={headingId} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[rgba(148,163,184,0.14)] pb-5 sm:flex-row sm:items-start print:border-gray-400">
        <div className="space-y-2">
          <span className="font-mono text-xs text-cyan-live print:text-black">
            MODULE E · ERC COMPLIANCE FILING
          </span>
          <h1
            id={headingId}
            className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl print:text-black"
          >
            Distribution System Loss Segregation Report
          </h1>
          <p className="max-w-3xl text-sm text-text-muted print:text-black">
            Technical vs non-technical loss segregation, above-cap unrecovered cost, and capital
            tranche gate status for the partner electric cooperative portfolio.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-live/45 bg-cyan-live/15 px-3.5 py-2 font-mono text-xs font-semibold text-cyan-live transition-colors hover:bg-cyan-live/25"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save as PDF / Print</span>
          </button>
          <button
            type="button"
            onClick={handleExportFilingJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.22)] bg-surface px-3.5 py-2 font-mono text-xs font-medium text-text-primary transition-colors hover:border-cyan-live/45 hover:bg-surface-elevated"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export ERC Filing JSON</span>
          </button>
        </div>
      </div>

      {/* Metadata strip */}
      <dl className="grid gap-3 rounded-xl border border-[rgba(148,163,184,0.14)] bg-surface/85 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4 print:rounded-none print:border-gray-400 print:bg-transparent">
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-wider text-text-muted print:text-black">
            Prepared for
          </dt>
          <dd className="mt-1 font-medium text-text-primary print:text-black">
            {user?.organizationName ?? "Distribution Utility Portfolio Sponsor"}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-wider text-text-muted print:text-black">
            Generated
          </dt>
          <dd className="tabular-nums-mono mt-1 font-medium text-text-primary print:text-black">
            {generatedAt || "—"}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-wider text-text-muted print:text-black">
            Billing basis
          </dt>
          <dd className="mt-1 font-medium text-text-primary print:text-black">
            Monthly feeder energy input vs billed kWh
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-wider text-text-muted print:text-black">
            Posture
          </dt>
          <dd className="mt-1 inline-flex items-center gap-1.5 font-mono font-medium text-emerald-stable print:text-black">
            <ShieldCheck className="h-3.5 w-3.5 print:hidden" aria-hidden="true" />
            <span>Read-only, air-gapped from OT</span>
          </dd>
        </div>
      </dl>

      {/* Synthetic Dataset Disclosure Banner */}
      <p className="rounded-xl border border-amber-alert/35 bg-amber-alert/10 px-4 py-2.5 text-xs text-amber-alert print:rounded-none print:border-gray-500 print:bg-transparent print:text-black">
        Synthetic demonstration dataset. Cooperative names are used for illustration only; every
        figure below is generated and does not describe any cooperative&apos;s actual performance.
      </p>

      {/* 4 Portfolio KPI Cards */}
      <section aria-label="Portfolio summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "PORTFOLIO DSL (ENERGY-WEIGHTED)",
            value: `${portfolioDsl.toFixed(2)}%`,
            tone: "text-text-primary",
          },
          {
            label: "MERALCO BENCHMARK",
            value: `${MERALCO_BENCHMARK_DSL_PCT}%`,
            tone: "text-emerald-stable",
          },
          {
            label: "ABOVE-CAP COST / MONTH",
            value: formatPHPCompact(portfolioMonthlyBleed),
            tone: "text-amber-alert",
          },
          {
            label: "ABOVE-CAP COST / YEAR",
            value: formatPHPCompact(portfolioMonthlyBleed * 12),
            tone: "text-red-bleed",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="glass-card rounded-xl p-4 print:rounded-none print:border-gray-400 print:bg-transparent"
          >
            <div className="font-mono text-[11px] text-text-muted print:text-black">
              {kpi.label}
            </div>
            <div
              className={`tabular-nums-mono mt-1.5 text-xl font-bold ${kpi.tone} print:text-black`}
            >
              {kpi.value}
            </div>
          </div>
        ))}
      </section>

      {/* Section 1: Loss Segregation by EC */}
      <section aria-labelledby={`${headingId}-seg`} className="space-y-2.5">
        <h2 id={`${headingId}-seg`} className="text-lg font-semibold text-text-primary print:text-black">
          1. Loss segregation by electric cooperative
        </h2>
        <div className="table-region overflow-x-auto rounded-xl border border-[rgba(148,163,184,0.14)] bg-surface/90 print:rounded-none print:border-gray-400 print:bg-transparent">
          <table className="w-full border-collapse text-left text-xs text-text-primary print:text-black">
            <thead>
              <tr>
                <th className={head}>EC</th>
                <th className={head}>ERC CLUSTER / CAP</th>
                <th className={head}>FEEDERS</th>
                <th className={head}>ENERGY INPUT (kWh/mo)</th>
                <th className={head}>TOTAL DSL</th>
                <th className={head}>TECHNICAL</th>
                <th className={head}>NON-TECHNICAL</th>
                <th className={head}>ABOVE CAP</th>
                <th className={head}>UNRECOVERED (PHP/mo)</th>
                <th className={head}>DATA CONFIDENCE</th>
              </tr>
            </thead>
            <tbody className="tabular-nums-mono">
              {rows.map((r) => (
                <tr key={r.ecCode} className="transition-colors hover:bg-surface-elevated/45">
                  <th scope="row" className={`${cell} font-semibold`}>
                    {r.ecCode}
                    <div className="font-sans text-[11px] font-normal text-text-muted print:text-black">
                      {r.ecName}
                    </div>
                  </th>
                  <td className={cell}>
                    {r.ercCluster} / {r.ercCapPct.toFixed(2)}%
                  </td>
                  <td className={cell}>{r.feederCount}</td>
                  <td className={cell}>{Math.round(r.purchasedKwh).toLocaleString("en-PH")}</td>
                  <td className={cell}>{r.totalDslPct.toFixed(2)}%</td>
                  <td className={cell}>{r.technicalPct.toFixed(2)}%</td>
                  <td className={cell}>{r.nonTechnicalPct.toFixed(2)}%</td>
                  <td
                    className={`${cell} whitespace-nowrap font-semibold ${
                      r.excessPct > 0 ? "text-red-bleed print:text-black" : ""
                    }`}
                  >
                    {r.excessPct.toFixed(2)} pp
                  </td>
                  <td className={`${cell} font-semibold`}>{formatPHP(r.monthlyBleedPhp)}</td>
                  <td
                    className={`${cell} font-semibold ${
                      r.dataConfidenceScore < 95
                        ? "text-amber-alert print:text-black"
                        : "text-emerald-stable print:text-black"
                    }`}
                  >
                    {r.dataConfidenceScore.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-text-muted print:text-black">
          Unrecovered cost = max(0, DSL − ERC cap) × energy input × blended generation &amp;
          transmission cost. Losses above the cap cannot be passed on to consumers.
        </p>
      </section>

      {/* Section 2: Top 10 Feeders */}
      <section aria-labelledby={`${headingId}-top`} className="space-y-2.5 print:break-inside-avoid">
        <h2 id={`${headingId}-top`} className="text-lg font-semibold text-text-primary print:text-black">
          2. Top 10 feeders by unrecovered cost (priority CAPEX targets)
        </h2>
        <div className="table-region overflow-x-auto rounded-xl border border-[rgba(148,163,184,0.14)] bg-surface/90 print:rounded-none print:border-gray-400 print:bg-transparent">
          <table className="w-full border-collapse text-left text-xs text-text-primary print:text-black">
            <thead>
              <tr>
                <th className={head}>#</th>
                <th className={head}>FEEDER</th>
                <th className={head}>TOTAL DSL</th>
                <th className={head}>TECH / NON-TECH</th>
                <th className={head}>DOMINANT DRIVER</th>
                <th className={head}>UNRECOVERED (PHP/mo)</th>
              </tr>
            </thead>
            <tbody className="tabular-nums-mono">
              {topFeeders.map((f, idx) => (
                <tr key={f.feeder_code} className="transition-colors hover:bg-surface-elevated/45">
                  <td className={`${cell} text-text-muted print:text-black`}>{idx + 1}</td>
                  <th scope="row" className={`${cell} font-semibold text-cyan-live print:text-black`}>
                    {f.feeder_code}
                  </th>
                  <td className={cell}>{f.total_dsl_pct.toFixed(2)}%</td>
                  <td className={cell}>
                    {f.technical_loss_pct.toFixed(2)}% / {f.non_technical_loss_pct.toFixed(2)}%
                  </td>
                  <td className={cell}>
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold print:border-gray-400 print:bg-transparent print:text-black ${dominantDriverBadgeClass(f.dominant_driver)}`}
                    >
                      {f.dominant_driver.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className={`${cell} font-semibold`}>
                    {formatPHP(f.monthly_unrecovered_bleed_php)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Capital Tranche Gate Status */}
      <section aria-labelledby={`${headingId}-gates`} className="space-y-2.5 print:break-inside-avoid">
        <h2 id={`${headingId}-gates`} className="text-lg font-semibold text-text-primary print:text-black">
          3. Capital tranche gate status
        </h2>
        <div className="table-region overflow-x-auto rounded-xl border border-[rgba(148,163,184,0.14)] bg-surface/90 print:rounded-none print:border-gray-400 print:bg-transparent">
          <table className="w-full border-collapse text-left text-xs text-text-primary print:text-black">
            <thead>
              <tr>
                <th className={head}>EC</th>
                <th className={head}>MILESTONE</th>
                <th className={head}>ALLOCATION</th>
                <th className={head}>DSL / TARGET</th>
                <th className={head}>CONFIDENCE</th>
                <th className={head}>COLLECTION</th>
                <th className={head}>GATE</th>
              </tr>
            </thead>
            <tbody className="tabular-nums-mono">
              {tranches.map((t) => (
                <tr key={t.id} className="transition-colors hover:bg-surface-elevated/45">
                  <th scope="row" className={`${cell} font-semibold`}>
                    {t.ecCode}
                  </th>
                  <td className={`${cell} font-sans`}>{t.milestoneName}</td>
                  <td className={cell}>{formatPHPCompact(t.allocatedPhp)}</td>
                  <td className={cell}>
                    {t.rolling3MoDslPct.toFixed(2)}% / {t.targetDslPct.toFixed(2)}%
                  </td>
                  <td className={cell}>{t.dataConfidenceScore.toFixed(1)}%</td>
                  <td className={cell}>{t.collectionEfficiencyPct.toFixed(1)}%</td>
                  <td className={cell}>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold print:border-gray-400 print:bg-transparent print:text-black ${
                        t.gate.status === "RELEASED"
                          ? "border-emerald-stable/35 bg-emerald-stable/10 text-emerald-stable"
                          : "border-amber-alert/40 bg-amber-alert/10 text-amber-alert"
                      }`}
                    >
                      {t.gate.status === "GATE_LOCKED" && (
                        <Lock className="h-3 w-3 print:hidden" aria-hidden="true" />
                      )}
                      <span>{t.gate.status}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-text-muted print:text-black">
          {formatPHP(lockedAllocation)} of tranche capital is held behind gate locks pending verified
          loss reduction, data confidence ≥ 95%, and collection efficiency ≥ 95%.
        </p>
      </section>

      {/* Section 4: Data Privacy and Method */}
      <section
        aria-labelledby={`${headingId}-privacy`}
        className="glass-card space-y-2 rounded-xl p-5 text-xs text-text-muted print:break-inside-avoid print:rounded-none print:border-gray-400 print:bg-transparent print:text-black"
      >
        <h2 id={`${headingId}-privacy`} className="text-lg font-semibold text-text-primary print:text-black">
          4. Data privacy and method
        </h2>
        <p className="leading-relaxed">
          Consumer account numbers are hashed with SHA-256 and a server-side tenant salt before
          storage or analysis, in line with Republic Act No. 10173 (Data Privacy Act of 2012).
          This report contains no consumer-level personal information.
        </p>
        <p className="leading-relaxed">
          Technical loss is estimated from transformer loading, voltage sag, and power-factor
          penalties; the remainder of total DSL is attributed to non-technical loss. When the
          analytics service is online, feeders are additionally scored with an Isolation Forest
          anomaly model.
        </p>
      </section>

      {/* Section 5: Executive Sign-Off */}
      <section aria-labelledby={`${headingId}-sign`} className="print:break-inside-avoid">
        <h2
          id={`${headingId}-sign`}
          className="flex items-center gap-2 text-lg font-semibold text-text-primary print:text-black"
        >
          <FileText className="h-4 w-4 text-cyan-live print:hidden" aria-hidden="true" />
          <span>5. Executive sign-off</span>
        </h2>
        <ErcSignoffPanel />
      </section>
    </article>
  );
}
