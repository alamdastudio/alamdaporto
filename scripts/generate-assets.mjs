import fs from "fs";
import path from "path";
import sharp from "sharp";

const ROOT = process.cwd();
const PUBLIC_IMAGES = path.join(ROOT, "public", "images");
const ARTIFACT_DIR =
  "/Users/macbook/.gemini/antigravity/brain/59e5633d-f0c0-4696-9398-1b99b9ab3bc9";

const PHOTO_SOURCES = {
  rinjani: path.join(ARTIFACT_DIR, "rinjani_panorama_1795873358394.jpg"),
  nusapenida: path.join(ARTIFACT_DIR, "nusapenida_panorama_1795873373605.jpg"),
  bromo: path.join(ARTIFACT_DIR, "bromo_panorama_1795873360756.jpg"),
};

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Slices a horizontal panoramic buffer of width (slideCount * slideW) x slideH
 * into exact seamless slides (slide-1.webp ... slide-N.webp)
 */
async function sliceBuffer(masterBuffer, slideCount, slideW, slideH, outDir, saveFull = false) {
  ensureDir(outDir);
  if (saveFull) {
    await sharp(masterBuffer)
      .resize({ width: Math.min(1800, slideCount * slideW) })
      .webp({ quality: 84 })
      .toFile(path.join(outDir, "full.webp"));
  }

  for (let i = 0; i < slideCount; i++) {
    await sharp(masterBuffer)
      .extract({ left: i * slideW, top: 0, width: slideW, height: slideH })
      .webp({ quality: 86 })
      .toFile(path.join(outDir, `slide-${i + 1}.webp`));
  }
}

/**
 * Builds an editorial multi-slide seamless canvas from a real widescreen photograph
 * so 6-slide and 9-slide carousels keep crisp photographic detail AND true across-seam continuity.
 */
