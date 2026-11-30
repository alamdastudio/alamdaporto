"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Maximize2,
  Smartphone,
} from "lucide-react";
import { DESIGN_CONCEPT_OPTIONS, PortfolioMediaType } from "@/types/database";
import { cn } from "@/lib/utils";

interface SeamlessCarousel3DProps {
  slides: string[];
  title?: string;
  mediaType?: PortfolioMediaType;
  designConcept?: string | null;
  compact?: boolean;
  showPanoramaStrip?: boolean;
  className?: string;
  priorityFirst?: boolean;
}

function getShortConceptBadge(concept?: string | null): string {
  if (!concept) return "Feed Carousel";
  const matched = DESIGN_CONCEPT_OPTIONS.find((opt) => opt.value === concept);
  if (matched) return matched.shortLabel;
  return concept.length > 26 ? concept.slice(0, 25) + "…" : concept;
}

export function SeamlessCarousel3D({
  slides,
  title = "Portfolio ALAMDA CREACTIVE STUDIO",
  mediaType = "feed",
  designConcept,
  compact = false,
  showPanoramaStrip = true,
  className,
  priorityFirst = false,
}: SeamlessCarousel3DProps) {
  const isStory = mediaType === "instastory";
  const isSeamless =
    !designConcept || designConcept.toLowerCase().includes("seamless");
  const safeSlides = slides.length > 0 ? slides : [];
  const total = safeSlides.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [dragDeltaX, setDragDeltaX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [tilt, setTilt] = useState({
    rotateX: 0,
    rotateY: 0,
    glareX: 50,
    glareY: 50,
  });
  const [showFullPanorama, setShowFullPanorama] = useState(false);

  const frameRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const isHorizontalLockRef = useRef<boolean | null>(null);
  const activePointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (currentIndex >= total && total > 0) {
      setCurrentIndex(total - 1);
    }
  }, [currentIndex, total]);

  const goTo = useCallback(
    (idx: number) => {
      if (total <= 0) return;
      const clamped = Math.max(0, Math.min(total - 1, idx));
      setCurrentIndex(clamped);
    },
    [total]
  );

  const nextSlide = useCallback(
    () => goTo(currentIndex + 1),
    [currentIndex, goTo]
  );
  const prevSlide = useCallback(
    () => goTo(currentIndex - 1),
    [currentIndex, goTo]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }
      if (e.key === "ArrowRight") nextSlide();
      if (e.key === "ArrowLeft") prevSlide();
    };
    if (!compact) {
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }
  }, [compact, nextSlide, prevSlide]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    activePointerIdRef.current = e.pointerId;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    isHorizontalLockRef.current = null;
    setIsDragging(true);
    setDragDeltaX(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = frameRef.current?.getBoundingClientRect();

    if (rect && e.pointerType === "mouse" && !isDragging) {
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      setTilt({
        rotateX: (0.5 - py) * 9,
        rotateY: (px - 0.5) * 11,
        glareX: px * 100,
        glareY: py * 100,
      });
    }

    if (!isDragging || activePointerIdRef.current !== e.pointerId) return;

    const dx = e.clientX - startXRef.current;
    const dy = e.clientY - startYRef.current;

    if (
      isHorizontalLockRef.current === null &&
      (Math.abs(dx) > 6 || Math.abs(dy) > 6)
    ) {
      isHorizontalLockRef.current = Math.abs(dx) >= Math.abs(dy);
    }

    if (!isHorizontalLockRef.current) return;

    let adjustedDx = dx;
    if (
      (currentIndex === 0 && dx > 0) ||
      (currentIndex === total - 1 && dx < 0)
    ) {
      adjustedDx = dx * 0.28;
    }
    setDragDeltaX(adjustedDx);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || activePointerIdRef.current !== e.pointerId) return;
    const width = frameRef.current?.offsetWidth || 320;
    const threshold = Math.min(72, width * 0.16);

    if (isHorizontalLockRef.current) {
      if (dragDeltaX < -threshold && currentIndex < total - 1) {
        setCurrentIndex((prev) => prev + 1);
      } else if (dragDeltaX > threshold && currentIndex > 0) {
        setCurrentIndex((prev) => prev - 1);
      }
    }

    setIsDragging(false);
    setDragDeltaX(0);
    activePointerIdRef.current = null;
    isHorizontalLockRef.current = null;
  };

  const handlePointerLeave = () => {
    if (!isDragging) {
      setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });
    }
  };

  if (total === 0) {
    return (
      <div
        className={cn(
          "mx-auto flex w-full items-center justify-center rounded-3xl border border-dashed border-black/15 bg-[#F5F5F7] text-sm text-[#86868B] dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-400",
          isStory ? "aspect-[9/16] max-w-[300px]" : "aspect-[3/4]"
        )}
      >
        {isStory ? "Belum ada frame Instastory" : "Belum ada slide foto"}
      </div>
    );
  }

  const dragTiltY = isDragging
    ? Math.max(-10, Math.min(10, dragDeltaX * 0.045))
    : tilt.rotateY;
  const dragTiltX = isDragging ? 0 : tilt.rotateX;

  return (
    <div className={cn("w-full select-none", className)}>
      {/* 3D Interactive Stage */}
      <div
        className={cn(
          "perspective-1200 relative mx-auto w-full",
          isStory && (compact ? "max-w-[270px]" : "max-w-[340px]")
        )}
      >
        <div
          ref={frameRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onPointerLeave={handlePointerLeave}
          style={{
            transform: `rotateX(${dragTiltX.toFixed(2)}deg) rotateY(${dragTiltY.toFixed(
              2
            )}deg) translateZ(0)`,
            transition: isDragging
              ? "transform 80ms linear"
              : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
            touchAction: "pan-y",
          }}
          className={cn(
            "preserve-3d relative w-full overflow-hidden rounded-[28px] bg-[#111113] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.28)] ring-1 ring-black/[0.08] dark:ring-white/10",
            isStory ? "aspect-[9/16]" : "aspect-[3/4]",
            isDragging ? "cursor-grabbing" : "cursor-grab"
          )}
        >
          {/* Continuous Slide Track */}
          <div
            className="flex h-full w-full will-change-transform"
            style={{
              transform: `translate3d(calc(-${currentIndex * 100}% + ${dragDeltaX}px), 0, 0)`,
              transition: isDragging
                ? "none"
                : "transform 480ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {safeSlides.map((src, idx) => (
              <div
                key={`${src}-${idx}`}
                className="relative h-full w-full shrink-0 overflow-hidden bg-[#0B1222]"
              >
                {isStory && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={src}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
                  />
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`${title} - ${isStory ? "Story" : "Slide"} ${idx + 1} dari ${total}`}
                  draggable={false}
                  loading={priorityFirst && idx <= 1 ? "eager" : "lazy"}
                  decoding="async"
                  className={cn(
                    "pointer-events-none relative h-full w-full",
                    isStory ? "object-contain" : "object-cover"
                  )}
                />
              </div>
            ))}
          </div>

          {/* Specular Sheen */}
          <div
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 hover:opacity-100"
            style={{
              background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.16), transparent 58%)`,
            }}
          />

          {/* Top Bar: Story Progress Bars OR Concept Pill */}
          {isStory ? (
            <div className="pointer-events-none absolute inset-x-3 top-3 z-10 space-y-2.5">
              <div className="flex items-center gap-1">
                {safeSlides.map((_, idx) => (
                  <div
                    key={`bar-${idx}`}
                    className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30"
                  >
                    <div
                      className="h-full rounded-full bg-white transition-all duration-300"
                      style={{
                        width: idx <= currentIndex ? "100%" : "0%",
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                  <Smartphone className="h-3 w-3 text-pink-300" />
                  <span>Instastory</span>
                </div>
                <div
                  className="rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md"
                  aria-live="polite"
                >
                  {currentIndex + 1}/{total}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="pointer-events-none absolute left-3.5 top-3.5 flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[11px] font-medium text-white/95 backdrop-blur-md">
                <Sparkles className="h-3 w-3 text-amber-300" />
                <span>{getShortConceptBadge(designConcept)}</span>
              </div>

              <div
                className="pointer-events-none absolute right-3.5 top-3.5 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold tracking-wide text-white backdrop-blur-md"
                aria-live="polite"
              >
                {currentIndex + 1}/{total}
              </div>
            </>
          )}

          {/* Left Arrow */}
          {currentIndex > 0 && (
            <button
              type="button"
              onClick={prevSlide}
              aria-label={isStory ? "Story sebelumnya" : "Slide sebelumnya"}
              className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#1D1D1F] shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-white active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}

          {/* Right Arrow */}
          {currentIndex < total - 1 && (
            <button
              type="button"
              onClick={nextSlide}
              aria-label={isStory ? "Story berikutnya" : "Slide berikutnya"}
              className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#1D1D1F] shadow-lg backdrop-blur-md transition-all hover:scale-105 hover:bg-white active:scale-95"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}

          {/* Swipe Hint */}
          {currentIndex === 0 && total > 1 && (
            <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/45 px-3.5 py-1.5 text-[11px] font-medium text-white backdrop-blur-md">
              {isStory
                ? "Geser / klik panah lihat story berikutnya →"
                : "Geser ke kiri untuk lihat slide berikutnya →"}
            </div>
          )}
        </div>
      </div>

      {/* Pagination Dots + Strip Preview */}
      <div className="mt-4 flex flex-col items-center gap-3">
        <div className="flex items-center justify-center gap-1.5">
          {safeSlides.map((_, idx) => {
            const active = idx === currentIndex;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`Ke ${isStory ? "story" : "slide"} ${idx + 1}`}
                className={cn(
                  "h-2 rounded-full transition-all duration-300",
                  active
                    ? "w-6"
                    : "w-2 bg-black/15 hover:bg-black/30 dark:bg-white/20 dark:hover:bg-white/40"
                )}
                style={
                  active
                    ? { backgroundColor: "var(--accent-color)" }
                    : undefined
                }
              />
            );
          })}
        </div>

        {showPanoramaStrip && total > 1 && (
          <div className="w-full">
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[11px] font-medium text-[#86868B] dark:text-zinc-400">
                {isStory
                  ? `Rangkaian Instastory (${total} Frame)`
                  : isSeamless
                  ? `Preview Rangkaian Nyambung (${total} Slide)`
                  : `Semua Slide (${total} Slide)`}
              </span>
              <button
                type="button"
                onClick={() => setShowFullPanorama((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold transition-opacity hover:opacity-80"
                style={{ color: "var(--accent-color)" }}
              >
                <Maximize2 className="h-3 w-3" />
                {showFullPanorama ? "Tutup Strip" : "Perbesar"}
              </button>
            </div>

            <div className="no-scrollbar flex w-full overflow-x-auto rounded-2xl bg-[#F5F5F7] p-1.5 ring-1 ring-black/[0.06] dark:bg-white/[0.05] dark:ring-white/10">
              <div
                className={cn(
                  "mx-auto flex shrink-0 overflow-hidden rounded-xl",
                  isStory || !isSeamless ? "gap-1.5" : "gap-0"
                )}
              >
                {safeSlides.map((src, idx) => {
                  const active = idx === currentIndex;
                  return (
                    <button
                      key={`thumb-${idx}`}
                      type="button"
                      onClick={() => goTo(idx)}
                      className={cn(
                        "relative shrink-0 overflow-hidden transition-all duration-200 focus:outline-none",
                        isStory
                          ? showFullPanorama
                            ? "h-28 w-[63px] rounded-lg sm:h-32 sm:w-[72px]"
                            : "h-16 w-[36px] rounded-md sm:h-20 sm:w-[45px]"
                          : showFullPanorama
                          ? "h-24 w-[72px] sm:h-28 sm:w-[84px]"
                          : "h-14 w-[42px] sm:h-16 sm:w-12",
                        !isSeamless && !isStory && "rounded-md"
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt={`Thumbnail ${idx + 1}`}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                      {active && (
                        <span
                          className="pointer-events-none absolute inset-0 ring-2 ring-inset"
                          style={{
                            boxShadow: "inset 0 0 0 2px var(--accent-color)",
                          }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
