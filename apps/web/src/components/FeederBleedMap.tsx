"use client";

import { useId, useState } from "react";
import { Crosshair, MapPin } from "lucide-react";
import { formatPHP, formatPHPCompact } from "@/lib/ph-format";
import { PARTNER_ECS } from "@/lib/ph-grid-data";
import type { DisaggregatedFeederResult } from "@/lib/schemas";
import { useBlackstartTheme } from "@/lib/theme";

interface FeederBleedMapProps {
  feeders: ReadonlyArray<DisaggregatedFeederResult>;
}

interface ProjectedPoint {
  feeder: DisaggregatedFeederResult;
  x: number;
  y: number;
  markerSize: number;
  color: string;
}

const MIN_LON = 119.6;
const MAX_LON = 124.7;
const MIN_LAT = 12.3;
const MAX_LAT = 16.5;

const SVG_WIDTH = 620;
const SVG_HEIGHT = 400;
const PAD_X = 48;
const PAD_Y = 36;

function projectLatLon(latitude: number, longitude: number): { x: number; y: number } {
  const normX = (longitude - MIN_LON) / (MAX_LON - MIN_LON);
  const normY = (MAX_LAT - latitude) / (MAX_LAT - MIN_LAT);
  return {
    x: PAD_X + normX * (SVG_WIDTH - PAD_X * 2),
    y: PAD_Y + normY * (SVG_HEIGHT - PAD_Y * 2),
  };
}

