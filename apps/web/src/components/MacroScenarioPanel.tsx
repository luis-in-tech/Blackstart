"use client";

import { useEffect, useState, type SubmitEvent } from "react";
import { BookmarkPlus, Database, History, Play } from "lucide-react";
import { getCsrfHeaders } from "@/lib/csrf-client";
import type { MacroRunRecord } from "@/lib/governance-store";
import { formatManilaTimestamp, formatPHPCompact } from "@/lib/ph-format";
import { useBlackstartRbac } from "@/lib/rbac";
import type { MacroStressRequest } from "@/lib/schemas";

interface MacroScenarioPanelProps {
  currentParams: MacroStressRequest;
  onLoadParams: (params: MacroStressRequest) => void;
}

function alertBadgeClass(status: string): string {
  if (status === "RED ALERT") {
    return "border-red-bleed/45 bg-red-bleed/10 text-red-bleed";
  }
  if (status === "YELLOW ALERT") {
    return "border-amber-alert/45 bg-amber-alert/10 text-amber-alert";
  }
  return "border-emerald-stable/45 bg-emerald-stable/10 text-emerald-stable";
}

export function MacroScenarioPanel({ currentParams, onLoadParams }: MacroScenarioPanelProps) {
  const { user } = useBlackstartRbac();
  const isReadOnly = user?.role === "ERC Compliance Read-Only";

  const [runs, setRuns] = useState<MacroRunRecord[]>([]);
  const [persistence, setPersistence] = useState<"postgres" | "memory">("postgres");
  const [loadingList, setLoadingList] = useState(true);
  const [saving, setSaving] = useState(false);
  const [label, setLabel] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadRuns = async () => {
      try {
        const res = await fetch("/api/v1/macro-runs?limit=15", {
          method: "GET",
          cache: "no-store",
        });
        if (!active) {
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as {
            runs?: MacroRunRecord[];
            persistence?: "postgres" | "memory";
          };
          setRuns(data.runs ?? []);
          if (data.persistence !== undefined) {
            setPersistence(data.persistence);
          }
        }
      } catch {
        if (active) {
          setErrorMsg("Unable to fetch saved macro stress runs.");
        }
      } finally {
        if (active) {
          setLoadingList(false);
        }
      }
    };
    void loadRuns();
    return () => {
      active = false;
    };
  }, []);

  async function handleSaveScenario(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (isReadOnly) {
      return;
    }

    const trimmed = label.trim();
    if (trimmed.length === 0) {
      setErrorMsg("Enter a concise scenario label before saving.");
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/v1/macro-runs", {
        method: "POST",
        headers: getCsrfHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          label: trimmed,
          params: currentParams,
        }),
      });

      const payload = (await res.json()) as { run?: MacroRunRecord; error?: string };
      if (!res.ok || payload.run === undefined) {
        setErrorMsg(payload.error ?? "Failed to save macro scenario.");
        return;
      }

      const savedRun = payload.run;
      setRuns((prev) => [savedRun, ...prev]);
      setLabel("");
      setStatusMsg(`Saved "${savedRun.label}" (${savedRun.gridAlertStatus}).`);
    } catch {
      setErrorMsg("Network error while saving macro stress scenario.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border border-border-hairline bg-panel/94 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-hairline pb-4">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-cyan-live">
            <History className="size-3.5" aria-hidden="true" />
            Executive Stress Scenario Ledger
          </p>
          <h2 className="mt-1 text-base font-semibold text-text-primary">
            Saved Monte Carlo Runs ({runs.length})
          </h2>
          <p className="mt-1 text-xs/relaxed text-text-muted">
            Snapshot slider assumptions to tenant-isolated Postgres records for board review and
            rapid replay across executive shifts.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 border border-border-hairline bg-surface px-2.5 py-1 font-mono text-[11px] text-text-muted">
          <Database className="size-3 text-cyan-live" aria-hidden="true" />
          STORE: {persistence.toUpperCase()} RLS
        </span>
      </div>

      {/* Save Current Scenario Form */}
      {isReadOnly ? (
        <div className="mt-4 border border-border-hairline bg-surface/90 px-3.5 py-2.5 text-xs text-text-muted">
          Signed in under <strong className="text-text-primary">ERC Compliance Read-Only</strong>:
          saved scenarios are viewable below, while new snapshots require an executive or auditor
          session.
        </div>
      ) : (
        <form
          onSubmit={(e) => void handleSaveScenario(e)}
          className="mt-4 flex flex-col gap-3 border border-border-hairline bg-surface/90 p-3.5 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label
              htmlFor="macro-scenario-label"
              className="block font-mono text-xs font-medium text-text-primary"
            >
              Scenario Snapshot Label
            </label>
            <input
              id="macro-scenario-label"
              type="text"
              maxLength={80}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., El Niño 25% + Pax Silica 60% Tap + 65% PSA"
              className="mt-1 w-full border border-border-strong bg-panel px-3 py-2 text-xs text-text-primary outline-none focus:border-cyan-live"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 border border-cyan-live bg-cyan-live px-4 py-2 font-mono text-xs font-semibold text-on-accent hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            <BookmarkPlus className="size-3.5" aria-hidden="true" />
            <span>{saving ? "Saving..." : "Save Snapshot"}</span>
          </button>
        </form>
      )}

      {errorMsg !== null ? (
        <p role="alert" className="mt-3 border border-red-bleed/45 bg-red-bleed/10 px-3 py-2 text-xs text-red-bleed">
          {errorMsg}
        </p>
      ) : null}

      {statusMsg !== null ? (
        <p role="status" className="mt-3 border border-emerald-stable/45 bg-emerald-stable/10 px-3 py-2 text-xs text-emerald-stable">
          {statusMsg}
        </p>
      ) : null}

      {/* Saved Runs Table */}
      <div className="mt-4 overflow-x-auto">
        {loadingList ? (
          <p className="py-4 font-mono text-xs text-text-muted">
            Loading persisted stress scenarios...
          </p>
        ) : runs.length === 0 ? (
          <p className="border border-border-hairline bg-surface/60 px-4 py-5 text-center text-xs text-text-muted">
            No saved macro stress scenarios recorded yet. Adjust the sliders above and save your
            first baseline snapshot.
          </p>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-strong font-mono text-[11px] uppercase tracking-wider text-text-muted">
                <th className="py-2.5 pr-4">SCENARIO LABEL</th>
                <th className="py-2.5 pr-4">SLIDER INPUTS</th>
                <th className="py-2.5 pr-4">SAFE CAPEX (P50)</th>
                <th className="py-2.5 pr-4">PAX / ILP</th>
                <th className="py-2.5 pr-4">GRID STATUS</th>
                <th className="py-2.5 pr-4">LOGGED BY (PHT)</th>
                <th className="py-2.5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline">
              {runs.map((run) => (
                <tr key={run.id} className="hover:bg-surface/60">
                  <td className="py-2.5 pr-4 font-semibold text-text-primary">{run.label}</td>
                  <td className="tabular-nums-mono py-2.5 pr-4 text-[11px] text-text-muted">
                    Fuel {run.params.fuel_shock_pct >= 0 ? "+" : ""}
                    {run.params.fuel_shock_pct}% · Pax {run.params.pax_silica_grid_tap_pct}% ·
                    Hydro {run.params.el_nino_hydro_derating_pct}% · PSA{" "}
                    {run.params.psa_hedging_coverage_pct}%
                  </td>
                  <td className="tabular-nums-mono py-2.5 pr-4">
                    <div className="font-semibold text-text-primary">
                      {formatPHPCompact(run.capexP50Php)}
                    </div>
                    <div className="text-[11px] text-text-muted">
                      P10 {formatPHPCompact(run.capexP10Php)} · P90{" "}
                      {formatPHPCompact(run.capexP90Php)}
                    </div>
                  </td>
                  <td className="tabular-nums-mono py-2.5 pr-4 text-[11px] text-text-primary">
                    {run.paxSilicaDrawMw} MW / {run.ilpDispatchAdvisoryMw} MW ILP
                  </td>
                  <td className="py-2.5 pr-4 font-mono">
                    <span
                      className={`border px-2 py-0.5 text-[11px] font-semibold ${alertBadgeClass(
                        run.gridAlertStatus,
                      )}`}
                    >
                      {run.gridAlertStatus}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 text-[11px] text-text-muted">
                    <div className="font-medium text-text-primary">{run.createdByName}</div>
                    <div className="tabular-nums-mono">{formatManilaTimestamp(run.createdAt)}</div>
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onLoadParams(run.params)}
                      className="inline-flex items-center gap-1 border border-border-strong bg-panel px-2.5 py-1 font-mono text-[11px] text-text-primary hover:border-cyan-live hover:text-cyan-live"
                    >
                      <Play className="size-3" aria-hidden="true" />
                      <span>Load</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
