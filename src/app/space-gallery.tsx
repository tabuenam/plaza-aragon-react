"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import Image from "next/image";
import { AdminDialog } from "@/app/admin/admin-dialog";
import type { SpaceStatus } from "@/lib/types";

export function SpaceGallery({
  images,
  name,
  unitNumber,
  unitSubtitle,
  statusOverlay,
  topLeftOverlay,
  bleed = false,
  priority = false,
}: {
  images: string[];
  name: string;
  unitNumber?: number;
  unitSubtitle?: string;
  statusOverlay?: ReactNode;
  topLeftOverlay?: ReactNode;
  bleed?: boolean;
  status?: SpaceStatus;
  priority?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const titleId = useId();

  const unitLabel = unitNumber ? `0${unitNumber}` : name.replace(/\D/g, "").padStart(2, "0") || "PA";
  const badgeText = unitSubtitle || `Módulo ${unitLabel}`;
  const frameClass = bleed ? "aspect-4/3 rounded-t-xl" : "aspect-16/10 rounded-xl";
  const radiusClass = bleed ? "rounded-t-xl" : "rounded-xl";

  useEffect(() => {
    if (activeIndex === null || !images || images.length <= 1) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setActiveIndex((prev) => (prev !== null ? (prev - 1 + images.length) % images.length : 0));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setActiveIndex((prev) => (prev !== null ? (prev + 1) % images.length : 0));
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, images]);

  if (!images || images.length === 0) {
    return (
      <div className={`group relative w-full overflow-hidden bg-surface-slate ${frameClass}`}>
        <Image
          src="/images/local-interior.png"
          alt={`Interior moderno de ${name} en Plaza Aragón`}
          fill
          priority={priority}
          fetchPriority={priority ? "high" : undefined}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition duration-300 group-hover:scale-105"
        />
        {topLeftOverlay}
        {statusOverlay && (
          <div className="pointer-events-none absolute top-3 right-3 z-10 shadow-sm">
            {statusOverlay}
          </div>
        )}
        <span className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-md bg-navy-deep/85 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] text-white uppercase backdrop-blur-sm">
          {badgeText}
        </span>
      </div>
    );
  }

  return (
    <>
      {images.length === 1 ? (
        <button
          type="button"
          onClick={() => setActiveIndex(0)}
          className={`group relative block w-full overflow-hidden bg-surface-slate text-left focus-visible:ring-3 focus-visible:ring-primary-container ${frameClass}`}
          aria-label={`Ampliar fotografía de ${name}`}
        >
          <Image
            src={images[0]}
            alt={`Fotografía de ${name}`}
            fill
            priority={priority}
            fetchPriority={priority ? "high" : undefined}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
          {topLeftOverlay}
          {statusOverlay && (
            <div className="pointer-events-none absolute top-3 right-3 z-10 shadow-sm">
              {statusOverlay}
            </div>
          )}
          <span className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-md bg-navy-deep/85 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] text-white uppercase backdrop-blur-sm">
            {badgeText}
          </span>
          <span className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-lg bg-navy-deep/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs transition group-hover:bg-primary">
            Ver foto ↗
          </span>
        </button>
      ) : (
        <div className={`relative overflow-hidden ${radiusClass}`}>
          {topLeftOverlay}
          {statusOverlay && (
            <div className="pointer-events-none absolute top-3 right-3 z-10 shadow-sm">
              {statusOverlay}
            </div>
          )}
          <span className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-md bg-navy-deep/85 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] text-white uppercase backdrop-blur-sm">
            {badgeText}
          </span>
          <div className={`no-scrollbar flex w-full snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 ${radiusClass}`}>
            {images.map((src, index) => {
              const isPrimarySlide = priority && index === 0;
              const isOffscreenSlide = index > 0;
              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className={`group relative w-[86%] shrink-0 snap-center overflow-hidden bg-surface-slate text-left sm:w-[90%] ${frameClass}`}
                  aria-label={`Ampliar fotografía ${index + 1} de ${name}`}
                >
                  <Image
                    src={src}
                    alt={`Fotografía ${index + 1} de ${name}`}
                    fill
                    priority={isPrimarySlide}
                    fetchPriority={isPrimarySlide ? "high" : isOffscreenSlide ? "low" : undefined}
                    loading={isPrimarySlide ? undefined : "lazy"}
                    sizes="(max-width: 768px) 85vw, 400px"
                    className="object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 right-3 rounded-lg bg-navy-deep/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                    {index + 1} / {images.length} · Ampliar
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <AdminDialog
        open={activeIndex !== null}
        onClose={() => setActiveIndex(null)}
        labelledBy={titleId}
        className="max-w-4xl"
      >
        {activeIndex !== null && (
          <div className="flex max-h-[90dvh] w-full flex-col overflow-hidden bg-surface-pure">
            <div className="flex items-center justify-between border-b border-outline-variant/40 px-5 py-3.5">
              <div>
                <h4 id={titleId} className="font-display text-base font-bold text-primary">
                  {name}
                </h4>
                <p className="text-xs text-on-surface-variant">
                  Fotografía {activeIndex + 1} de {images.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-slate text-on-surface transition hover:bg-surface-container cursor-pointer"
                aria-label="Cerrar galería"
              >
                ✕
              </button>
            </div>

            <div className="relative aspect-16/10 max-h-[70dvh] w-full bg-navy-deep/95">
              <Image
                src={images[activeIndex]}
                alt={`Fotografía ${activeIndex + 1} de ${name}`}
                fill
                sizes="(max-width: 1024px) 100vw, 900px"
                className="object-contain"
              />
            </div>

            {images.length > 1 && (
              <div className="flex items-center justify-between border-t border-outline-variant/40 bg-surface-slate/70 px-5 py-3">
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev !== null ? (prev - 1 + images.length) % images.length : 0))
                  }
                  className="btn-ghost min-h-11 px-3.5 py-2 text-xs"
                >
                  ← Anterior
                </button>
                <div className="flex items-center gap-1.5">
                  {images.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Ir a foto ${idx + 1}`}
                      className="flex min-h-11 min-w-6 cursor-pointer items-center justify-center px-0.5"
                    >
                      <span
                        aria-hidden="true"
                        className={`block h-2 rounded-full transition-all ${
                          idx === activeIndex ? "w-6 bg-primary" : "w-2 bg-outline-variant hover:bg-on-surface-variant"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev !== null ? (prev + 1) % images.length : 0))}
                  className="btn-ghost min-h-11 px-3.5 py-2 text-xs"
                >
                  Siguiente →
                </button>
              </div>
            )}
          </div>
        )}
      </AdminDialog>
    </>
  );
}

