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
  const iconBoxClass = size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const wordmarkClass =
    size === "sm"
      ? "text-xs font-semibold tracking-[0.14em] text-text-primary"
      : "text-sm font-semibold tracking-[0.14em] text-text-primary";

  return (
    <span className="inline-flex items-center gap-3">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={`${iconBoxClass} shrink-0`}
      >
        <rect
          x="1"
          y="1"
          width="30"
          height="30"
          rx="7"
          fill="#0B1220"
          stroke="#1E293B"
          strokeWidth="1.5"
        />
        <path
          d="M9 7.5V24.5"
          stroke="#F1F5F9"
          strokeWidth="2.5"
          strokeLinecap="square"
        />
        <path
          d="M11.5 8.5H18L20.5 10.75V13.75L18 15.5H11.5"
          stroke="#22D3EE"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M11.5 15.5H19L22 18V21.5L19 23.5H11.5"
          stroke="#22D3EE"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="23.5" cy="8.5" r="2.1" fill="#10B981" />
      </svg>

      <span className="flex flex-col leading-tight">
        <span className={wordmarkClass}>BLACKSTART</span>
        {showSubtitle && (
          <span className="mt-0.5 text-[11px] font-normal text-text-muted">{subtitle}</span>
        )}
      </span>
    </span>
  );
}
