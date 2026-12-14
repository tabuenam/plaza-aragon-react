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
  priority = false,
}: {
  images: string[];
  name: string;
  unitNumber?: number;
  unitSubtitle?: string;
  statusOverlay?: ReactNode;
  status?: SpaceStatus;
  priority?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const titleId = useId();

  const unitLabel = unitNumber ? `0${unitNumber}` : name.replace(/\D/g, "").padStart(2, "0") || "PA";
  const badgeText = unitSubtitle || `Módulo ${unitLabel}`;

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
      <div className="group relative aspect-16/10 w-full overflow-hidden rounded-xl bg-surface-slate">
        <Image
          src="/images/local-interior.png"
          alt={`Interior moderno de ${name} en Plaza Aragón`}
          fill
          priority={priority}
          fetchPriority={priority ? "high" : undefined}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition duration-300 group-hover:scale-105"
        />
        {statusOverlay && (
          <div className="pointer-events-none absolute top-3 right-3 z-10 shadow-sm">
            {statusOverlay}
          </div>
        )}
        <span className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-md bg-navy-deep/80 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] text-white uppercase backdrop-blur-sm">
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
          className="group relative block aspect-16/10 w-full overflow-hidden rounded-xl bg-surface-slate text-left focus-visible:ring-3 focus-visible:ring-primary-container"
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
          {statusOverlay && (
            <div className="pointer-events-none absolute top-3 right-3 z-10 shadow-sm">
              {statusOverlay}
            </div>
          )}
          <span className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-md bg-navy-deep/80 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] text-white uppercase backdrop-blur-sm">
            {badgeText}
          </span>
          <span className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-lg bg-navy-deep/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs transition group-hover:bg-primary">
            Ver foto ↗
          </span>
        </button>
      ) : (
        <div className="relative">
          {statusOverlay && (
            <div className="pointer-events-none absolute top-3 right-3 z-10 shadow-sm">
              {statusOverlay}
            </div>
          )}
          <span className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-md bg-navy-deep/80 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] text-white uppercase backdrop-blur-sm">
            {badgeText}
          </span>
          <div className="no-scrollbar flex w-full snap-x snap-mandatory gap-2.5 overflow-x-auto rounded-xl pb-1">
            {images.map((src, index) => {
              const isPrimarySlide = priority && index === 0;
              const isOffscreenSlide = index > 0;
              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className="group relative aspect-16/10 w-[86%] shrink-0 snap-center overflow-hidden rounded-xl bg-surface-slate text-left sm:w-[90%]"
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
          <div className="flex max-h-[90dvh] w-full flex-col overflow-hidden bg-white">
            <div className="flex items-center justify-between border-b border-crema px-5 py-3.5">
              <div>
                <h4 id={titleId} className="font-display text-base font-bold text-azul">
                  {name}
                </h4>
                <p className="text-xs text-piedra">
                  Fotografía {activeIndex + 1} de {images.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-arena text-tinta transition hover:bg-crema cursor-pointer"
                aria-label="Cerrar galería"
              >
                ✕
              </button>
            </div>

            <div className="relative aspect-16/10 max-h-[70dvh] w-full bg-tinta/95">
              <Image
                src={images[activeIndex]}
                alt={`Fotografía ${activeIndex + 1} de ${name}`}
                fill
                sizes="(max-width: 1024px) 100vw, 900px"
                className="object-contain"
              />
            </div>

            {images.length > 1 && (
              <div className="flex items-center justify-between border-t border-crema bg-arena/60 px-5 py-3">
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev !== null ? (prev - 1 + images.length) % images.length : 0))
                  }
                  className="btn-ghost min-h-9 px-3.5 py-1.5 text-xs"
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
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === activeIndex ? "w-6 bg-azul" : "w-2 bg-crema hover:bg-piedra"
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev !== null ? (prev + 1) % images.length : 0))}
                  className="btn-ghost min-h-9 px-3.5 py-1.5 text-xs"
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