async function buildPhotoEditorialSpread({
  photoPath,
  slideCount,
  slideW,
  slideH,
  bgStart,
  bgMid,
  bgEnd,
  accentHex,
  eyebrow,
  headline,
  subline,
  coords,
  textColor = "#FFFFFF",
  darkOverlay = true,
}) {
  const totalW = slideCount * slideW;
  const totalH = slideH;

  // 1. Ambient blurred seamless color base from the real photo
  const ambientBase = await sharp(photoPath)
    .resize(totalW, totalH, { fit: "cover" })
    .blur(28)
    .modulate({ brightness: darkOverlay ? 0.45 : 0.92, saturation: 1.15 })
    .toBuffer();

  // 2. Crisp panoramic main hero strip (keeps real photo high resolution, spanning slides 1..3 or more)
  const mainStripW = Math.min(totalW, Math.round(slideW * (slideCount === 3 ? 3 : slideCount === 6 ? 3.55 : 4.2)));
  const mainStripH = slideCount === 3 ? totalH : Math.round(totalH * 0.78);
  const mainStrip = await sharp(photoPath)
    .resize(mainStripW, mainStripH, { fit: "cover", position: "center" })
    .sharpen(0.8)
    .toBuffer();

  // Secondary panoramic detail crops that straddle slide seams for 6 and 9 slide spreads
  const composites = [];

  // Subtle color wash gradient SVG over ambient base
  const bgSvg = Buffer.from(`
    <svg width="${totalW}" height="${totalH}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${bgStart}" stop-opacity="0.72"/>
          <stop offset="50%" stop-color="${bgMid}" stop-opacity="0.52"/>
          <stop offset="100%" stop-color="${bgEnd}" stop-opacity="0.78"/>
        </linearGradient>
      </defs>
      <rect width="${totalW}" height="${totalH}" fill="url(#g1)"/>
      <!-- Continuous flowing topographic / horizon ribbon across ALL slides -->
      <path d="M 0 ${totalH * 0.84} Q ${totalW * 0.16} ${totalH * 0.70}, ${totalW * 0.33} ${totalH * 0.80} T ${totalW * 0.66} ${totalH * 0.76} T ${totalW} ${totalH * 0.82}"
        fill="none" stroke="${accentHex}" stroke-width="4" stroke-opacity="0.65"/>
      <path d="M 0 ${totalH * 0.88} Q ${totalW * 0.20} ${totalH * 0.77}, ${totalW * 0.45} ${totalH * 0.86} T ${totalW * 0.82} ${totalH * 0.79} T ${totalW} ${totalH * 0.86}"
        fill="none" stroke="#FFFFFF" stroke-width="2" stroke-opacity="0.32"/>
      <!-- Continuous minimalist hairline rule -->
      <line x1="60" y1="68" x2="${totalW - 60}" y2="68" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.5"/>
    </svg>
  `);
  composites.push({ input: bgSvg, top: 0, left: 0 });

  if (slideCount === 3) {
    // Full-bleed pure panorama for 3 slides!
    composites.push({ input: mainStrip, top: 0, left: 0 });
  } else {
    // Place crisp main panorama spanning across Slide 1 -> Slide 3.5+
    const topOffset = Math.round((totalH - mainStripH) / 2);
    composites.push({ input: mainStrip, top: topOffset, left: 0 });

    // Add crisp detail crops that deliberately bridge slide seams on the right half
    const meta = await sharp(photoPath).metadata();
    const srcW = meta.width || 1376;
    const srcH = meta.height || 768;

    // Crop A (left scenic detail) straddling slide 4 & 5
    const card1W = Math.round(slideW * 1.18);
    const card1H = Math.round(totalH * 0.62);
    const cropA = await sharp(photoPath)
      .extract({ left: Math.round(srcW * 0.04), top: Math.round(srcH * 0.06), width: Math.round(srcW * 0.48), height: Math.round(srcH * 0.88) })
      .resize(card1W, card1H, { fit: "cover" })
      .sharpen(0.8)
      .toBuffer();

    const cropALeft = Math.round(slideW * 3.25);
    const cropATop = Math.round(totalH * 0.13);

    // White gallery frame behind Crop A
    const frameA = Buffer.from(`
      <svg width="${card1W + 24}" height="${card1H + 24}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="${card1W + 24}" height="${card1H + 24}" rx="20" fill="#FFFFFF" fill-opacity="0.95"/>
      </svg>
    `);
    composites.push({ input: frameA, top: cropATop - 12, left: cropALeft - 12 });
    composites.push({ input: cropA, top: cropATop, left: cropALeft });

    // Crop B (right dramatic highlight) straddling slide 5 & 6
    const card2W = Math.round(slideW * 1.32);
    const card2H = Math.round(totalH * 0.66);
    const cropB = await sharp(photoPath)
      .extract({ left: Math.round(srcW * 0.45), top: Math.round(srcH * 0.05), width: Math.round(srcW * 0.52), height: Math.round(srcH * 0.90) })
      .resize(card2W, card2H, { fit: "cover" })
      .sharpen(0.8)
      .toBuffer();

    const cropBLeft = Math.round(slideW * (slideCount === 6 ? 4.58 : 4.65));
    const cropBTop = Math.round(totalH * 0.21);
    const frameB = Buffer.from(`
      <svg width="${card2W + 24}" height="${card2H + 24}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="${card2W + 24}" height="${card2H + 24}" rx="20" fill="#FFFFFF" fill-opacity="0.95"/>
      </svg>
    `);
    composites.push({ input: frameB, top: cropBTop - 12, left: cropBLeft - 12 });
    composites.push({ input: cropB, top: cropBTop, left: cropBLeft });

    if (slideCount === 9) {
      // Extra continuous wide panorama band across Slides 6 -> 9!
      const tailW = Math.round(slideW * 2.85);
      const tailH = Math.round(totalH * 0.72);
      const tailCrop = await sharp(photoPath)
        .resize(tailW, tailH, { fit: "cover", position: "right" })
        .sharpen(0.8)
        .toBuffer();
      const tailLeft = totalW - tailW;
      const tailTop = Math.round(totalH * 0.14);
      composites.push({ input: tailCrop, top: tailTop, left: tailLeft });
    }
  }

  // Editorial minimalist typography & seamless seam indicators (clean Apple aesthetic)
  const overlaySvg = Buffer.from(`
    <svg width="${totalW}" height="${totalH}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="topFade" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#000000" stop-opacity="0.52"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="botFade" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0.62"/>
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="${totalW}" height="180" fill="url(#topFade)"/>
      <rect x="0" y="${totalH - 220}" width="${totalW}" height="220" fill="url(#botFade)"/>

      <!-- Top editorial header bar spanning slide 1 -->
      <text x="48" y="54" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="18" font-weight="600" letter-spacing="4" fill="${textColor}" fill-opacity="0.9">${escapeXml(eyebrow)}</text>
      <text x="${totalW - 48}" y="54" text-anchor="end" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="17" font-weight="500" letter-spacing="2" fill="${textColor}" fill-opacity="0.82">${escapeXml(coords)}</text>

      <!-- Cover Slide 1 bottom editorial title -->
      <text x="48" y="${totalH - 102}" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="48" font-weight="800" letter-spacing="-1" fill="${textColor}">${escapeXml(headline)}</text>
      <text x="48" y="${totalH - 58}" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="22" font-weight="400" fill="${textColor}" fill-opacity="0.88">${escapeXml(subline)}</text>

      <!-- Swipe cue on right edge of slide 1 -->
      <rect x="${slideW - 142}" y="${totalH - 82}" width="106" height="36" rx="18" fill="#FFFFFF" fill-opacity="0.22" stroke="#FFFFFF" stroke-opacity="0.45"/>
      <text x="${slideW - 89}" y="${totalH - 58}" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="15" font-weight="700" letter-spacing="1.5" fill="#FFFFFF">SWIPE →</text>

      <!-- Last slide watermark badge -->
      <text x="${totalW - 48}" y="${totalH - 52}" text-anchor="end" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="18" font-weight="600" letter-spacing="1" fill="#FFFFFF" fill-opacity="0.85">Edited by DaoFeed · 1080×1440 Seamless</text>
    </svg>
  `);
  composites.push({ input: overlaySvg, top: 0, left: 0 });

  return sharp(ambientBase).composite(composites).png().toBuffer();
}

/**
 * Generates crisp pure panoramic puzzle image (no text clues on individual slides,
 * pure continuous visual landmarks across every seam so the player truly matches the photo!)
 */
