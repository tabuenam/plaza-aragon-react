import type { PaymentStatus, SpaceStatus } from "@/lib/types";

const STATUS: Record<SpaceStatus | PaymentStatus, { label: string; className: string; dotClass: string }> = {
  available: {
    label: "Disponible",
    className: "bg-badge-occupied-bg/95 text-badge-occupied-text ring-1 ring-badge-occupied-text/20",
    dotClass: "bg-badge-occupied-text",
  },
  occupied: {
    label: "Ocupado",
    className: "bg-badge-occupied-bg/95 text-badge-occupied-text ring-1 ring-badge-occupied-text/20",
    dotClass: "bg-badge-occupied-text animate-pulse",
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

export function StatusBadge({ status }: { status: SpaceStatus | PaymentStatus }) {
  const { label, className, dotClass } = STATUS[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] uppercase backdrop-blur-sm ${className}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
      {label}
    </span>
  );
}

