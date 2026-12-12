import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BlackstartLogo } from "@/components/BlackstartLogo";
import { disaggregateFeedersFallback } from "@/lib/domain-engines";
import {
  ERC_CAP_CLUSTER_3_PCT,
  ERC_CAP_CLUSTER_4_PCT,
  formatPHPCompact,
  MERALCO_BENCHMARK_DSL_PCT,
  MERALCO_RETAIL_RATE_PHP_KWH,
} from "@/lib/ph-format";
import { LUZON_WESM_TICKERS, PARTNER_ECS, PORTFOLIO_FEEDERS_45 } from "@/lib/ph-grid-data";

const WORKFLOW_ITEMS = [
  {
    index: "01",
    title: "Macro Shield",
    href: "/dashboard/macro-shield",
    summary:
      "1,000-path liquidity stress testing across fuel price shocks, El Niño hydro derating, and 3 GW Luzon demand draws.",
  },
  {
    index: "02",
    title: "Feeder Triage",
    href: "/dashboard/feeders",
    summary:
      "Isolation Forest disaggregation separating technical overload from non-technical pilferage, with formula-sanitized CSV intake.",
  },
  {
    index: "03",
    title: "Capital Tranches",
    href: "/dashboard/tranches",
    summary:
      "Automated disbursement gate locks enforced on data confidence, collection efficiency, and rolling 3-month DSL.",
  },
  {
    index: "04",
    title: "ERC Report & Sign-Off",
    href: "/dashboard/erc-report",
    summary:
      "Printable system loss segregation filings backed by append-only SHA-256 executive sign-offs.",
  },
] as const;

const CONTROL_ITEMS = [
  {
    title: "Read-only telemetry",
    detail:
      "No SCADA breaker or actuator write paths. Operational telemetry flows strictly one-way into governance analytics.",
  },
  {
    title: "RA 10173 account pseudonymization",
    detail:
      "Consumer account numbers are hashed server-side with SHA-256 and a tenant salt prior to storage or model scoring.",
  },
  {
    title: "Tenant-scoped Postgres RLS",
    detail:
      "Application tables enforce FORCE ROW LEVEL SECURITY bound to verified session organization claims.",
  },
] as const;