function hashCode(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function driverColorHex(
  driver: DisaggregatedFeederResult["dominant_driver"],
  isDark: boolean,
): string {
  switch (driver) {
    case "NON_TECHNICAL_PILFERAGE":
      return isDark ? "#F25F5C" : "#C4322B";
    case "TECHNICAL_OVERLOAD":
      return isDark ? "#F0A92D" : "#B45309";
    case "WITHIN_ERC_CAP":
      return isDark ? "#23C184" : "#0F7B4F";
  }
}

function driverBadgeClass(driver: DisaggregatedFeederResult["dominant_driver"]): string {
  switch (driver) {
    case "NON_TECHNICAL_PILFERAGE":
      return "border-red-bleed/45 bg-red-bleed/10 text-red-bleed";
    case "TECHNICAL_OVERLOAD":
      return "border-amber-alert/45 bg-amber-alert/10 text-amber-alert";
    case "WITHIN_ERC_CAP":
      return "border-emerald-stable/45 bg-emerald-stable/10 text-emerald-stable";
  }
}

function formatDriverLabel(driver: DisaggregatedFeederResult["dominant_driver"]): string {
  switch (driver) {
    case "NON_TECHNICAL_PILFERAGE":
      return "Non-Technical Pilferage";
    case "TECHNICAL_OVERLOAD":
      return "Technical Overload";
    case "WITHIN_ERC_CAP":
      return "Within ERC Cap";
  }
}

// Simplified Luzon -> Quezon -> Bicol peninsula geographic envelope for the SVG frame.
const LUZON_LAND_POINTS = (
  [
    [16.35, 119.85],
    [16.4, 121.6],
    [15.8, 121.55],
    [14.9, 121.65],
    [14.15, 122.35],
    [13.85, 123.55],
    [13.05, 124.2],
    [12.55, 124.05],
    [12.85, 123.3],
    [13.75, 121.85],
    [13.7, 121.05],
    [14.55, 120.95],
    [14.35, 120.55],
    [14.85, 120.05],
    [15.7, 119.9],
  ] as const
)
  .map(([lat, lon]) => {
    const pt = projectLatLon(lat, lon);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  })
  .join(" ");

const CLARK_ANCHOR = projectLatLon(15.185, 120.56);

export function FeederBleedMap({ feeders }: FeederBleedMapProps) {
  const { theme } = useBlackstartTheme();
  const isDark = theme === "dark";
  const gridPatternId = useId();
  const [selectedEcFilter, setSelectedEcFilter] = useState<string>("ALL");
  const [selectedFeederCode, setSelectedFeederCode] = useState<string | null>(null);

  const svgColors = isDark
    ? {
        grid: "#1B2027",
        landFill: "#111418",
        landStroke: "#39424E",
        tie: "#2CA9E1",
        clarkFill: "#0B0D10",
        clarkStroke: "#7AA2D4",
        subFill: "#F3F5F7",
        subStroke: "#0B0D10",
        subLabel: "#F3F5F7",
        subMeta: "#9AA6B4",
        markerStroke: "#050505",
        focusStroke: "#F3F5F7",
      }
    : {
        grid: "#E6EBF0",
        landFill: "#F4F5F3",
        landStroke: "#BFC8D1",
        tie: "#006CA8",
        clarkFill: "#FFFFFF",
        clarkStroke: "#3B5B8A",
        subFill: "#182026",
        subStroke: "#FFFFFF",
        subLabel: "#182026",
        subMeta: "#52606D",
        markerStroke: "#FFFFFF",
        focusStroke: "#182026",
      };

  const ecMap = new Map(PARTNER_ECS.map((ec) => [ec.ecCode, ec]));

  const projectedPoints: ProjectedPoint[] = feeders.map((feeder, idx) => {
    const ec = ecMap.get(feeder.ec_code);
    const baseLat = ec?.latitude ?? 14.5995;
    const baseLon = ec?.longitude ?? 120.9842;
    const seed = hashCode(feeder.feeder_code);
    const angle = ((seed % 360) * Math.PI) / 180;
    const ring = 0.08 + ((idx % 5) + (seed % 4) * 0.35) * 0.065;
    const lat = baseLat + Math.sin(angle) * ring * 0.72;
    const lon = baseLon + Math.cos(angle) * ring;
    const pos = projectLatLon(lat, lon);

    const bleedScale = Math.min(1, feeder.monthly_unrecovered_bleed_php / 1_500_000);
    const markerSize = 7 + bleedScale * 9;

    return {
      feeder,
      x: pos.x,
      y: pos.y,
      markerSize,
      color: driverColorHex(feeder.dominant_driver, isDark),
    };
  });

  const visiblePoints =
    selectedEcFilter === "ALL"
      ? projectedPoints
      : projectedPoints.filter((pt) => pt.feeder.ec_code === selectedEcFilter);

  const sortedByBleed = [...visiblePoints].sort(
    (a, b) => b.feeder.monthly_unrecovered_bleed_php - a.feeder.monthly_unrecovered_bleed_php,
  );
  const topBleedPoint = sortedByBleed[0] ?? null;
  const focusedPoint =
    visiblePoints.find((pt) => pt.feeder.feeder_code === selectedFeederCode) ?? topBleedPoint;

  const substationNodes = PARTNER_ECS.map((ec) => {
    const pt = projectLatLon(ec.latitude, ec.longitude);
    const ecFeeders = projectedPoints.filter((item) => item.feeder.ec_code === ec.ecCode);
    const totalEcBleed = ecFeeders.reduce(
      (sum, item) => sum + item.feeder.monthly_unrecovered_bleed_php,
      0,
    );
    return {
      ec,
      x: pt.x,
      y: pt.y,
      feederCount: ecFeeders.length,
      totalEcBleed,
    };
  });

  const topThreeHotspots = sortedByBleed.slice(0, 3);

  return (
    <div className="border border-border-hairline bg-panel/94 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-hairline pb-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-cyan-live">
            Luzon &amp; Bicol Substation Geo-Schematic
          </p>
          <h2 className="mt-1 text-base font-semibold text-text-primary">
            Feeder Unrecovered Bleed Map ({visiblePoints.length} active feeders)
          </h2>
          <p className="mt-1 text-xs/relaxed text-text-muted">
            Clustered around NEECO-I (Nueva Ecija), QUEZELCO-I (Quezon), and SORECO-II (Sorsogon)
            69kV substations. Marker footprint scales with monthly above-cap PHP bleed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter map by electric cooperative">
          {["ALL", ...PARTNER_ECS.map((ec) => ec.ecCode)].map((code) => {
            const active = selectedEcFilter === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => setSelectedEcFilter(code)}
                className={`border px-2.5 py-1 font-mono text-xs transition-colors ${
                  active
                    ? "border-cyan-live bg-accent-soft font-semibold text-cyan-live"
                    : "border-border-hairline bg-surface text-text-muted hover:border-border-strong hover:text-text-primary"
                }`}
              >
                {code}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* SVG Geo-Schematic Canvas */}
        <div className="border border-border-hairline bg-surface/90 p-3 lg:col-span-8">
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="h-auto w-full border border-border-subtle bg-panel"
            role="img"
            aria-label="Luzon and Bicol electric cooperative feeder bleed schematic map"
          >
            <defs>
              <pattern
                id={gridPatternId}
                width="32"
                height="32"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 32 0 L 0 0 0 32"
                  fill="none"
                  stroke={svgColors.grid}
                  strokeWidth="0.75"
                />
              </pattern>
            </defs>

            <rect width={SVG_WIDTH} height={SVG_HEIGHT} fill={`url(#${gridPatternId})`} />

            {/* Stylized Luzon-Bicol shoreline backdrop */}
            <polygon
              points={LUZON_LAND_POINTS}
              fill={svgColors.landFill}
              stroke={svgColors.landStroke}
              strokeWidth="1.25"
            />

            {/* NGCP 230kV backbone schematic tie-lines */}
            {substationNodes.map((node) => (
              <line
                key={`tie-${node.ec.ecCode}`}
                x1={CLARK_ANCHOR.x}
                y1={CLARK_ANCHOR.y}
                x2={node.x}
                y2={node.y}
                stroke={svgColors.tie}
                strokeOpacity="0.32"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
            ))}

            {/* New Clark City Pax Silica reference node */}
            <g>
              <polygon
                points={`${CLARK_ANCHOR.x},${CLARK_ANCHOR.y - 6} ${CLARK_ANCHOR.x + 6},${CLARK_ANCHOR.y} ${CLARK_ANCHOR.x},${CLARK_ANCHOR.y + 6} ${CLARK_ANCHOR.x - 6},${CLARK_ANCHOR.y}`}
                fill={svgColors.clarkFill}
                stroke={svgColors.clarkStroke}
                strokeWidth="1.5"
              />
              <text
                x={CLARK_ANCHOR.x - 8}
                y={CLARK_ANCHOR.y + 16}
                fill={svgColors.clarkStroke}
                fontSize="9"
                fontFamily="monospace"
                textAnchor="middle"
              >
                NCC PAX SILICA 230kV
              </text>
            </g>

            {/* Substation crosshairs & labels */}
            {substationNodes.map((node) => (
              <g key={`sub-${node.ec.ecCode}`}>
                <rect
                  x={node.x - 16}
                  y={node.y - 16}
                  width="32"
                  height="32"
                  fill="none"
                  stroke={svgColors.tie}
                  strokeOpacity="0.4"
                  strokeDasharray="2 2"
                />
                <rect
                  x={node.x - 4}
                  y={node.y - 4}
                  width="8"
                  height="8"
                  fill={svgColors.subFill}
                  stroke={svgColors.subStroke}
                  strokeWidth="1.2"
                />
                <text
                  x={node.x + 12}
                  y={node.y - 10}
                  fill={svgColors.subLabel}
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  {node.ec.ecCode} ({node.ec.ercCluster})
                </text>
                <text
                  x={node.x + 12}
                  y={node.y + 2}
                  fill={svgColors.subMeta}
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {node.ec.substation} · Cap {node.ec.ercCapPct.toFixed(2)}%
                </text>
              </g>
            ))}

            {/* Individual feeder bleed markers (sharp squares, diamond highlight when focused) */}
            {visiblePoints.map((pt) => {
              const isFocused = focusedPoint?.feeder.feeder_code === pt.feeder.feeder_code;
              const half = pt.markerSize / 2;
              return (
                <g
                  key={pt.feeder.feeder_code}
                  tabIndex={0}
                  role="button"
                  aria-label={`${pt.feeder.feeder_code}: DSL ${pt.feeder.total_dsl_pct.toFixed(2)}% (cap ${pt.feeder.erc_cap_pct.toFixed(2)}%), ${formatPHP(pt.feeder.monthly_unrecovered_bleed_php)}/mo`}
                  onClick={() => setSelectedFeederCode(pt.feeder.feeder_code)}
                  onMouseEnter={() => setSelectedFeederCode(pt.feeder.feeder_code)}
                  onFocus={() => setSelectedFeederCode(pt.feeder.feeder_code)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedFeederCode(pt.feeder.feeder_code);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  {isFocused && (
                    <rect
                      x={pt.x - half - 4}
                      y={pt.y - half - 4}
                      width={pt.markerSize + 8}
                      height={pt.markerSize + 8}
                      fill="none"
                      stroke={svgColors.focusStroke}
                      strokeWidth="1.5"
                    />
                  )}
                  <rect
                    x={pt.x - half}
                    y={pt.y - half}
                    width={pt.markerSize}
                    height={pt.markerSize}
                    fill={pt.color}
                    fillOpacity={isFocused ? 0.95 : 0.78}
                    stroke={svgColors.markerStroke}
                    strokeWidth="1"
                  />
                </g>
              );
            })}
          </svg>

          {/* Map Legend */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border-hairline pt-2.5 text-xs text-text-muted">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <span className="size-2.5 bg-red-bleed" /> Pilferage Dominant
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <span className="size-2.5 bg-amber-alert" /> Technical Overload
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <span className="size-2.5 bg-emerald-stable" /> Within ERC Cap
              </span>
            </div>
            <span className="tabular-nums-mono text-[11px]">
              EPSG:4326 SCHEMATIC · 12.3°N–16.5°N
            </span>
          </div>
        </div>

        {/* Selected Feeder Inspector & Top Bleed Hotspots */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-4">
          {focusedPoint !== null ? (
            <div className="border border-border-hairline bg-surface/90 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-cyan-live">
                  <Crosshair className="size-3.5" />
                  Feeder Telemetry Focus
                </span>
                <span
                  className={`border px-2 py-0.5 font-mono text-[11px] font-semibold ${driverBadgeClass(
                    focusedPoint.feeder.dominant_driver,
                  )}`}
                >
                  {formatDriverLabel(focusedPoint.feeder.dominant_driver)}
                </span>
              </div>

              <h3 className="mt-2 font-mono text-base font-bold text-text-primary">
                {focusedPoint.feeder.feeder_code}
              </h3>
              <p className="text-xs text-text-muted">
                {focusedPoint.feeder.ec_code} ·{" "}
                {ecMap.get(focusedPoint.feeder.ec_code)?.substation ?? focusedPoint.feeder.ec_code}
              </p>

              <dl className="mt-3 space-y-2 border-t border-border-hairline pt-3 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-text-muted">Total DSL vs ERC Cap</dt>
                  <dd className="tabular-nums-mono font-semibold text-text-primary">
                    {focusedPoint.feeder.total_dsl_pct.toFixed(2)}% /{" "}
                    {focusedPoint.feeder.erc_cap_pct.toFixed(2)}%
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-text-muted">Tech / Non-Tech Split</dt>
                  <dd className="tabular-nums-mono text-text-primary">
                    {focusedPoint.feeder.technical_loss_pct.toFixed(2)}% /{" "}
                    {focusedPoint.feeder.non_technical_loss_pct.toFixed(2)}%
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-text-muted">Monthly Above-Cap Bleed</dt>
                  <dd className="tabular-nums-mono font-semibold text-red-bleed">
                    {formatPHP(focusedPoint.feeder.monthly_unrecovered_bleed_php)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-text-muted">Annualized Exposure</dt>
                  <dd className="tabular-nums-mono text-text-primary">
                    {formatPHPCompact(focusedPoint.feeder.monthly_unrecovered_bleed_php * 12)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-text-muted">Isolation Forest Score</dt>
                  <dd className="tabular-nums-mono font-semibold text-text-primary">
                    {focusedPoint.feeder.isolation_forest_score.toFixed(3)}{" "}
                    {focusedPoint.feeder.is_anomalous ? "(Anomaly)" : "(Nominal)"}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <div className="border border-border-hairline bg-surface/90 p-4 text-xs text-text-muted">
              No feeder records match the active filter.
            </div>
          )}

          <div className="border border-border-hairline bg-surface/90 p-4">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-text-primary">
              <MapPin className="size-3.5 text-red-bleed" />
              Highest Unrecovered Bleed Hotspots
            </p>
            <div className="mt-3 space-y-2">
              {topThreeHotspots.map((item) => {
                const active =
                  focusedPoint?.feeder.feeder_code === item.feeder.feeder_code;
                return (
                  <button
                    key={item.feeder.feeder_code}
                    type="button"
                    onClick={() => setSelectedFeederCode(item.feeder.feeder_code)}
                    className={`flex w-full items-center justify-between border px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? "border-cyan-live bg-accent-soft"
                        : "border-border-hairline bg-panel hover:border-border-strong"
                    }`}
                  >
                    <div>
                      <div className="font-mono font-semibold text-text-primary">
                        {item.feeder.feeder_code}
                      </div>
                      <div className="text-[11px] text-text-muted">
                        {item.feeder.ec_code} · DSL {item.feeder.total_dsl_pct.toFixed(2)}%
                      </div>
                    </div>
                    <span className="tabular-nums-mono font-semibold text-red-bleed">
                      {formatPHP(item.feeder.monthly_unrecovered_bleed_php)}/mo
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
