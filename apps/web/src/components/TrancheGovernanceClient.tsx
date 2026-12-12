"use client";

import { useId, useState } from "react";
import { Download, Lock, Printer, ShieldCheck } from "lucide-react";
import { formatManilaTimestamp, formatPHP, formatPHPCompact } from "@/lib/ph-format";
import { evaluateTranches } from "@/lib/tranche-evaluation";
import { TrancheDecisionLog } from "@/components/TrancheDecisionLog";

export function TrancheGovernanceClient() {
  const headingId = useId();
  const tableCaptionId = useId();

  const [softwareCapexOutlayPhp, setSoftwareCapexOutlayPhp] = useState(145_000_000);
  const [simulatedConfidenceOverride, setSimulatedConfidenceOverride] = useState<number | null>(
    null,
  );
  const [simulatedCollectionOverride, setSimulatedCollectionOverride] = useState<number | null>(
    null,
  );

  const evaluatedRows = evaluateTranches({
    confidenceOverride: simulatedConfidenceOverride,
    collectionOverride: simulatedCollectionOverride,
  });

  const totalAnnualRecoveredPhp = evaluatedRows.reduce(
    (acc, item) => acc + item.annualRecoverablePhp,
    0,
  );
  const netFirstYearGainPhp = totalAnnualRecoveredPhp - softwareCapexOutlayPhp;
  const roiMultiple =
    softwareCapexOutlayPhp > 0 ? totalAnnualRecoveredPhp / softwareCapexOutlayPhp : 0;

  function handleExportErcReport(): void {
    const report = {
      generatedAtManila: formatManilaTimestamp(new Date()),
      posture: "read-only-air-gapped",
      complianceStandard: "ERC Distribution System Loss Segregation & RA 10173",
      tranches: evaluatedRows.map((row) => ({
        ecCode: row.ecCode,
        milestone: row.milestoneName,
        allocatedPhp: row.allocatedPhp,
        targetDslPct: row.targetDslPct,
        rolling3MoDslPct: row.rolling3MoDslPct,
        dataConfidenceScore: row.effectiveConfidence,
        collectionEfficiencyPct: row.effectiveCollection,
        gateStatus: row.gate.status,
        gateReasons: row.gate.reasons,
      })),
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "blackstart-erc-dsl-audit-summary.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section aria-labelledby={headingId} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-border-hairline pb-5 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-xs text-cyan-live">
            MODULE D · PERFORMANCE-GATED CAPITAL TRANCHE GOVERNANCE
          </span>
          <h1 id={headingId} className="mt-1 font-display text-2xl font-bold tracking-tight text-text-primary">
            JV Management Contract Milestones &amp; Automated Gate Locks
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Programmatically locks provincial CAPEX disbursements when EC Data Confidence &lt; 95%,
            Collection Efficiency &lt; 95%, or 3-month rolling DSL misses contracted targets.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportErcReport}
            className="inline-flex items-center gap-1.5 border border-cyan-live bg-cyan-live px-3.5 py-2 font-mono text-xs font-semibold text-on-accent hover:bg-accent-hover"
          >
            <Download className="size-3.5" aria-hidden="true" />
            <span>Export ERC Audit JSON</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 border border-border-strong bg-panel px-3.5 py-2 font-mono text-xs text-text-primary hover:bg-surface"
          >
            <Printer className="size-3.5" aria-hidden="true" />
            <span>Print Summary</span>
          </button>
        </div>
      </div>

      {/* First-Year ROI Calculator + Gate Lock Override Simulator */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="border border-border-hairline bg-surface/90 p-5 lg:col-span-7">
          <h2 className="text-sm font-semibold text-text-primary">
            First-Year Turnaround ROI Calculator (PHP)
          </h2>
          <div className="mt-4">
            <div className="flex justify-between text-xs">
              <label htmlFor="roi-outlay" className="text-text-muted">
                Year-1 Blackstart Software &amp; Metering CAPEX Outlay
              </label>
              <span className="tabular-nums-mono font-semibold text-cyan-live">
                {formatPHP(softwareCapexOutlayPhp)}
              </span>
            </div>
            <input
              id="roi-outlay"
              type="range"
              min={50_000_000}
              max={600_000_000}
              step={5_000_000}
              value={softwareCapexOutlayPhp}
              onChange={(e) => setSoftwareCapexOutlayPhp(Number(e.target.value))}
              className="mt-2 w-full accent-cyan-live"
            />
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="border border-border-hairline bg-panel/94 p-3.5">
              <div className="font-mono text-[11px] text-text-muted">RECOVERABLE LOSS CASHFLOW</div>
              <div className="tabular-nums-mono mt-1 text-lg font-bold text-emerald-stable">
                {formatPHPCompact(totalAnnualRecoveredPhp)}/yr
              </div>
            </div>
            <div className="border border-border-hairline bg-panel/94 p-3.5">
              <div className="font-mono text-[11px] text-text-muted">NET YEAR-1 GAIN</div>
              <div className="tabular-nums-mono mt-1 text-lg font-bold text-cyan-live">
                {formatPHPCompact(netFirstYearGainPhp)}
              </div>
            </div>
            <div className="border border-border-hairline bg-panel/94 p-3.5">
              <div className="font-mono text-[11px] text-text-muted">ROI MULTIPLE</div>
              <div className="tabular-nums-mono mt-1 text-lg font-bold text-text-primary">
                {roiMultiple.toFixed(2)}x
              </div>
            </div>
          </div>
        </div>

        <div className="border border-border-hairline bg-surface/90 p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold text-text-primary">
            Audit Gate Confidence Simulator
          </h2>
          <p className="mt-1 text-xs text-text-muted">
            Verify programmatic disbursement lock when EC billing integrity drops below 95.0%.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSimulatedConfidenceOverride(null)}
              className="border border-border-strong bg-panel px-3 py-1.5 font-mono text-xs text-text-primary hover:border-cyan-live"
            >
              Use Live EC Scores
            </button>
            <button
              type="button"
              onClick={() => setSimulatedConfidenceOverride(89.5)}
              className="border border-red-bleed/45 bg-red-bleed/10 px-3 py-1.5 font-mono text-xs text-red-bleed hover:bg-red-bleed/20"
            >
              Simulate 89.5% (Force Lock)
            </button>
            <button
              type="button"
              onClick={() => setSimulatedConfidenceOverride(97.5)}
              className="border border-emerald-stable/45 bg-emerald-stable/10 px-3 py-1.5 font-mono text-xs text-emerald-stable hover:bg-emerald-stable/20"
            >
              Simulate 97.5% Audit Pass
            </button>
          </div>

          <div className="mt-5 border-t border-border-hairline pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-text-primary">
              Collection Efficiency Gate Simulator
            </h3>
            <p className="mt-1 text-xs text-text-muted">
              Locks capital tranches whenever cooperative billing collection drops below 95.0%.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSimulatedCollectionOverride(null)}
                className="border border-border-strong bg-panel px-3 py-1.5 font-mono text-xs text-text-primary hover:border-cyan-live"
              >
                Use Live Collection Scores
              </button>
              <button
                type="button"
                onClick={() => setSimulatedCollectionOverride(91.5)}
                className="border border-red-bleed/45 bg-red-bleed/10 px-3 py-1.5 font-mono text-xs text-red-bleed hover:bg-red-bleed/20"
              >
                Simulate 91.5% (Force Lock)
              </button>
              <button
                type="button"
                onClick={() => setSimulatedCollectionOverride(96.5)}
                className="border border-emerald-stable/45 bg-emerald-stable/10 px-3 py-1.5 font-mono text-xs text-emerald-stable hover:bg-emerald-stable/20"
              >
                Simulate 96.5% Collection Pass
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Responsive Tranche Governance Table */}
      <div className="border border-border-hairline bg-panel/94 p-5">
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="table-region"
        >
          <table className="responsive-grid-table w-full border-collapse text-left text-xs">
            <caption
              id={tableCaptionId}
              className="mb-3 text-left text-sm font-semibold text-text-primary"
            >
              Partner EC Tranche Disbursement Matrix
            </caption>
            <thead>
              <tr className="border-b border-border-hairline bg-surface-elevated font-mono text-[11px] text-text-muted">
                <th className="py-2.5 pl-2 pr-4">EC</th>
                <th className="py-2.5 pr-4">MILESTONE</th>
                <th className="py-2.5 pr-4">ALLOCATION (PHP)</th>
                <th className="py-2.5 pr-4">ROLLING DSL / TARGET</th>
                <th className="py-2.5 pr-4">CONFIDENCE</th>
                <th className="py-2.5 pr-4">COLLECTION</th>
                <th className="py-2.5 pr-4">GATE STATUS</th>
                <th className="py-2.5 pr-2">RULE EVALUATION</th>
              </tr>
            </thead>
            <tbody>
              {evaluatedRows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-border-subtle text-text-primary hover:bg-surface/70"
                >
                  <th scope="row" className="py-2.5 pr-4 font-mono font-semibold text-cyan-live">
                    {row.ecCode}
                  </th>
                  <td data-label="Milestone" className="py-2.5 pr-4">
                    {row.milestoneName}
                  </td>
                  <td data-label="Allocation" className="tabular-nums-mono py-2.5 pr-4">
                    {formatPHP(row.allocatedPhp)}
                  </td>
                  <td data-label="Rolling / Target" className="tabular-nums-mono py-2.5 pr-4">
                    {row.rolling3MoDslPct.toFixed(2)}% / {row.targetDslPct.toFixed(2)}%
                  </td>
                  <td data-label="Confidence" className="tabular-nums-mono py-2.5 pr-4">
                    {row.effectiveConfidence.toFixed(1)}%
                  </td>
                  <td data-label="Collection" className="tabular-nums-mono py-2.5 pr-4">
                    {row.effectiveCollection.toFixed(1)}%
                  </td>
                  <td data-label="Gate" className="py-2.5 pr-4 font-mono">
                    {row.gate.status === "RELEASED" ? (
                      <span className="inline-flex items-center gap-1 text-emerald-stable">
                        <ShieldCheck className="size-3.5" aria-hidden="true" />
                        RELEASED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-alert">
                        <Lock className="size-3.5" aria-hidden="true" />
                        GATE_LOCKED
                      </span>
                    )}
                  </td>
                  <td data-label="Rule" className="py-2.5 text-text-muted">
                    {row.gate.reasons.length === 0
                      ? "All milestone & confidence gates passed."
                      : row.gate.reasons.join(" · ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <TrancheDecisionLog
        confidenceOverride={simulatedConfidenceOverride}
        collectionOverride={simulatedCollectionOverride}
      />
    </section>
  );
}
