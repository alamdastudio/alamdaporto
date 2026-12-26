"use client";

export interface CompressedImageResult {
  file: File;
  previewUrl: string;
  originalSizeKb: number;
  compressedSizeKb: number;
  width: number;
  height: number;
}

/** Urutkan file secara alami: slide-1, slide-2, ..., slide-10 (bukan 1, 10, 2) */
export function sortFilesNaturally(files: File[]): File[] {
  return [...files].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" })
  );
}

function loadFileAsImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Format gambar "${file.name}" tidak dapat dibaca browser.`));
    };
    img.src = objectUrl;
  });
}

function canvasToOptimizedBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob && webpBlob.size > 0) {
          resolve(webpBlob);
          return;
        }
        // Fallback JPEG jika browser tidak mendukung WebP encoding
        canvas.toBlob(
          (jpgBlob) => {
            if (!jpgBlob) {
              reject(new Error("Gagal mengompresi gambar."));
              return;
            }
            resolve(jpgBlob);
          },
          "image/jpeg",
          quality
        );
      },
      "image/webp",
      quality
    );
  });
}

export async function detectImageDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  const img = await loadFileAsImage(file);
  return { width: img.width, height: img.height };
}

/**
 * Mengompresi & mengoptimalkan gambar secara otomatis:
 * - Feed Carousel: 1080x1440 (rasio 3:4)
 * - Instastory: 1080x1920 (rasio 9:16 penuh tanpa memotong isi desain dan tanpa bar hitam)
 */
export async function compressCarouselImage(
  file: File,
  targetWidth = 1080,
  targetHeight = 1440,
  quality = 0.85
): Promise<CompressedImageResult> {
  const originalSizeKb = Math.max(1, Math.round(file.size / 1024));
  const img = await loadFileAsImage(file);

  const isStoryTarget = targetHeight > targetWidth && targetHeight >= 1920;
  const targetRatio = targetWidth / targetHeight;
  const imgRatio = img.width / img.height;

  const canvas = document.createElement("canvas");
  let outW = targetWidth;
  let outH = targetHeight;

  if (isStoryTarget) {
    // Instastory: pertahankan rasio asli penuh tanpa crop & tanpa bar hitam
    if (Math.abs(imgRatio - targetRatio) <= 0.04) {
      outW = targetWidth;
      outH = targetHeight;
    } else if (imgRatio > targetRatio) {
      // Lebih lebar dari 9:16 -> kunci lebar maks 1080, tinggi proporsional
      outW = Math.min(targetWidth, img.width);
      outH = Math.max(1, Math.round(outW / imgRatio));
    } else {
      // Lebih tinggi dari 9:16 (misal 9:19.5) -> kunci tinggi maks 1920, lebar proporsional
      outH = Math.min(targetHeight, img.height);
      outW = Math.max(1, Math.round(outH * imgRatio));
    }
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas tidak didukung browser ini.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, img.width, img.height, 0, 0, outW, outH);
  } else {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas tidak didukung browser ini.");

    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;

    if (imgRatio > targetRatio) {
      sw = img.height * targetRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / targetRatio;
      sy = (img.height - sh) / 2;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);
  }

  const blob = await canvasToOptimizedBlob(canvas, quality);
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const baseName = file.name.replace(/\.[^/.]+$/, "");
  const compressedFile = new File([blob], `${baseName}.${ext}`, {
    type: blob.type,
    lastModified: Date.now(),
  });

  const previewUrl = URL.createObjectURL(blob);
  return {
    file: compressedFile,
    previewUrl,
    originalSizeKb,
    compressedSizeKb: Math.max(1, Math.round(blob.size / 1024)),
    width: outW,
    height: outH,
  };
}

/**
 * Memotong 1 foto panorama lebar menjadi N slide seamless presisi 1080x1440 (rasio 3:4)
 * langsung di browser tanpa celah antar-slide!
 */
export async function slicePanoramaToSlides(
  file: File,
  sliceCount: number,
  slideWidth = 1080,
  slideHeight = 1440,
  quality = 0.86
): Promise<CompressedImageResult[]> {
  const safeCount = Math.max(2, Math.min(20, sliceCount));
  const originalSizeKb = Math.max(1, Math.round(file.size / 1024));
  const img = await loadFileAsImage(file);

  // Target total panorama aspect ratio = (safeCount * 3) / 4
  const totalTargetRatio = (safeCount * slideWidth) / slideHeight;
  const imgRatio = img.width / img.height;

  let cropX = 0;
  let cropY = 0;
  let cropW = img.width;
  let cropH = img.height;

  if (imgRatio > totalTargetRatio) {
    cropW = img.height * totalTargetRatio;
    cropX = (img.width - cropW) / 2;
  } else {
    cropH = img.width / totalTargetRatio;
    cropY = (img.height - cropH) / 2;
  }

  const sliceSrcW = cropW / safeCount;
  const results: CompressedImageResult[] = [];
  const baseName = file.name.replace(/\.[^/.]+$/, "");

  for (let i = 0; i < safeCount; i++) {
    const canvas = document.createElement("canvas");
    canvas.width = slideWidth;
    canvas.height = slideHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas tidak didukung browser ini.");

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      img,
      cropX + i * sliceSrcW,
      cropY,
      sliceSrcW,
      cropH,
      0,
      0,
      slideWidth,
      slideHeight
    );

    const blob = await canvasToOptimizedBlob(canvas, quality);
    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    const compressedFile = new File(
      [blob],
      `${baseName}-slide-${i + 1}.${ext}`,
      {
        type: blob.type,
        lastModified: Date.now(),
      }
    );

    results.push({
      file: compressedFile,
      previewUrl: URL.createObjectURL(blob),
      originalSizeKb: Math.max(1, Math.round(originalSizeKb / safeCount)),
      compressedSizeKb: Math.max(1, Math.round(blob.size / 1024)),
      width: slideWidth,
      height: slideHeight,
    });
  }

  return results;
}
