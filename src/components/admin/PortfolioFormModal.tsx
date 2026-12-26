"use client";

import React, { useRef, useState } from "react";
import {
  X,
  UploadCloud,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Sparkles,
  CheckCircle2,
  ImagePlus,
  Instagram,
  BadgeCheck,
  Scissors,
  Images,
  Layers,
  Smartphone,
  GripVertical,
  ListOrdered,
  Check,
  RotateCcw,
} from "lucide-react";
import {
  CUSTOM_CONCEPT_VALUE,
  DESIGN_CONCEPT_OPTIONS,
  getCategoryEmoji,
  Portfolio,
  PORTFOLIO_CATEGORY_GROUPS,
  PortfolioCategory,
  PortfolioMediaType,
  PortfolioStatus,
} from "@/types/database";
import { SeamlessCarousel3D } from "@/components/carousel/SeamlessCarousel3D";
import {
  compressCarouselImage,
  detectImageDimensions,
  slicePanoramaToSlides,
  sortFilesNaturally,
} from "@/lib/image-compress";
import { cn, slugify } from "@/lib/utils";

interface SlideDraft {
  id: string;
  previewUrl: string;
  file?: File;
  sourceFile?: File;
  remoteUrl?: string;
  savedPercent?: number;
}

interface PortfolioFormModalProps {
  existingPortfolio?: Portfolio | null;
  storageMode?: "supabase" | "redis" | "local" | "vercel_ephemeral";
  onClose: () => void;
  onSaved: (portfolio: Portfolio, isEdit: boolean) => void;
}

type UploadMode = "multi" | "auto-slice";

/** Contoh placeholder dinamis sesuai Kategori Momen & Format */
function getDynamicTitlePlaceholder(
  category: PortfolioCategory,
  mediaType: PortfolioMediaType,
  concept: string
): string {
  const isStory = mediaType === "instastory";
  const shortConcept = concept.includes("Editorial")
    ? "Editorial"
    : concept.includes("Moody")
    ? "Cinematic"
    : concept.includes("Magazine")
    ? "Magazine"
    : "Aesthetic";

  switch (category) {
    case "Pendakian Gunung":
      return isStory
        ? "Contoh: Summit Recap Mt. Sumbing · Instastory Series"
        : `Contoh: MT. Mongkrang · ${shortConcept} Mountain Series`;
    case "Wedding":
    case "Lamaran":
      return isStory
        ? "Contoh: Behind The Vows · Instastory Nadia & Dimas"
        : `Contoh: Eternal Vows · ${category} ${shortConcept} Series`;
    case "Wisuda":
      return isStory
        ? "Contoh: Graduation Day Recap · Instastory Class of 2026"
        : `Contoh: Graduation of Ellyta · ${shortConcept} Wisuda Series`;
    case "Canyoneering":
    case "Air Terjun":
    case "Pantai & Sunset":
    case "Camping":
    case "Touring Motor":
      return isStory
        ? `Contoh: ${category} Escape · Instastory Recap`
        : `Contoh: Petualangan ${category} · ${shortConcept} Feed`;
    case "Konser & Event":
    case "Ngopi & Kafe":
    case "City Trip":
      return isStory
        ? `Contoh: Highlight ${category} · Instastory Series`
        : `Contoh: Recap ${category} · ${shortConcept} Layout`;
    default:
      return isStory
        ? `Contoh: ${category} Showcase · Instastory Series`
        : `Contoh: ${category} Creative Showcase · ${shortConcept}`;
  }
}

function getDynamicCaptionPlaceholder(
  category: PortfolioCategory,
  concept: string
): string {
  const conceptHint =
    concept === CUSTOM_CONCEPT_VALUE
      ? "konsep desain custom"
      : concept.split("(")[0].trim();

  switch (category) {
    case "Pendakian Gunung":
      return `Ceritakan momen pendakian, jalur atau suasana puncak, dan sentuhan ${conceptHint} yang dipakai...`;
    case "Wedding":
    case "Lamaran":
      return `Ceritakan nuansa romantis ${category.toLowerCase()}, palet warna, dan sentuhan ${conceptHint}...`;
    case "Wisuda":
      return `Ceritakan momen kelulusan, kampus, dan gaya ${conceptHint} yang digunakan...`;
    case "Canyoneering":
    case "Air Terjun":
    case "Pantai & Sunset":
    case "Camping":
    case "Touring Motor":
      return `Ceritakan keseruan momen ${category.toLowerCase()}, suasana alam, dan sentuhan ${conceptHint}...`;
    case "Konser & Event":
      return `Ceritakan highlight acara, nama kegiatan, dan penataan visual ${conceptHint}...`;
    default:
      return `Ceritakan konsep visual, tone warna, dan detail menarik dari desain ${category} ini...`;
  }
}

