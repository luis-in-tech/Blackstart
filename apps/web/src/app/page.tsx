import Image from "next/image";
import Link from "next/link";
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
    title: "Macro Shield",
    href: "/dashboard/macro-shield",
    summary:
      "1,000-path liquidity stress testing across LNG/coal price shocks, El Niño hydro derating, and 3 GW Luzon industrial demand draws.",
  },
  {
    title: "Feeder Triage",
    href: "/dashboard/feeders",
    summary:
      "Isolation Forest disaggregation separating technical overload from non-technical pilferage, with formula-sanitized CSV intake.",
  },
  {
    title: "Capital Tranches",
    href: "/dashboard/tranches",
    summary:
      "Automated disbursement gate locks enforced on audit data confidence, collection efficiency, and rolling 3-month DSL targets.",
  },
  {
    title: "ERC Loss Segregation Report",
    href: "/dashboard/erc-report",
    summary:
      "Printable system loss segregation filings and top-10 feeder bleed tables backed by append-only SHA-256 executive sign-offs.",
  },
  {
    title: "Field Auditor PWA",
    href: "/field",
    summary:
      "Offline IndexedDB field inspection log capturing GPS coordinates and feeder anomaly notes for deferred reconciliation.",
  },
  {
    title: "Members & Access",
    href: "/dashboard/members",
    summary:
      "Organization-scoped teammate invitations, RBAC role assignments, password reset links, and account deactivation controls.",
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
    <div className="flex min-h-[calc(100vh-120px)] flex-col bg-white text-[#182026]">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-10 px-5 py-8 sm:px-8 lg:flex-row">
        {/* Left Section Index Rail (NREL Pattern) */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <nav aria-label="Section index">
            <ul className="divide-y divide-[#E6EBF0] border-t border-b border-[#E6EBF0] text-sm">
              <li>
                <a
                  href="#overview"
                  className="block border-l-[3px] border-l-[#006CA8] bg-[#EAF4FB] px-3.5 py-2.5 font-semibold text-[#00588A]"
                >
                  Black Start &amp; Grid Overview
                </a>
              </li>
              <li>
                <a
                  href="#baseline"
                  className="block px-3.5 py-2.5 text-[#182026] transition-colors hover:bg-[#F4F5F3] hover:text-[#006CA8]"
                >
                  Luzon WESM &amp; Baseline
                </a>
              </li>
              <li>
                <a
                  href="#architecture"
                  className="block px-3.5 py-2.5 text-[#182026] transition-colors hover:bg-[#F4F5F3] hover:text-[#006CA8]"
                >
                  Governance Workflows
                </a>
              </li>
              <li>
                <a
                  href="#ec-portfolio"
                  className="block px-3.5 py-2.5 text-[#182026] transition-colors hover:bg-[#F4F5F3] hover:text-[#006CA8]"
                >
                  Cooperative Portfolio
                </a>
              </li>
              <li>
                <a
                  href="#security"
                  className="block px-3.5 py-2.5 text-[#182026] transition-colors hover:bg-[#F4F5F3] hover:text-[#006CA8]"
                >
                  Security &amp; RA 10173
                </a>
              </li>
              <li>
                <Link
                  href="/login"
                  className="block px-3.5 py-2.5 text-[#006CA8] transition-colors hover:bg-[#F4F5F3]"
                >
                  Workspace Sign In
                </Link>
              </li>
              <li>
                <Link
                  href="/signup"
                  className="block px-3.5 py-2.5 text-[#006CA8] transition-colors hover:bg-[#F4F5F3]"
                >
                  Create Account
                </Link>
              </li>
            </ul>
          </nav>

          <div className="mt-6 rounded-[3px] border border-[#D5DCE3] bg-[#F4F5F3] p-4 text-xs">
            <div className="font-semibold text-[#182026]">Philippine Utility Reference</div>
            <dl className="mt-3 space-y-2 border-t border-[#D5DCE3] pt-3">
              <div className="flex justify-between gap-2">
                <dt className="text-[#52606D]">DU DSL benchmark</dt>
                <dd className="tabular-nums-mono font-semibold text-[#182026]">
                  {MERALCO_BENCHMARK_DSL_PCT}%
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#52606D]">Reference rate</dt>
                <dd className="tabular-nums-mono font-semibold text-[#182026]">
                  ₱{MERALCO_RETAIL_RATE_PHP_KWH.toFixed(2)}/kWh
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#52606D]">ERC Cluster 3 cap</dt>
                <dd className="tabular-nums-mono font-semibold text-[#182026]">
                  {ERC_CAP_CLUSTER_3_PCT}%
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#52606D]">ERC Cluster 4 cap</dt>
                <dd className="tabular-nums-mono font-semibold text-[#182026]">
                  {ERC_CAP_CLUSTER_4_PCT}%
                </dd>
              </div>
            </dl>
          </div>
        </aside>

        {/* Right Editorial Column */}
        <main className="min-w-0 flex-1 space-y-12">
          {/* Section 1: Overview & Editorial Substation Figure */}
          <section id="overview" className="space-y-5">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#52606D]">
              <Link href="/" className="text-[#006CA8] hover:underline">
                Home
              </Link>
              <span aria-hidden="true">»</span>
              <a href="#architecture" className="text-[#006CA8] hover:underline">
                Grid Capital Governance
              </a>
              <span aria-hidden="true">»</span>
              <span>Overview</span>
            </nav>

            <h1 className="font-display text-3xl font-bold tracking-tight text-[#182026] sm:text-4xl">
              Blackstart
            </h1>

            <p className="max-w-3xl text-base leading-relaxed text-[#334155]">
              Blackstart provides feeder loss disaggregation, WESM liquidity stress modeling, and
              performance-gated capital governance for Philippine distribution utilities executing
              rural electric cooperative turnarounds without risking core grid liquidity.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/signup"
                className="inline-flex items-center rounded-[3px] bg-[#006CA8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#00588A]"
              >
                Create account
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center rounded-[3px] border border-[#BFC8D1] bg-white px-5 py-2.5 text-sm font-medium text-[#182026] transition-colors hover:bg-[#F4F5F3]"
              >
                Sign in
              </Link>
            </div>

            <figure className="pt-2">
              <div className="overflow-hidden border border-[#D5DCE3] bg-[#F4F5F3]">
                <Image
                  src="/images/substation-field.jpg"
                  alt="Utility engineers inspecting a distribution substation control cabinet beside step-down transformer bushings in daylight"
                  width={1344}
                  height={756}
                  priority
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
              <figcaption className="mt-2 text-xs text-[#52606D]">
                Distribution substation switchgear and feeder instrumentation — illustrative grid
                restoration and turnaround operations context.
              </figcaption>
            </figure>
          </section>

          {/* Section 2: Luzon WESM & Portfolio Baseline */}
          <section id="baseline" className="space-y-4 border-t border-[#D5DCE3] pt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#182026]">
                Luzon WESM &amp; portfolio baseline
              </h2>
              <span className="font-mono text-xs text-[#52606D]">Timezone: Asia/Manila (UTC+8)</span>
            </div>

            <div className="grid divide-y divide-[#D5DCE3] border border-[#D5DCE3] bg-[#F4F5F3] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
              <div className="p-4">
                <div className="text-xs text-[#52606D]">Weighted Portfolio DSL</div>
                <div className="tabular-nums-mono mt-1 text-xl font-bold text-[#006CA8]">
                  {baselinePortfolio.portfolio_dsl_pct}%
                </div>
              </div>
              <div className="p-4">
                <div className="text-xs text-[#52606D]">Above-Cap Cost / Month</div>
                <div className="tabular-nums-mono mt-1 text-xl font-bold text-[#C4322B]">
                  {formatPHPCompact(baselinePortfolio.total_monthly_bleed_php)}
                </div>
              </div>
              <div className="p-4">
                <div className="text-xs text-[#52606D]">DU Benchmark DSL</div>
                <div className="tabular-nums-mono mt-1 text-xl font-bold text-[#0F7B4F]">
                  {MERALCO_BENCHMARK_DSL_PCT}%
                </div>
              </div>
              <div className="p-4">
                <div className="text-xs text-[#52606D]">Tracked Feeders</div>
                <div className="tabular-nums-mono mt-1 text-xl font-bold text-[#182026]">
                  {PORTFOLIO_FEEDERS_45.length} across {PARTNER_ECS.length} ECs
                </div>
              </div>
            </div>

            <div className="table-region overflow-x-auto border border-[#D5DCE3] bg-white">
              <table className="w-full border-collapse text-left text-xs text-[#182026]">
                <thead>
                  <tr className="border-b border-[#D5DCE3] bg-[#ECEEEB] font-mono text-[11px] text-[#2B3640]">
                    <th className="px-4 py-2.5 font-semibold">Interval</th>
                    <th className="px-4 py-2.5 font-semibold">WESM Clearing</th>
                    <th className="px-4 py-2.5 font-semibold">Luzon Reserve</th>
                    <th className="px-4 py-2.5 font-semibold">Industrial Draw</th>
                    <th className="px-4 py-2.5 font-semibold">Grid Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EBF0]">
                  {LUZON_WESM_TICKERS.map((tick) => (
                    <tr key={tick.intervalLabel} className="hover:bg-[#F4F5F3]/70">
                      <td className="tabular-nums-mono px-4 py-2.5 font-medium">
                        {tick.region} · {tick.intervalLabel}
                      </td>
                      <td className="tabular-nums-mono px-4 py-2.5 font-semibold">
                        ₱{tick.clearingPricePhpKwh.toFixed(2)}/kWh
                      </td>
                      <td className="tabular-nums-mono px-4 py-2.5">{tick.reserveMarginMw} MW</td>
                      <td className="tabular-nums-mono px-4 py-2.5">{tick.paxSilicaMw} MW</td>
                      <td
                        className={`px-4 py-2.5 font-mono font-semibold ${
                          tick.status === "NORMAL"
                            ? "text-[#0F7B4F]"
                            : tick.status === "YELLOW ALERT"
                              ? "text-[#B45309]"
                              : "text-[#C4322B]"
                        }`}
                      >
                        {tick.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 3: Governance Workflows */}
          <section id="architecture" className="space-y-4 border-t border-[#D5DCE3] pt-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#182026]">
              Governance workflows
            </h2>
            <p className="max-w-3xl text-sm text-[#52606D]">
              Six integrated modules cover liquidity stress simulation, feeder loss separation,
              tranche gate locks, ERC reporting, offline field auditing, and organization access.
            </p>

            <div className="grid gap-x-8 gap-y-6 border-t border-[#E6EBF0] pt-6 sm:grid-cols-2">
              {WORKFLOW_ITEMS.map((item) => (
                <div key={item.title} className="space-y-1.5">
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1 font-display text-lg font-semibold text-[#006CA8] hover:underline"
                  >
                    <span>{item.title}</span>
                    <span aria-hidden="true">›</span>
                  </Link>
                  <p className="text-sm leading-relaxed text-[#52606D]">{item.summary}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 4: Target Cooperative Portfolio */}
          <section id="ec-portfolio" className="space-y-4 border-t border-[#D5DCE3] pt-8">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#182026]">
                  Target cooperative portfolio
                </h2>
                <p className="mt-1 text-sm text-[#52606D]">
                  Synthetic 45-feeder baseline across three rural electric cooperatives.
                </p>
              </div>
              <p className="tabular-nums-mono text-xs text-[#52606D]">
                Cluster 3 cap: {ERC_CAP_CLUSTER_3_PCT}% · Cluster 4 cap: {ERC_CAP_CLUSTER_4_PCT}%
              </p>
            </div>

            <div className="table-region overflow-x-auto border border-[#D5DCE3] bg-white">
              <table className="w-full border-collapse text-left text-xs text-[#182026]">
                <thead>
                  <tr className="border-b border-[#D5DCE3] bg-[#ECEEEB] font-mono text-[11px] text-[#2B3640]">
                    <th className="px-4 py-3 font-semibold">Cooperative</th>
                    <th className="px-4 py-3 font-semibold">Province</th>
                    <th className="px-4 py-3 font-semibold">ERC Cluster / Cap</th>
                    <th className="px-4 py-3 font-semibold">Baseline DSL</th>
                    <th className="px-4 py-3 font-semibold">Above Cap</th>
                    <th className="px-4 py-3 font-semibold">Data Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EBF0]">
                  {PARTNER_ECS.map((ec) => {
                    const aboveCapPp = Math.max(0, ec.baselineDslPct - ec.ercCapPct);
                    return (
                      <tr key={ec.ecCode} className="hover:bg-[#F4F5F3]/70">
                        <th scope="row" className="px-4 py-3 font-semibold">
                          <span className="font-mono text-[#182026]">{ec.ecCode}</span>
                          <div className="mt-0.5 font-sans text-xs font-normal text-[#52606D]">
                            {ec.ecName}
                          </div>
                        </th>
                        <td className="px-4 py-3 text-[#52606D]">{ec.province}</td>
                        <td className="tabular-nums-mono px-4 py-3">
                          {ec.ercCluster} · {ec.ercCapPct.toFixed(2)}%
                        </td>
                        <td className="tabular-nums-mono px-4 py-3 font-medium">
                          {ec.baselineDslPct.toFixed(2)}%
                        </td>
                        <td className="tabular-nums-mono px-4 py-3 font-semibold text-[#C4322B]">
                          +{aboveCapPp.toFixed(2)} pp
                        </td>
                        <td
                          className={`tabular-nums-mono px-4 py-3 font-semibold ${
                            ec.dataConfidenceScore < 95 ? "text-[#B45309]" : "text-[#0F7B4F]"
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
          </section>

          {/* Section 5: Security & Regulatory Controls */}
          <section id="security" className="space-y-4 border-t border-[#D5DCE3] pt-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#182026]">
              Security &amp; RA 10173 controls
            </h2>

            <div className="grid divide-y divide-[#D5DCE3] border border-[#D5DCE3] bg-[#F4F5F3] md:grid-cols-3 md:divide-x md:divide-y-0">
              {CONTROL_ITEMS.map((ctrl) => (
                <div key={ctrl.title} className="p-5">
                  <h3 className="font-display text-base font-semibold text-[#182026]">
                    {ctrl.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#52606D]">{ctrl.detail}</p>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>

      {/* Institutional Footer */}
      <footer className="mt-12 border-t border-[#D5DCE3] bg-[#ECEEEB] py-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 text-xs text-[#52606D] sm:flex-row sm:items-center sm:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <BlackstartLogo size="sm" showSubtitle={false} />
            <span className="font-mono">RA 10173 compliant · Asia/Manila</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="text-[#006CA8] hover:underline">
              Sign in
            </Link>
            <Link href="/signup" className="text-[#006CA8] hover:underline">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
