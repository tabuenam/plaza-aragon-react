import { SignInForm } from "@/app/ingresar/sign-in-form";
import { Logo } from "@/components/logo";
import { TechneticaCredit } from "@/components/technetica-credit";
import type { Metadata } from "next";
import Link from "next/link";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://plaza-aragon.com").trim().replace(/\/+$/, "");

export const metadata: Metadata = {
  title: "Portal de Inquilinos · Iniciar Sesión",
  description:
    "Portal digital de Plaza Aragón en Olanchito, Yoro. Acceso para inquilinos para registrar transferencias de renta y consultar contratos.",
  alternates: {
    canonical: "/ingresar",
  },
  openGraph: {
    title: "Portal de Inquilinos · Iniciar Sesión · Plaza Aragón",
    description:
      "Portal digital de Plaza Aragón en Olanchito, Yoro. Acceso para inquilinos para registrar transferencias de renta y consultar contratos.",
    url: `${siteUrl}/ingresar`,
    siteName: "Plaza Aragón",
    locale: "es_HN",
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Plaza Aragón · Portal de Inquilinos",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Portal de Inquilinos · Iniciar Sesión · Plaza Aragón",
    description:
      "Portal digital de Plaza Aragón en Olanchito, Yoro. Acceso para inquilinos para registrar transferencias de renta y consultar contratos.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const ingresarSchema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${siteUrl}/ingresar#webpage`,
  url: `${siteUrl}/ingresar`,
  name: "Portal de Inquilinos · Plaza Aragón",
  description:
    "Portal digital de Plaza Aragón en Olanchito, Yoro. Acceso para inquilinos para registrar transferencias de renta y consultar contratos.",
  isPartOf: {
    "@id": `${siteUrl}/#website`,
  },
  breadcrumb: {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Inicio",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Portal de Inquilinos",
        item: `${siteUrl}/ingresar`,
      },
    ],
  },
};

export default async function IngresarPage() {
  "use cache";
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ingresarSchema) }}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-2xl bg-surface-pure shadow-[0_12px_32px_-4px_rgba(11,25,44,0.12)] ring-1 ring-on-surface/8 lg:grid-cols-12 lg:rounded-3xl">
          {/* Left Panel: Architectural & Portal Highlights */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-navy-deep via-primary to-primary-container p-6 text-white sm:p-10 lg:col-span-5">
            <div className="relative">
              <Link href="/" className="inline-block">
                <Logo light subtitle />
              </Link>

              <span className="mt-8 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-extrabold tracking-[0.08em] text-secondary-fixed-dim uppercase">
                Gestión Digital de Arrendamientos
              </span>

              <h1 className="mt-3 font-display text-2xl font-bold leading-tight text-white sm:text-3xl">
                Su espacio comercial en Olanchito, siempre al día.
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-white/80">
                Acceda a su cuenta para registrar transferencias de renta mensual, consultar recibos verificados y
                revisar su contrato vigente.
              </p>
            </div>

            <ul className="relative mt-8 space-y-3 border-t border-white/15 pt-6 text-xs text-white/90">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-terracotta-vivid text-[11px] font-bold text-white">
                  ✓
                </span>
                <span>Suba comprobantes directo desde la cámara de su teléfono móvil.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-fixed-dim text-[11px] font-bold text-navy-deep">
                  ✓
                </span>
                <span>Historial transparente de pagos verificados en Lempiras (HNL).</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-whatsapp-green text-[11px] font-bold text-navy-deep">
                  ✓
                </span>
                <span>Acceso unificado para arrendatarios y administración.</span>
              </li>
            </ul>
          </div>

          {/* Right Panel: Sign-In Form */}
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7 lg:p-12">
            <div className="mx-auto w-full max-w-md">
              <div className="mb-6">
                <span className="eyebrow">Acceso Seguro</span>
                <h2 className="mt-1 font-display text-2xl font-bold text-primary sm:text-3xl">
                  Iniciar sesión en el Portal
                </h2>
                <p className="mt-1.5 text-sm text-on-surface-variant">
                  Ingrese el correo electrónico y la contraseña asignados a su contrato.
                </p>
              </div>

              <SignInForm />
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-outline-variant/40 bg-surface-slate py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-on-surface-variant sm:flex-row sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} Plaza Aragón · Olanchito, Yoro</span>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
            <Link href="/" className="font-semibold text-primary hover:underline">
              ← Volver al catálogo
            </Link>
            <span>·</span>
            <TechneticaCredit />
          </div>
        </div>
      </footer>
    </div>
  );
}

