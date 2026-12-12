"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, KeyRound } from "lucide-react";
import { useBlackstartRbac } from "@/lib/rbac";

const DEMO_EMAIL = "ceo@meralco-blackstart.ph";
const DEMO_PASSWORD = "Blackstart!2026";

export function LoginFormClient({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const headingId = useId();
  const emailId = useId();
  const passwordId = useId();
  const passwordConstraintId = useId();
  const toggleWarningId = useId();

  const { refreshSession } = useBlackstartRbac();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [demoFilled, setDemoFilled] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function submitCredentials(targetEmail: string, targetPassword: string): Promise<void> {
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail.trim(), password: targetPassword }),
      });

      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMessage(body.error ?? "Invalid corporate credentials.");
        return;
      }

      await refreshSession();
      router.push(nextPath);
      router.refresh();
    } catch {
      setErrorMessage("Network error while authenticating. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    await submitCredentials(email, password);
  }

  function handleFillDemo(): void {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setDemoFilled(true);
    setErrorMessage(null);
  }

  async function handleInstantDemoSignIn(): Promise<void> {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setDemoFilled(true);
    await submitCredentials(DEMO_EMAIL, DEMO_PASSWORD);
  }

  return (
    <div className="glass-panel w-full max-w-md rounded-sm p-7 sm:p-9">
      <h1 id={headingId} className="text-2xl font-semibold tracking-tight text-text-primary">
        Sign in to Blackstart
      </h1>
      <p className="mt-1.5 text-sm text-text-muted">
        Access liquidity stress simulations, feeder loss triage, and tranche gates.
      </p>

      <form
        method="POST"
        action="/api/auth/login"
        aria-labelledby={headingId}
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="mt-7 space-y-5"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor={emailId} className="text-xs font-medium text-text-primary">
            Corporate Email <span aria-hidden="true">*</span>
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            required
            placeholder={DEMO_EMAIL}
            autoComplete="username"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setDemoFilled(false);
              if (errorMessage !== null) setErrorMessage(null);
            }}
            aria-invalid={errorMessage !== null ? "true" : undefined}
            className="min-h-11 rounded-sm border border-border-strong bg-white px-4 py-2 text-sm text-text-primary placeholder:text-text-muted/60 focus:border-cyan-live"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor={passwordId} className="text-xs font-medium text-text-primary">
              Password <span aria-hidden="true">*</span>
            </label>
            <button
              type="button"
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-describedby={toggleWarningId}
              onClick={() => setShowPassword((prev) => !prev)}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-cyan-live hover:underline"
            >
              {showPassword ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{showPassword ? "Hide" : "Show"}</span>
            </button>
          </div>
          <span id={toggleWarningId} className="visually-hidden">
            Warning: this will display your password on the screen.
          </span>
          <input
            id={passwordId}
            name="password"
            type={showPassword ? "text" : "password"}
            required
            placeholder="Enter your password"
            autoComplete="current-password"
            enterKeyHint="done"
            aria-describedby={passwordConstraintId}
            aria-invalid={errorMessage !== null ? "true" : undefined}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setDemoFilled(false);
              if (errorMessage !== null) setErrorMessage(null);
            }}
            className="min-h-11 rounded-sm border border-border-strong bg-white px-4 py-2 text-sm text-text-primary placeholder:text-text-muted/60 focus:border-cyan-live"
          />
          <span id={passwordConstraintId} className="text-[11px] text-text-muted">
            Use your corporate credentials, or use the demo account below.
          </span>
        </div>

        <div role="status" aria-live="polite">
          {errorMessage !== null && (
            <div className="rounded-xl border border-red-bleed/50 bg-red-bleed/12 px-4 py-2.5 text-xs text-red-bleed">
              {errorMessage}
            </div>
          )}
          {errorMessage === null && demoFilled && (
            <div className="rounded-lg border border-emerald-stable/40 bg-emerald-stable/10 px-4 py-2.5 text-xs text-emerald-stable">
              Demo credentials filled — click &ldquo;Sign in&rdquo; above, or sign in directly
              below.
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-sm bg-cyan-live px-5 py-2.5 text-sm font-semibold text-obsidian transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          <span>{submitting ? "Verifying credentials..." : "Sign in"}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={submitting}
            onClick={handleFillDemo}
            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-sm border border-border-strong bg-white px-3 py-2 font-mono text-[11px] text-text-primary transition-colors hover:bg-surface disabled:opacity-60"
          >
            <KeyRound className="h-3.5 w-3.5 shrink-0 text-cyan-live" aria-hidden="true" />
            <span>Fill demo credentials</span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              void handleInstantDemoSignIn();
            }}
            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-sm border border-emerald-stable/45 bg-emerald-stable/10 px-3 py-2 font-mono text-[11px] font-semibold text-emerald-stable transition-colors hover:bg-emerald-stable/20 disabled:opacity-60"
          >
            <span>Instant demo sign in</span>
          </button>
        </div>
      </form>

      <p className="mt-6 border-t border-border-hairline pt-5 text-center text-xs text-text-muted">
        Need operator credentials?{" "}
        <Link href="/signup" className="font-semibold text-cyan-live hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
