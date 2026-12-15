export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#0b3d66" />
      <rect x="2" y="2" width="36" height="36" rx="9" fill="none" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1" />
      <path d="M9 33V19a11 11 0 0 1 22 0v14" fill="none" stroke="#df9b1a" strokeWidth="2.75" strokeLinecap="round" />
      <path d="M15 33v-9a5 5 0 0 1 10 0v9z" fill="#b84a24" />
      <g fill="#ffffff">
        <circle cx="16.5" cy="12.5" r="1.2" />
        <circle cx="23.5" cy="12.5" r="1.2" />
        <circle cx="20" cy="15" r="1.2" />
        <circle cx="16.5" cy="17.5" r="1.2" />
        <circle cx="23.5" cy="17.5" r="1.2" />
      </g>
    </svg>
  );
}

export function Logo({
  light = false,
  subtitle = false,
  variant = "default",
}: {
  light?: boolean;
  subtitle?: boolean;
  variant?: "default" | "stitch";
}) {
  const isStitch = variant === "stitch";
  return (
    <span className="inline-flex min-w-0 items-center gap-2 sm:gap-2.5">
      <LogoMark className="h-8 w-8 shrink-0 shadow-2xs sm:h-9 sm:w-9" />
      <span className="flex min-w-0 flex-col">
        <span
          className={`font-display font-bold tracking-tight ${
            isStitch ? "text-base sm:text-xl leading-tight" : "text-xl leading-none"
          } ${light ? "text-white" : isStitch ? "text-primary" : "text-azul"}`}
        >
          Plaza{" "}
          <span
            className={
              light
                ? isStitch
                  ? "text-secondary-fixed-dim"
                  : "text-maiz"
                : isStitch
                  ? "text-terracotta-vivid"
                  : "text-barro"
            }
          >
            Aragón
          </span>
        </span>
        {subtitle &&
          (isStitch ? (
            <span
              className={`mt-0.5 inline-flex items-center gap-1 whitespace-nowrap text-[10px] font-extrabold uppercase tracking-[0.04em] leading-none sm:gap-1.5 sm:text-[11px] sm:tracking-[0.08em] ${
                light ? "text-white/75" : "text-on-surface-variant"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  light ? "bg-whatsapp-green" : "bg-badge-occupied-text"
                }`}
              />
              <span>Olanchito · Honduras</span>
            </span>
          ) : (
            <span
              className={`mt-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] sm:tracking-[0.16em] leading-none ${
                light ? "text-crema/75" : "text-piedra"
              }`}
            >
              Olanchito · Honduras
            </span>
          ))}
      </span>
    </span>
  );
}