export function PortfolioFormModal({
  existingPortfolio,
  storageMode,
  onClose,
  onSaved,
}: PortfolioFormModalProps) {
  const isEdit = Boolean(existingPortfolio);
  const multiInputRef = useRef<HTMLInputElement>(null);
  const panoramaInputRef = useRef<HTMLInputElement>(null);

  const [uploadMode, setUploadMode] = useState<UploadMode>("multi");
  const [autoSliceCount, setAutoSliceCount] = useState<number>(5);
  const [mediaType, setMediaType] = useState<PortfolioMediaType>(
    existingPortfolio?.media_type === "instastory" ? "instastory" : "feed"
  );
  const isStory = mediaType === "instastory";

  // Resolve initial concept (preset vs custom)
  const initialRawConcept = existingPortfolio?.design_concept || "";
  const matchedPreset = DESIGN_CONCEPT_OPTIONS.find(
    (opt) => opt.value === initialRawConcept && opt.value !== CUSTOM_CONCEPT_VALUE
  );

  const [designConcept, setDesignConcept] = useState<string>(
    matchedPreset
      ? matchedPreset.value
      : initialRawConcept
      ? CUSTOM_CONCEPT_VALUE
      : DESIGN_CONCEPT_OPTIONS[0].value
  );
  const [customConcept, setCustomConcept] = useState<string>(
    matchedPreset ? "" : initialRawConcept
  );

  const [title, setTitle] = useState(existingPortfolio?.title || "");
  const [category, setCategory] = useState<PortfolioCategory>(
    existingPortfolio?.category || "Pendakian Gunung"
  );
  const [caption, setCaption] = useState(existingPortfolio?.caption || "");
  const [instagramUrl, setInstagramUrl] = useState(
    existingPortfolio?.instagram_url || ""
  );
  const [isFeaturedHero, setIsFeaturedHero] = useState(
    Boolean(existingPortfolio?.is_featured_hero)
  );
  const [isFeaturedAutoplay, setIsFeaturedAutoplay] = useState(
    Boolean(existingPortfolio?.is_featured_autoplay)
  );
  const [slides, setSlides] = useState<SlideDraft[]>(() =>
    (existingPortfolio?.slides || []).map((url, idx) => ({
      id: `existing-${idx}-${Date.now()}`,
      previewUrl: url,
      remoteUrl: url,
    }))
  );

  const [isDragOver, setIsDragOver] = useState(false);
  const [draggedSlideId, setDraggedSlideId] = useState<string | null>(null);
  const [isNumberOrderMode, setIsNumberOrderMode] = useState(false);
  const [pickedOrderIds, setPickedOrderIds] = useState<string[]>([]);
  const [processingText, setProcessingText] = useState("");
  const [savingStatus, setSavingStatus] = useState<PortfolioStatus | null>(
    null
  );
  const [uploadProgress, setUploadProgress] = useState("");
  const [error, setError] = useState("");

  const resolvedConcept =
    designConcept === CUSTOM_CONCEPT_VALUE
      ? customConcept.trim() || "Custom Concept"
      : designConcept;

  const handleSwitchMediaType = async (nextType: PortfolioMediaType) => {
    if (nextType === mediaType) return;
    setMediaType(nextType);
    if (nextType === "instastory") {
      setUploadMode("multi");
    }

    const hasSourceFiles = slides.some((s) => Boolean(s.sourceFile));
    if (!hasSourceFiles) return;

    const targetW = 1080;
    const targetH = nextType === "instastory" ? 1920 : 1440;
    setProcessingText(
      `Menyesuaikan ulang ke format ${
        nextType === "instastory" ? "Instastory (9:16)" : "Feed (3:4)"
      }...`
    );
    try {
      const updated: SlideDraft[] = [];
      for (const slide of slides) {
        if (!slide.sourceFile) {
          updated.push(slide);
          continue;
        }
        const result = await compressCarouselImage(
          slide.sourceFile,
          targetW,
          targetH,
          0.85
        );
        if (slide.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(slide.previewUrl);
        }
        updated.push({
          ...slide,
          previewUrl: result.previewUrl,
          file: result.file,
        });
      }
      setSlides(updated);
    } catch {
      // Keep existing slides if re-encode fails
    } finally {
      setProcessingText("");
    }
  };

  const processMultiFiles = async (fileList: FileList | File[]) => {
    const rawFiles = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/")
    );
    if (rawFiles.length === 0) return;

    const sortedFiles = sortFilesNaturally(rawFiles);

    // Auto-detect Instastory (9:16) saat admin upload foto tinggi sebelum klik tombol Instastory
    let effectiveIsStory = isStory;
    if (!isStory && slides.length === 0 && !isEdit) {
      try {
        const dims = await detectImageDimensions(sortedFiles[0]);
        if (dims.width > 0 && dims.height / dims.width >= 1.55) {
          effectiveIsStory = true;
          setMediaType("instastory");
          setUploadMode("multi");
        }
      } catch {
        // Ignore dimension probe failure
      }
    }

    const targetW = 1080;
    const targetH = effectiveIsStory ? 1920 : 1440;
    setProcessingText(`Mengoptimalkan ${sortedFiles.length} foto...`);
    setError("");

    try {
      const processed: SlideDraft[] = [];
      for (let i = 0; i < sortedFiles.length; i++) {
        const file = sortedFiles[i];
        setProcessingText(
          `Mengoptimalkan foto ${i + 1} dari ${sortedFiles.length}...`
        );
        const result = await compressCarouselImage(file, targetW, targetH, 0.85);
        const savedPercent =
          result.originalSizeKb > 0
            ? Math.max(
                0,
                Math.round(
                  ((result.originalSizeKb - result.compressedSizeKb) /
                    result.originalSizeKb) *
                    100
                )
              )
            : 0;
        processed.push({
          id: `slide-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          previewUrl: result.previewUrl,
          file: result.file,
          sourceFile: file,
          savedPercent,
        });
      }
      setSlides((prev) => [...prev, ...processed]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memproses beberapa gambar. Gunakan file JPG/PNG/WebP."
      );
    } finally {
      setProcessingText("");
    }
  };

  const processPanoramaFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Pilih file gambar (JPG/PNG/WebP).");
      return;
    }

    setProcessingText(
      `Memotong panorama otomatis menjadi ${autoSliceCount} slide seamless...`
    );
    setError("");

    try {
      const sliced = await slicePanoramaToSlides(
        file,
        autoSliceCount,
        1080,
        isStory ? 1920 : 1440
      );
      const nextDrafts: SlideDraft[] = sliced.map((result, idx) => ({
        id: `pano-${Date.now()}-${idx}`,
        previewUrl: result.previewUrl,
        file: result.file,
      }));
      setSlides(nextDrafts);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memotong gambar panorama."
      );
    } finally {
      setProcessingText("");
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (!files?.length) return;
    if (uploadMode === "auto-slice") {
      processPanoramaFile(files[0]);
    } else {
      processMultiFiles(files);
    }
  };

  const moveSlide = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= slides.length) return;
    setSlides((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const moveSlideToIndex = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= slides.length ||
      toIndex >= slides.length
    ) {
      return;
    }
    setSlides((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const reorderSlideById = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setSlides((prev) => {
      const fromIdx = prev.findIndex((s) => s.id === sourceId);
      const toIdx = prev.findIndex((s) => s.id === targetId);
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const togglePickSlideOrder = (id: string) => {
    setPickedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const applyPickedOrder = () => {
    if (pickedOrderIds.length === 0) {
      setIsNumberOrderMode(false);
      return;
    }
    setSlides((prev) => {
      const byId = new Map(prev.map((s) => [s.id, s]));
      const ordered = pickedOrderIds
        .map((id) => byId.get(id))
        .filter((s): s is SlideDraft => Boolean(s));
      const pickedSet = new Set(pickedOrderIds);
      const remaining = prev.filter((s) => !pickedSet.has(s.id));
      return [...ordered, ...remaining];
    });
    setPickedOrderIds([]);
    setIsNumberOrderMode(false);
  };

  const removeSlide = (id: string) => {
    setSlides((prev) => prev.filter((s) => s.id !== id));
    setPickedOrderIds((prev) => prev.filter((item) => item !== id));
  };

  const handleSave = async (status: PortfolioStatus) => {
    setError("");
    if (!title.trim()) {
      setError("Judul portofolio wajib diisi dulu ya.");
      return;
    }
    if (slides.length < 1) {
      setError("Yuk upload foto slide terlebih dahulu sebelum posting.");
      return;
    }

    setSavingStatus(status);
    setUploadProgress("Menyiapkan upload...");

    try {
      const folderSlug = existingPortfolio?.slug || slugify(title);
      const finalSlideUrls: string[] = [];

      for (let i = 0; i < slides.length; i++) {
        const item = slides[i];
        if (item.remoteUrl && !item.file) {
          finalSlideUrls.push(item.remoteUrl);
          continue;
        }
        if (item.file) {
          setUploadProgress(
            `Mengupload slide ${i + 1} dari ${slides.length}...`
          );
          const formData = new FormData();
          formData.append("file", item.file);
          formData.append("folder", folderSlug);
          formData.append("index", String(i + 1));

          const uploadRes = await fetch("/api/upload", {
            method: "POST",
            body: formData,
          });
          const uploadJson = (await uploadRes.json()) as {
            url?: string;
            error?: string;
          };

          if (!uploadRes.ok || !uploadJson.url) {
            throw new Error(
              uploadJson.error || `Gagal upload slide ke-${i + 1}.`
            );
          }
          finalSlideUrls.push(uploadJson.url);
        }
      }

      setUploadProgress(
        status === "published"
          ? "Mempublish ke halaman Home..."
          : "Menyimpan draft..."
      );

      const endpoint =
        isEdit && existingPortfolio
          ? `/api/portfolios/${existingPortfolio.id}`
          : "/api/portfolios";
      const method = isEdit ? "PATCH" : "POST";

      const saveRes = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          slug: folderSlug,
          category,
          media_type: mediaType,
          design_concept: resolvedConcept,
          caption: caption.trim(),
          slides: finalSlideUrls,
          instagram_url: instagramUrl.trim() || null,
          status,
          is_featured_hero: isFeaturedHero,
          is_featured_autoplay: isFeaturedAutoplay,
          posted_at:
            existingPortfolio?.posted_at ||
            new Date().toISOString().split("T")[0],
        }),
      });

      const savedData = (await saveRes.json()) as Portfolio & {
        error?: string;
      };
      if (!saveRes.ok) {
        throw new Error(savedData.error || "Gagal menyimpan portofolio.");
      }

      onSaved(savedData, isEdit);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat posting."
      );
      setSavingStatus(null);
      setUploadProgress("");
    }
  };

  const previewSlides = slides.map((s) => s.previewUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-md sm:p-6">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-[32px] bg-white shadow-2xl dark:border dark:border-white/10 dark:bg-[#222224]">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4 dark:border-white/[0.08] sm:px-7">
          <div>
            <h2 className="text-lg font-extrabold text-[#1D1D1F] dark:text-white sm:text-xl">
              {isEdit ? "Edit Portofolio" : "Posting Portofolio Baru"}
            </h2>
            <p className="text-xs text-[#86868B] dark:text-zinc-400">
              Pilih format, kategori, konsep desain, lalu publish langsung ke galeri.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {storageMode === "vercel_ephemeral" && (
          <div className="border-b border-amber-500/25 bg-amber-500/10 px-5 py-3 text-xs leading-relaxed text-amber-800 dark:text-amber-200 sm:px-7">
            <strong>Penyimpanan Cloud Belum Terhubung:</strong> Web di Vercel ini
            masih memakai penyimpanan sementara (<code>/tmp</code>) sehingga
            portofolio yang diupload langsung di web akan hilang setelah refresh
            atau restart server. Hubungkan <strong>Upstash Redis</strong> (di
            Vercel Dashboard &gt; Storage) atau <strong>Supabase</strong>, lalu
            Redeploy agar penyimpanan permanen.
          </div>
        )}

        {/* Scrollable 2-Column Body */}
        <div className="grid flex-1 gap-7 overflow-y-auto p-5 sm:p-7 lg:grid-cols-12">
          {/* Left Column: Upload & Post Form */}
          <div className="space-y-5 lg:col-span-7">
            {/* Format Selector: Feed Carousel vs Instastory */}
            <div>
              <label className="mb-2 block text-sm font-bold text-[#1D1D1F] dark:text-zinc-100">
                Format Portofolio
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleSwitchMediaType("feed")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-2xl border py-3 text-xs font-bold transition-all sm:text-sm",
                    !isStory
                      ? "border-transparent bg-[#1D1D1F] text-white shadow-sm dark:bg-white dark:text-[#1D1D1F]"
                      : "border-black/10 bg-[#FBFBFD] text-[#1D1D1F] hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#1C1C20] dark:text-zinc-200 dark:hover:bg-white/10"
                  )}
                >
                  <Layers className="h-4 w-4" />
                  Feed Carousel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSwitchMediaType("instastory")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-2xl border py-3 text-xs font-bold transition-all sm:text-sm",
                    isStory
                      ? "border-transparent bg-gradient-to-r from-pink-500 to-orange-500 text-white shadow-sm"
                      : "border-black/10 bg-[#FBFBFD] text-[#1D1D1F] hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#1C1C20] dark:text-zinc-200 dark:hover:bg-white/10"
                  )}
                >
                  <Smartphone className="h-4 w-4" />
                  Instastory
                </button>
              </div>
            </div>

            {/* Kategori Momen & Konsep Desain (di atas Judul supaya placeholder Judul langsung menyesuaikan!) */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pf-category"
                  className="mb-1.5 block text-sm font-bold text-[#1D1D1F] dark:text-zinc-100"
                >
                  Tema Desain
                </label>
                <select
                  id="pf-category"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as PortfolioCategory)
                  }
                  className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm font-medium text-[#1D1D1F] outline-none focus:border-black/30 focus:bg-white dark:border-white/10 dark:bg-[#1C1C20] dark:text-white"
                >
                  {PORTFOLIO_CATEGORY_GROUPS.map((grp) => (
                    <optgroup key={grp.group} label={grp.group}>
                      {grp.items.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="pf-concept"
                  className="mb-1.5 block text-sm font-bold text-[#1D1D1F] dark:text-zinc-100"
                >
                  Tema &amp; Konsep Desain
                </label>
                <select
                  id="pf-concept"
                  value={designConcept}
                  onChange={(e) => setDesignConcept(e.target.value)}
                  className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm font-medium text-[#1D1D1F] outline-none focus:border-black/30 focus:bg-white dark:border-white/10 dark:bg-[#1C1C20] dark:text-white"
                >
                  {DESIGN_CONCEPT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.number === "✍️"
                        ? `${opt.number} ${opt.value}`
                        : `${opt.number}. ${opt.value}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {designConcept === CUSTOM_CONCEPT_VALUE && (
              <input
                type="text"
                value={customConcept}
                onChange={(e) => setCustomConcept(e.target.value)}
                placeholder="Tulis nama konsep custom (mis. Clean Minimalist Pastel)..."
                className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:border-black/30 focus:bg-white dark:border-white/10 dark:bg-[#1C1C20] dark:text-white dark:placeholder:text-zinc-500"
              />
            )}

            {/* Upload Mode Switcher */}
            <div>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-full bg-[#F5F5F7] p-1 dark:bg-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setUploadMode("multi")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all",
                      uploadMode === "multi"
                        ? "bg-white text-[#1D1D1F] shadow-sm dark:bg-white/20 dark:text-white"
                        : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
                    )}
                  >
                    <Images className="h-3.5 w-3.5" />
                    {isStory ? "Upload Frame Story" : "Upload Banyak Slide"}
                  </button>
                  {!isStory && (
                    <button
                      type="button"
                      onClick={() => setUploadMode("auto-slice")}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all",
                        uploadMode === "auto-slice"
                          ? "bg-white text-[#1D1D1F] shadow-sm dark:bg-white/20 dark:text-white"
                          : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
                      )}
                    >
                      <Scissors className="h-3.5 w-3.5" />
                      Auto-Potong 1 Panorama
                    </button>
                  )}
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F7] px-3 py-1 text-xs font-bold text-[#1D1D1F] dark:bg-white/[0.08] dark:text-zinc-200">
                  {slides.length} {isStory ? "Story" : "Slide"}
                  {slides.length >= 1 && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  )}
                </span>
              </div>

              {uploadMode === "auto-slice" && !isStory && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F5F5F7] px-4 py-3 dark:bg-white/[0.06]">
                  <span className="text-xs font-bold text-[#1D1D1F] dark:text-zinc-100">
                    Potong otomatis jadi berapa slide?
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[3, 5, 6, 10].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setAutoSliceCount(n)}
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-bold transition-all",
                          autoSliceCount === n
                            ? "bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F]"
                            : "bg-white text-[#1D1D1F] hover:bg-black/5 dark:bg-white/10 dark:text-zinc-200"
                        )}
                      >
                        {n}
                      </button>
                    ))}
                    <input
                      type="number"
                      min={2}
                      max={20}
                      value={autoSliceCount}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (!Number.isNaN(v)) {
                          setAutoSliceCount(Math.max(2, Math.min(20, v)));
                        }
                      }}
                      aria-label="Jumlah potongan custom"
                      className="w-12 rounded-full border border-black/10 bg-white py-1 text-center text-xs font-bold text-[#1D1D1F] dark:border-white/15 dark:bg-[#222224] dark:text-white"
                    />
                  </div>
                </div>
              )}

              {/* Drag & Drop Upload Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDrop}
                onClick={() =>
                  uploadMode === "auto-slice"
                    ? panoramaInputRef.current?.click()
                    : multiInputRef.current?.click()
                }
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed p-6 text-center transition-all",
                  isDragOver
                    ? "border-sky-500 bg-sky-50/70 dark:bg-sky-500/10"
                    : "border-black/15 bg-[#FBFBFD] hover:border-black/30 hover:bg-[#F5F5F7] dark:border-white/15 dark:bg-[#1C1C20] dark:hover:border-white/30 dark:hover:bg-white/[0.06]"
                )}
              >
                <input
                  ref={multiInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      processMultiFiles(e.target.files);
                      e.target.value = "";
                    }
                  }}
                />
                <input
                  ref={panoramaInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      processPanoramaFile(e.target.files[0]);
                      e.target.value = "";
                    }
                  }}
                />

                {processingText ? (
                  <div className="flex flex-col items-center gap-2 py-2">
                    <Loader2 className="h-8 w-8 animate-spin text-[#1D1D1F] dark:text-white" />
                    <p className="text-sm font-semibold text-[#1D1D1F] dark:text-white">
                      {processingText}
                    </p>
                  </div>
                ) : (
                  <>
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm"
                      style={{ backgroundColor: "var(--accent-color)" }}
                    >
                      {uploadMode === "auto-slice" ? (
                        <Scissors className="h-6 w-6" />
                      ) : (
                        <UploadCloud className="h-6 w-6" />
                      )}
                    </div>
                    <p className="mt-3 text-sm font-bold text-[#1D1D1F] dark:text-white">
                      {uploadMode === "auto-slice"
                        ? `Pilih 1 foto panorama panjang → otomatis dipotong ${autoSliceCount} slide`
                        : "Drag & drop foto ke sini, atau klik pilih dari galeri"}
                    </p>
                    <p className="mt-1 text-xs text-[#86868B] dark:text-zinc-400">
                      {uploadMode === "auto-slice"
                        ? "Langsung dipotong presisi tanpa celah & dioptimalkan otomatis"
                        : isStory
                        ? "Pilih 1 atau beberapa frame Instastory (urutan bisa diatur bebas sebelum Publish)"
                        : "Pilih banyak foto bebas urutannya, lalu atur posisi lewat drag & drop atau tap 1-2-3 ala IG"}
                    </p>
                  </>
                )}
              </div>

              {/* Uploaded Slides Strip with Instagram-Style Drag & Tap-to-Order Controls */}
              {slides.length > 0 && (
                <div className="mt-3.5 space-y-2.5">
                  {slides.length > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/[0.06] bg-[#F5F5F7] px-3.5 py-2.5 dark:border-sky-200/10 dark:bg-[#242426]">
                      {isNumberOrderMode ? (
                        <>
                          <p className="text-xs font-semibold text-[#1D1D1F] dark:text-white">
                            Tap foto sesuai urutan{" "}
                            <span className="font-bold text-[#0095F6]">
                              1, 2, 3...
                            </span>{" "}
                            ({pickedOrderIds.length}/{slides.length} dipilih)
                          </p>
                          <div className="flex items-center gap-1.5">
                            {pickedOrderIds.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setPickedOrderIds([])}
                                className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-2.5 py-1 text-[11px] font-bold text-[#6E6E73] hover:text-[#1D1D1F] dark:border-white/10 dark:bg-white/10 dark:text-slate-300"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Reset
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setIsNumberOrderMode(false);
                                setPickedOrderIds([]);
                              }}
                              className="rounded-full border border-black/10 bg-white px-2.5 py-1 text-[11px] font-bold text-[#6E6E73] hover:text-[#1D1D1F] dark:border-white/10 dark:bg-white/10 dark:text-slate-300"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={pickedOrderIds.length === 0}
                              onClick={applyPickedOrder}
                              className="inline-flex items-center gap-1 rounded-full bg-[#0095F6] px-3 py-1 text-[11px] font-bold text-white shadow-sm transition-all hover:brightness-110 disabled:opacity-40"
                            >
                              <Check className="h-3 w-3" />
                              Terapkan Urutan
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6E6E73] dark:text-slate-300">
                            <GripVertical className="h-3.5 w-3.5 shrink-0 text-[#86868B]" />
                            <span>
                              Tarik (drag) foto untuk geser posisi, atau pilih
                              nomor urut
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setIsNumberOrderMode(true);
                              setPickedOrderIds([]);
                            }}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#1D1D1F] shadow-sm ring-1 ring-black/[0.08] transition-all hover:bg-[#1D1D1F] hover:text-white dark:bg-white/10 dark:text-zinc-100 dark:ring-white/15 dark:hover:bg-white dark:hover:text-[#1C1C1C]"
                          >
                            <ListOrdered className="h-3.5 w-3.5" />
                            Atur Urutan ala IG (1-2-3)
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                    {slides.map((slide, idx) => {
                      const pickedIndex = pickedOrderIds.indexOf(slide.id);
                      const isPicked = pickedIndex !== -1;
                      const isBeingDragged = draggedSlideId === slide.id;

                      return (
                        <div
                          key={slide.id}
                          draggable={!isNumberOrderMode}
                          onDragStart={(e) => {
                            if (isNumberOrderMode) return;
                            setDraggedSlideId(slide.id);
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("text/plain", slide.id);
                          }}
                          onDragOver={(e) => {
                            if (isNumberOrderMode || !draggedSlideId) return;
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                            if (draggedSlideId !== slide.id) {
                              reorderSlideById(draggedSlideId, slide.id);
                            }
                          }}
                          onDrop={(e) => {
                            if (isNumberOrderMode || !draggedSlideId) return;
                            e.preventDefault();
                            setDraggedSlideId(null);
                          }}
                          onDragEnd={() => setDraggedSlideId(null)}
                          onClick={() => {
                            if (isNumberOrderMode) {
                              togglePickSlideOrder(slide.id);
                            }
                          }}
                          className={cn(
                            "group relative overflow-hidden rounded-2xl border bg-[#161616] transition-all duration-200",
                            isNumberOrderMode
                              ? isPicked
                                ? "cursor-pointer border-[#0095F6] ring-2 ring-[#0095F6]"
                                : "cursor-pointer border-black/15 opacity-85 hover:opacity-100 dark:border-white/15"
                              : isBeingDragged
                              ? "scale-[0.96] cursor-grabbing border-[#0095F6] opacity-70 ring-2 ring-[#0095F6]"
                              : "cursor-grab border-black/10 hover:border-black/25 dark:border-white/10 dark:hover:border-sky-300/40"
                          )}
                        >
                          <div
                            className={cn(
                              "relative w-full overflow-hidden",
                              isStory ? "aspect-[9/16]" : "aspect-[3/4]"
                            )}
                          >
                            {isStory && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={slide.previewUrl}
                                alt=""
                                aria-hidden="true"
                                draggable={false}
                                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-lg"
                              />
                            )}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={slide.previewUrl}
                              alt={`Slide ${idx + 1}`}
                              draggable={false}
                              className={cn(
                                "pointer-events-none relative h-full w-full",
                                isStory ? "object-contain" : "object-cover"
                              )}
                            />
                          </div>

                          {/* Top-Left: Instagram Tap-to-Order Number Badge OR Interactive Position Selector */}
                          {isNumberOrderMode ? (
                            <span
                              className={cn(
                                "absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-xs font-black shadow-md transition-transform",
                                isPicked
                                  ? "scale-105 bg-[#0095F6] text-white ring-2 ring-white"
                                  : "border-2 border-white bg-black/40 text-transparent backdrop-blur-sm"
                              )}
                            >
                              {isPicked ? pickedIndex + 1 : ""}
                            </span>
                          ) : (
                            <div
                              className="absolute left-1.5 top-1.5"
                              onClick={(e) => e.stopPropagation()}
                              onMouseDown={(e) => e.stopPropagation()}
                            >
                              <select
                                aria-label={`Ubah posisi slide ${idx + 1}`}
                                title="Klik untuk langsung pindah ke nomor urut tertentu"
                                value={idx}
                                onChange={(e) =>
                                  moveSlideToIndex(
                                    idx,
                                    parseInt(e.target.value, 10)
                                  )
                                }
                                className="cursor-pointer rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white outline-none backdrop-blur-md hover:bg-black/90"
                              >
                                {slides.map((_, targetIdx) => (
                                  <option
                                    key={targetIdx}
                                    value={targetIdx}
                                    className="bg-[#141E36] text-white"
                                  >
                                    {targetIdx === 0
                                      ? "Cover · 1"
                                      : `Slide ${targetIdx + 1}`}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          {!isNumberOrderMode &&
                            typeof slide.savedPercent === "number" &&
                            slide.savedPercent > 0 && (
                              <span className="pointer-events-none absolute right-1.5 top-1.5 rounded-full bg-emerald-500/90 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                -{slide.savedPercent}%
                              </span>
                            )}

                          {!isNumberOrderMode && (
                            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent p-1.5">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveSlide(idx, -1);
                                  }}
                                  title="Geser ke kiri"
                                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#1D1D1F] disabled:opacity-35"
                                >
                                  <ArrowLeft className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === slides.length - 1}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveSlide(idx, 1);
                                  }}
                                  title="Geser ke kanan"
                                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#1D1D1F] disabled:opacity-35"
                                >
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeSlide(slide.id);
                                }}
                                title="Hapus slide"
                                className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 text-white hover:bg-rose-600"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {uploadMode === "multi" && !isNumberOrderMode && (
                      <button
                        type="button"
                        onClick={() => multiInputRef.current?.click()}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-black/15 bg-[#FBFBFD] text-xs font-semibold text-[#6E6E73] hover:bg-[#F5F5F7] dark:border-white/15 dark:bg-[#1C1C20] dark:text-zinc-400 dark:hover:bg-white/10",
                          isStory ? "aspect-[9/16]" : "aspect-[3/4]"
                        )}
                      >
                        <ImagePlus className="h-5 w-5" />
                        <span>Tambah</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Title (Dynamic Placeholder menyesuaikan Kategori & Tema!) */}
            <div>
              <label
                htmlFor="pf-title"
                className="mb-1.5 block text-sm font-bold text-[#1D1D1F] dark:text-zinc-100"
              >
                Judul Portofolio <span className="text-rose-500">*</span>
              </label>
              <input
                id="pf-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={getDynamicTitlePlaceholder(
                  category,
                  mediaType,
                  designConcept
                )}
                className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none placeholder:text-black/35 focus:border-black/30 focus:bg-white dark:border-white/10 dark:bg-[#1C1C20] dark:text-white dark:placeholder:text-zinc-500"
              />
            </div>

            {/* Caption (Dynamic Placeholder menyesuaikan Kategori & Tema!) */}
            <div>
              <label
                htmlFor="pf-caption"
                className="mb-1.5 block text-sm font-bold text-[#1D1D1F] dark:text-zinc-100"
              >
                Caption
              </label>
              <textarea
                id="pf-caption"
                rows={4}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={getDynamicCaptionPlaceholder(
                  category,
                  designConcept
                )}
                className="w-full resize-none rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none placeholder:text-black/35 focus:border-black/30 focus:bg-white dark:border-white/10 dark:bg-[#1C1C20] dark:text-white dark:placeholder:text-zinc-500"
              />
            </div>

            {/* Optional Instagram Link */}
            <div>
              <label
                htmlFor="pf-ig"
                className="mb-1.5 block text-sm font-bold text-[#1D1D1F] dark:text-zinc-100"
              >
                Link Instagram Asli{" "}
                <span className="text-xs font-normal text-[#86868B] dark:text-zinc-400">
                  (Opsional)
                </span>
              </label>
              <div className="relative">
                <Instagram className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-500" />
                <input
                  id="pf-ig"
                  type="url"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  placeholder="https://instagram.com/p/..."
                  className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] py-3 pl-10 pr-4 text-sm text-[#1D1D1F] outline-none focus:border-black/30 focus:bg-white dark:border-white/10 dark:bg-[#1C1C20] dark:text-white dark:placeholder:text-zinc-500"
                />
              </div>
            </div>

            {/* Showcase highlight toggles */}
            <div className="space-y-2.5">
              <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-[#F5F5F7] px-4 py-3 text-sm font-medium text-[#1D1D1F] dark:bg-white/[0.06] dark:text-zinc-200">
                <input
                  type="checkbox"
                  checked={isFeaturedHero}
                  onChange={(e) => setIsFeaturedHero(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#0071E3]"
                />
                <span>
                  Tampilkan di Sorotan Showcase Utama{" "}
                  <span className="text-xs text-[#6E6E73] dark:text-zinc-400">
                    (Carousel 3D · bisa pilih banyak)
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-[#F5F5F7] px-4 py-3 text-sm font-medium text-[#1D1D1F] dark:bg-white/[0.06] dark:text-zinc-200">
                <input
                  type="checkbox"
                  checked={isFeaturedAutoplay}
                  onChange={(e) => setIsFeaturedAutoplay(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#0071E3]"
                />
                <span>
                  Tampilkan di Sorotan Auto-Play 3 Karya{" "}
                  <span className="text-xs text-[#6E6E73] dark:text-zinc-400">
                    (slide bergerak otomatis tanpa klik · maks. 3 karya)
                  </span>
                </span>
              </label>
            </div>

            {error && (
              <p className="rounded-2xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                {error}
              </p>
            )}
          </div>

          {/* Right Column: Live Instagram Preview */}
          <div className="lg:col-span-5">
            <div className="sticky top-0 rounded-[28px] border border-black/[0.08] bg-[#FBFBFD] p-4 dark:border-white/10 dark:bg-[#1A1A1F]">
              <div className="mb-3 flex items-center justify-between gap-2 px-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6E6E73] dark:text-zinc-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  Live Preview Instagram
                </span>
                <span className="truncate rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#1D1D1F] ring-1 ring-black/[0.06] dark:bg-white/10 dark:text-zinc-100 dark:ring-white/10">
                  {getCategoryEmoji(category)} {category}
                </span>
              </div>

              <div className="rounded-3xl border border-black/[0.06] bg-white p-3 shadow-sm dark:border-white/[0.08] dark:bg-[#222224]">
                <div className="mb-2.5 flex items-center gap-2 px-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/logo/daofeed-avatar.webp"
                    alt="Logo ALAMDA CREACTIVE STUDIO"
                    className="h-7 w-7 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/15"
                  />
                  <div className="flex items-center gap-1 text-xs font-bold text-[#1D1D1F] dark:text-white">
                    <span>daofeed.in</span>
                    <BadgeCheck
                      className="h-3.5 w-3.5"
                      style={{ color: "var(--accent-color)" }}
                    />
                  </div>
                </div>

                <SeamlessCarousel3D
                  slides={previewSlides}
                  title={title || "Preview Portofolio"}
                  mediaType={mediaType}
                  designConcept={resolvedConcept}
                  compact
                  showPanoramaStrip={previewSlides.length > 1}
                />

                <div className="mt-3 px-1">
                  <p className="text-xs font-bold text-[#1D1D1F] dark:text-white">
                    {title || "Judul portofolio kamu akan muncul di sini..."}
                  </p>
                  <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-[#6E6E73] dark:text-zinc-400">
                    {caption ||
                      "Caption akan tampil rapi di bawah preview persis seperti di Instagram."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] bg-[#FBFBFD] px-5 py-4 dark:border-white/[0.08] dark:bg-[#1C1C1C] sm:px-7">
          <div className="text-xs font-semibold text-[#6E6E73] dark:text-zinc-400">
            {uploadProgress && (
              <span className="inline-flex items-center gap-2 text-[#1D1D1F] dark:text-white">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {uploadProgress}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={savingStatus !== null}
              className="rounded-full px-5 py-2.5 text-sm font-semibold text-[#6E6E73] hover:bg-black/5 hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
            >
              Batal
            </button>

            <button
              type="button"
              disabled={savingStatus !== null || Boolean(processingText)}
              onClick={() => handleSave("draft")}
              className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm font-bold text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] disabled:opacity-50 dark:border-white/15 dark:bg-[#1C1C20] dark:text-white dark:hover:bg-white/10"
            >
              {savingStatus === "draft" && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Simpan Draft
            </button>

            <button
              type="button"
              disabled={savingStatus !== null || Boolean(processingText)}
              onClick={() => handleSave("published")}
              className="inline-flex items-center gap-2 rounded-full px-7 py-2.5 text-sm font-bold text-white shadow-apple transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
              style={{ backgroundColor: "var(--accent-color)" }}
            >
              {savingStatus === "published" && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Publish Sekarang
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
