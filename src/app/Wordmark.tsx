/** SiteZero wordmark: lowercase "site" + bolt + "zero" in Archivo ExtraBold, wide. */
export function Wordmark({ inverse = false, className = "" }: { inverse?: boolean; className?: string }) {
  const word = inverse ? "#FFFFFF" : "#0B1B3F";
  const bolt = inverse ? "#5B8CFF" : "#2563FF";
  return (
    <span
      className={`inline-flex items-center text-2xl leading-none ${className}`}
      style={{ fontFamily: "var(--font-archivo), system-ui, sans-serif", fontWeight: 800, fontStretch: "112%", letterSpacing: "-0.02em", color: word }}
      aria-label="SiteZero"
    >
      <span aria-hidden="true">site</span>
      <svg aria-hidden="true" viewBox="0 0 16 28" className="mx-[0.06em] h-[1.25em] w-auto translate-y-[0.12em]">
        <path d="M10 0 L1 16 H7 L5 28 L15 10 H9 L12 0 Z" fill={bolt} />
      </svg>
      <span aria-hidden="true">zero</span>
    </span>
  );
}

/** Brand motif: three rounded speed lines stepping down in length. */
export function SpeedLines({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 60 30" className={`speed-in ${className}`}>
      <rect x="0" y="0" width="60" height="6" rx="3" fill="currentColor" />
      <rect x="14" y="12" width="46" height="6" rx="3" fill="currentColor" opacity=".75" />
      <rect x="28" y="24" width="32" height="6" rx="3" fill="currentColor" opacity=".5" />
    </svg>
  );
}
