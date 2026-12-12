"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, BadgeCheck, Database, HardDrive, PenLine } from "lucide-react";
import { z } from "zod";
import { getCsrfHeaders } from "@/lib/csrf-client";
import { SIGNATORY_SLOTS, type SignatorySlot } from "@/lib/erc-report";
import { formatManilaTimestamp } from "@/lib/ph-format";
import { useBlackstartRbac } from "@/lib/rbac";

const SignoffSchema = z.object({
  id: z.string(),
  reportPeriod: z.string(),
  slot: z.enum(["PREPARED", "REVIEWED", "APPROVED", "NOTED"]),
  signerName: z.string(),
  signerRole: z.string(),
  reportDigest: z.string(),
  signedAt: z.string(),
});

const StateSchema = z.object({
  report_period: z.string(),
  report_digest: z.string(),
  storage: z.enum(["postgres", "memory"]),
  signoffs: z.array(SignoffSchema),
});

type SignoffState = z.infer<typeof StateSchema>;

/**
 * Section 5 of the ERC System Loss Segregation Report:
 * four append-only executive sign-off blocks stamped with a SHA-256 fingerprint
 * of the canonical figures so reviewers can verify report integrity after signing.
 */
export function ErcSignoffPanel() {
  const { user, activeRole } = useBlackstartRbac();
  const [state, setState] = useState<SignoffState | null>(null);
  const [busySlot, setBusySlot] = useState<SignatorySlot | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSignoffs = useCallback(async () => {
    try {
      const response = await fetch("/api/v1/erc-report/signoffs", {
        method: "GET",
        cache: "no-store",
      });
      if (!response.ok) {
        setError("Could not load sign-off records.");
        return;
      }
      const parsed = StateSchema.safeParse(await response.json());
      if (parsed.success) {
        setState(parsed.data);
        setError(null);
      } else {
        setError("Unexpected response while reading sign-off records.");
      }
    } catch {
      setError("Network error while loading sign-off records.");
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSignoffs();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSignoffs]);

  async function handleSign(slot: SignatorySlot): Promise<void> {
    setBusySlot(slot);
    setError(null);
    try {
      const response = await fetch("/api/v1/erc-report/signoffs", {
        method: "POST",
        headers: getCsrfHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ slot }),
      });
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        const message =
          typeof body === "object" &&
          body !== null &&
          "error" in body &&
          typeof body.error === "string"
            ? body.error
            : "Could not record executive sign-off.";
        setError(message);
      }
      await loadSignoffs();
    } catch {
      setError("Network error while submitting executive sign-off.");
    } finally {
      setBusySlot(null);
    }
  }

  return (
    <div className="mt-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {SIGNATORY_SLOTS.map((spec) => {
          const signed = state?.signoffs.find((entry) => entry.slot === spec.slot);
          const canSign =
            user !== null && user.role === spec.role && signed === undefined;
          const digestMatches =
            signed !== undefined &&
            state !== null &&
            signed.reportDigest === state.report_digest;

          return (
            <div
              key={spec.slot}
              className="glass-card rounded-xl p-4 print:rounded-none print:border-gray-400 print:bg-transparent"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted print:text-black">
                  {spec.title}
                </span>
                <span className="rounded border border-[rgba(148,163,184,0.18)] bg-obsidian/70 px-2 py-0.5 font-mono text-[10px] text-cyan-live print:border-gray-400 print:bg-transparent print:text-black">
                  {spec.role}
                </span>
              </div>

              <div className="mt-4 flex min-h-12 items-end">
                {signed !== undefined ? (
                  <span className="font-serif text-2xl italic tracking-tight text-text-primary print:text-black">
                    {signed.signerName}
                  </span>
                ) : canSign ? (
                  <button
                    type="button"
                    onClick={() => {
                      void handleSign(spec.slot);
                    }}
                    disabled={busySlot !== null}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-live/45 bg-cyan-live/15 px-3.5 py-2 text-xs font-semibold text-cyan-live transition-colors hover:bg-cyan-live/25 disabled:opacity-50 print:hidden"
                  >
                    <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {busySlot === spec.slot
                        ? "Signing…"
                        : `Sign as ${spec.title.toLowerCase().replace(" by", "")}`}
                    </span>
                  </button>
                ) : (
                  <span className="font-mono text-xs text-text-muted print:hidden">
                    Awaiting {spec.label}
                  </span>
                )}
              </div>

              <div className="mt-2 border-b border-[rgba(148,163,184,0.28)] print:border-black" />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted print:text-black">
                <span>{spec.label}</span>
                <span className="tabular-nums-mono">
                  {signed !== undefined
                    ? formatManilaTimestamp(signed.signedAt)
                    : "Date: ____________"}
                </span>
              </div>

              {signed !== undefined && (
                <div
                  className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] print:border-gray-400 print:bg-transparent print:text-black ${
                    digestMatches
                      ? "border-emerald-stable/35 bg-emerald-stable/10 text-emerald-stable"
                      : "border-amber-alert/40 bg-amber-alert/10 text-amber-alert"
                  }`}
                >
                  {digestMatches ? (
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {digestMatches
                      ? "Figures unchanged since signing"
                      : "Report figures changed after this signature"}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {user !== null && activeRole !== user.role && (
        <p className="rounded-lg border border-cyan-live/30 bg-cyan-live/10 px-3.5 py-2 text-xs text-cyan-live print:hidden">
          Previewing <strong className="font-mono">{activeRole}</strong> view. Digital signatures
          are bound to your authenticated session role (<strong className="font-mono">{user.role}</strong>).
        </p>
      )}

      {error !== null && (
        <p
          role="alert"
          className="rounded-lg border border-red-bleed/40 bg-red-bleed/10 px-3.5 py-2 text-xs text-red-bleed print:hidden"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[rgba(148,163,184,0.14)] bg-obsidian/70 px-4 py-3 text-xs text-text-muted print:rounded-none print:border-gray-400 print:bg-transparent print:text-black">
        {state === null ? (
          <span className="font-mono">Loading append-only sign-off ledger…</span>
        ) : (
          <>
            <div>
              Reporting period{" "}
              <span className="tabular-nums-mono font-semibold text-text-primary print:text-black">
                {state.report_period}
              </span>{" "}
              · Canonical SHA-256{" "}
              <span
                className="tabular-nums-mono font-semibold text-cyan-live print:text-black"
                title={state.report_digest}
              >
                {state.report_digest.slice(0, 16)}…
              </span>{" "}
              · Each signatory block accepts one submission per period from its assigned role.
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(148,163,184,0.2)] bg-surface px-2.5 py-1 font-mono text-[11px] text-text-primary print:border-gray-400 print:bg-transparent print:text-black">
              {state.storage === "postgres" ? (
                <Database className="h-3.5 w-3.5 text-emerald-stable" aria-hidden="true" />
              ) : (
                <HardDrive className="h-3.5 w-3.5 text-cyan-live" aria-hidden="true" />
              )}
              <span>
                {state.storage === "postgres"
                  ? "Postgres Append-Only"
                  : "In-Memory Demo Store"}
              </span>
            </span>
          </>
        )}
      </div>
    </div>
  );
}
