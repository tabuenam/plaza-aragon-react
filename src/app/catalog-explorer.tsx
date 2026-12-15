"use client";

import Image from "next/image";
import { SpaceGallery } from "@/app/space-gallery";
import { StatusBadge } from "@/components/status-badge";
import { WhatsAppGlyph, WhatsAppStackedLogo } from "@/components/whatsapp-brand";
import {
  buildSpaceShareData,
  cleanPhoneDigits,
  computeCatalogStats,
  filterSpaces,
  getSpaceCatalogTags,
  getSpaceDisplayMeta,
  getSpaceHighlights,
  getWhatsAppLink,
  hasSpaceBusinessShowcase,
  type FilterOption,
} from "@/lib/catalog";
import { formatMoney } from "@/lib/format";
import type { Space } from "@/lib/types";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type MouseEvent,
} from "react";

export {
  computeCatalogStats,
  filterSpaces,
  getSpaceDisplayMeta,
  getSpaceHighlights,
  type FilterOption,
};

const BUSINESS_SECTORS = [
  "Farmacia / Salud",
  "Clínica o Consultorio Médico",
  "Bufete Legal / Servicios Profesionales",
  "Boutique / Comercio Minorista",
  "Cafetería / Gastronomía",
  "Servicios Financieros / Cooperativa",
  "Tienda de Tecnología / Óptica",
  "Otro rubro comercial",
];

const emptySubscribe = () => () => { };

function legacyCopy(text: string): boolean {
  const field = Object.assign(document.createElement("textarea"), { value: text });
  field.setAttribute("readonly", "");
  field.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
  }
}

function getSlideTargetLeft(track: HTMLElement, slide: HTMLElement): number {
  const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
  const align = getComputedStyle(slide).scrollSnapAlign;
  const raw = align.includes("center")
    ? slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2
    : slide.offsetLeft;
  return Math.max(0, Math.min(maxScroll, raw));
}

function getNearestSlideIndex(track: HTMLElement): number {
  const slides = Array.from(track.children) as HTMLElement[];
  if (slides.length === 0) return 0;
  let nearestIdx = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let i = 0; i < slides.length; i += 1) {
    const dist = Math.abs(getSlideTargetLeft(track, slides[i]) - track.scrollLeft);
    if (dist < bestDistance) {
      bestDistance = dist;
      nearestIdx = i;
    }
  }
  return nearestIdx;
}