async function buildPurePuzzlePanorama(photoPath, slideCount, slideW, slideH) {
  const totalW = slideCount * slideW;
  const totalH = slideH;

  // Use the real photo stretched gently or combined with rich continuous horizon wave
  // For Level 1 (3 slides: 1800x800, ratio 2.25:1) -> pure real photo!
  if (slideCount === 3) {
    return sharp(photoPath)
      .resize(totalW, totalH, { fit: "cover", position: "center" })
      .sharpen(0.9)
      .png()
      .toBuffer();
  }

  // For Level 2 (6 slides: 3000x667 -> 6 slides of 500x667) and Level 3 (9 slides: 4050x600 -> 9 slides of 450x600)
  // Keep crisp continuous photo with natural panoramic framing + distinct continuous foreground ridge/horizon color journey
  const basePhoto = await sharp(photoPath)
    .resize(totalW, totalH, { fit: "cover", position: "center" })
    .sharpen(0.7)
    .toBuffer();

  // Add subtle continuous artistic golden/turquoise light arc sweeping across ALL slides
  // so players have clear continuous geometric + photographic cues across every seam!
  const arcColor = slideCount === 6 ? "#38BDF8" : "#F59E0B";
  const cueSvg = Buffer.from(`
    <svg width="${totalW}" height="${totalH}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sweep" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#0F172A" stop-opacity="0.28"/>
          <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.0"/>
          <stop offset="100%" stop-color="${arcColor}" stop-opacity="0.25"/>
        </linearGradient>
      </defs>
      <rect width="${totalW}" height="${totalH}" fill="url(#sweep)"/>
      <!-- Continuous horizon ribbon sweeping smoothly from bottom-left to upper-right -->
      <path d="M 0 ${totalH * 0.86} C ${totalW * 0.25} ${totalH * 0.62}, ${totalW * 0.55} ${totalH * 0.92}, ${totalW} ${totalH * 0.68}"
        fill="none" stroke="#FFFFFF" stroke-width="5" stroke-opacity="0.72"/>
      <path d="M 0 ${totalH * 0.90} C ${totalW * 0.30} ${totalH * 0.68}, ${totalW * 0.62} ${totalH * 0.96}, ${totalW} ${totalH * 0.74}"
        fill="none" stroke="${arcColor}" stroke-width="3" stroke-opacity="0.8"/>
    </svg>
  `);

  return sharp(basePhoto).composite([{ input: cueSvg, top: 0, left: 0 }]).png().toBuffer();
}

/**
 * Portfolio 3: Skincare (3 slides, 2160 x 960) — Apple-style luxury editorial flatlay SVG -> WebP
 */
