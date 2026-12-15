import type { PaymentStatus, SpaceStatus } from "@/lib/types";

const DEFAULT_STATUS: Record<SpaceStatus | PaymentStatus, { label: string; className: string; dotClass: string }> = {
  available: {
    label: "Disponible",
    className: "bg-selva-claro/90 text-selva ring-1 ring-selva/20",
    dotClass: "bg-selva",
  },
  occupied: {
    label: "Ocupado",
    className: "bg-turquesa-claro/80 text-azul ring-1 ring-azul/15",
    dotClass: "bg-emerald-500 animate-pulse",
  },
  construction: {
    label: "En preventa · Obra",
    className: "bg-maiz-claro text-[#734d08] ring-1 ring-maiz/35",
    dotClass: "bg-maiz",
  },
  pending: {
    label: "En revisión",
    className: "bg-maiz-claro text-[#734d08] ring-1 ring-maiz/35",
    dotClass: "bg-maiz animate-pulse",
  },
  verified: {
    label: "Verificado",
    className: "bg-selva-claro/90 text-selva ring-1 ring-selva/20",
    dotClass: "bg-selva",
  },
  rejected: {
    label: "Rechazado",
    className: "bg-barro-claro text-barro ring-1 ring-barro/25",
    dotClass: "bg-barro",
  },
};

const STITCH_STATUS: Record<SpaceStatus | PaymentStatus, { label: string; className: string; dotClass: string }> = {
  available: {
    label: "Disponible",
    className: "bg-badge-occupied-bg/95 text-badge-occupied-text ring-1 ring-badge-occupied-text/20",
    dotClass: "bg-badge-occupied-text",
  },
  occupied: {
    label: "Ocupado",
    className: "bg-error-container/95 text-on-error-container ring-1 ring-error/20",
    dotClass: "bg-error",
  },
  construction: {
    label: "En preventa · Obra",
    className: "bg-badge-waitlist-bg/95 text-badge-waitlist-text ring-1 ring-badge-waitlist-text/20",
    dotClass: "bg-badge-waitlist-text",
  },
  pending: {
    label: "En revisión",
    className: "bg-badge-waitlist-bg/95 text-badge-waitlist-text ring-1 ring-badge-waitlist-text/20",
    dotClass: "bg-badge-waitlist-text animate-pulse",
  },
  verified: {
    label: "Verificado",
    className: "bg-badge-occupied-bg/95 text-badge-occupied-text ring-1 ring-badge-occupied-text/20",
    dotClass: "bg-badge-occupied-text",
  },
  rejected: {
    label: "Rechazado",
    className: "bg-secondary-fixed text-secondary ring-1 ring-secondary/20",
    dotClass: "bg-secondary",
  },
};

export function StatusBadge({
  status,
  variant = "default",
}: {
  status: SpaceStatus | PaymentStatus;
  variant?: "default" | "stitch";
}) {
  const isStitch = variant === "stitch";
  const { label, className, dotClass } = (isStitch ? STITCH_STATUS : DEFAULT_STATUS)[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full uppercase ${
        isStitch
          ? "px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] backdrop-blur-sm"
          : "px-3 py-1 text-[11px] font-bold tracking-wider"
      } ${className}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
      {label}
    </span>
  );
}

