import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { requireTenant } from "@/lib/auth";
import { signOutAction } from "@/app/ingresar/actions";
import { Logo } from "@/components/logo";
import { TechneticaCredit } from "@/components/technetica-credit";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

function TenantUserBadgeSkeleton() {
  return (
    <span
      aria-hidden="true"
      className="hidden h-4 w-36 animate-pulse rounded bg-crema/70 md:inline-block"
    />
  );
}

async function TenantUserBadge() {
  const user = await requireTenant();

  return (
    <span className="hidden text-xs font-medium text-piedra md:inline-block">
      {user.email}
    </span>
  );
}

export default function TenantPortalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="sticky top-0 z-30 border-b border-on-surface/5 bg-surface-pure/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(11,25,44,0.05)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 sm:gap-4">
            <Link href="/portal" className="inline-block">
              <Logo />
            </Link>
            <span className="hidden rounded-full bg-surface-container px-2.5 py-0.5 text-[11px] font-extrabold tracking-[0.08em] text-primary uppercase sm:inline-block">
              Portal de Inquilino
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Suspense fallback={<TenantUserBadgeSkeleton />}>
              <TenantUserBadge />
            </Suspense>
            <Link
              href="/"
              className="hidden rounded-xl px-2.5 py-1.5 text-xs font-semibold text-on-surface-variant transition hover:bg-surface-slate hover:text-primary sm:inline-flex"
            >
              Catálogo público ↗
            </Link>
            <form action={signOutAction}>
              <button
                type="submit"
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-outline-variant/60 bg-surface-slate px-3 py-1.5 text-xs font-semibold text-on-surface transition hover:border-secondary/30 hover:bg-secondary-fixed/50 hover:text-secondary cursor-pointer"
              >
                <span>Cerrar sesión</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      <footer className="border-t border-outline-variant/40 bg-surface-slate py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-on-surface-variant sm:flex-row sm:px-6">
          <span>Plaza Aragón · Portal Digital de Inquilinos · Olanchito, Yoro</span>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
            <Link href="/" className="font-semibold text-primary hover:underline">
              Ir a página principal
            </Link>
            <span>·</span>
            <TechneticaCredit />
          </div>
        </div>
      </footer>
    </div>
  );
}