async function buildSkincarePanorama() {
  const W = 2160;
  const H = 960;
  const svg = Buffer.from(`
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#F7F1E8"/>
          <stop offset="50%" stop-color="#EFE5D8"/>
          <stop offset="100%" stop-color="#E7D8C5"/>
        </linearGradient>
        <linearGradient id="amber" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#C87D32"/>
          <stop offset="45%" stop-color="#8F4F18"/>
          <stop offset="100%" stop-color="#532B0B"/>
        </linearGradient>
        <linearGradient id="creamJar" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="100%" stop-color="#E8DFD3"/>
        </linearGradient>
        <linearGradient id="goldCap" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#C5A265"/>
          <stop offset="50%" stop-color="#F1D9A8"/>
          <stop offset="100%" stop-color="#A68246"/>
        </linearGradient>
        <linearGradient id="stone" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#DFD3C3"/>
          <stop offset="50%" stop-color="#EAE0D2"/>
          <stop offset="100%" stop-color="#D4C5B0"/>
        </linearGradient>
        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="18" dy="26" stdDeviation="20" flood-color="#5C442B" flood-opacity="0.18"/>
        </filter>
        <filter id="sunBlur">
          <feGaussianBlur stdDeviation="24"/>
        </filter>
      </defs>

      <rect width="${W}" height="${H}" fill="url(#bg)"/>

      <!-- Warm morning sunbeams spanning seamlessly across all 3 slides -->
      <g opacity="0.45" filter="url(#sunBlur)">
        <polygon points="180,0 520,0 1180,960 760,960" fill="#FFFDF8"/>
        <polygon points="920,0 1320,0 1980,960 1540,960" fill="#FFFDF8"/>
      </g>

      <!-- Continuous architectural travertine pedestal across all 3 slides -->
      <rect x="0" y="690" width="${W}" height="270" fill="url(#stone)"/>
      <line x1="0" y1="690" x2="${W}" y2="690" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="3"/>

      <!-- Large minimalist botanical arch crossing Slide 1 -> Slide 2 -> Slide 3 -->
      <circle cx="720" cy="460" r="340" fill="none" stroke="#C5A265" stroke-opacity="0.35" stroke-width="2"/>
      <circle cx="1440" cy="460" r="280" fill="none" stroke="#C5A265" stroke-opacity="0.35" stroke-width="2"/>

      <!-- Flowing botanical branch straddling Slide 1 -> Slide 2 -->
      <path d="M 380 710 Q 650 520, 880 390 T 1380 280" fill="none" stroke="#6E7F68" stroke-width="5" stroke-linecap="round"/>
      <g fill="#7C8E75" opacity="0.88">
        <ellipse cx="560" cy="560" rx="52" ry="22" transform="rotate(-32 560 560)"/>
        <ellipse cx="690" cy="495" rx="58" ry="24" transform="rotate(18 690 495)"/>
        <ellipse cx="830" cy="410" rx="54" ry="22" transform="rotate(-25 830 410)"/>
        <ellipse cx="1010" cy="365" rx="48" ry="20" transform="rotate(24 1010 365)"/>
        <ellipse cx="1220" cy="300" rx="56" ry="23" transform="rotate(-18 1220 300)"/>
      </g>

      <!-- Slide 1 -> 2 Straddling Amber Serum Dropper Bottle -->
      <g filter="url(#softShadow)">
        <!-- Bottle Body right on seam x=720! -->
        <rect x="615" y="340" width="210" height="390" rx="34" fill="url(#amber)"/>
        <!-- Glass Highlight -->
        <rect x="642" y="370" width="22" height="325" rx="11" fill="#FFFFFF" fill-opacity="0.22"/>
        <!-- Minimalist White Label -->
        <rect x="615" y="455" width="210" height="175" fill="#FCF9F4"/>
        <text x="720" y="510" text-anchor="middle" font-family="Georgia, serif" font-size="24" font-weight="700" letter-spacing="4" fill="#2A2118">AURELIA</text>
        <text x="720" y="544" text-anchor="middle" font-family="-apple-system, Helvetica, sans-serif" font-size="12" letter-spacing="3" fill="#7D6B59">BOTANICAL SERUM</text>
        <line x1="670" y1="564" x2="770" y2="564" stroke="#C5A265" stroke-width="1.5"/>
        <text x="720" y="592" text-anchor="middle" font-family="-apple-system, Helvetica, sans-serif" font-size="12" fill="#8D7A66">30 ML · 1.0 FL.OZ</text>
        <!-- Neck & Dropper Cap -->
        <rect x="678" y="278" width="84" height="65" rx="8" fill="url(#goldCap)"/>
        <rect x="692" y="205" width="56" height="78" rx="26" fill="#2D2620"/>
      </g>

      <!-- Slide 2 -> 3 Straddling Frosted Cream Jar -->
      <g filter="url(#softShadow)">
        <rect x="1310" y="485" width="260" height="245" rx="36" fill="url(#creamJar)" stroke="#FFFFFF" stroke-width="2"/>
        <rect x="1302" y="438" width="276" height="62" rx="16" fill="url(#goldCap)"/>
        <text x="1440" y="608" text-anchor="middle" font-family="Georgia, serif" font-size="24" font-weight="700" letter-spacing="4" fill="#2A2118">AURELIA</text>
        <text x="1440" y="640" text-anchor="middle" font-family="-apple-system, Helvetica, sans-serif" font-size="12" letter-spacing="3" fill="#7D6B59">BARRIER CREAM</text>
      </g>

      <!-- Glowing water droplets / golden pearls spanning slide 3 -->
      <g>
        <circle cx="1760" cy="430" r="36" fill="#FFFFFF" fill-opacity="0.55" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="1855" cy="510" r="22" fill="#FFFFFF" fill-opacity="0.65"/>
        <circle cx="1710" cy="575" r="16" fill="#C5A265" fill-opacity="0.55"/>
        <circle cx="1920" cy="390" r="46" fill="#FFFFFF" fill-opacity="0.35" stroke="#FFFFFF" stroke-width="2"/>
      </g>

      <!-- Slide 1 Clean Apple Editorial Typography -->
      <text x="64" y="128" font-family="-apple-system, Helvetica, sans-serif" font-size="16" font-weight="600" letter-spacing="5" fill="#7A654E">NEW COLLECTION 2026</text>
      <text x="64" y="218" font-family="Georgia, serif" font-size="68" font-weight="700" fill="#221B14">Pure Glow.</text>
      <text x="64" y="286" font-family="Georgia, serif" font-size="68" font-style="italic" fill="#8F5A2B">Effortless.</text>
      <text x="64" y="346" font-family="-apple-system, Helvetica, sans-serif" font-size="20" fill="#635342">Formula botani lembut untuk kulit</text>
      <text x="64" y="376" font-family="-apple-system, Helvetica, sans-serif" font-size="20" fill="#635342">cerah alami sepanjang hari.</text>

      <!-- Slide 2 Top Quote -->
      <text x="1080" y="150" text-anchor="middle" font-family="Georgia, serif" font-size="34" font-style="italic" fill="#3B2E22">“Keseimbangan alami dalam setiap tetes.”</text>
      <text x="1080" y="192" text-anchor="middle" font-family="-apple-system, Helvetica, sans-serif" font-size="15" letter-spacing="4" fill="#8C745A">DERMATOLOGICALLY TESTED · VEGAN</text>

      <!-- Slide 3 Closing Editorial Callout -->
      <text x="2080" y="180" text-anchor="end" font-family="-apple-system, Helvetica, sans-serif" font-size="15" font-weight="700" letter-spacing="4" fill="#7A654E">CLINICAL RESULTS</text>
      <text x="2080" y="268" text-anchor="end" font-family="-apple-system, Helvetica, sans-serif" font-size="76" font-weight="800" fill="#221B14">98%</text>
      <text x="2080" y="310" text-anchor="end" font-family="-apple-system, Helvetica, sans-serif" font-size="20" fill="#5D4D3C">kulit terasa lebih lembap</text>
      <text x="2080" y="340" text-anchor="end" font-family="-apple-system, Helvetica, sans-serif" font-size="20" fill="#5D4D3C">dalam 7 hari pemakaian.</text>

      <!-- Bottom seamless line -->
      <text x="64" y="902" font-family="-apple-system, Helvetica, sans-serif" font-size="15" font-weight="600" letter-spacing="3" fill="#6B5A48">SWIPE TO EXPLORE →</text>
      <text x="2096" y="902" text-anchor="end" font-family="-apple-system, Helvetica, sans-serif" font-size="15" font-weight="600" letter-spacing="2" fill="#6B5A48">@AURELIABOTANICALS · DAOFEED</text>
    </svg>
  `);
  return sharp(svg).png().toBuffer();
}

/**
 * Portfolio 4: Cafe (6 slides, 4320 x 960) — Warm Japandi Specialty Coffee Seamless Spread
 */
