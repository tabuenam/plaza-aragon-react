import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { signOutAction } from "@/app/ingresar/actions";
import { Logo } from "@/components/logo";
import { TechneticaCredit } from "@/components/technetica-credit";
import { AdminBreadcrumbs, AdminNavTabs } from "@/app/admin/admin-nav";
import { AdminToastProvider } from "@/app/admin/admin-toast";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

function AdminUserBadgeSkeleton() {
  return (
    <span
      aria-hidden="true"
      className="hidden h-4 w-24 animate-pulse rounded bg-crema/70 md:inline-flex"
    />
  );
}

async function AdminUserBadge() {
  const user = await requireAdmin();

  return (
    <span
      title={user.email ?? "Administrador"}
      className="hidden items-center gap-1.5 text-xs font-medium text-piedra/80 md:inline-flex"
    >
      <svg
        className="h-3.5 w-3.5 text-piedra/70"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
        />
      </svg>
      Propietario
    </span>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AdminToastProvider>
      <div className="flex min-h-dvh flex-col bg-surface">
        <header className="sticky top-0 z-30 border-b border-on-surface/5 bg-surface-pure/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(11,25,44,0.05)]">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-3 sm:gap-4">
              <Link href="/admin" className="inline-block">
                <Logo />
              </Link>
              <span className="hidden rounded-full bg-surface-container px-2.5 py-0.5 text-[11px] font-extrabold tracking-[0.08em] text-primary uppercase sm:inline-block">
                Administración · Olanchito
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/"
                className="hidden rounded-xl px-2.5 py-1.5 text-xs font-semibold text-on-surface-variant transition hover:bg-surface-slate hover:text-primary sm:inline-flex"
              >
                Catálogo público ↗
              </Link>
              <Suspense fallback={<AdminUserBadgeSkeleton />}>
                <AdminUserBadge />
              </Suspense>
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-outline-variant/60 bg-surface-slate px-2.5 py-1.5 text-xs font-semibold text-on-surface transition hover:border-secondary/30 hover:bg-secondary-fixed/50 hover:text-secondary cursor-pointer"
                >
                  <svg
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                    />
                  </svg>
                  <span>Salir</span>
                </button>
              </form>
            </div>
          </div>

          <AdminNavTabs />
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto max-w-6xl">
            <AdminBreadcrumbs />
            {children}
          </div>
        </main>

        <footer className="border-t border-outline-variant/40 bg-surface-slate py-6">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-on-surface-variant sm:flex-row sm:px-6">
            <span>Plaza Aragón · Panel de Propietario y Control de Arrendamientos · Olanchito, Yoro</span>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
              <Link href="/" className="font-semibold text-primary hover:underline">
                Ver vitrina pública →
              </Link>
              <span>·</span>
              <TechneticaCredit />
            </div>
          </div>
        </footer>
      </div>
    </AdminToastProvider>
  );
}

