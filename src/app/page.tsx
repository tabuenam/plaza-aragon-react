import { PlazaInteractiveSection } from "@/app/catalog-explorer";
import { LeaseProcessSection } from "@/app/lease-process-section";
import { Logo } from "@/components/logo";
import { TechneticaCredit } from "@/components/technetica-credit";
import { WhatsAppGlyph, WhatsAppInlineLogo } from "@/components/whatsapp-brand";
import {
  buildStructuredData,
  computeCatalogStats,
  FAQS,
  getAppPhoneDigits,
  getAppPhoneDisplay,
  getSpaceDisplayMeta,
  getWhatsAppLink,
} from "@/lib/catalog";
import { getPublicSpaces } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import type { Space } from "@/lib/types";
import Link from "next/link";

export { buildStructuredData, FAQS };

const fallbackSpaces: Space[] = [
  {
    id: "1",
    name: "Local Pacura",
    description:
      "Establece tu presencia en el centro de la ciudad cívica. Exclusivo módulo esquinero de 70 m² en planta baja con vitrina panorámica hacia la Avenida el Caliche, contiguo a Hotel Olanchito y a 120m del Parque Central.",
    price: 8000,
    status: "occupied",
    image_urls: [],
    business_name: "Farmacia San José",
    business_description:
      "Atención farmacéutica profesional, medicamentos recetados, suplementos y productos de cuidado personal con acceso directo sobre la Avenida el Caliche.",
    business_image_urls: [],
    sort_order: 1,
  },
  {
    id: "2",
    name: "Local Corozal",
    description:
      "Módulo comercial central frontal de 70 m² en planta baja con acceso directo a pie de calle, vitrina panorámica de vidrio templado, piso de porcelanato, baño privado y medidor eléctrico independiente.",
    price: 8000,
    status: "occupied",
    image_urls: [],
    business_name: "Café Olanchito",
    business_description:
      "Café de especialidad de altura, repostería artesanal recién horneada y espacio climatizado para reuniones en el corazón de la ciudad.",
    business_image_urls: [],
    sort_order: 2,
  },
];

const TECHNICAL_SPECS = [
  { label: "Área útil", value: "Desde 60 m²" },
  { label: "Frente comercial", value: "5 metros de vitrina frontal" },
  { label: "Altura libre", value: "4.00 metros" },
  { label: "Suministro eléctrico", value: "110V / 220V con medidor individual" },
  { label: "Internet", value: "Disponibilidad de conexión, preinstalación" },
  { label: "Estacionamiento", value: "Estacionamiento frontal" },
];

const RECOMMENDED_SECTORS = [
  "Farmacias",
  "Clínicas y Consultorios",
  "Bufetes Legales",
  "Boutiques",
  "Cafeterías",
  "Servicios Financieros",
  "Tiendas de Tecnología",
];

const LEASE_STEPS = [
  {
    step: "Paso 01",
    title: "Registro o Contacto",
    description: "Únete a la lista de espera o coordina una visita por WhatsApp.",
  },
  {
    step: "Paso 02",
    title: "Reserva y Depósito",
    description: "Reserva del módulo con depósito de garantía de 1 mes.",
  },
  {
    step: "Paso 03",
    title: "Firma de Contrato",
    description: "Formalización del contrato de arrendamiento (desde 6 meses).",
  },
  {
    step: "Paso 04",
    title: "Llaves y Acceso Digital",
    description: "Entrega inmediata del local y credenciales de acceso al Portal de Inquilinos.",
  },
];

