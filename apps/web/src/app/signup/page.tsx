import { SignupFormClient } from "@/components/SignupFormClient";

export default function SignupPage() {
  return (
    <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-5 py-12 sm:px-8 lg:grid-cols-12">
      <div className="hidden min-h-125 flex-col justify-between rounded-sm border border-border-hairline bg-surface p-9 lg:col-span-6 lg:flex">
        <div className="space-y-4">
          <p className="font-mono text-xs text-emerald-stable">Organization onboarding</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-text-primary">
            Create a workspace account for your distribution utility or cooperative team.
          </h2>
          <p className="text-sm leading-relaxed text-text-muted">
            Accounts use per-user scrypt password salts, signed HttpOnly session cookies, and
            role-scoped mutation permissions.
          </p>
        </div>

        <ul className="space-y-2.5 border-t border-border-hairline pt-6 text-xs text-text-muted">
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
