"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavIconKey = "grid" | "document" | "check-circle" | "clock" | "trending-up";

type NavItem = {
  href: string;
  label: string;
  mobileLabel: string;
  breadcrumbTitle: string;
  icon: NavIconKey;
  exact?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/admin",
    label: "Resumen y Locales",
    mobileLabel: "Inicio",
    breadcrumbTitle: "Panel de Control",
    icon: "grid",
    exact: true,
  },
  {
    href: "/admin/contratos",
    label: "Contratos",
    mobileLabel: "Contratos",
    breadcrumbTitle: "Contratos de Arrendamiento",
    icon: "document",
  },
  {
    href: "/admin/pagos",
    label: "Verificación de Pagos",
    mobileLabel: "Pagos",
    breadcrumbTitle: "Verificación de Pagos",
    icon: "check-circle",
  },
  {
    href: "/admin/historial",
    label: "Historial Contable",
    mobileLabel: "Historial",
    breadcrumbTitle: "Historial Contable",
    icon: "clock",
  },
  {
    href: "/admin/rentabilidad",
    label: "Rentabilidad y Gastos",
    mobileLabel: "Finanzas",
    breadcrumbTitle: "Rentabilidad y Gastos",
    icon: "trending-up",
  },
];

const NAV_ICON_PATHS: Record<NavIconKey, string> = {
  grid: "M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z",
  document:
    "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  "check-circle": "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
  clock: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  "trending-up": "M13 7h8m0 0v8m0-8l-8 8-4-4-6 6",
};

function NavIcon({ icon, active }: { icon: NavIconKey; active: boolean }) {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.2 : 1.85}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={NAV_ICON_PATHS[icon]} />
    </svg>
  );
}

function isTabActive(pathname: string, item: NavItem) {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminNavTabs() {
  const pathname = usePathname();

  return (
    <div className="hidden border-t border-crema/60 bg-arena/40 px-4 sm:block sm:px-6">
      <nav
        aria-label="Navegación de administración"
        className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-2 py-2"
      >
        {NAV_ITEMS.map((item) => {
          const active = isTabActive(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-10 items-center justify-start rounded-xl px-4 py-2 text-center text-xs font-semibold transition ${
                active
                  ? "bg-azul text-white shadow-xs ring-1 ring-azul-oscuro/20"
                  : "text-piedra hover:bg-crema/60 hover:text-tinta"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function AdminMobileBottomNav() {
  const pathname = usePathname();

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 pb-[max(0.625rem,env(safe-area-inset-bottom,0px))] pl-[max(0.625rem,env(safe-area-inset-left,0px))] pr-[max(0.625rem,env(safe-area-inset-right,0px))] sm:hidden">
      <nav
        aria-label="Navegación móvil de administración"
        className="pointer-events-auto mx-auto grid w-full max-w-md grid-cols-5 items-center gap-0.5 rounded-2xl border border-crema/90 bg-white/95 p-1.5 shadow-[0_10px_30px_-6px_rgba(11,61,102,0.18),0_2px_8px_-2px_rgba(22,32,42,0.08)] ring-1 ring-white/70 backdrop-blur-md"
      >
        {NAV_ITEMS.map((item) => {
          const active = isTabActive(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`group flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1.5 text-center transition-all duration-200 active:scale-95 ${
                active
                  ? "bg-azul text-white shadow-xs ring-1 ring-azul-oscuro/15"
                  : "text-piedra hover:bg-arena hover:text-tinta"
              }`}
            >
              <NavIcon icon={item.icon} active={active} />
              <span
                className={`max-w-full truncate text-[10.5px] leading-tight tracking-[-0.01em] ${
                  active ? "font-bold" : "font-semibold"
                }`}
              >
                {item.mobileLabel}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function AdminBreadcrumbs() {
  const pathname = usePathname();
  const activeItem =
    NAV_ITEMS.find((item) => isTabActive(pathname, item)) ?? NAV_ITEMS[0];
  const isRoot = activeItem.href === "/admin";

  return (
    <nav
      aria-label="Ruta de navegación"
      className="mb-4 flex items-center gap-1.5 text-xs font-medium text-piedra"
    >
      <ol className="flex flex-wrap items-center gap-1.5">
        <li className="inline-flex items-center gap-1.5">
          <svg
            className="h-3.5 w-3.5 text-azul/70"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
            />
          </svg>
          {isRoot ? (
            <span className="text-piedra">Administración</span>
          ) : (
            <Link
              href="/admin"
              className="text-piedra transition hover:text-azul hover:underline"
            >
              Administración
            </Link>
          )}
        </li>
        <li aria-hidden="true" className="text-piedra/60">
          ›
        </li>
        <li>
          <span
            aria-current="page"
            className="rounded-md bg-crema/50 px-2 py-0.5 font-semibold text-azul"
          >
            {activeItem.breadcrumbTitle}
          </span>
        </li>
      </ol>
    </nav>
  );
}
