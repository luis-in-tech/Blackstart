interface BlackstartLogoProps {
  size?: "sm" | "md";
  showSubtitle?: boolean;
  subtitle?: string;
}

export function BlackstartLogo({
  size = "md",
  showSubtitle = true,
  subtitle = "Grid Capital Governance",
}: BlackstartLogoProps) {
  const iconBoxClass = size === "sm" ? "size-8" : "size-9";
  const wordmarkClass =
    size === "sm"
      ? "font-display text-sm font-bold tracking-wider text-text-primary"
      : "font-display text-base font-bold tracking-wider text-text-primary";

  return (
    <span className="inline-flex items-center gap-3">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={`${iconBoxClass} shrink-0`}
      >
        <rect
          x="0.5"
          y="0.5"
          width="31"
          height="31"
          className="fill-panel stroke-border-strong"
          strokeWidth="1"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M6 5H21.5L25 8.5V13.5L22.5 15.5L26 18.5V23.5L22.5 27H6V5ZM11.5 9.5V13.2H19.5V9.5H11.5ZM11.5 18V22.5H20.5V18H11.5Z"
          className="fill-text-primary"
        />
        <rect x="24" y="5" width="2.5" height="6" className="fill-cyan-live" />
      </svg>

      <span className="flex flex-col leading-tight">
        <span className={wordmarkClass}>BLACKSTART</span>
        {showSubtitle && (
          <span className="mt-0.5 text-xs font-normal text-text-muted">{subtitle}</span>
        )}
      </span>
    </span>
  );
}
