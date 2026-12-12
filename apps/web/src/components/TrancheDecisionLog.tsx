"use client";

import { useEffect, useState, type SubmitEvent } from "react";
import { ClipboardCheck, Database, History, Lock, ShieldCheck } from "lucide-react";
import { getCsrfHeaders } from "@/lib/csrf-client";
import type { GateEvaluationRecord } from "@/lib/governance-store";
import { formatManilaTimestamp, formatPHPCompact } from "@/lib/ph-format";
import { useBlackstartRbac } from "@/lib/rbac";

interface TrancheDecisionLogProps {
  confidenceOverride: number | null;
  collectionOverride: number | null;
}

export function TrancheDecisionLog({
  confidenceOverride,
  collectionOverride,
}: TrancheDecisionLogProps) {
  const { user } = useBlackstartRbac();
  const isReadOnly = user?.role === "ERC Compliance Read-Only";
  const isSimulated = confidenceOverride !== null || collectionOverride !== null;

  const [evaluations, setEvaluations] = useState<GateEvaluationRecord[]>([]);
  const [persistence, setPersistence] = useState<"postgres" | "memory">("postgres");
  const [loadingList, setLoadingList] = useState(true);
  const [recording, setRecording] = useState(false);
  const [scenarioNote, setScenarioNote] = useState("");
  const [expandedEvalId, setExpandedEvalId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadEvaluations = async () => {
      try {
        const res = await fetch("/api/v1/tranche-decisions?limit=15", {
          method: "GET",
          cache: "no-store",
        });
        if (!active) {
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as {
            evaluations?: GateEvaluationRecord[];
            persistence?: "postgres" | "memory";
          };
          const loaded = data.evaluations ?? [];
          setEvaluations(loaded);
          if (loaded[0] !== undefined) {
            setExpandedEvalId(loaded[0].evaluationId);
          }
          if (data.persistence !== undefined) {
            setPersistence(data.persistence);
          }
        }
      } catch {
        if (active) {
          setErrorMsg("Unable to load tranche gate decision log.");
        }
      } finally {
        if (active) {
          setLoadingList(false);
        }
      }
    };
    void loadEvaluations();
    return () => {
      active = false;
    };
  }, []);

  async function handleRecordDecision(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (isReadOnly) {
      return;
    }

    setRecording(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/v1/tranche-decisions", {
        method: "POST",
        headers: getCsrfHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          confidenceOverride,
          collectionOverride,
          scenarioNote: scenarioNote.trim(),
        }),
      });

      const payload = (await res.json()) as {
        evaluation?: GateEvaluationRecord;
        error?: string;
      };
      if (!res.ok || payload.evaluation === undefined) {
        setErrorMsg(payload.error ?? "Failed to record tranche gate snapshot.");
        return;
      }

      const recorded = payload.evaluation;
      setEvaluations((prev) => [recorded, ...prev]);
      setExpandedEvalId(recorded.evaluationId);
      setScenarioNote("");
      setStatusMsg(
        `Recorded ${recorded.scenario} gate snapshot: ${recorded.releasedCount} released, ${recorded.lockedCount} locked.`,
      );
    } catch {
      setErrorMsg("Network error while recording tranche gate evaluation.");
    } finally {
      setRecording(false);
    }
  }

  return (
    <div className="border border-border-hairline bg-panel/94 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-hairline pb-4">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-cyan-live">
            <History className="size-3.5" aria-hidden="true" />
            Immutable Capital Gate Audit Trail
          </p>
          <h2 className="mt-1 text-base font-semibold text-text-primary">
            Recorded Tranche Gate Decisions ({evaluations.length})
          </h2>
          <p className="mt-1 text-xs/relaxed text-text-muted">
            Re-evaluated authoritatively on the server under current live or simulated audit gates
            and persisted per-tenant for JV board governance.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 border border-border-hairline bg-surface px-2.5 py-1 font-mono text-[11px] text-text-muted">
          <Database className="size-3 text-cyan-live" aria-hidden="true" />
          STORE: {persistence.toUpperCase()} RLS
        </span>
      </div>

      {/* Record Current Gate Evaluation Form */}
      {isReadOnly ? (
        <div className="mt-4 border border-border-hairline bg-surface/90 px-3.5 py-2.5 text-xs text-text-muted">
          Signed in under <strong className="text-text-primary">ERC Compliance Read-Only</strong>:
          historical gate snapshots remain auditable below without write permissions.
        </div>
      ) : (
        <form
          onSubmit={(e) => void handleRecordDecision(e)}
          className="mt-4 flex flex-col gap-3 border border-border-hairline bg-surface/90 p-3.5 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label
              htmlFor="gate-decision-note"
              className="block font-mono text-xs font-medium text-text-primary"
            >
              Governance Committee Note (optional) · Mode:{" "}
              <span className={isSimulated ? "text-amber-alert" : "text-emerald-stable"}>
                {isSimulated ? "SIMULATED" : "LIVE"}
              </span>
            </label>
            <input
              id="gate-decision-note"
              type="text"
              maxLength={240}
              value={scenarioNote}
              onChange={(e) => setScenarioNote(e.target.value)}
              placeholder="e.g., Q4 SORECO-II metering verification review"
              className="mt-1 w-full border border-border-strong bg-panel px-3 py-2 text-xs text-text-primary outline-none focus:border-cyan-live"
            />
          </div>

          <button
            type="submit"
            disabled={recording}
            className="inline-flex items-center justify-center gap-1.5 border border-cyan-live bg-cyan-live px-4 py-2 font-mono text-xs font-semibold text-on-accent hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ClipboardCheck className="size-3.5" aria-hidden="true" />
            <span>{recording ? "Recording..." : "Record Gate Snapshot"}</span>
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

      {/* Recorded Evaluations List */}
      <div className="mt-4 space-y-3">
        {loadingList ? (
          <p className="py-4 font-mono text-xs text-text-muted">
            Loading tranche gate decision trail...
          </p>
        ) : evaluations.length === 0 ? (
          <p className="border border-border-hairline bg-surface/60 px-4 py-5 text-center text-xs text-text-muted">
            No gate evaluations logged yet. Record a live baseline or simulated override snapshot
            above.
          </p>
        ) : (
          evaluations.map((item) => {
            const isExpanded = expandedEvalId === item.evaluationId;
            return (
              <div key={item.evaluationId} className="border border-border-hairline bg-surface/70">
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`border px-2 py-0.5 font-mono text-[11px] font-semibold ${
                          item.scenario === "LIVE"
                            ? "border-emerald-stable/45 bg-emerald-stable/10 text-emerald-stable"
                            : "border-amber-alert/45 bg-amber-alert/10 text-amber-alert"
                        }`}
                      >
                        {item.scenario}
                      </span>
                      <span className="font-mono text-xs font-semibold text-text-primary">
                        {item.releasedCount} Released ({formatPHPCompact(item.releasedPhp)}) ·{" "}
                        {item.lockedCount} Locked ({formatPHPCompact(item.lockedPhp)})
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">
                      Logged by <strong className="text-text-primary">{item.decidedByName}</strong>{" "}
                      at <span className="tabular-nums-mono">{formatManilaTimestamp(item.createdAt)}</span>
                      {item.scenarioNote !== null ? ` — ${item.scenarioNote}` : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedEvalId(isExpanded ? null : item.evaluationId)
                    }
                    className="border border-border-strong bg-panel px-3 py-1 font-mono text-[11px] text-text-primary hover:border-cyan-live hover:text-cyan-live"
                  >
                    {isExpanded ? "Hide Breakdown" : `Inspect (${item.rows.length})`}
                  </button>
                </div>

                {isExpanded ? (
                  <div className="overflow-x-auto border-t border-border-hairline bg-panel px-4 py-3">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-border-hairline font-mono text-[11px] text-text-muted">
                          <th className="py-1.5 pr-3">EC / TRANCHE</th>
                          <th className="py-1.5 pr-3">DSL / TARGET</th>
                          <th className="py-1.5 pr-3">CONFIDENCE</th>
                          <th className="py-1.5 pr-3">COLLECTION</th>
                          <th className="py-1.5 pr-3">GATE</th>
                          <th className="py-1.5">REASONS</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {item.rows.map((row) => (
                          <tr key={row.id}>
                            <td className="py-1.5 pr-3 font-medium text-text-primary">
                              {row.ecCode} T{row.trancheNumber}
                            </td>
                            <td className="tabular-nums-mono py-1.5 pr-3 text-text-muted">
                              {row.rollingDslPct.toFixed(2)}% / {row.targetDslPct.toFixed(2)}%
                            </td>
                            <td className="tabular-nums-mono py-1.5 pr-3">
                              {row.dataConfidenceScore.toFixed(1)}%
                            </td>
                            <td className="tabular-nums-mono py-1.5 pr-3">
                              {row.collectionEfficiencyPct.toFixed(1)}%
                            </td>
                            <td className="py-1.5 pr-3 font-mono">
                              {row.gateStatus === "RELEASED" ? (
                                <span className="inline-flex items-center gap-1 text-emerald-stable">
                                  <ShieldCheck className="size-3" aria-hidden="true" />
                                  RELEASED
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-red-bleed">
                                  <Lock className="size-3" aria-hidden="true" />
                                  LOCKED
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 text-[11px] text-text-muted">
                              {row.reasons[0] ?? "All gates passed."}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
