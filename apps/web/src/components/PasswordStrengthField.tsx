"use client";

import { useId, useState } from "react";
import { Check, Eye, EyeOff } from "lucide-react";

export function evaluatePasswordRules(password: string): {
  minLength: boolean;
  mixedCase: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  score: number;
  label: string;
} {
  const minLength = password.length >= 10;
  const mixedCase = /[A-Z]/.test(password) && /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  const score = [minLength, mixedCase, hasNumber, hasSymbol].filter(Boolean).length;
  const labels = ["Weak", "Fair", "Good", "Strong", "Hardened"] as const;

  return {
    minLength,
    mixedCase,
    hasNumber,
    hasSymbol,
    score,
    label: labels[score] ?? "Weak",
  };
}

export function PasswordStrengthField({
  label,
  value,
  onChange,
  placeholder = "Create a strong password",
  autoComplete = "new-password",
}: {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  autoComplete?: string;
}) {
  const inputId = useId();
  const helpId = useId();
  const toggleWarningId = useId();
  const [showPassword, setShowPassword] = useState(false);

  const strength = evaluatePasswordRules(value);
  const rules = [
    { label: "10+ chars", met: strength.minLength },
    { label: "Upper & lower", met: strength.mixedCase },
    { label: "Number", met: strength.hasNumber },
    { label: "Symbol", met: strength.hasSymbol },
  ] as const;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor={inputId} className="text-xs font-medium text-text-primary">
          {label} <span aria-hidden="true">*</span>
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
        id={inputId}
        type={showPassword ? "text" : "password"}
        required
        minLength={10}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-describedby={helpId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 rounded-xl border border-[rgba(148,163,184,0.22)] bg-obsidian/90 px-4 py-2 text-sm text-text-primary placeholder:text-text-muted/50"
      />

      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="grid flex-1 grid-cols-4 gap-1.5" aria-hidden="true">
          {[1, 2, 3, 4].map((step) => (
            <span
              key={step}
              className={`h-1.5 rounded-full ${
                strength.score >= step
                  ? strength.score >= 4
                    ? "bg-emerald-stable"
                    : "bg-cyan-live"
                  : "bg-[rgba(148,163,184,0.18)]"
              }`}
            />
          ))}
        </div>
        <span className="font-mono text-[11px] text-text-muted">{strength.label}</span>
      </div>

      <div id={helpId} className="flex flex-wrap gap-1.5 pt-0.5">
        {rules.map((rule) => (
          <span
            key={rule.label}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] ${
              rule.met
                ? "border-emerald-stable/40 bg-emerald-stable/12 text-emerald-stable"
                : "border-[rgba(148,163,184,0.18)] bg-obsidian/70 text-text-muted"
            }`}
          >
            {rule.met && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
            <span>{rule.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
