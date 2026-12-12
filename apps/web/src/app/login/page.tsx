import { LoginFormClient } from "@/components/LoginFormClient";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const resolved = await searchParams;
  const candidate = resolved.next ?? "/dashboard/macro-shield";
  const safeNext =
    candidate.startsWith("/") && !candidate.startsWith("//")
      ? candidate
      : "/dashboard/macro-shield";

  return (
    <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-5 py-12 sm:px-8 lg:grid-cols-12">
      <div className="hidden min-h-115 flex-col justify-between rounded-sm border border-border-hairline bg-surface p-9 lg:col-span-6 lg:flex">
        <div className="space-y-4">
          <p className="font-mono text-xs text-cyan-live">Workspace access</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-text-primary">
            Sign in to review portfolio stress models, feeder loss triage, and tranche gates.
          </h2>
          <p className="text-sm leading-relaxed text-text-muted">
            Sessions enforce tenant-scoped JWT claims, double-submit CSRF tokens, and server-side
            SHA-256 consumer pseudonymization.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-border-hairline pt-6 text-xs">
          <div>
            <div className="text-text-muted">Demo account</div>
            <div className="tabular-nums-mono mt-1 font-medium text-cyan-live">
              ceo@meralco-blackstart.ph
            </div>
          </div>
          <div>
            <div className="text-text-muted">Privacy standard</div>
            <div className="mt-1 font-mono font-medium text-emerald-stable">RA 10173 SHA-256</div>
          </div>
        </div>
      </div>

      <div className="flex justify-center lg:col-span-6">
        <LoginFormClient nextPath={safeNext} />
      </div>
    </main>
  );
}