export function PlazaInteractiveSection({
  spaces,
  whatsapp,
}: {
  spaces: Space[];
  whatsapp: string;
}) {
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [preselectedUnit, setPreselectedUnit] = useState<string>(
    "Próxima liberación o nueva fase comercial (70 m²)"
  );
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [sector, setSector] = useState(BUSINESS_SECTORS[0]);
  const [timeframe, setTimeframe] = useState("De 1 a 3 meses");
  const [notes, setNotes] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [quickName, setQuickName] = useState("");
  const [quickSector, setQuickSector] = useState("");

  const [activeSlide, setActiveSlide] = useState(0);
  const [statusFilter, setStatusFilter] = useState<FilterOption>("all");
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [settledAnnouncement, setSettledAnnouncement] = useState("");
  const [copiedState, setCopiedState] = useState<Record<string, "copied" | "failed" | undefined>>({});
  const [copiedMessage, setCopiedMessage] = useState<Record<string, string | undefined>>({});
  const [highlightedSpaceId, setHighlightedSpaceId] = useState<string | null>(null);
  const [openShareSpaceId, setOpenShareSpaceId] = useState<string | null>(null);
  const [dismissedTooltipId, setDismissedTooltipId] = useState<string | null>(null);
  const [flippedSpaceIds, setFlippedSpaceIds] = useState<Record<string, boolean>>({});

  const canNativeShare = useSyncExternalStore(
    emptySubscribe,
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false
  );
  const siteOrigin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => "https://plaza-aragon.com"
  );

  const dialogRef = useRef<HTMLDialogElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const pendingTargetRef = useRef<{ index: number; left: number } | null>(null);
  const lastSettledRef = useRef<number>(0);
  const scrollRafRef = useRef<number | null>(null);
  const copyTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const lastAnnouncedRef = useRef<string>("");
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shareContainerRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const shareBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const flipTriggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const flipBackBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const quickNameInputId = useId();
  const quickSectorInputId = useId();
  const modalTitleId = useId();
  const nameInputId = useId();
  const phoneInputId = useId();
  const sectorInputId = useId();
  const unitInputId = useId();
  const timeframeInputId = useId();
  const notesInputId = useId();
  const errorId = useId();

  const targetPhone = whatsapp ? cleanPhoneDigits(whatsapp) : "";
  const buildWhatsappUrl = useCallback(
    (message: string) =>
      targetPhone
        ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`
        : getWhatsAppLink(message),
    [targetPhone]
  );

  const primarySpaces = spaces;
  const visibleSpaces = filterSpaces(primarySpaces, statusFilter);
  const stats = computeCatalogStats(primarySpaces);
  const freeCount = stats.openCount;
  const totalOperating = stats.occupiedCount;
  const totalModules = primarySpaces.length;
  const minRentLabel = stats.minPrice > 0 ? formatMoney(stats.minPrice) : "L 8,000";
  const totalSlides = (visibleSpaces.length === 0 ? 1 : visibleSpaces.length) + 1;
  const hideDesktopControls = totalSlides <= 3 && !isOverflowing;
  const statusSummaryText =
    freeCount > 0
      ? `${freeCount} ${freeCount === 1 ? "local disponible" : "locales disponibles"} • ${totalOperating}/${totalModules} operando`
      : `${totalOperating}/${totalModules} locales operando • Lista de espera activa`;

  const heroWhatsappHref = buildWhatsappUrl(
    "Hola, quiero información sobre la lista de espera en Plaza Aragón"
  );

  const scrollToSlide = useCallback((targetIdx: number, options?: { announce?: boolean }) => {
    const track = trackRef.current;
    if (!track) return;
    const slides = Array.from(track.children) as HTMLElement[];
    if (slides.length === 0) return;

    const clampedIdx = ((targetIdx % slides.length) + slides.length) % slides.length;
    const targetSlide = slides[clampedIdx];
    const targetLeft = getSlideTargetLeft(track, targetSlide);
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = prefersReduced ? "auto" : "smooth";

    setActiveSlide(clampedIdx);

    if (Math.abs(track.scrollLeft - targetLeft) <= 2) {
      pendingTargetRef.current = null;
      if (options?.announce !== false && clampedIdx !== lastSettledRef.current) {
        lastSettledRef.current = clampedIdx;
        setSettledAnnouncement(`Módulo ${clampedIdx + 1} de ${slides.length}`);
      }
      return;
    }

    pendingTargetRef.current = { index: clampedIdx, left: targetLeft };
    track.scrollTo({ left: targetLeft, behavior });

    if (behavior === "auto") {
      requestAnimationFrame(() => {
        pendingTargetRef.current = null;
        if (options?.announce !== false && clampedIdx !== lastSettledRef.current) {
          lastSettledRef.current = clampedIdx;
          setSettledAnnouncement(`Módulo ${clampedIdx + 1} de ${slides.length}`);
        }
      });
    }
  }, []);

  function navigateBy(delta: -1 | 1) {
    const track = trackRef.current;
    if (!track) return;
    const slides = Array.from(track.children) as HTMLElement[];
    if (slides.length <= 1) return;

    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    if (maxScroll <= 2) return;

    const pending = pendingTargetRef.current;
    const currentIdx = pending !== null ? pending.index : getNearestSlideIndex(track);
    const currentLeft = pending !== null ? pending.left : track.scrollLeft;

    if (delta > 0) {
      if (currentLeft >= maxScroll - 2) {
        if (slides.length >= 3) {
          scrollToSlide(0);
        }
        return;
      }
      let nextIdx = currentIdx + 1;
      while (
        nextIdx < slides.length &&
        getSlideTargetLeft(track, slides[nextIdx]) <= currentLeft + 2
      ) {
        nextIdx += 1;
      }
      if (nextIdx >= slides.length) {
        if (slides.length >= 3) {
          scrollToSlide(0);
        }
        return;
      }
      scrollToSlide(nextIdx);
      return;
    }

    if (currentLeft <= 2) {
      if (slides.length >= 3) {
        scrollToSlide(slides.length - 1);
      }
      return;
    }
    let prevIdx = currentIdx - 1;
    while (
      prevIdx >= 0 &&
      getSlideTargetLeft(track, slides[prevIdx]) >= currentLeft - 2
    ) {
      prevIdx -= 1;
    }
    if (prevIdx < 0) {
      if (slides.length >= 3) {
        scrollToSlide(slides.length - 1);
      }
      return;
    }
    scrollToSlide(prevIdx);
  }

  useEffect(() => {
    const timers = copyTimersRef.current;
    return () => {
      for (const key of Object.keys(timers)) {
        clearTimeout(timers[key]);
      }
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const updateOverflow = () => {
      setIsOverflowing(track.scrollWidth - track.clientWidth > 8);
    };

    const rafId = requestAnimationFrame(updateOverflow);
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateOverflow);
      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener("resize", updateOverflow);
      };
    }

    const observer = new ResizeObserver(updateOverflow);
    observer.observe(track);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [totalSlides]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const supportsScrollEnd = "onscrollend" in window;

    const handleSettled = () => {
      const pending = pendingTargetRef.current;
      if (pending !== null) {
        if (Math.abs(track.scrollLeft - pending.left) > 16) {
          return;
        }
        const settledIndex = pending.index;
        pendingTargetRef.current = null;
        setActiveSlide(settledIndex);
        if (settledIndex !== lastSettledRef.current) {
          lastSettledRef.current = settledIndex;
          setSettledAnnouncement(`Módulo ${settledIndex + 1} de ${totalSlides}`);
        }
        return;
      }

      const settledIndex = getNearestSlideIndex(track);
      setActiveSlide(settledIndex);
      if (settledIndex !== lastSettledRef.current) {
        lastSettledRef.current = settledIndex;
        setSettledAnnouncement(`Módulo ${settledIndex + 1} de ${totalSlides}`);
      }
    };

    const handleUserInterrupt = () => {
      pendingTargetRef.current = null;
    };

    const handleScroll = () => {
      if (pendingTargetRef.current === null) {
        if (scrollRafRef.current === null) {
          scrollRafRef.current = requestAnimationFrame(() => {
            scrollRafRef.current = null;
            if (pendingTargetRef.current !== null) return;
            const nearest = getNearestSlideIndex(track);
            setActiveSlide((prev) => (prev === nearest ? prev : nearest));
          });
        }
      }

      if (!supportsScrollEnd) {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(handleSettled, 150);
      }
    };

    track.addEventListener("scroll", handleScroll, { passive: true });
    track.addEventListener("touchstart", handleUserInterrupt, { passive: true });
    track.addEventListener("wheel", handleUserInterrupt, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener("scrollend", handleSettled);
    }

    return () => {
      track.removeEventListener("scroll", handleScroll);
      track.removeEventListener("touchstart", handleUserInterrupt);
      track.removeEventListener("wheel", handleUserInterrupt);
      if (supportsScrollEnd) {
        track.removeEventListener("scrollend", handleSettled);
      }
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = null;
      }
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
    };
  }, [totalSlides]);

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith("#local-card-")) return;
      const targetId = hash.slice("#local-card-".length);
      const allIdx = primarySpaces.findIndex((s) => s.id === targetId);
      if (allIdx === -1) return;
      const visibleIdx = visibleSpaces.findIndex((s) => s.id === targetId);
      if (visibleIdx === -1) {
        setStatusFilter("all");
        requestAnimationFrame(() => scrollToSlide(allIdx, { announce: false }));
      } else {
        scrollToSlide(visibleIdx, { announce: false });
      }
      setHighlightedSpaceId(targetId);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => {
        setHighlightedSpaceId(null);
      }, 2600);
    };

    const rafId = requestAnimationFrame(syncFromHash);
    window.addEventListener("hashchange", syncFromHash);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("hashchange", syncFromHash);
    };
  }, [primarySpaces, visibleSpaces, scrollToSlide]);

  function handleFilterChange(nextFilter: FilterOption) {
    setStatusFilter(nextFilter);
    setOpenShareSpaceId(null);
    setActiveSlide(0);
    pendingTargetRef.current = null;
    lastSettledRef.current = 0;
    requestAnimationFrame(() => {
      trackRef.current?.scrollTo({ left: 0, behavior: "auto" });
    });
  }

  useEffect(() => {
    if (!openShareSpaceId) return;

    const handlePointerDown = (event: PointerEvent) => {
      const container = shareContainerRefs.current[openShareSpaceId];
      if (!container || container.contains(event.target as Node)) return;
      setOpenShareSpaceId(null);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      const activeId = openShareSpaceId;
      setOpenShareSpaceId(null);
      shareBtnRefs.current[activeId]?.focus();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openShareSpaceId]);

  function reportCopyOutcome(
    spaceId: string,
    ok: boolean,
    successMessage = "¡Enlace copiado!"
  ) {
    if (copyTimersRef.current[spaceId]) {
      clearTimeout(copyTimersRef.current[spaceId]);
    }

    let message = ok ? successMessage : "No se pudo copiar";
    if (message === lastAnnouncedRef.current) {
      message += "\u00A0";
    }
    lastAnnouncedRef.current = message;

    setCopiedState((prev) => ({ ...prev, [spaceId]: ok ? "copied" : "failed" }));
    setCopiedMessage((prev) => ({ ...prev, [spaceId]: "" }));

    requestAnimationFrame(() => {
      setCopiedMessage((prev) => ({ ...prev, [spaceId]: message }));
    });

    copyTimersRef.current[spaceId] = setTimeout(() => {
      setCopiedState((prev) => ({ ...prev, [spaceId]: undefined }));
      setCopiedMessage((prev) => ({ ...prev, [spaceId]: "" }));
    }, 2200);
  }

  async function copyTextToClipboard(text: string): Promise<boolean> {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      return legacyCopy(text);
    } catch {
      return legacyCopy(text);
    }
  }

  async function handleCopySpaceLink(space: Space, index: number) {
    const shareData = buildSpaceShareData(space, index, siteOrigin);
    setOpenShareSpaceId(null);

    const ok = await copyTextToClipboard(shareData.clipboardText);
    reportCopyOutcome(space.id, ok, "¡Enlace copiado!");
  }

  async function handleInstagramShare(space: Space, index: number) {
    const shareData = buildSpaceShareData(space, index, siteOrigin);
    setOpenShareSpaceId(null);

    const copyPromise = copyTextToClipboard(shareData.clipboardText);
    window.open(shareData.instagramUrl, "_blank", "noopener,noreferrer");
    const ok = await copyPromise;
    reportCopyOutcome(space.id, ok, "Copiado para Instagram");
  }

  function handleFlipCard(spaceId: string, nextFlipped: boolean) {
    if (openShareSpaceId === spaceId) {
      setOpenShareSpaceId(null);
    }
    setFlippedSpaceIds((prev) => ({ ...prev, [spaceId]: nextFlipped }));
    requestAnimationFrame(() => {
      if (nextFlipped) {
        flipBackBtnRefs.current[spaceId]?.focus();
      } else {
        flipTriggerRefs.current[spaceId]?.focus();
      }
    });
  }

  async function handleNativeShare(space: Space, index: number) {
    const shareData = buildSpaceShareData(space, index, siteOrigin);
    setOpenShareSpaceId(null);

    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      return;
    }

    try {
      await navigator.share({
        title: shareData.title,
        text: shareData.text,
        url: shareData.url,
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      await handleCopySpaceLink(space, index);
    }
  }

  function openWaitlistModal(unitPreference: string) {
    setPreselectedUnit(unitPreference);
    setFieldError(null);
    setSubmittedUrl(null);
    setWaitlistOpen(true);
  }

  function closeWaitlistModal() {
    setWaitlistOpen(false);
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.setAttribute("closedby", "any");
    if (waitlistOpen && !dialog.open) {
      dialog.showModal();
    } else if (!waitlistOpen && dialog.open) {
      dialog.close();
    }
  }, [waitlistOpen]);

  function handleDialogBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    const dialog = dialogRef.current;
    if (!dialog || event.target !== dialog) return;
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const rect = dialog.getBoundingClientRect();
    const isInside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!isInside) {
      dialog.close();
    }
  }

  function handleWaitlistSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      setFieldError("Por favor ingrese su nombre completo o el nombre de su empresa.");
      return;
    }

    if (trimmedPhone.replace(/\D/g, "").length < 8) {
      setFieldError("Por favor ingrese un número de teléfono o WhatsApp válido de al menos 8 dígitos.");
      return;
    }

    setFieldError(null);

    const messageLines = [
      "Hola, quiero unirme a la *Lista de Espera Prioritaria* de Plaza Aragón en Olanchito:",
      `• *Nombre / Empresa:* ${trimmedName}`,
      `• *Teléfono:* ${trimmedPhone}`,
      `• *Rubro comercial:* ${sector}`,
      `• *Espacio de interés:* ${preselectedUnit}`,
      `• *Plazo estimado:* ${timeframe}`,
    ];

    if (notes.trim()) {
      messageLines.push(`• *Comentarios:* ${notes.trim()}`);
    }

    const whatsappUrl = buildWhatsappUrl(messageLines.join("\n"));
    setSubmittedUrl(whatsappUrl);
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  }

  function handleQuickWaitlistSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = quickName.trim();
    const trimmedSector = quickSector.trim();
    if (!trimmedName || !trimmedSector) return;
    const text = `Hola, me interesa unirme a la lista de espera de Plaza Aragón. Mi nombre es ${trimmedName} y mi rubro comercial es ${trimmedSector}.`;
    const url = buildWhatsappUrl(text);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <>
      <section className="relative overflow-hidden rounded-b-2xl bg-navy-deep text-surface-pure shadow-xl lg:rounded-b-3xl">
        {/* Desktop Full-Bleed Right-Anchored Architectural Facade Background */}
        <div
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[62%] lg:block xl:w-[60%]"
          aria-hidden="true"
        >
          <Image
            src="/images/plaza-facade.png"
            alt="Fachada comercial moderna Plaza Aragón en Olanchito"
            fill
            priority
            sizes="(min-width: 1024px) 62vw, 100vw"
            className="object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, #0b192c 0%, rgba(11, 25, 44, 0.92) 14%, rgba(11, 25, 44, 0.5) 32%, rgba(11, 25, 44, 0.08) 56%, rgba(11, 25, 44, 0.02) 100%)",
            }}
          />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-navy-deep/70 via-navy-deep/20 to-transparent" />
        </div>

        <span className="hidden lg:inline-flex absolute bottom-6 right-6 xl:right-10 z-10 rounded-lg bg-navy-deep/75 px-3 py-1.5 text-xs font-semibold text-white/95 backdrop-blur-md ring-1 ring-white/15">
          Avenida el Caliche - Olanchito
        </span>

        <div className="relative z-10 mx-auto max-w-[1240px] px-4 pt-6 pb-10 sm:px-6 sm:pt-8 sm:pb-12 lg:px-8 lg:py-16 xl:py-20">
          <div className="flex flex-col gap-4 lg:max-w-[590px] xl:max-w-[630px]">
            <div className="flex flex-col gap-2">
              <div className="inline-flex items-center gap-1.5 self-start rounded-full bg-white/10 px-3 py-1 backdrop-blur-md ring-1 ring-white/15">
                <svg className="h-3.5 w-3.5 shrink-0 text-terracotta-vivid" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
                </svg>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-white/90">
                  Centro Olanchito · Contiguo a Hotel Olanchito
                </span>
              </div>

              <span
                data-testid="hero-availability-badge"
                className="inline-flex items-center gap-2 self-start rounded-full bg-badge-occupied-bg/15 px-3 py-1 text-xs font-semibold tracking-wide text-badge-occupied-bg ring-1 ring-whatsapp-green/25"
              >
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-whatsapp-green opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-whatsapp-green" />
                </span>
                <span>{statusSummaryText}</span>
              </span>
            </div>

            <div className="space-y-2.5">
              <h1 className="hero-fluid-title font-display font-bold text-white">
                Tu negocio en el corazón de la{" "}
                <span className="text-secondary-fixed-dim">ciudad cívica</span>
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
                Locales comerciales modernos de 70 m² con vitrina panorámica, baño privado y medidor independiente en Olanchito, Yoro.
              </p>
            </div>

            {/* Mobile Architectural Facade Image Frame */}
            <div className="relative aspect-16/9 w-full overflow-hidden rounded-xl bg-tertiary-container/30 shadow-lg ring-1 ring-white/10 lg:hidden">
              <Image
                src="/images/plaza-facade.png"
                alt="Fachada comercial moderna Plaza Aragón en Olanchito"
                fill
                priority
                sizes="100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 flex items-end bg-gradient-to-t from-navy-deep/90 via-transparent to-transparent p-3">
                <span className="rounded bg-navy-deep/65 px-2.5 py-1 text-xs font-semibold text-white/95 backdrop-blur-sm">
                  Avenida el Caliche
                </span>
              </div>
            </div>

            {/* 3 Highlight Value Metrics Mini Cards */}
            <dl
              aria-label="Indicadores clave de arrendamiento"
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
            >
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-navy-deep/70 p-3.5 backdrop-blur-md transition hover:border-white/25 hover:bg-navy-deep/85">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-terracotta-vivid/20 text-secondary-fixed-dim"
                  aria-hidden="true"
                >
                  <span className="font-display text-lg font-bold">L</span>
                </div>
                <div className="min-w-0 flex-1">
                  <dt className="sr-only">Cuota mensual</dt>
                  <dd className="flex flex-wrap items-baseline gap-x-1 font-display text-lg font-bold tabular-nums leading-tight text-white">
                    <span>{minRentLabel}</span>
                    <span className="font-sans text-xs font-medium text-white/70">/ mes</span>
                  </dd>
                  <p className="mt-0.5 text-xs leading-snug text-white/75">
                    Cuota mensual · Sin cuotas ocultas
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-navy-deep/70 p-3.5 backdrop-blur-md transition hover:border-white/25 hover:bg-navy-deep/85">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-fixed-dim/20 text-primary-fixed-dim"
                  aria-hidden="true"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <dt className="sr-only">Duración de contrato</dt>
                  <dd className="font-display text-lg font-bold tabular-nums leading-tight text-white">
                    Desde 6 meses
                  </dd>
                  <p className="mt-0.5 text-xs leading-snug text-white/75">
                    Contrato flexible
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-navy-deep/70 p-3.5 backdrop-blur-md transition hover:border-white/25 hover:bg-navy-deep/85">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-whatsapp-green/20 text-whatsapp-green"
                  aria-hidden="true"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M3 9l1.5-4.5A2 2 0 0 1 6.4 3h11.2a2 2 0 0 1 1.9 1.5L21 9m-18 0a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2m-5 0h18m-13 0a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2m0 0a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"
                    />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <dt className="sr-only">Acceso y superficie</dt>
                  <dd className="font-display text-lg font-bold tabular-nums leading-tight text-white">
                    70 m²
                  </dd>
                  <p className="mt-0.5 text-xs leading-snug text-white/75">
                    Planta baja · Pie de calle
                  </p>
                </div>
              </div>
            </dl>

            {/* Conversion CTAs */}
            <div className="mt-1 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <a
                href="#lista-espera-card"
                className="btn-accent min-h-13 w-full shadow-md sm:w-auto sm:px-6"
              >
                <span>{freeCount > 0 ? "Ver locales disponibles" : "Unirme a la lista de espera"}</span>
                <span aria-hidden="true">→</span>
              </a>
              <a
                href={heroWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp min-h-13 w-full shadow-md sm:w-auto sm:px-6"
                data-testid="hero-whatsapp-cta"
              >
                <WhatsAppGlyph variant="black" className="h-5 w-5 shrink-0" size={20} />
                <span>Consultar por WhatsApp</span>
              </a>
            </div>

            <p className="flex items-center justify-center gap-1.5 text-center text-xs font-semibold text-white/75 sm:justify-start sm:text-left">
              <svg className="h-4 w-4 shrink-0 text-secondary-fixed-dim" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span>A 120m del Parque Central · 2 min caminando</span>
            </p>
          </div>
        </div>
      </section>

      {/* Current Status Alert Banner */}
      <div id="lista-espera" className="scroll-mt-20 mx-auto max-w-[1240px] px-4 pt-6 pb-2 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 rounded-2xl border border-badge-waitlist-text/15 bg-badge-waitlist-bg p-4 text-badge-waitlist-text shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-6 w-6 shrink-0 text-terracotta-vivid"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-bold text-terracotta-vivid sm:text-base">
                {freeCount > 0
                  ? stats.availableCount > 0
                    ? `Estado actual: ${stats.availableCount} ${stats.availableCount === 1 ? "local disponible ahora" : "locales disponibles ahora"}`
                    : `Estado actual: ${stats.constructionCount} ${stats.constructionCount === 1 ? "local en preventa" : "locales en preventa"}`
                  : "Estado actual: 100% de ocupación comercial"}
              </p>
              <p className="text-xs leading-relaxed text-on-surface-variant sm:text-sm">
                {freeCount > 0
                  ? `${totalOperating}/${totalModules} módulos operando. Agenda tu visita o comparte la disponibilidad del módulo.`
                  : `${totalOperating}/${totalModules} módulos operando con éxito. Inscríbete a la lista de espera para notificaciones inmediatas antes de publicar vacantes o expansión de nueva fase.`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              openWaitlistModal(
                freeCount > 0
                  ? "Cualquier módulo en planta baja (70 m²)"
                  : "Próxima liberación o nueva fase comercial (70 m²)"
              )
            }
            data-testid="waitlist-banner-trigger"
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-xl bg-terracotta-vivid px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-secondary active:scale-[0.98] sm:self-auto sm:text-sm"
          >
            <span>{freeCount > 0 ? "Solicitar disponibilidad" : "Inscribirme con prioridad"}</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </div>

      <section id="locales" className="scroll-mt-20 mx-auto max-w-[1240px] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-badge-occupied-bg px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-badge-occupied-text">
              <span className="h-1.5 w-1.5 rounded-full bg-badge-occupied-text" aria-hidden="true" />
              <span>
                {freeCount > 0
                  ? statusSummaryText
                  : "100% Ocupación Comercial · Caso de Éxito"}
              </span>
            </span>
            <h2 className="section-fluid-title mt-2 font-display font-bold text-primary">
              Locales diseñados para vender
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-on-surface-variant sm:text-base">
              70 m² optimizados por módulo, acabados en porcelanato y máxima visibilidad peatonal sobre la Avenida el Caliche.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filtrar locales por estado"
            className="flex flex-wrap items-center gap-2 self-start lg:self-auto"
          >
            {(
              [
                { id: "all", label: `Todos (${totalModules})`, testId: "filter-all" },
                { id: "open", label: `Disponibles (${freeCount})`, testId: "filter-open" },
                { id: "occupied", label: `Ocupados (${totalOperating})`, testId: "filter-occupied" },
              ] as const
            ).map((option) => {
              const isSelected = statusFilter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleFilterChange(option.id)}
                  aria-pressed={isSelected}
                  data-testid={option.testId}
                  className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl px-4 py-2 text-xs font-bold transition duration-150 active:scale-[0.98] touch-manipulation sm:text-sm ${
                    isSelected
                      ? "bg-primary text-white shadow-xs"
                      : "bg-surface-pure text-on-surface-variant ring-1 ring-outline-variant/60 hover:bg-surface-container-low hover:text-primary"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          role="region"
          aria-roledescription="carrusel"
          aria-label="Módulos comerciales en Plaza Aragón"
          className="relative mt-8"
        >
          <div
            className={`mb-4 flex items-center justify-between gap-3 ${hideDesktopControls ? "lg:hidden" : ""
              }`}
          >
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant">
              <span>Desliza para explorar los módulos</span>
              <span aria-hidden="true">→</span>
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigateBy(-1)}
                disabled={totalSlides < 3 && activeSlide === 0}
                aria-label="Módulo anterior"
                data-testid="carousel-prev-btn"
                className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-outline-variant/60 bg-surface-pure px-3 text-sm font-bold text-on-surface shadow-2xs transition hover:border-primary/40 hover:text-primary active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 touch-manipulation"
              >
                <span aria-hidden="true">←</span>
                <span className="hidden sm:inline sm:ml-1.5">Anterior</span>
              </button>
              <button
                type="button"
                onClick={() => navigateBy(1)}
                disabled={totalSlides < 3 && activeSlide >= totalSlides - 1}
                aria-label="Siguiente módulo"
                data-testid="carousel-next-btn"
                className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-outline-variant/60 bg-surface-pure px-3 text-sm font-bold text-on-surface shadow-2xs transition hover:border-primary/40 hover:text-primary active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 touch-manipulation"
              >
                <span className="hidden sm:inline sm:mr-1.5">Siguiente</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>

          <div
            ref={trackRef}
            id="catalog-grid"
            data-testid="catalog-grid"
            tabIndex={0}
            role="group"
            aria-label="Lista de módulos comerciales"
            className="no-scrollbar relative flex gap-5 overflow-x-auto scroll-smooth motion-reduce:scroll-auto snap-x snap-mandatory touch-manipulation py-2 -my-2"
          >
            {visibleSpaces.length === 0 && (
              <article
                role="group"
                aria-roledescription="diapositiva"
                aria-label={`1 de ${totalSlides}`}
                className="scroll-mt-24 flex w-[86%] shrink-0 snap-center flex-col justify-between rounded-xl bg-surface-pure p-5 shadow-[0_4px_16px_-2px_rgba(11,25,44,0.06),0_1px_3px_rgba(11,25,44,0.04)] ring-1 ring-on-surface/8 sm:w-[72%] sm:p-6 md:w-[46%] lg:w-[calc((100%-2.5rem)/3)] lg:snap-start"
              >
                <div className="space-y-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-badge-waitlist-bg px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-badge-waitlist-text">
                    Sin locales libres ahora
                  </span>
                  <h3 className="font-display text-lg font-bold text-primary">
                    {statusFilter === "open"
                      ? "Todos los locales están operando actualmente"
                      : "No hay módulos en esta categoría"}
                  </h3>
                  <p className="text-sm leading-relaxed text-on-surface-variant">
                    {statusFilter === "open"
                      ? "Nuestros locales comerciales se encuentran ocupados al 100%. Puedes ver todos los módulos o inscribirte en la lista de espera prioritaria."
                      : "Prueba cambiando el filtro para explorar los locales comerciales de Plaza Aragón."}
                  </p>
                </div>
                <div className="mt-5 border-t border-outline-variant/40 pt-4">
                  <button
                    type="button"
                    onClick={() => handleFilterChange("all")}
                    className="btn-ghost min-h-11 w-full rounded-lg text-sm"
                  >
                    Ver todos los locales
                  </button>
                </div>
              </article>
            )}
            {visibleSpaces.map((space, idx) => {
              const meta = getSpaceDisplayMeta(space, idx);
              const tags = getSpaceCatalogTags(space, idx);
              const isFree = space.status === "available" || space.status === "construction";
              const isAvailable = space.status === "available";
              const isConstruction = space.status === "construction";
              const isHighlighted = highlightedSpaceId === space.id;
              const isShareMenuOpen = openShareSpaceId === space.id;
              const shareData = isShareMenuOpen
                ? buildSpaceShareData(space, idx, siteOrigin)
                : null;
              const canFlip = hasSpaceBusinessShowcase(space);
              const isFlipped = canFlip && Boolean(flippedSpaceIds[space.id]);
              const businessImages = (space.business_image_urls ?? []).filter((url) =>
                Boolean(url?.trim())
              );
              const businessTitle =
                space.business_name?.trim() || `Negocio en ${meta.title}`;
              const businessDescription =
                space.business_description?.trim() ||
                "Negocio activo operando en Plaza Aragón, sobre la Avenida el Caliche en Olanchito.";
              const ctaLabel = isAvailable
                ? "Apartar este local"
                : isConstruction
                  ? "Reservar en preventa"
                  : "Quiero un espacio similar";
              const cardRingClass = isHighlighted
                ? "ring-2 ring-primary-container shadow-xl"
                : isAvailable
                  ? "ring-2 ring-badge-occupied-text shadow-xl"
                  : isConstruction
                    ? "ring-2 ring-accent/80 shadow-lg"
                    : "shadow-[0_4px_16px_-2px_rgba(11,25,44,0.06),0_1px_3px_rgba(11,25,44,0.04)] ring-1 ring-on-surface/8 hover:shadow-md";
              const ribbonOverlay = isAvailable ? (
                <div className="pointer-events-none absolute top-0 left-0 z-20 h-28 w-28 overflow-hidden">
                  <div className="absolute top-6 -left-10 flex w-40 -rotate-45 items-center justify-center bg-badge-occupied-text py-1.5 text-center text-white shadow-md">
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.08em]">
                      ¡Disponible!
                    </span>
                  </div>
                </div>
              ) : isConstruction ? (
                <div className="pointer-events-none absolute top-0 left-0 z-20 h-28 w-28 overflow-hidden">
                  <div className="absolute top-6 -left-10 flex w-40 -rotate-45 items-center justify-center bg-terracotta-vivid py-1.5 text-center text-white shadow-md">
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.08em]">
                      ¡Preventa!
                    </span>
                  </div>
                </div>
              ) : undefined;

              const frontFace = (
                <div
                  inert={canFlip && isFlipped ? true : undefined}
                  aria-hidden={canFlip && isFlipped ? true : undefined}
                  className={`flex flex-col justify-between rounded-xl bg-surface-pure transition duration-200 ${canFlip ? "flip-card-face flip-card-face-front" : "h-full"
                    } ${canFlip && isFlipped ? "pointer-events-none z-1" : "z-2"} ${cardRingClass}`}
                >
                  <SpaceGallery
                    images={space.image_urls}
                    name={meta.title}
                    unitNumber={space.sort_order || idx + 1}
                    unitSubtitle={meta.subtitle}
                    topLeftOverlay={ribbonOverlay}
                    statusOverlay={<StatusBadge status={space.status} variant="stitch" />}
                    status={space.status}
                    bleed
                    priority={idx === 0}
                  />

                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="min-w-0 break-words font-display text-lg font-bold text-primary">
                          {meta.title}
                        </h3>
                        <p className="shrink-0 font-display text-lg font-bold tabular-nums text-terracotta-vivid">
                          {formatMoney(space.price)}{" "}
                          <span className="font-sans text-xs font-normal text-on-surface-variant">/ mes</span>
                        </p>
                      </div>

                      <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
                        {meta.description}
                      </p>

                      <ul className="mt-3.5 flex flex-wrap gap-1.5" aria-label={`Características de ${meta.title}`}>
                        <li className="rounded-md bg-surface-container px-2.5 py-1 text-xs font-bold text-primary">
                          {meta.area}
                        </li>
                        {tags.map((feat) => (
                          <li
                            key={feat}
                            className="rounded-md bg-surface-slate px-2.5 py-1 text-xs font-medium text-on-surface-variant"
                          >
                            {feat}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-5 space-y-2.5 border-t border-outline-variant/40 pt-4">
                      {canFlip && (
                        <button
                          ref={(el) => {
                            flipTriggerRefs.current[space.id] = el;
                          }}
                          type="button"
                          onClick={() => handleFlipCard(space.id, true)}
                          data-testid={`flip-space-btn-${idx + 1}`}
                          aria-label={`Ver negocio en ${meta.title}`}
                          className="inline-flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-badge-occupied-text/25 bg-badge-occupied-bg/70 px-3.5 py-2.5 text-sm font-bold text-badge-occupied-text transition duration-200 hover:bg-badge-occupied-bg active:scale-[0.98] touch-manipulation"
                        >
                          <span className="inline-flex items-center gap-2">
                            <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M3 9l1.5-4.5A2 2 0 0 1 6.4 3h11.2a2 2 0 0 1 1.9 1.5L21 9m-18 0a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2m-5 0h18m-13 0a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2m0 0a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"
                              />
                            </svg>
                            <span>Ver negocio</span>
                          </span>
                          <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                        </button>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openWaitlistModal(meta.fullLabel)}
                          data-testid={`waitlist-card-cta-${idx + 1}`}
                          className={`inline-flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-[13px] font-bold shadow-sm transition duration-150 active:scale-[0.98] sm:px-4 sm:py-2.5 sm:text-sm ${
                            isAvailable
                              ? "bg-badge-occupied-text text-white hover:bg-whatsapp-dark"
                              : isConstruction
                                ? "bg-terracotta-vivid text-white hover:bg-secondary"
                                : "bg-primary text-white hover:bg-primary-hover"
                          }`}
                        >
                          <span>{ctaLabel}</span>
                          <span aria-hidden="true">→</span>
                        </button>

                        <span
                          ref={(el) => {
                            shareContainerRefs.current[space.id] = el;
                          }}
                          className="relative inline-flex shrink-0"
                        >
                          <button
                            ref={(el) => {
                              shareBtnRefs.current[space.id] = el;
                            }}
                            type="button"
                            onClick={() => {
                              setDismissedTooltipId(null);
                              setOpenShareSpaceId((prev) => (prev === space.id ? null : space.id));
                            }}
                            onPointerLeave={() => {
                              if (dismissedTooltipId === space.id) setDismissedTooltipId(null);
                            }}
                            onBlur={() => {
                              if (dismissedTooltipId === space.id) setDismissedTooltipId(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Escape" && !isShareMenuOpen) {
                                setDismissedTooltipId(space.id);
                              }
                            }}
                            data-testid={`share-space-btn-${idx + 1}`}
                            data-copied={copiedState[space.id] === "copied" ? "" : undefined}
                            data-failed={copiedState[space.id] === "failed" ? "" : undefined}
                            aria-label={`Compartir ${meta.title}`}
                            aria-haspopup="dialog"
                            aria-expanded={isShareMenuOpen}
                            className={`peer inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg transition duration-150 active:scale-[0.97] touch-manipulation ${isFree
                              ? "bg-surface-container text-primary hover:bg-surface-container-high"
                              : "bg-surface-slate text-primary hover:bg-surface-container-highest"
                              }`}
                          >
                            {copiedState[space.id] === "copied" ? (
                              <svg
                                className="h-4.5 w-4.5 shrink-0 text-badge-occupied-text"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" d="M5 13l4 4L19 7" />
                              </svg>
                            ) : (
                              <svg
                                className="h-4.5 w-4.5 shrink-0"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                                />
                              </svg>
                            )}
                          </button>

                          <span
                            aria-hidden="true"
                            className={`pointer-events-none absolute -top-9 right-0 z-20 whitespace-nowrap rounded-lg bg-navy-deep px-2.5 py-1 text-[11px] font-bold text-white shadow-md transition-opacity duration-150 ${isShareMenuOpen ||
                              copiedState[space.id] ||
                              dismissedTooltipId === space.id
                              ? "opacity-0"
                              : "opacity-0 peer-hover:opacity-100 peer-focus-visible:opacity-100"
                              }`}
                          >
                            Compartir
                          </span>

                          <span
                            role="status"
                            className={`pointer-events-none absolute -top-10 right-0 z-20 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-bold text-white shadow-md transition-opacity duration-150 ${copiedState[space.id] === "failed" ? "bg-secondary" : "bg-navy-deep"
                              } ${copiedState[space.id] ? "opacity-100" : "opacity-0"}`}
                          >
                            {copiedMessage[space.id] ?? ""}
                          </span>

                          {shareData && (
                            <div
                              data-testid={`share-menu-${idx + 1}`}
                              role="dialog"
                              aria-label={`Compartir ${meta.title}`}
                              className="absolute bottom-full right-0 z-30 mb-2 w-64 max-w-[calc(100vw-4rem)] rounded-2xl border border-outline-variant/60 bg-surface-pure p-3 text-left shadow-xl ring-1 ring-on-surface/5"
                            >
                              <div className="mb-2 flex items-center justify-between gap-2 border-b border-outline-variant/40 pb-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                                  Compartir en redes
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setOpenShareSpaceId(null)}
                                  aria-label={`Cerrar menú para compartir ${meta.title}`}
                                  className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg bg-surface-slate text-xs font-bold text-on-surface transition hover:bg-surface-container"
                                >
                                  ✕
                                </button>
                              </div>

                              <div className="grid grid-cols-2 gap-1.5">
                                <a
                                  href={shareData.whatsappShareUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setOpenShareSpaceId(null)}
                                  data-testid={`share-whatsapp-${idx + 1}`}
                                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-outline-variant/40 bg-surface-slate/70 px-2.5 py-2 text-xs font-semibold text-on-surface transition hover:border-whatsapp-green/50 hover:bg-badge-occupied-bg hover:text-whatsapp-dark"
                                >
                                  <WhatsAppGlyph variant="green" className="h-4 w-4 shrink-0" size={16} />
                                  <span>WhatsApp</span>
                                </a>

                                <button
                                  type="button"
                                  onClick={() => handleInstagramShare(space, idx)}
                                  data-testid={`share-instagram-${idx + 1}`}
                                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-outline-variant/40 bg-surface-slate/70 px-2.5 py-2 text-xs font-semibold text-on-surface transition hover:border-[#E4405F]/40 hover:bg-[#E4405F]/10 hover:text-[#C13584]"
                                >
                                  <svg className="h-4 w-4 shrink-0 text-[#E4405F]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5A4.25 4.25 0 0 0 7.75 20.5h8.5a4.25 4.25 0 0 0 4.25-4.25v-8.5A4.25 4.25 0 0 0 16.25 3.5h-8.5zM16.5 6.25a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" />
                                  </svg>
                                  <span>Instagram</span>
                                </button>

                                <a
                                  href={shareData.facebookShareUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setOpenShareSpaceId(null)}
                                  data-testid={`share-facebook-${idx + 1}`}
                                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-outline-variant/40 bg-surface-slate/70 px-2.5 py-2 text-xs font-semibold text-on-surface transition hover:border-[#1877F2]/40 hover:bg-[#1877F2]/10 hover:text-[#1877F2]"
                                >
                                  <svg className="h-4 w-4 shrink-0 text-[#1877F2]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987H7.898V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                                  </svg>
                                  <span>Facebook</span>
                                </a>

                                <a
                                  href={shareData.xShareUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setOpenShareSpaceId(null)}
                                  data-testid={`share-x-${idx + 1}`}
                                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-outline-variant/40 bg-surface-slate/70 px-2.5 py-2 text-xs font-semibold text-on-surface transition hover:border-on-surface/40 hover:bg-on-surface/10"
                                >
                                  <svg className="h-3.5 w-3.5 shrink-0 text-on-surface" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                                  </svg>
                                  <span>X (Twitter)</span>
                                </a>

                                <a
                                  href={shareData.linkedinShareUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setOpenShareSpaceId(null)}
                                  data-testid={`share-linkedin-${idx + 1}`}
                                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-outline-variant/40 bg-surface-slate/70 px-2.5 py-2 text-xs font-semibold text-on-surface transition hover:border-[#0A66C2]/40 hover:bg-[#0A66C2]/10 hover:text-[#0A66C2]"
                                >
                                  <svg className="h-4 w-4 shrink-0 text-[#0A66C2]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                                  </svg>
                                  <span>LinkedIn</span>
                                </a>

                                <a
                                  href={shareData.telegramShareUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setOpenShareSpaceId(null)}
                                  data-testid={`share-telegram-${idx + 1}`}
                                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-outline-variant/40 bg-surface-slate/70 px-2.5 py-2 text-xs font-semibold text-on-surface transition hover:border-[#229ED9]/40 hover:bg-[#229ED9]/10 hover:text-[#229ED9]"
                                >
                                  <svg className="h-4 w-4 shrink-0 text-[#229ED9]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69.01-.03.01-.14-.07-.2-.08-.06-.19-.04-.27-.02-.12.03-1.99 1.27-5.62 3.72-.53.36-1.01.54-1.44.53-.47-.01-1.38-.27-2.05-.49-.82-.27-1.47-.42-1.42-.88.03-.24.37-.48 1.02-.74 3.99-1.74 6.65-2.89 7.99-3.44 3.81-1.58 4.6-1.85 5.12-1.86.11 0 .37.03.54.17.14.12.18.28.2.45-.01.07-.01.24-.02.33z" />
                                  </svg>
                                  <span>Telegram</span>
                                </a>

                                <a
                                  href={shareData.emailShareUrl}
                                  onClick={() => setOpenShareSpaceId(null)}
                                  data-testid={`share-email-${idx + 1}`}
                                  className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-outline-variant/40 bg-surface-slate/70 px-2.5 py-2 text-xs font-semibold text-on-surface transition hover:border-primary/40 hover:bg-surface-container hover:text-primary"
                                >
                                  <svg className="h-4 w-4 shrink-0 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                  </svg>
                                  <span>Correo</span>
                                </a>
                              </div>

                              <hr className="my-2 border-outline-variant/40" />

                              <div className="flex flex-col gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleCopySpaceLink(space, idx)}
                                  data-testid={`share-copy-${idx + 1}`}
                                  className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-outline-variant/60 bg-surface-slate px-3 py-2 text-xs font-bold text-on-surface transition hover:border-primary/35 hover:bg-surface-container hover:text-primary"
                                >
                                  <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                  </svg>
                                  <span>Copiar enlace</span>
                                </button>

                                {canNativeShare && (
                                  <button
                                    type="button"
                                    onClick={() => handleNativeShare(space, idx)}
                                    data-testid={`share-native-${idx + 1}`}
                                    className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-surface-container px-3 py-2 text-xs font-bold text-primary transition hover:bg-surface-container-high"
                                  >
                                    <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                    </svg>
                                    <span>Más opciones…</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );

              const backFace = canFlip ? (
                <div
                  inert={!isFlipped ? true : undefined}
                  aria-hidden={!isFlipped ? true : undefined}
                  data-testid={`space-back-face-${idx + 1}`}
                  className={`flip-card-face flip-card-face-back flex flex-col justify-between rounded-xl bg-gradient-to-b from-surface-pure via-surface-pure to-surface-container-low p-4 shadow-[0_4px_16px_-2px_rgba(11,25,44,0.06),0_1px_3px_rgba(11,25,44,0.04)] ring-1 ring-on-surface/8 transition duration-200 hover:shadow-md sm:p-5 ${isFlipped ? "z-2" : "pointer-events-none z-1"
                    } ${isHighlighted ? "ring-2 ring-primary-container shadow-lg" : ""}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block text-[11px] font-extrabold uppercase tracking-[0.08em] text-on-surface-variant">
                          {meta.title} · {meta.subtitle}
                        </span>
                        <h3 className="mt-0.5 break-words font-display text-xl font-bold text-primary">
                          {businessTitle}
                        </h3>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-badge-occupied-bg px-3 py-1 text-xs font-bold text-badge-occupied-text ring-1 ring-badge-occupied-text/20">
                        <span className="h-2 w-2 rounded-full bg-badge-occupied-text" aria-hidden="true" />
                        Negocio activo
                      </span>
                    </div>

                    <div className="mt-4">
                      {businessImages.length > 0 ? (
                        <SpaceGallery
                          images={businessImages}
                          name={businessTitle}
                          unitNumber={space.sort_order || idx + 1}
                          status={space.status}
                        />
                      ) : (
                        <div className="flex aspect-16/9 w-full flex-col items-center justify-center gap-2 rounded-xl border border-badge-occupied-text/20 bg-badge-occupied-bg/40 p-4 text-center">
                          <div
                            className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-pure text-badge-occupied-text shadow-2xs ring-1 ring-badge-occupied-text/20"
                            aria-hidden="true"
                          >
                            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M3 9l1.5-4.5A2 2 0 0 1 6.4 3h11.2a2 2 0 0 1 1.9 1.5L21 9m-18 0a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2m-5 0h18m-13 0a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2m0 0a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"
                              />
                            </svg>
                          </div>
                          <div>
                            <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-badge-occupied-text">
                              Vitrina comercial activa
                            </p>
                            <p className="mt-0.5 text-xs font-medium text-on-surface-variant">
                              Operando en {meta.title} · {meta.area}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    <p className="mt-4 break-words text-sm leading-relaxed text-on-surface-variant">
                      {businessDescription}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-surface-slate px-3 py-2 text-xs text-on-surface-variant ring-1 ring-outline-variant/40">
                      <span className="font-bold text-primary">{meta.title}</span>
                      <span aria-hidden="true">•</span>
                      <span>{meta.area}</span>
                      <span aria-hidden="true">•</span>
                      <span>Avenida el Caliche, Olanchito</span>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-outline-variant/40 pt-4">
                    <button
                      ref={(el) => {
                        flipBackBtnRefs.current[space.id] = el;
                      }}
                      type="button"
                      onClick={() => handleFlipCard(space.id, false)}
                      data-testid={`flip-back-btn-${idx + 1}`}
                      aria-label={`Volver al local ${meta.title}`}
                      className="btn-ghost min-h-11 w-full px-4 py-2.5 text-sm"
                    >
                      <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a4 4 0 0 1 0 8H9m-6-8 4-4m-4 4 4 4" />
                      </svg>
                      <span>Volver al local</span>
                    </button>
                  </div>
                </div>
              ) : null;

              return (
                <article
                  id={`local-card-${space.id}`}
                  data-testid={`space-card-${space.id}`}
                  key={space.id}
                  role="group"
                  aria-roledescription="diapositiva"
                  aria-label={`${idx + 1} de ${totalSlides}`}
                  className={`scroll-mt-24 flex w-[86%] shrink-0 snap-center flex-col sm:w-[72%] md:w-[46%] lg:w-[calc((100%-2.5rem)/3)] lg:snap-start ${canFlip ? "flip-card-scene" : ""
                    } ${isShareMenuOpen
                      ? "relative z-20"
                      : "relative transition duration-200 hover:-translate-y-0.5"
                    }`}
                >
                  {canFlip ? (
                    <div
                      className="flip-card-inner flex-1"
                      data-flipped={isFlipped ? "true" : "false"}
                    >
                      {frontFace}
                      {backFace}
                    </div>
                  ) : (
                    frontFace
                  )}
                </article>
              );
            })}

            <article
              id="lista-espera-card"
              data-testid="waitlist-opportunity-card"
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${totalSlides} de ${totalSlides}`}
              className="scroll-mt-24 flex w-[86%] shrink-0 snap-center flex-col justify-between rounded-xl bg-gradient-to-br from-tertiary via-navy-deep to-primary p-5 text-white shadow-lg sm:w-[72%] sm:p-6 md:w-[46%] lg:w-[calc((100%-2.5rem)/3)] lg:snap-start"
            >
              <div>
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5 shrink-0 text-terracotta-vivid" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-secondary-fixed">
                    Lista Prioritaria
                  </span>
                </div>

                <h3 className="mt-2 font-display text-lg font-bold text-white sm:text-xl">
                  Tu próximo local aquí • Únete a la lista preferencial
                </h3>

                <p className="mt-1.5 text-sm leading-relaxed text-white/80">
                  Sé el primero en enterarte cuando un local se desocupe o cuando habilitemos nuevos metros comerciales.
                </p>

                <ul className="mt-4 space-y-2 text-xs text-white/90 sm:text-sm">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-whatsapp-green/20 text-whatsapp-green" aria-hidden="true">
                      ✓
                    </span>
                    <span>Aviso directo por WhatsApp 48h antes de su publicación general.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-whatsapp-green/20 text-whatsapp-green" aria-hidden="true">
                      ✓
                    </span>
                    <span>Prioridad de reserva en módulos de 70 m² desde {minRentLabel}/mes.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-whatsapp-green/20 text-whatsapp-green" aria-hidden="true">
                      ✓
                    </span>
                    <span>Opción de personalizar adecuaciones interiores en preventa.</span>
                  </li>
                </ul>
              </div>

              <form onSubmit={handleQuickWaitlistSubmit} className="mt-5 flex flex-col gap-2">
                <label htmlFor={quickNameInputId} className="sr-only">
                  Nombre comercial o personal
                </label>
                <input
                  id={quickNameInputId}
                  name="nombre"
                  type="text"
                  required
                  value={quickName}
                  onChange={(e) => setQuickName(e.target.value)}
                  placeholder="Nombre comercial o personal"
                  className="h-11 w-full rounded-lg bg-surface-pure px-3.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-terracotta-vivid"
                />
                <label htmlFor={quickSectorInputId} className="sr-only">
                  Rubro comercial
                </label>
                <input
                  id={quickSectorInputId}
                  name="rubro"
                  type="text"
                  required
                  value={quickSector}
                  onChange={(e) => setQuickSector(e.target.value)}
                  placeholder="Rubro comercial (ej. Farmacia, Bufete, Café)"
                  className="h-11 w-full rounded-lg bg-surface-pure px-3.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-terracotta-vivid"
                />
                <button
                  type="submit"
                  className="btn-accent mt-0.5 min-h-12 w-full rounded-lg text-sm shadow-md"
                >
                  <span>Inscribirme en la Lista Prioritaria</span>
                  <span aria-hidden="true">→</span>
                </button>
                <button
                  type="button"
                  onClick={() => openWaitlistModal("Próxima liberación o nueva fase comercial (70 m²)")}
                  data-testid="waitlist-dashed-cta"
                  className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white/90 transition hover:bg-white/15"
                >
                  <span>Abrir formulario completo</span>
                  <span aria-hidden="true">↗</span>
                </button>
              </form>
            </article>
          </div>

          <p className="sr-only" role="status" aria-live="polite">
            {settledAnnouncement}
          </p>

          <nav
            aria-label="Seleccionar módulo comercial"
            data-testid="carousel-markers"
            className={`mt-4 flex flex-wrap items-center justify-center gap-1.5 ${hideDesktopControls ? "lg:hidden" : ""
              }`}
          >
            {Array.from({ length: totalSlides }).map((_, idx) => {
              const isActive = activeSlide === idx;
              const slideTitle =
                idx < visibleSpaces.length
                  ? getSpaceDisplayMeta(visibleSpaces[idx], idx).title
                  : "Lista prioritaria";
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  aria-label={`Ir al módulo ${idx + 1}: ${slideTitle}`}
                  aria-current={isActive ? "true" : undefined}
                  className={`flex min-h-11 min-w-11 cursor-pointer items-center justify-center px-1 touch-manipulation transition ${isActive ? "text-terracotta-vivid" : "text-outline-variant hover:text-on-surface-variant"
                    }`}
                >
                  <span
                    aria-hidden="true"
                    className={`block h-1.5 rounded-full transition-all duration-200 ${isActive ? "w-5 bg-terracotta-vivid" : "w-1.5 bg-current"
                      }`}
                  />
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      <dialog
        ref={dialogRef}
        aria-labelledby={modalTitleId}
        onClose={closeWaitlistModal}
        onClick={handleDialogBackdropClick}
        className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-2xl bg-surface-pure p-0 text-on-surface shadow-2xl ring-1 ring-outline-variant/60 backdrop:bg-navy-deep/65 backdrop:backdrop-blur-xs"
      >
        {waitlistOpen && (
          <div className="p-5 sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-outline-variant/40 pb-4">
              <div>
                <span className="eyebrow">Lista de espera prioritaria</span>
                <h2 id={modalTitleId} className="mt-1 font-display text-xl font-bold text-primary sm:text-2xl">
                  Asegura prioridad para tu negocio
                </h2>
                <p className="mt-1 text-xs text-on-surface-variant sm:text-sm">
                  Te notificaremos de inmediato cuando se libere un módulo o inicie la preventa de ampliación.
                </p>
              </div>
              <button
                type="button"
                onClick={closeWaitlistModal}
                aria-label="Cerrar ventana de lista de espera"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-slate text-on-surface transition hover:bg-surface-container cursor-pointer"
              >
                ✕
              </button>
            </div>

            {submittedUrl ? (
              <div className="py-6 text-center">
                <div
                  className="mx-auto inline-flex items-center justify-center rounded-2xl bg-navy-deep px-5 py-3.5 shadow-xs ring-1 ring-whatsapp-green/30"
                  aria-hidden="true"
                >
                  <WhatsAppStackedLogo variant="green" className="h-11 w-auto" height={44} />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-on-surface">
                  ¡Solicitud lista para confirmar!
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
                  Hemos preparado tu registro prioritario para <strong>{preselectedUnit}</strong>. Si no se abrió WhatsApp automáticamente, pulsa el botón inferior para enviarlo directamente a la administración.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                  <a
                    href={submittedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-whatsapp text-sm"
                  >
                    <WhatsAppGlyph variant="black" className="h-5 w-5 shrink-0" size={20} />
                    <span>Enviar registro por WhatsApp →</span>
                  </a>
                  <button
                    type="button"
                    onClick={closeWaitlistModal}
                    className="btn-ghost text-sm"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleWaitlistSubmit} className="mt-5 space-y-4" noValidate>
                <div>
                  <label htmlFor={unitInputId} className="label">
                    Módulo de referencia
                  </label>
                  <select
                    id={unitInputId}
                    name="preferredUnit"
                    value={preselectedUnit}
                    onChange={(e) => setPreselectedUnit(e.target.value)}
                    className="field"
                  >
                    {primarySpaces.map((space, idx) => {
                      const meta = getSpaceDisplayMeta(space, idx);
                      const optionLabel =
                        space.status === "available"
                          ? `${meta.fullLabel} • ${meta.area} (Disponible)`
                          : space.status === "construction"
                            ? `${meta.fullLabel} • ${meta.area} (Preventa)`
                            : `Similar a ${meta.fullLabel} • ${meta.area}`;
                      return (
                        <option key={space.id} value={meta.fullLabel}>
                          {optionLabel}
                        </option>
                      );
                    })}
                    <option value="Próxima liberación o nueva fase comercial (70 m²)">
                      Próxima liberación o nueva fase comercial (70 m²)
                    </option>
                    <option value="Cualquier módulo en planta baja (70 m²)">
                      Cualquier módulo disponible en planta baja (70 m²)
                    </option>
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={nameInputId} className="label">
                      Nombre completo o empresa *
                    </label>
                    <input
                      id={nameInputId}
                      name="fullName"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Ej. Dra. Elena Martínez"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (fieldError) setFieldError(null);
                      }}
                      aria-describedby={fieldError ? errorId : undefined}
                      className="field"
                    />
                  </div>

                  <div>
                    <label htmlFor={phoneInputId} className="label inline-flex items-center gap-1.5">
                      <WhatsAppGlyph variant="green" className="h-3.5 w-3.5 shrink-0" size={14} />
                      <span>Teléfono / WhatsApp *</span>
                    </label>
                    <input
                      id={phoneInputId}
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      required
                      autoComplete="tel"
                      placeholder="Ej. +504 9999-9999"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (fieldError) setFieldError(null);
                      }}
                      aria-describedby={fieldError ? errorId : undefined}
                      className="field"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={sectorInputId} className="label">
                      Rubro comercial
                    </label>
                    <select
                      id={sectorInputId}
                      name="sector"
                      value={sector}
                      onChange={(e) => setSector(e.target.value)}
                      className="field"
                    >
                      {BUSINESS_SECTORS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor={timeframeInputId} className="label">
                      Plazo estimado de apertura
                    </label>
                    <select
                      id={timeframeInputId}
                      name="timeframe"
                      value={timeframe}
                      onChange={(e) => setTimeframe(e.target.value)}
                      className="field"
                    >
                      <option value="Inmediato (al liberarse)">
                        Inmediato (al liberarse)
                      </option>
                      <option value="De 1 a 3 meses">
                        De 1 a 3 meses
                      </option>
                      <option value="De 3 a 6 meses">
                        De 3 a 6 meses
                      </option>
                      <option value="Preventa de ampliación">
                        Preventa de ampliación
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor={notesInputId} className="label">
                    Requerimientos especiales (opcional)
                  </label>
                  <textarea
                    id={notesInputId}
                    name="notes"
                    rows={2}
                    placeholder="Ej. Necesito espacio para consultorio o vitrina comercial amplia..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="field min-h-20"
                  />
                </div>

                {fieldError && (
                  <p
                    id={errorId}
                    role="alert"
                    aria-live="polite"
                    className="rounded-xl bg-error-container px-4 py-2.5 text-xs font-bold text-on-error-container ring-1 ring-error/25"
                  >
                    {fieldError}
                  </p>
                )}

                <div className="flex flex-col-reverse gap-2.5 border-t border-outline-variant/40 pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeWaitlistModal}
                    className="btn-ghost min-h-11 px-4 py-2.5 text-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    data-testid="waitlist-submit-btn"
                    className="btn-whatsapp min-h-11 px-5 py-2.5 text-sm"
                  >
                    <WhatsAppGlyph variant="black" className="h-4.5 w-4.5 shrink-0" size={18} />
                    <span>Registrarme en lista prioritaria →</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}

export { PlazaInteractiveSection as CatalogExplorer };