export default function ExecutiveEntryPage() {
  const baselinePortfolio = disaggregateFeedersFallback(
    "3f2504e0-4f89-11d3-9a0c-0305e82c3301",
    PORTFOLIO_FEEDERS_45,
    95.4,
    12.5,
    0,
  );

  return (
    <main className="flex flex-col">
      {/* Section 1: Asymmetric Hero */}
      <section className="relative overflow-hidden border-b border-[rgba(148,163,184,0.12)]">
        <div
          aria-hidden="true"
          className="bg-grid-subtle pointer-events-none absolute inset-0"
        />

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-24">
          <div className="space-y-6 lg:col-span-7">
            <p className="font-mono text-xs text-cyan-live">
              Philippine Distribution Utility Governance
            </p>

            <h1 className="text-3xl font-semibold tracking-tight text-text-primary sm:text-5xl sm:leading-[1.1]">
              Stabilize rural electric cooperatives without risking core grid liquidity.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-text-muted">
              Feeder loss disaggregation, WESM liquidity stress testing, and performance-gated
              capital tranches for private distribution utilities executing rural cooperative
              turnarounds.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-live px-5 py-2.5 text-sm font-semibold text-obsidian transition-colors hover:bg-cyan-live/90"
              >
                <span>Create account</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center rounded-lg border border-[rgba(148,163,184,0.22)] bg-surface px-5 py-2.5 text-sm font-medium text-text-primary transition-colors hover:border-cyan-live/45"
              >
                <span>Sign in</span>
              </Link>
            </div>

            <dl className="grid grid-cols-3 gap-4 border-t border-[rgba(148,163,184,0.12)] pt-6 text-xs sm:max-w-lg">
              <div>
                <dt className="text-text-muted">DU DSL benchmark</dt>
                <dd className="tabular-nums-mono mt-1 text-sm font-semibold text-text-primary">
                  {MERALCO_BENCHMARK_DSL_PCT}%
                </dd>
              </div>
              <div>
                <dt className="text-text-muted">Reference retail rate</dt>
                <dd className="tabular-nums-mono mt-1 text-sm font-semibold text-text-primary">
                  ₱{MERALCO_RETAIL_RATE_PHP_KWH.toFixed(2)}/kWh
                </dd>
              </div>
              <div>
                <dt className="text-text-muted">ERC caps (C3 / C4)</dt>
                <dd className="tabular-nums-mono mt-1 text-sm font-semibold text-text-primary">
                  {ERC_CAP_CLUSTER_3_PCT}% / {ERC_CAP_CLUSTER_4_PCT}%
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-surface/95 p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-[rgba(148,163,184,0.12)] pb-3.5 text-xs">
                <span className="font-medium text-text-primary">
                  Luzon WESM &amp; portfolio baseline
                </span>
                <span className="font-mono text-[11px] text-text-muted">Asia/Manila</span>
              </div>

              <div className="divide-y divide-[rgba(148,163,184,0.1)]">
                {LUZON_WESM_TICKERS.map((tick) => (
                  <div
                    key={tick.intervalLabel}
                    className="flex items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div>
                      <div className="tabular-nums-mono font-medium text-text-primary">
                        {tick.region} · {tick.intervalLabel}
                      </div>
                      <div className="tabular-nums-mono mt-0.5 text-[11px] text-text-muted">
                        {tick.reserveMarginMw} MW reserve · {tick.paxSilicaMw} MW industrial draw
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="tabular-nums-mono font-semibold text-text-primary">
                        ₱{tick.clearingPricePhpKwh.toFixed(2)}/kWh
                      </div>
                      <div
                        className={`mt-0.5 font-mono text-[10px] font-medium ${
                          tick.status === "NORMAL"
                            ? "text-emerald-stable"
                            : tick.status === "YELLOW ALERT"
                              ? "text-amber-alert"
                              : "text-red-bleed"
                        }`}
                      >
                        {tick.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-4 border-t border-[rgba(148,163,184,0.14)] pt-4">
                <div>
                  <div className="text-[11px] text-text-muted">3-EC above-cap bleed</div>
                  <div className="tabular-nums-mono mt-1 text-lg font-semibold text-red-bleed">
                    {formatPHPCompact(baselinePortfolio.total_monthly_bleed_php)}/mo
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-text-muted">Weighted portfolio DSL</div>
                  <div className="tabular-nums-mono mt-1 text-lg font-semibold text-cyan-live">
                    {baselinePortfolio.portfolio_dsl_pct}%
                  </div>
                  <div className="font-mono text-[11px] text-text-muted">
                    {PORTFOLIO_FEEDERS_45.length} feeders tracked
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Core Governance Workflows */}
      <section id="architecture" className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
            Core governance workflows
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-text-muted">
            Quantitative ERC caps, anomaly disaggregation, and gate locks inside one workspace.
          </p>
        </div>

        <div className="mt-8 grid overflow-hidden rounded-xl border border-[rgba(148,163,184,0.14)] bg-surface/80 md:grid-cols-2">
          {WORKFLOW_ITEMS.map((item, idx) => (
            <Link
              key={item.title}
              href={item.href}
              className={`group flex flex-col justify-between p-6 transition-colors hover:bg-surface-elevated/70 sm:p-7 ${
                idx < 2 ? "border-b border-[rgba(148,163,184,0.12)]" : ""
              } ${
                idx === 2 ? "border-b border-[rgba(148,163,184,0.12)] md:border-b-0" : ""
              } ${idx % 2 === 0 ? "md:border-r md:border-[rgba(148,163,184,0.12)]" : ""}`}
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-cyan-live">{item.index}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-live"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-3 text-base font-semibold text-text-primary group-hover:text-cyan-live">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">{item.summary}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Section 3: Target Cooperative Portfolio Table */}
      <section
        id="ec-portfolio"
        className="border-y border-[rgba(148,163,184,0.1)] bg-surface/35 py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
                Target cooperative portfolio
              </h2>
              <p className="mt-1.5 text-sm text-text-muted">
                Synthetic 45-feeder baseline spanning Luzon cooperative turnarounds.
              </p>
            </div>
            <p className="tabular-nums-mono text-xs text-text-muted">
              Cluster 3 cap: {ERC_CAP_CLUSTER_3_PCT}% · Cluster 4 cap: {ERC_CAP_CLUSTER_4_PCT}%
            </p>
          </div>

          <div className="table-region mt-8 overflow-x-auto rounded-xl border border-[rgba(148,163,184,0.14)] bg-surface/90">
            <table className="w-full border-collapse text-left text-xs text-text-primary">
              <thead>
                <tr className="border-b border-[rgba(148,163,184,0.14)] bg-surface-elevated font-mono text-[11px] text-text-muted">
                  <th className="px-4 py-3 font-medium">Cooperative</th>
                  <th className="px-4 py-3 font-medium">Province</th>
                  <th className="px-4 py-3 font-medium">ERC Cluster &amp; Cap</th>
                  <th className="px-4 py-3 font-medium">Baseline DSL</th>
                  <th className="px-4 py-3 font-medium">Above Cap</th>
                  <th className="px-4 py-3 font-medium">Data Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(148,163,184,0.1)]">
                {PARTNER_ECS.map((ec) => {
                  const aboveCapPp = Math.max(0, ec.baselineDslPct - ec.ercCapPct);
                  return (
                    <tr key={ec.ecCode} className="hover:bg-surface-elevated/45">
                      <th scope="row" className="px-4 py-3.5 font-semibold">
                        <span className="font-mono text-text-primary">{ec.ecCode}</span>
                        <div className="mt-0.5 font-sans text-xs font-normal text-text-muted">
                          {ec.ecName}
                        </div>
                      </th>
                      <td className="px-4 py-3.5 text-text-muted">{ec.province}</td>
                      <td className="tabular-nums-mono px-4 py-3.5">
                        {ec.ercCluster} · {ec.ercCapPct.toFixed(2)}%
                      </td>
                      <td className="tabular-nums-mono px-4 py-3.5 font-medium">
                        {ec.baselineDslPct.toFixed(2)}%
                      </td>
                      <td className="tabular-nums-mono px-4 py-3.5 font-semibold text-red-bleed">
                        +{aboveCapPp.toFixed(2)} pp
                      </td>
                      <td
                        className={`tabular-nums-mono px-4 py-3.5 font-semibold ${
                          ec.dataConfidenceScore < 95
                            ? "text-amber-alert"
                            : "text-emerald-stable"
                        }`}
                      >
                        {ec.dataConfidenceScore.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 4: Security and Regulatory Controls */}
      <section id="security" className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
        <h2 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
          Security and regulatory controls
        </h2>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {CONTROL_ITEMS.map((ctrl) => (
            <div
              key={ctrl.title}
              className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-surface/85 p-6"
            >
              <h3 className="text-sm font-semibold text-text-primary">{ctrl.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">{ctrl.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-[rgba(148,163,184,0.12)] bg-obsidian py-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 text-xs text-text-muted sm:flex-row sm:items-center sm:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <BlackstartLogo size="sm" showSubtitle={false} />
            <span className="font-mono">RA 10173 compliant · Asia/Manila</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="transition-colors hover:text-text-primary">
              Sign in
            </Link>
            <Link href="/signup" className="transition-colors hover:text-text-primary">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
