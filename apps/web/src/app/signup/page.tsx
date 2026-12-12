import { SignupFormClient } from "@/components/SignupFormClient";

export default function SignupPage() {
  return (
    <main className="mx-auto grid min-h-[calc(100vh-76px)] max-w-7xl items-center gap-10 px-5 py-12 sm:px-8 lg:grid-cols-12">
      <div className="relative hidden min-h-[520px] flex-col justify-between overflow-hidden rounded-xl border border-[rgba(148,163,184,0.14)] bg-surface/90 p-9 lg:col-span-6 lg:flex">
        <div className="space-y-4">
          <p className="font-mono text-xs text-emerald-stable">Organization onboarding</p>
          <h2 className="text-3xl font-semibold tracking-tight text-text-primary">
            Create a workspace account for your distribution utility or cooperative team.
          </h2>
          <p className="text-sm leading-relaxed text-text-muted">
            Accounts use per-user scrypt password salts, signed HttpOnly session cookies, and
            role-scoped mutation permissions.
          </p>
        </div>

        <ul className="space-y-2.5 border-t border-[rgba(148,163,184,0.14)] pt-6 text-xs text-text-muted">
          <li>• CEO Portfolio View: liquidity stress simulations and CAPEX tranche gates</li>
          <li>• EC General Manager: CSV ingestion and feeder loss disaggregation</li>
          <li>• Field Auditor: offline IndexedDB field inspection capture and sync</li>
          <li>• ERC Compliance Read-Only: immutable regulatory filings and sign-offs</li>
        </ul>
      </div>

      <div className="flex justify-center lg:col-span-6">
        <SignupFormClient />
      </div>
    </main>
  );
}