async function buildCafePanorama() {
  const W = 4320;
  const H = 960;
  const svg = Buffer.from(`
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="wall" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#FAF6F0"/>
          <stop offset="35%" stop-color="#F4ECE1"/>
          <stop offset="70%" stop-color="#EFE4D6"/>
          <stop offset="100%" stop-color="#F7F0E6"/>
        </linearGradient>
        <linearGradient id="oak" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#B98B5E"/>
          <stop offset="50%" stop-color="#C99D6F"/>
          <stop offset="100%" stop-color="#AD7E52"/>
        </linearGradient>
        <linearGradient id="coffee" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#5C3317"/>
          <stop offset="100%" stop-color="#2D1607"/>
        </linearGradient>
        <linearGradient id="latte" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#C88E56"/>
          <stop offset="100%" stop-color="#8B572A"/>
        </linearGradient>
        <filter id="shadow">
          <feDropShadow dx="12" dy="18" stdDeviation="16" flood-color="#3E2712" flood-opacity="0.16"/>
        </filter>
      </defs>

      <rect width="${W}" height="${H}" fill="url(#wall)"/>

      <!-- Sunlit Cafe Window Blinds Shadows across background -->
      <g opacity="0.18" fill="#C29568">
        <polygon points="300,0 560,0 920,660 660,660"/>
        <polygon points="1500,0 1820,0 2220,660 1900,660"/>
        <polygon points="2950,0 3280,0 3680,660 3350,660"/>
      </g>

      <!-- Continuous flowing coffee aroma steam ribbon connecting ALL 6 slides! -->
      <path d="M 180 420 C 520 260, 860 540, 1260 340 S 2020 220, 2460 380 S 3200 500, 3680 310 S 4060 260, 4320 350"
        fill="none" stroke="#B6804D" stroke-width="5" stroke-opacity="0.45" stroke-dasharray="1 0"/>
      <path d="M 0 470 C 480 320, 920 580, 1400 390 S 2140 280, 2600 420 S 3320 530, 3800 350 S 4140 310, 4320 400"
        fill="none" stroke="#8C5930" stroke-width="2" stroke-opacity="0.28"/>

      <!-- Continuous Oak Espresso Bar Counter spanning 0 to 4320 -->
      <rect x="0" y="655" width="${W}" height="305" fill="url(#oak)"/>
      <rect x="0" y="655" width="${W}" height="14" fill="#D9B288"/>

      <!-- SLIDE 1: Hero Title -->
      <text x="64" y="130" font-family="-apple-system, Helvetica, sans-serif" font-size="18" font-weight="700" letter-spacing="5" fill="#8C5A2B">SENJA COFFEE ROASTERS</text>
      <text x="64" y="236" font-family="Georgia, serif" font-size="78" font-weight="700" fill="#2A1D13">Slow</text>
      <text x="64" y="324" font-family="Georgia, serif" font-size="78" font-style="italic" fill="#8C5A2B">Morning.</text>
      <text x="64" y="396" font-family="-apple-system, Helvetica, sans-serif" font-size="22" fill="#5D4735">Single origin Gayo &amp; Kintamani,</text>
      <text x="64" y="428" font-family="-apple-system, Helvetica, sans-serif" font-size="22" fill="#5D4735">diseduh manual penuh ketenangan.</text>

      <!-- SEAM 1->2 (x=720): V60 Glass Pour-Over Carafe -->
      <g filter="url(#shadow)">
        <!-- Glass server straddling x=720 -->
        <path d="M 610 510 L 830 510 L 860 675 Q 860 705, 830 705 L 610 705 Q 580 705, 580 675 Z" fill="#FFFFFF" fill-opacity="0.58" stroke="#FFFFFF" stroke-width="4"/>
        <path d="M 602 588 L 838 588 L 854 676 Q 854 698, 830 698 L 610 698 Q 586 698, 586 676 Z" fill="url(#coffee)" fill-opacity="0.92"/>
        <!-- V60 Cone Dripper -->
        <polygon points="620,385 820,385 745,505 695,505" fill="#FFFFFF" stroke="#D5C6B5" stroke-width="3"/>
        <rect x="655" y="502" width="130" height="14" rx="7" fill="#3B2515"/>
        <!-- Coffee stream -->
        <line x1="720" y1="516" x2="720" y2="592" stroke="#4D2912" stroke-width="5"/>
      </g>

      <!-- SEAM 2->3 (x=1440): Overhead Ceramic Latte Art Cup straddling seam! -->
      <g filter="url(#shadow)">
        <circle cx="1440" cy="540" r="195" fill="#FBF9F5" stroke="#E5DACB" stroke-width="6"/>
        <circle cx="1440" cy="540" r="142" fill="#FFFFFF"/>
        <circle cx="1440" cy="540" r="124" fill="url(#latte)"/>
        <!-- Rosetta Latte Art -->
        <g fill="#FFFDF9" opacity="0.94">
          <path d="M 1440 458 C 1468 485, 1468 515, 1440 532 C 1412 515, 1412 485, 1440 458 Z"/>
          <ellipse cx="1406" cy="538" rx="34" ry="14" transform="rotate(-24 1406 538)"/>
          <ellipse cx="1474" cy="538" rx="34" ry="14" transform="rotate(24 1474 538)"/>
          <ellipse cx="1402" cy="574" rx="40" ry="15" transform="rotate(-18 1402 574)"/>
          <ellipse cx="1478" cy="574" rx="40" ry="15" transform="rotate(18 1478 574)"/>
          <path d="M 1440 595 C 1456 610, 1456 626, 1440 636 C 1424 626, 1424 610, 1440 595 Z"/>
        </g>
        <!-- Handle -->
        <rect x="1570" y="518" width="52" height="34" rx="17" fill="#FFFFFF" stroke="#E5DACB" stroke-width="5"/>
      </g>
      <text x="980" y="190" font-family="Georgia, serif" font-size="40" font-weight="700" fill="#2A1D13">Silky Oat</text>
      <text x="980" y="240" font-family="Georgia, serif" font-size="40" font-style="italic" fill="#8C5A2B">Flat White</text>
      <text x="980" y="286" font-family="-apple-system, Helvetica, sans-serif" font-size="18" fill="#6B5340">House blend caramel &amp; cocoa.</text>

      <!-- SEAM 3->4 (x=2160): Artisanal Golden Croissant on Ceramic Plate -->
      <g filter="url(#shadow)">
        <ellipse cx="2160" cy="605" rx="220" ry="110" fill="#FCFBF8" stroke="#E2D7C7" stroke-width="4"/>
        <!-- Croissant Layers -->
        <path d="M 2005 615 Q 2045 505, 2160 500 Q 2275 505, 2315 615 Q 2255 645, 2160 632 Q 2065 645, 2005 615 Z" fill="#D58A3E"/>
        <path d="M 2065 535 Q 2160 490, 2255 535 Q 2225 620, 2160 622 Q 2095 620, 2065 535 Z" fill="#E39E52"/>
        <path d="M 2115 516 Q 2160 495, 2205 516 Q 2192 612, 2160 616 Q 2128 612, 2115 516 Z" fill="#ECAF67"/>
      </g>
      <text x="1860" y="215" font-family="-apple-system, Helvetica, sans-serif" font-size="15" font-weight="700" letter-spacing="4" fill="#8C5A2B">FRESH FROM THE OVEN</text>
      <text x="1860" y="275" font-family="Georgia, serif" font-size="44" font-weight="700" fill="#2A1D13">French Butter Pastry</text>

      <!-- SEAM 4->5 (x=2880): Iced Matcha / Coffee Glass & Botanical Leaf -->
      <g filter="url(#shadow)">
        <!-- Tall minimalist glass straddling x=2880 -->
        <rect x="2785" y="340" width="190" height="365" rx="24" fill="#FFFFFF" fill-opacity="0.65" stroke="#FFFFFF" stroke-width="4"/>
        <rect x="2797" y="475" width="166" height="218" rx="14" fill="#F2E7D8"/>
        <rect x="2797" y="395" width="166" height="92" rx="10" fill="#6B3E1E" fill-opacity="0.88"/>
        <!-- Ice cubes -->
        <rect x="2820" y="410" width="44" height="44" rx="10" fill="#FFFFFF" fill-opacity="0.35" transform="rotate(12 2842 432)"/>
        <rect x="2892" y="424" width="46" height="46" rx="10" fill="#FFFFFF" fill-opacity="0.35" transform="rotate(-14 2915 447)"/>
      </g>

      <!-- SEAM 5->6 (x=3600): Coffee Beans Bag + Editorial Visit Card -->
      <g filter="url(#shadow)">
        <rect x="3475" y="330" width="250" height="375" rx="22" fill="#2B211A"/>
        <rect x="3505" y="415" width="190" height="190" rx="12" fill="#F8F2E8"/>
        <text x="3600" y="475" text-anchor="middle" font-family="Georgia, serif" font-size="26" font-weight="700" fill="#2B211A">SENJA</text>
        <text x="3600" y="508" text-anchor="middle" font-family="-apple-system, Helvetica, sans-serif" font-size="13" letter-spacing="3" fill="#8C5A2B">GAYO WINEY</text>
        <text x="3600" y="555" text-anchor="middle" font-family="-apple-system, Helvetica, sans-serif" font-size="13" fill="#5D4735">250G · WHOLE BEAN</text>
      </g>

      <!-- Slide 6 Visit Info -->
      <text x="4240" y="210" text-anchor="end" font-family="-apple-system, Helvetica, sans-serif" font-size="16" font-weight="700" letter-spacing="4" fill="#8C5A2B">VISIT OUR SPACE</text>
      <text x="4240" y="290" text-anchor="end" font-family="Georgia, serif" font-size="56" font-weight="700" fill="#2A1D13">Kemang, Jakarta</text>
      <text x="4240" y="346" text-anchor="end" font-family="-apple-system, Helvetica, sans-serif" font-size="22" fill="#5D4735">Setiap Hari · 07.00 – 22.00 WIB</text>

      <!-- Bottom Seam Bar -->
      <text x="64" y="885" font-family="-apple-system, Helvetica, sans-serif" font-size="16" font-weight="700" letter-spacing="3" fill="#FFF8EE">SWIPE SEAMLESS MENU →</text>
      <text x="4256" y="885" text-anchor="end" font-family="-apple-system, Helvetica, sans-serif" font-size="16" font-weight="600" letter-spacing="2" fill="#FFF8EE">@SENJACOFFEE.JKT · DAOFEED</text>
    </svg>
  `);
  return sharp(svg).png().toBuffer();
}

