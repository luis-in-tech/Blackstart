"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { PasswordStrengthField } from "@/components/PasswordStrengthField";
import { BLACKSTART_ROLES, useBlackstartRbac, type BlackstartRole } from "@/lib/rbac";

interface InviteMetadata {
  email: string;
  role: BlackstartRole;
  expiresAt: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  organizationName: string;
}

export function InviteAcceptClient({ token }: { token: string }) {
  const headingId = useId();
  const fullNameId = useId();
  const router = useRouter();
  const { refreshSession } = useBlackstartRbac();

  const [loading, setLoading] = useState(true);
  const [invite, setInvite] = useState<InviteMetadata | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadInvite = async () => {
      try {
        const res = await fetch(`/api/auth/invite/${encodeURIComponent(token)}`, {
          method: "GET",
          cache: "no-store",
        });
        const body = (await res.json()) as Partial<InviteMetadata> & { error?: string };
        if (!active) {
          return;
        }
        if (!res.ok || body.email === undefined || body.role === undefined || body.status === undefined) {
          setLookupError(body.error ?? "Invitation link is invalid or unavailable.");
          return;
        }
        setInvite(body as InviteMetadata);
      } catch {
        if (active) {
          setLookupError("Unable to verify invitation link right now.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    void loadInvite();
    return () => {
      active = false;
    };
  }, [token]);

  async function handleAccept(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch(`/api/auth/invite/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          password,
        }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setSubmitError(body.error ?? "Unable to accept invitation.");
        return;
      }

      await refreshSession();
      router.push("/dashboard/macro-shield");
      router.refresh();
    } catch {
      setSubmitError("Network error while activating account.");
    } finally {
      setSubmitting(false);
    }
  }

  const roleMeta = BLACKSTART_ROLES.find((entry) => entry.role === invite?.role);

  return (
    <div className="glass-panel w-full max-w-md rounded-2xl p-7 sm:p-9">
      <div className="inline-flex items-center gap-2 rounded-full border border-cyan-live/35 bg-cyan-live/10 px-3 py-1 font-mono text-[11px] text-cyan-live">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
        <span>ORGANIZATION INVITATION</span>
      </div>

      <h1 id={headingId} className="mt-4 text-2xl font-bold tracking-tight text-text-primary">
        Join Blackstart Workspace
      </h1>

      {loading ? (
        <p className="mt-4 font-mono text-xs text-text-muted">Verifying invitation token...</p>
      ) : lookupError !== null || invite === null ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-red-bleed/50 bg-red-bleed/12 px-4 py-3 text-xs text-red-bleed">
            {lookupError ?? "Invitation link is invalid."}
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-cyan-live hover:underline"
          >
            <span>Return to Sign In</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : invite.status !== "pending" ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-amber-alert/45 bg-amber-alert/12 px-4 py-3 text-xs text-amber-alert">
            This invitation for <strong>{invite.email}</strong> is <strong>{invite.status}</strong>{" "}
            and can no longer be accepted. Ask an organization admin for a fresh invite link.
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-cyan-live hover:underline"
          >
            <span>Go to Sign In</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-1.5 text-sm text-text-muted">
            Complete your operator profile for{" "}
            <strong className="text-text-primary">{invite.organizationName}</strong>.
          </p>

          <dl className="mt-5 space-y-2 rounded-xl border border-[rgba(148,163,184,0.16)] bg-obsidian/80 p-3.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-text-muted">Invited Email</dt>
              <dd className="font-mono font-semibold text-cyan-live">{invite.email}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-text-muted">Assigned Role</dt>
              <dd className="font-semibold text-text-primary">{invite.role}</dd>
            </div>
            {roleMeta !== undefined && (
              <p className="border-t border-[rgba(148,163,184,0.12)] pt-2 text-[11px] text-text-muted">
                {roleMeta.scopeSummary}
              </p>
            )}
          </dl>

          <form
            aria-labelledby={headingId}
            onSubmit={(e) => {
              void handleAccept(e);
            }}
            className="mt-5 space-y-4"
          >
            <div className="flex flex-col gap-1.5">
              <label htmlFor={fullNameId} className="text-xs font-medium text-text-primary">
                Full Name <span aria-hidden="true">*</span>
              </label>
              <input
                id={fullNameId}
                type="text"
                required
                maxLength={120}
                placeholder="Juan Dela Cruz"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="min-h-11 rounded-xl border border-[rgba(148,163,184,0.22)] bg-obsidian/90 px-4 py-2 text-sm text-text-primary placeholder:text-text-muted/50"
              />
            </div>

            <PasswordStrengthField
              label="Set Password"
              value={password}
              onChange={(nextVal) => {
                setPassword(nextVal);
                if (submitError !== null) setSubmitError(null);
              }}
            />

            <div role="status" aria-live="polite">
              {submitError !== null && (
                <div className="rounded-xl border border-red-bleed/50 bg-red-bleed/12 px-4 py-2.5 text-xs text-red-bleed">
                  {submitError}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-live px-5 py-3 text-sm font-semibold text-obsidian transition-colors hover:bg-cyan-live/90 disabled:opacity-60"
            >
              <span>{submitting ? "Activating Account..." : "Accept Invitation & Sign In"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </>
      )}
    </div>
  );
}