export default async function HomePage() {
  "use cache";
  const fetchedSpaces = await getPublicSpaces();
  const spaces = fetchedSpaces.length > 0 ? fetchedSpaces : fallbackSpaces;
  const stats = computeCatalogStats(spaces);
  const whatsapp = getAppPhoneDigits();
  const phoneDisplay = getAppPhoneDisplay();
  const whatsappWaitlistUrl = getWhatsAppLink(
    "Hola, quiero información sobre la lista de espera en Plaza Aragón"
  );
  const whatsappAdminUrl = getWhatsAppLink(
    "Hola, necesito asistencia de administración en Plaza Aragón"
  );
  const featuredSpace = spaces[0];
  const featuredMeta = getSpaceDisplayMeta(featuredSpace, 0);
  const featuredPrice = formatMoney(featuredSpace.price);
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://plaza-aragon.com").trim().replace(/\/+$/, "");
  const structuredData = buildStructuredData(spaces, stats, baseUrl, phoneDisplay);

  return (
    <div className="stitch-landing flex min-h-dvh flex-col bg-surface selection:bg-surface-container selection:text-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <header className="sticky top-0 z-30 border-b border-on-surface/5 bg-surface-pure/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(11,25,44,0.05)]">
        <div className="mx-auto flex min-h-16 max-w-[1240px] items-center justify-between gap-1.5 px-3 py-2 sm:gap-3 sm:px-6 lg:px-8">
          <Link href="/" className="inline-flex min-h-11 min-w-0 items-center">
            <Logo subtitle variant="stitch" />
          </Link>

          <nav aria-label="Navegación principal" className="hidden items-center gap-7 lg:flex">
            <a href="#locales" className="inline-flex min-h-11 items-center text-sm font-semibold text-on-surface transition hover:text-primary">
              Locales
            </a>
            <a href="#beneficios" className="inline-flex min-h-11 items-center text-sm font-semibold text-on-surface transition hover:text-primary">
              Ventajas
            </a>
            <a href="#proceso" className="inline-flex min-h-11 items-center text-sm font-semibold text-on-surface transition hover:text-primary">
              Proceso
            </a>
            <a href="#ubicacion" className="inline-flex min-h-11 items-center text-sm font-semibold text-on-surface transition hover:text-primary">
              Ubicación y Ficha
            </a>
            <a href="#preguntas" className="inline-flex min-h-11 items-center text-sm font-semibold text-on-surface transition hover:text-primary">
              FAQ
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <Link
              href="/ingresar"
              className="hidden min-h-11 items-center justify-center rounded-xl border border-outline-variant/60 bg-surface-pure px-3.5 py-2 text-xs font-bold text-primary transition hover:border-primary/40 hover:bg-surface-slate sm:inline-flex sm:text-sm"
            >
              Portal de Inquilinos
            </Link>

            <a
              href={whatsappWaitlistUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="header-whatsapp-cta"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-whatsapp-green/15 px-3 py-2 text-xs font-extrabold text-whatsapp-dark shadow-2xs transition hover:bg-whatsapp-green hover:text-navy-deep active:scale-95 sm:rounded-xl sm:bg-whatsapp-green sm:px-4 sm:text-navy-deep sm:hover:bg-[#1fe05f] sm:text-sm"
            >
              <WhatsAppGlyph variant="green" className="h-5 w-5 sm:hidden" size={20} />
              <WhatsAppInlineLogo variant="black" className="hidden h-4 w-auto sm:block sm:h-4.5" height={18} />
              <span className="sr-only">WhatsApp</span>
            </a>

            <Link
              href="/ingresar"
              aria-label="Ingresar al Portal de Inquilinos"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white shadow-sm transition hover:bg-primary-container sm:hidden"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </Link>

            <details className="relative lg:hidden">
              <summary
                aria-label="Abrir menú de navegación"
                className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-xl border border-outline-variant/60 bg-surface-pure text-on-surface transition hover:bg-surface-slate [&::-webkit-details-marker]:hidden"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </summary>
              <nav
                aria-label="Menú móvil"
                className="absolute right-0 mt-2 w-60 rounded-2xl border border-outline-variant/50 bg-surface-pure p-3 shadow-[0_12px_32px_-4px_rgba(11,25,44,0.12)] ring-1 ring-on-surface/5"
              >
                <ul className="space-y-1 text-sm font-semibold text-on-surface">
                  <li>
                    <a href="#locales" className="flex min-h-11 items-center rounded-xl px-3 py-2.5 hover:bg-surface-slate hover:text-primary">
                      Locales
                    </a>
                  </li>
                  <li>
                    <a href="#beneficios" className="flex min-h-11 items-center rounded-xl px-3 py-2.5 hover:bg-surface-slate hover:text-primary">
                      Ventajas
                    </a>
                  </li>
                  <li>
                    <a href="#proceso" className="flex min-h-11 items-center rounded-xl px-3 py-2.5 hover:bg-surface-slate hover:text-primary">
                      Proceso
                    </a>
                  </li>
                  <li>
                    <a href="#ubicacion" className="flex min-h-11 items-center rounded-xl px-3 py-2.5 hover:bg-surface-slate hover:text-primary">
                      Ubicación y Ficha
                    </a>
                  </li>
                  <li>
                    <a href="#preguntas" className="flex min-h-11 items-center rounded-xl px-3 py-2.5 hover:bg-surface-slate hover:text-primary">
                      FAQ
                    </a>
                  </li>
                  <li className="border-t border-outline-variant/40 pt-1.5">
                    <Link
                      href="/ingresar"
                      className="flex min-h-11 items-center rounded-xl bg-surface-container-low px-3 py-2.5 font-bold text-primary hover:bg-surface-container"
                    >
                      Portal de Inquilinos →
                    </Link>
                  </li>
                </ul>
              </nav>
            </details>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <PlazaInteractiveSection spaces={spaces} whatsapp={whatsapp} />

        {/* Ventajas Comerciales */}
        <section id="beneficios" className="defer-section scroll-mt-20 py-10 sm:py-14">
          <div id="ventajas" className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
            <span className="eyebrow">Ventajas Competitivas</span>
            <h2 className="section-fluid-title mt-2 font-display font-bold text-primary">
              Beneficios y ventajas comerciales
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-on-surface-variant sm:text-base">
              Infraestructura moderna pensada para marcas, franquicias y especialistas que exigen rentabilidad y autonomía operativa en Olanchito.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div className="flex items-start gap-3.5 rounded-2xl bg-surface-pure p-5 shadow-[0_4px_16px_-2px_rgba(11,25,44,0.06),0_1px_3px_rgba(11,25,44,0.04)] ring-1 ring-on-surface/6 transition duration-200 hover:shadow-md">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-fixed/50 text-primary"
                  aria-hidden="true"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-display text-lg font-bold text-primary">
                    Ubicación Prime
                  </h3>
                  <p className="text-sm leading-relaxed text-on-surface-variant">
                    En el corazón comercial de Olanchito: a 30 metros del Hotel Olanchito y a 120 metros del Parque Central.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl bg-surface-pure p-5 shadow-[0_4px_16px_-2px_rgba(11,25,44,0.06),0_1px_3px_rgba(11,25,44,0.04)] ring-1 ring-on-surface/6 transition duration-200 hover:shadow-md">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary-fixed/60 text-secondary"
                  aria-hidden="true"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-display text-lg font-bold text-primary">
                    Servicios 100% Independientes
                  </h3>
                  <p className="text-sm leading-relaxed text-on-surface-variant">
                    Medidor eléctrico individual 110V/220V y baño privado en cada módulo; controlas exactamente tu consumo mensual.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl bg-surface-pure p-5 shadow-[0_4px_16px_-2px_rgba(11,25,44,0.06),0_1px_3px_rgba(11,25,44,0.04)] ring-1 ring-on-surface/6 transition duration-200 hover:shadow-md">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-container-high text-primary"
                  aria-hidden="true"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-display text-lg font-bold text-primary">
                    Seguridad y Confianza
                  </h3>
                  <p className="text-sm leading-relaxed text-on-surface-variant">
                    Infraestructura con preparación para circuito cerrado CCTV, cerramiento frontal nocturno seguro e iluminación perimetral.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl bg-surface-pure p-5 shadow-[0_4px_16px_-2px_rgba(11,25,44,0.06),0_1px_3px_rgba(11,25,44,0.04)] ring-1 ring-on-surface/6 transition duration-200 hover:shadow-md">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-fixed/50 text-primary"
                  aria-hidden="true"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-display text-lg font-bold text-primary">
                    Acabados de Primera
                  </h3>
                  <p className="text-sm leading-relaxed text-on-surface-variant">
                    Pisos de porcelanato rectificado de alto tráfico, vitrina panorámica de vidrio templado y preinstalación de aire acondicionado.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl bg-surface-pure p-5 shadow-[0_4px_16px_-2px_rgba(11,25,44,0.06),0_1px_3px_rgba(11,25,44,0.04)] ring-1 ring-on-surface/6 transition duration-200 hover:shadow-md">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-badge-waitlist-bg text-badge-waitlist-text"
                  aria-hidden="true"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-display text-lg font-bold text-primary">
                    Arrendamiento Flexible
                  </h3>
                  <p className="text-sm leading-relaxed text-on-surface-variant">
                    Contratos transparentes desde 6 meses renovables, con condiciones claras y cuota mensual estipulada en Lempiras.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl bg-surface-pure p-5 shadow-[0_4px_16px_-2px_rgba(11,25,44,0.06),0_1px_3px_rgba(11,25,44,0.04)] ring-1 ring-on-surface/6 transition duration-200 hover:shadow-md">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-badge-occupied-bg text-whatsapp-dark"
                  aria-hidden="true"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-display text-lg font-bold text-primary">
                    Portal Digital Integrado
                  </h3>
                  <p className="text-sm leading-relaxed text-on-surface-variant">
                    Reporte de comprobantes de pago bancario en 3 segundos desde tu teléfono con verificación y descarga de contrato 24/7.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <LeaseProcessSection
          steps={LEASE_STEPS}
          whatsappWaitlistUrl={whatsappWaitlistUrl}
        />

        {/* Ubicación y Ficha Técnica */}
        <section id="ubicacion" className="defer-section scroll-mt-20 mx-auto max-w-[1240px] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-primary">
              Punto Estratégico en Yoro
            </span>
            <h2 className="section-fluid-title mt-2 font-display font-bold text-primary">
              Ubicación y ficha técnica
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-on-surface-variant sm:text-base">
              Avenida el Caliche, en el corredor de mayor plusvalía y flujo comercial de Olanchito.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="card flex flex-col lg:col-span-9">
              <div className="relative overflow-clip rounded-xl border border-outline-variant/40 bg-surface-slate shadow-2xs">
                <iframe
                  title="Ubicación exacta de Plaza Aragón en Google Maps — Avenida el Caliche, Olanchito, Yoro, Honduras"
                  src="https://www.google.com/maps/embed?pb=!1m21!1m12!1m3!1d1500!2d-86.5675536!3d15.4845687!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m6!1m2!1s0x8f696d4353be2921%3A0x9b834072d3160ae7!2sPlaza%20Arag%C3%B3n!1m2!1s0x0%3A0x0!2s15.4845687,-86.5675536!5e0!3m2!1ses!2shn!4v1730660000000!5m2!1ses!2shn"
                  width="900"
                  height="420"
                  loading="lazy"
                  allowFullScreen
                  referrerPolicy="no-referrer-when-downgrade"
                  className="block h-72 w-full border-0 sm:h-96 lg:h-[26rem]"
                />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl bg-surface-slate p-3.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-on-surface-variant">
                    Ubicación central
                  </span>
                  <p className="mt-1 font-display text-base font-bold text-primary">
                    Plaza Aragón
                  </p>
                  <p className="text-xs text-on-surface-variant">Avenida el Caliche, Planta Baja</p>
                </div>

                <div className="rounded-xl bg-surface-slate p-3.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-on-surface-variant">
                    Referencia contigua
                  </span>
                  <p className="mt-1 font-display text-base font-bold text-primary">
                    A 30 metros
                  </p>
                  <p className="text-xs text-on-surface">Hotel Olanchito</p>
                </div>

                <div className="rounded-xl bg-surface-slate p-3.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-on-surface-variant">
                    Caminando
                  </span>
                  <p className="mt-1 font-display text-base font-bold text-terracotta-vivid">
                    A 120 metros
                  </p>
                  <p className="text-xs text-on-surface">Parque Central (2 min)</p>
                </div>
              </div>

              <p className="mt-4 border-t border-outline-variant/40 pt-3.5 text-xs leading-relaxed text-on-surface-variant">
                Dirección exacta: <strong className="text-on-surface">Avenida el Caliche, contiguo a Hotel Olanchito, a 120m del Parque Central, Olanchito, Yoro, Honduras.</strong>
              </p>
            </div>

            <aside
              aria-label="Ficha técnica y rubros recomendados"
              className="card flex flex-col gap-4 p-4 sm:p-5 lg:col-span-3"
            >
              <div>
                <h3 className="font-display text-lg font-bold leading-snug text-primary">
                  Ficha técnica por módulo
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-on-surface-variant">
                  Especificaciones constructivas estándar en los locales de Plaza Aragón.
                </p>

                <dl className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-1">
                  {TECHNICAL_SPECS.map((spec) => (
                    <div
                      key={spec.label}
                      className="flex flex-col gap-0.5 border-b border-outline-variant/30 pb-2.5 last:border-b-0 last:pb-0"
                    >
                      <dt className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-on-surface-variant">
                        {spec.label}
                      </dt>
                      <dd className="text-sm font-bold leading-snug text-on-surface">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="border-t border-outline-variant/40 pt-3.5">
                <h4 className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-primary">
                  Rubros comerciales ideales
                </h4>
                <ul
                  className="mt-2.5 flex flex-wrap [flex-wrap:balance] gap-1.5"
                  aria-label="Rubros comerciales ideales"
                >
                  {RECOMMENDED_SECTORS.map((sector) => (
                    <li
                      key={sector}
                      className="rounded-md bg-surface-container px-2.5 py-1 text-xs font-semibold text-primary"
                    >
                      {sector}
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </section>

        {/* Portal de Inquilinos y Atención Directa */}
        <section className="defer-section mx-auto max-w-[1240px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="rounded-2xl bg-navy-deep px-5 py-10 text-surface-pure shadow-xl sm:px-8 sm:py-12 lg:rounded-3xl lg:px-10">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-secondary-fixed-dim">
                  Tecnología Para Arrendatarios
                </span>
                <h2 className="section-fluid-title mt-2 font-display font-bold text-white">
                  Portal de Inquilinos y Atención Directa
                </h2>
                <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
                  Olvídate del papeleo físico. Nuestros arrendatarios gestionan sus comprobantes de pago mensual y descargan su contrato desde cualquier celular.
                </p>

                <ol className="mt-6 space-y-3">
                  <li className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/5 p-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-terracotta-vivid text-xs font-extrabold text-white">
                      1
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-white sm:text-base">
                        Fotografía al comprobante bancario
                      </h3>
                      <p className="mt-0.5 text-xs text-white/75 sm:text-sm">
                        Realiza tu transferencia en Lempiras y captura el recibo directamente con la cámara del celular.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/5 p-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-fixed-dim text-xs font-extrabold text-navy-deep">
                      2
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-white sm:text-base">
                        Carga en 3 segundos a la plataforma
                      </h3>
                      <p className="mt-0.5 text-xs text-white/75 sm:text-sm">
                        Compresión inteligente automática diseñada para operar con fluidez incluso con señal celular moderada.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/5 p-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-whatsapp-green text-xs font-extrabold text-navy-deep">
                      3
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-white sm:text-base">
                        Estado de cuenta y contrato verificado
                      </h3>
                      <p className="mt-0.5 text-xs text-white/75 sm:text-sm">
                        Historial de pagos auditable en tiempo real y descarga de documentos de arrendamiento 24/7.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>

              <div className="lg:col-span-5">
                <div className="mx-auto max-w-md space-y-4">
                  {/* Active Portal Simulation Card */}
                  <div className="rounded-xl bg-surface-pure p-5 text-on-surface shadow-lg">
                    <div className="flex items-center justify-between pb-3">
                      <div className="flex items-center gap-2">
                        <svg className="h-5 w-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                        </svg>
                        <span className="font-display text-lg font-bold text-primary">
                          Portal Activo
                        </span>
                      </div>
                      <span className="rounded-full bg-badge-occupied-bg px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-badge-occupied-text">
                        Verificado
                      </span>
                    </div>

                    <div className="rounded-lg bg-surface-slate p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-on-surface-variant">
                          {featuredMeta.title} · {featuredMeta.area}
                        </span>
                        <span className="text-xs font-bold text-badge-occupied-text">
                          Al día
                        </span>
                      </div>
                      <p className="mt-1 font-display text-lg font-bold tabular-nums text-primary">
                        {featuredPrice} HNL
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-xs text-on-surface-variant">
                        <span>Comprobante mensual</span>
                        <span className="inline-flex items-center gap-1 font-bold text-whatsapp-dark">
                          <span aria-hidden="true">✓</span>
                          Subido (3s)
                        </span>
                      </div>
                    </div>

                    <div className="mt-3.5">
                      <Link
                        href="/ingresar"
                        className="btn-primary min-h-11 w-full rounded-lg text-sm"
                      >
                        Ingresar al Portal de Inquilinos →
                      </Link>
                    </div>
                  </div>

                  {/* Direct Administration Contact Card */}
                  <div className="rounded-xl border border-white/12 bg-white/10 p-4 text-white backdrop-blur-md">
                    <div className="flex items-center gap-2">
                      <svg className="h-5 w-5 shrink-0 text-secondary-fixed-dim" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                      </svg>
                      <h3 className="text-sm font-bold">
                        Contacto Directo de Administración
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/80">
                      Avenida el Caliche, Olanchito, Yoro, Honduras.
                      <br />
                      Horario: Lunes a Sábado de 08:00 a 18:00
                    </p>
                    <a
                      href={whatsappAdminUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-whatsapp mt-3 min-h-11 w-full rounded-lg text-xs sm:text-sm"
                    >
                      <WhatsAppGlyph variant="black" className="h-4.5 w-4.5 shrink-0" size={18} />
                      <span>WhatsApp Administración: {phoneDisplay}</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Preguntas Frecuentes */}
        <section id="preguntas" className="defer-section faq-accordion scroll-mt-20 mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="sm:text-center">
            <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-primary">
              Resolvemos tus dudas
            </span>
            <h2 className="section-fluid-title mt-2 font-display font-bold text-primary">
              Preguntas frecuentes
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-on-surface-variant sm:mx-auto sm:text-base">
              Información clara sobre contratos, servicios independientes, lista de espera y operación diaria.
            </p>
          </div>

          <div className="mt-7 space-y-2.5">
            {FAQS.map((item, idx) => (
              <details
                key={idx}
                open={idx === 0}
                className="group rounded-xl bg-surface-pure px-5 py-2.5 shadow-[0_4px_16px_-2px_rgba(11,25,44,0.06)] ring-1 ring-on-surface/6 transition open:ring-primary/25"
              >
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-sans text-sm font-bold text-primary transition hover:text-primary-container sm:text-base [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <svg
                    aria-hidden="true"
                    className="h-5 w-5 shrink-0 text-terracotta-vivid transition-transform duration-200 group-open:rotate-180"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M19 9l-7 7-7-7" />
                  </svg>
                </summary>
                <p className="mt-3 border-t border-outline-variant/30 pt-3 text-sm leading-relaxed text-on-surface-variant">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-outline-variant/40 bg-surface-slate text-on-surface-variant">
        <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <Logo subtitle variant="stitch" />
              <p className="mt-3 max-w-md text-xs leading-relaxed text-on-surface-variant sm:text-sm">
                Locales comerciales de 70 m² en el centro de Olanchito, Yoro, Honduras. Contiguo a Hotel Olanchito, a 120m del Parque Central.
              </p>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold text-on-surface">
                <span className="inline-flex items-center gap-1.5">
                  <WhatsAppGlyph variant="green" className="h-4 w-4 shrink-0" size={16} />
                  <span>WhatsApp Oficial:</span>
                </span>
                <a
                  href={whatsappWaitlistUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-badge-occupied-bg px-3 py-1.5 font-bold text-whatsapp-dark ring-1 ring-badge-occupied-text/20 transition hover:bg-whatsapp-green hover:text-navy-deep"
                >
                  <span>{phoneDisplay}</span>
                </a>
              </p>
            </div>

            <div>
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-primary">
                Navegación Rápida
              </h3>
              <ul className="mt-2 space-y-0.5 text-xs font-semibold text-on-surface sm:text-sm">
                <li>
                  <a href="#locales" className="inline-flex min-h-11 items-center transition hover:text-terracotta-vivid">
                    Locales y Ocupación
                  </a>
                </li>
                <li>
                  <a href="#lista-espera" className="inline-flex min-h-11 items-center transition hover:text-terracotta-vivid">
                    Lista de Espera Prioritaria
                  </a>
                </li>
                <li>
                  <a href="#ubicacion" className="inline-flex min-h-11 items-center transition hover:text-terracotta-vivid">
                    Ubicación y Ficha Técnica
                  </a>
                </li>
                <li>
                  <a href="#preguntas" className="inline-flex min-h-11 items-center transition hover:text-terracotta-vivid">
                    Preguntas Frecuentes (FAQ)
                  </a>
                </li>
                <li>
                  <Link href="/ingresar" className="inline-flex min-h-11 items-center font-bold text-primary transition hover:text-terracotta-vivid">
                    Portal Digital de Inquilinos →
                  </Link>
                </li>
              </ul>
            </div>

            <div className="rounded-xl bg-surface-pure p-4 shadow-2xs ring-1 ring-on-surface/6">
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-primary">
                Términos y Seguridad Jurídica
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-on-surface-variant">
                Contratos comerciales desde 6 meses renovables en HNL. Los datos suministrados en la lista de espera se manejan bajo estricta confidencialidad.
              </p>
              <div className="mt-2 space-y-0.5 text-xs text-on-surface-variant">
                <details className="group">
                  <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-primary hover:underline">
                    Contrato modelo de referencia
                  </summary>
                  <p className="mt-1 rounded-lg bg-surface-slate p-2.5 text-[11px] leading-relaxed text-on-surface">
                    El formato de contrato comercial de Plaza Aragón está disponible para revisión previa durante su visita presencial o solicitándolo por WhatsApp al {phoneDisplay}.
                  </p>
                </details>

                <details className="group">
                  <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-primary hover:underline">
                    Aviso de privacidad
                  </summary>
                  <p className="mt-1 rounded-lg bg-surface-slate p-2.5 text-[11px] leading-relaxed text-on-surface">
                    Los datos de contacto proporcionados en la lista de espera y el Portal de Inquilinos se utilizan exclusivamente para la gestión comercial y contractual de Plaza Aragón.
                  </p>
                </details>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-outline-variant/40 pb-14 pt-6 text-xs font-semibold text-on-surface-variant sm:flex-row sm:items-center sm:pb-2 sm:pr-52">
            <span>© 2026 Plaza Aragón. Todos los derechos reservados.</span>
            <TechneticaCredit />
          </div>
        </div>
      </footer>

      <a
        href={whatsappWaitlistUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="¿Consultas? Escríbenos por WhatsApp"
        data-testid="floating-whatsapp-button"
        className="group fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center gap-2.5 rounded-full bg-whatsapp-green text-navy-deep shadow-xl ring-2 ring-white transition duration-200 hover:scale-105 hover:bg-[#1fe05f] active:scale-95 sm:h-auto sm:w-auto sm:px-4 sm:py-3"
      >
        <span className="hidden text-xs font-extrabold tracking-tight sm:inline">
          ¿Consultas? Escríbenos
        </span>
        <WhatsAppGlyph variant="black" className="h-6 w-6 shrink-0" size={24} />
      </a>
    </div>
  );
}