/**
 * Portfolio 6: Shibuya After Rain (3 slides, 2160 x 960) — Cinematic Neon Street Seamless Spread
 */
async function buildTokyoPanorama() {
  const W = 2160;
  const H = 960;
  const svg = Buffer.from(`
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#090D1F"/>
          <stop offset="50%" stop-color="#141332"/>
          <stop offset="100%" stop-color="#0C172B"/>
        </linearGradient>
        <linearGradient id="road" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#111827"/>
          <stop offset="100%" stop-color="#060812"/>
        </linearGradient>
        <linearGradient id="neonPink" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#FF2E93"/>
          <stop offset="100%" stop-color="#FF7A59"/>
        </linearGradient>
        <linearGradient id="neonCyan" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#00F0FF"/>
          <stop offset="100%" stop-color="#3B82F6"/>
        </linearGradient>
        <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="18" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        <filter id="heavyBlur">
          <feGaussianBlur stdDeviation="28"/>
        </filter>
      </defs>

      <rect width="${W}" height="${H}" fill="url(#sky)"/>

      <!-- Ambient Neon Atmospheric Glows straddling seams -->
      <circle cx="720" cy="420" r="240" fill="#FF2E93" opacity="0.22" filter="url(#heavyBlur)"/>
      <circle cx="1440" cy="390" r="260" fill="#00F0FF" opacity="0.20" filter="url(#heavyBlur)"/>
      <circle cx="300" cy="450" r="200" fill="#FF8A00" opacity="0.18" filter="url(#heavyBlur)"/>

      <!-- Continuous Urban Skyline Silhouette across all 3 slides -->
      <g fill="#0E1529" stroke="#1E2B4A" stroke-width="2">
        <rect x="40" y="210" width="180" height="470"/>
        <rect x="240" y="130" width="210" height="550"/>
        <rect x="470" y="250" width="190" height="430"/>
        <!-- Building straddling Seam 1->2 (x=720) -->
        <rect x="650" y="110" width="220" height="570"/>
        <rect x="895" y="190" width="240" height="490"/>
        <rect x="1155" y="140" width="220" height="540"/>
        <!-- Glass tower straddling Seam 2->3 (x=1440) -->
        <rect x="1360" y="90" width="240" height="590"/>
        <rect x="1625" y="205" width="210" height="475"/>
        <rect x="1860" y="145" width="260" height="535"/>
      </g>

      <!-- Glowing Neon Signs & Horizontal Light Strips crossing Slide Boundaries! -->
      <g filter="url(#glow)">
        <rect x="120" y="340" width="160" height="14" rx="7" fill="#FF9F1C"/>
        <rect x="590" y="280" width="290" height="18" rx="9" fill="url(#neonPink)"/>
        <rect x="640" y="365" width="180" height="10" rx="5" fill="#00F0FF"/>
        <rect x="1310" y="245" width="310" height="18" rx="9" fill="url(#neonCyan)"/>
        <rect x="1390" y="330" width="170" height="12" rx="6" fill="#FF2E93"/>
        <rect x="1740" y="310" width="260" height="14" rx="7" fill="#00F0FF"/>
      </g>

      <!-- Continuous glowing street horizon & wet asphalt reflection -->
      <rect x="0" y="655" width="${W}" height="305" fill="url(#road)"/>
      <line x1="0" y1="655" x2="${W}" y2="655" stroke="#38BDF8" stroke-opacity="0.55" stroke-width="3"/>

      <!-- Diagonal Shibuya Crosswalk Stripes sweeping seamlessly across Slide 1 -> 2 -> 3 -->
      <g fill="#FFFFFF" opacity="0.16">
        <polygon points="80,740 240,740 160,960 0,960"/>
        <polygon points="360,740 520,740 440,960 280,960"/>
        <polygon points="640,740 800,740 720,960 560,960"/>
        <polygon points="920,740 1080,740 1000,960 840,960"/>
        <polygon points="1200,740 1360,740 1280,960 1120,960"/>
        <polygon points="1480,740 1640,740 1560,960 1400,960"/>
        <polygon points="1760,740 1920,740 1840,960 1680,960"/>
      </g>

      <!-- Vertical wet neon reflections on asphalt -->
      <g opacity="0.45" filter="url(#glow)">
        <rect x="665" y="685" width="120" height="210" rx="60" fill="#FF2E93" opacity="0.45"/>
        <rect x="1395" y="680" width="130" height="220" rx="65" fill="#00F0FF" opacity="0.45"/>
        <rect x="260" y="695" width="90" height="180" rx="45" fill="#FF9F1C" opacity="0.4"/>
      </g>

      <!-- Bokeh rain circles spanning across seams -->
      <g opacity="0.6">
        <circle cx="720" cy="540" r="24" fill="#FF2E93"/>
        <circle cx="760" cy="495" r="14" fill="#FFFFFF"/>
        <circle cx="1440" cy="515" r="28" fill="#00F0FF"/>
        <circle cx="1485" cy="465" r="16" fill="#FF7A59"/>
        <circle cx="1080" cy="460" r="18" fill="#38BDF8"/>
      </g>

      <!-- Minimalist Editorial Titles -->
      <text x="58" y="96" font-family="-apple-system, Helvetica, sans-serif" font-size="16" font-weight="700" letter-spacing="5" fill="#38BDF8">TOKYO STREET SERIES · 03</text>
      <text x="58" y="838" font-family="-apple-system, Helvetica, sans-serif" font-size="60" font-weight="800" letter-spacing="-1" fill="#FFFFFF">SHIBUYA</text>
      <text x="58" y="892" font-family="-apple-system, Helvetica, sans-serif" font-size="24" font-weight="500" letter-spacing="4" fill="#FF7A59">AFTER RAIN · 21:40 JST</text>
      <text x="2096" y="892" text-anchor="end" font-family="-apple-system, Helvetica, sans-serif" font-size="16" font-weight="600" letter-spacing="2" fill="#94A3B8">SEAMLESS 3-SLIDE · DAOFEED</text>
    </svg>
  `);
  return sharp(svg).png().toBuffer();
}

