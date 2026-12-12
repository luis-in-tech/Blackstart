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
          x="1"
          y="1"
          width="30"
          height="30"
          fill="#1B2A38"
          stroke="#39424E"
          strokeWidth="1"
        />
        <path
          d="M9 7.5V24.5"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="square"
        />
        <path
          d="M11.5 8.5H18L20.5 10.75V13.75L18 15.5H11.5"
          stroke="#0095DA"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <path
          d="M11.5 15.5H19L22 18V21.5L19 23.5H11.5"
          stroke="#0095DA"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <circle cx="23.5" cy="8.5" r="2.2" fill="#F2A900" />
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
