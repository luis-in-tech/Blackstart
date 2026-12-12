"use client";

import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, KeyRound } from "lucide-react";
import { PasswordStrengthField } from "@/components/PasswordStrengthField";
import { formatManilaTimestamp } from "@/lib/ph-format";

interface ResetTokenMetadata {
  valid: boolean;
  status: "valid" | "used" | "expired" | "invalid";
  maskedEmail: string | null;
  expiresAt: string | null;
}

export function ResetPasswordClient({ token }: { token: string }) {
  const headingId = useId();
  const confirmId = useId();

  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState<ResetTokenMetadata | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    let active = true;
    const loadResetToken = async () => {
      try {
        const res = await fetch(`/api/auth/reset-password/${encodeURIComponent(token)}`, {
          method: "GET",
          cache: "no-store",
        });
        const body = (await res.json()) as ResetTokenMetadata;
        if (active) {
          setMeta(body);
        }
      } catch {
        if (active) {
          setMeta({ valid: false, status: "invalid", maskedEmail: null, expiresAt: null });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    void loadResetToken();
    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/auth/reset-password/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(body.error ?? "Unable to update password.");
        return;
      }
      setCompleted(true);
    } catch {
      setErrorMessage("Network error while resetting password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="glass-panel w-full max-w-md rounded-[3px] p-7 sm:p-9">
      <div className="inline-flex items-center gap-2 rounded-[3px] border border-cyan-live/35 bg-[#EAF4FB] px-3 py-1 font-mono text-[11px] text-cyan-live">
        <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
        <span>SINGLE-USE PASSWORD RESET</span>
      </div>

      <h1 id={headingId} className="mt-4 font-display text-2xl font-bold tracking-tight text-text-primary">
        Set New Password
      </h1>

      {loading ? (
        <p className="mt-4 font-mono text-xs text-text-muted">Validating reset link...</p>
      ) : completed ? (
        <div className="mt-5 space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-stable/40 bg-emerald-stable/12 px-4 py-3 text-xs text-emerald-stable">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Your password has been updated. You can now sign in with your new credentials.</span>
          </div>
          <Link
            href="/login"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[3px] bg-cyan-live px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#00588A]"
          >
            <span>Sign In with New Password</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : meta === null || !meta.valid ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-red-bleed/50 bg-red-bleed/12 px-4 py-3 text-xs text-red-bleed">
            {meta?.status === "used"
              ? "This password reset link has already been used."
              : meta?.status === "expired"
                ? "This password reset link has expired."
                : "This password reset link is invalid or unavailable."}{" "}
            Ask an organization admin to issue a fresh reset link.
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-cyan-live hover:underline"
          >
            <span>Back to Sign In</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-1.5 text-sm text-text-muted">
            Resetting credentials for{" "}
            <strong className="font-mono text-cyan-live">{meta.maskedEmail ?? "your account"}</strong>
            {meta.expiresAt !== null
              ? ` · Expires ${formatManilaTimestamp(meta.expiresAt)}`
              : ""}
          </p>

          <form
            aria-labelledby={headingId}
            onSubmit={(e) => {
              void handleSubmit(e);
            }}
            className="mt-5 space-y-4"
          >
            <PasswordStrengthField
              label="New Hardened Password"
              value={password}
              onChange={(nextVal) => {
                setPassword(nextVal);
                if (errorMessage !== null) setErrorMessage(null);
              }}
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor={confirmId} className="text-xs font-medium text-text-primary">
                Confirm New Password <span aria-hidden="true">*</span>
              </label>
              <input
                id={confirmId}
                type="password"
                required
                minLength={10}
                placeholder="Re-enter your new password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errorMessage !== null) setErrorMessage(null);
                }}
                className="min-h-11 rounded-[3px] border border-[#BFC8D1] bg-white px-4 py-2 text-sm text-text-primary placeholder:text-text-muted/60 focus:border-[#006CA8]"
              />
            </div>

            <div role="status" aria-live="polite">
              {errorMessage !== null && (
                <div className="rounded-[3px] border border-red-bleed/50 bg-red-bleed/10 px-4 py-2.5 text-xs text-red-bleed">
                  {errorMessage}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[3px] bg-cyan-live px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#00588A] disabled:opacity-60"
            >
              <span>{submitting ? "Updating Password..." : "Update Password"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </>
      )}
    </div>
  );
}