/**
 * DaoFeed Creative Studio Profile Photo (800 x 800)
 */
async function buildProfileAvatar() {
  const rinjaniMini = await sharp(PHOTO_SOURCES.rinjani)
    .resize(540, 240, { fit: "cover" })
    .toBuffer();

  // Slice mini 3-frame seamless preview for the studio showcase card
  const f1 = await sharp(rinjaniMini).extract({ left: 0, top: 0, width: 180, height: 240 }).toBuffer();
  const f2 = await sharp(rinjaniMini).extract({ left: 180, top: 0, width: 180, height: 240 }).toBuffer();
  const f3 = await sharp(rinjaniMini).extract({ left: 360, top: 0, width: 180, height: 240 }).toBuffer();

  const bg = Buffer.from(`
    <svg width="800" height="800" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="studioBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FBFBFD"/>
          <stop offset="50%" stop-color="#EEF2F7"/>
          <stop offset="100%" stop-color="#E2E8F0"/>
        </linearGradient>
        <filter id="cardShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="22" stdDeviation="24" flood-color="#0F172A" flood-opacity="0.16"/>
        </filter>
      </defs>
      <rect width="800" height="800" fill="url(#studioBg)"/>
      <circle cx="400" cy="360" r="280" fill="#0071E3" fill-opacity="0.07"/>
      <rect x="92" y="210" width="616" height="340" rx="34" fill="#FFFFFF" filter="url(#cardShadow)"/>
      <text x="400" y="138" text-anchor="middle" font-family="-apple-system, Helvetica, sans-serif" font-size="20" font-weight="700" letter-spacing="5" fill="#64748B">DAOOO · AESTHETIC VISUALS STUDIO</text>
      <text x="400" y="644" text-anchor="middle" font-family="-apple-system, Helvetica, sans-serif" font-size="56" font-weight="800" letter-spacing="-2" fill="#111827">DaoFeed</text>
      <text x="400" y="692" text-anchor="middle" font-family="-apple-system, Helvetica, sans-serif" font-size="19" font-weight="500" fill="#64748B">@daofeed.in · Mountain &amp; Seamless Carousel</text>
    </svg>
  `);

  await sharp(bg)
    .composite([
      { input: f1, left: 122, top: 260 },
      { input: f2, left: 310, top: 260 },
      { input: f3, left: 498, top: 260 },
    ])
    .webp({ quality: 88 })
    .toFile(path.join(PUBLIC_IMAGES, "daofeed-profile.webp"));
}

async function main() {
  console.log("🎨 Generating DaoFeed seamless panoramic assets...");
  ensureDir(PUBLIC_IMAGES);

  // 1. Portfolio 1: Rinjani (6 slides, 720x960)
  const rinjaniSpread = await buildPhotoEditorialSpread({
    photoPath: PHOTO_SOURCES.rinjani,
    slideCount: 6,
    slideW: 720,
    slideH: 960,
    bgStart: "#0B132B",
    bgMid: "#1C2541",
    bgEnd: "#3A2618",
    accentHex: "#F59E0B",
    eyebrow: "MOUNT RINJANI · LOMBOK",
    headline: "Golden Hour",
    subline: "Puncak 3.726 MDPL · 6 Slide Seamless",
    coords: "08°24'S 116°27'E",
  });
  await sliceBuffer(rinjaniSpread, 6, 720, 960, path.join(PUBLIC_IMAGES, "portfolios", "rinjani"));

  // 2. Portfolio 2: Nusa Penida (6 slides, 720x960)
  const nusaSpread = await buildPhotoEditorialSpread({
    photoPath: PHOTO_SOURCES.nusapenida,
    slideCount: 6,
    slideW: 720,
    slideH: 960,
    bgStart: "#082F49",
    bgMid: "#0E7490",
    bgEnd: "#134E4A",
    accentHex: "#38BDF8",
    eyebrow: "NUSA PENIDA · BALI",
    headline: "Biru Toska",
    subline: "Tebing Kelingking · 6 Slide Seamless",
    coords: "08°45'S 115°28'E",
  });
  await sliceBuffer(nusaSpread, 6, 720, 960, path.join(PUBLIC_IMAGES, "portfolios", "nusapenida"));

  // 3. Portfolio 3: Skincare (3 slides, 720x960)
  const skincareSpread = await buildSkincarePanorama();
  await sliceBuffer(skincareSpread, 3, 720, 960, path.join(PUBLIC_IMAGES, "portfolios", "skincare"));

  // 4. Portfolio 4: Cafe (6 slides, 720x960)
  const cafeSpread = await buildCafePanorama();
  await sliceBuffer(cafeSpread, 6, 720, 960, path.join(PUBLIC_IMAGES, "portfolios", "cafe"));

  // 5. Portfolio 5: Bromo (9 slides, 720x960)
  const bromoSpread = await buildPhotoEditorialSpread({
    photoPath: PHOTO_SOURCES.bromo,
    slideCount: 9,
    slideW: 720,
    slideH: 960,
    bgStart: "#0F172A",
    bgMid: "#4C1D4F",
    bgEnd: "#7C2D12",
    accentHex: "#FB923C",
    eyebrow: "TENGGER CALDERA · EAST JAVA",
    headline: "Kaldera Bromo",
    subline: "Lautan Awan & Fajar · 9 Slide Pro",
    coords: "07°56'S 112°57'E",
  });
  await sliceBuffer(bromoSpread, 9, 720, 960, path.join(PUBLIC_IMAGES, "portfolios", "bromo"));

  // 6. Portfolio 6: Tokyo (3 slides, 720x960)
  const tokyoSpread = await buildTokyoPanorama();
  await sliceBuffer(tokyoSpread, 3, 720, 960, path.join(PUBLIC_IMAGES, "portfolios", "tokyo"));

  // 7. Puzzle Levels (Pure continuous seamless panoramas!)
  const p1 = await buildPurePuzzlePanorama(PHOTO_SOURCES.rinjani, 3, 540, 720);
  await sliceBuffer(p1, 3, 540, 720, path.join(PUBLIC_IMAGES, "puzzle", "level1"), true);

  const p2 = await buildPurePuzzlePanorama(PHOTO_SOURCES.nusapenida, 6, 450, 600);
  await sliceBuffer(p2, 6, 450, 600, path.join(PUBLIC_IMAGES, "puzzle", "level2"), true);

  const p3 = await buildPurePuzzlePanorama(PHOTO_SOURCES.bromo, 9, 420, 560);
  await sliceBuffer(p3, 9, 420, 560, path.join(PUBLIC_IMAGES, "puzzle", "level3"), true);

  // 8. DaoFeed Business Profile Avatar
  await buildProfileAvatar();

  console.log("✅ All DaoFeed seamless portfolios, puzzle tiles, and profile images generated!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
