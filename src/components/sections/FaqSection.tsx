"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, HelpCircle, MessageCircle } from "lucide-react";
import { MotionSection } from "@/components/ui/MotionSection";
import { useSiteSettings } from "@/components/providers/SiteThemeProvider";
import { buildWhatsAppUrl, cn } from "@/lib/utils";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Apakah harus bayar DP dulu di awal sebelum desain dikerjakan?",
    answer:
      "Tidak ada DP sama sekali (Rp 0 di awal). Kami kerjakan desainmu dari nol terlebih dahulu, kirimkan preview-nya ke kamu untuk dicek dan direvisi sampai benar-benar cocok, dan pembayaran baru dilakukan setelah desain final 100% kamu setujui (ACC).",
  },
  {
    question: "Berapa lama estimasi proses pengerjaan desainnya?",
    answer:
      "Estimasi pengerjaan reguler menyesuaikan antrean studio serta jumlah slide yang dipesan. Kalau kamu butuh hasil lebih cepat untuk jadwal posting atau deadline mepet, tersedia juga layanan Fast Track (prioritas pengerjaan cepat) — cukup aktifkan opsi Fast Track di Form Order atau konsultasikan langsung dengan admin via WhatsApp.",
  },
  {
    question: "Apakah desainnya pakai template atau dibuat custom dari nol?",
    answer:
      "100% custom dibuat dari nol tanpa template pasaran. Setiap proyek kami sesuaikan dengan mood fotomu, kategori momen (pendakian gunung, wisuda, wedding, canyoning, event, brand, dll.), dan konsep desain pilihanmu — mulai dari Seamless Carousel, Editorial Clean Typography, Moody Cinematic, hingga Magazine Layout.",
  },
  {
    question: "Bagaimana kalau hasilnya belum sesuai? Bisa revisi berapa kali?",
    answer:
      "Tenang! Kami memberikan garansi REVISI TANPA BATAS sampai kamu benar-benar puas. Kamu bebas meminta penyesuaian tone warna, tata letak, tipografi, pembersihan objek, atau urutan slide sebelum desain di-ACC.",
  },
  {
    question: "Apa saja yang sudah termasuk dalam harga per slide?",
    answer:
      "Setiap order sudah termasuk color grading profesional yang hidup & dramatis, perbaikan foto (cleanup/penghapusan objek mengganggu, koreksi warna, dan retouch detail), tipografi keren yang serasi dengan tema, serta tata letak feed/story siap upload ke Instagram.",
  },
  {
    question:
      "Apa bedanya layanan Feed Carousel, Instastory, dan Add-On Footage?",
    answer:
      "Feed Carousel adalah desain swipe untuk postingan profil Instagram (tarif mulai Rp 12.000–Rp 15.000/slide, makin banyak slide makin hemat — tersedia rekomendasi 5/10/15/20 slide atau custom). Instastory adalah desain vertikal kekinian untuk story IG (Rp 15.000/story). Sedangkan Add-On Footage (+Rp 15.000 Flat Fee untuk semua foto) memberikan kamu seluruh file foto mentah yang sudah di-color grading secara terpisah.",
  },
  {
    question: "Bagaimana cara mengirim foto agar kualitasnya tetap tajam?",
    answer:
      "Sangat disarankan mengunggah foto ke folder Google Drive (pastikan akses diset ke “Siapa saja yang memiliki link”) lalu tempel link-nya di Form Order. Kamu juga bisa kirim foto lewat WhatsApp dengan mode Dokumen (Document) agar resolusi aslinya tidak terkompresi.",
  },
  {
    question: "Bagaimana metode pembayaran & pengiriman file setelah ACC?",
    answer:
      "Setelah desain kamu setujui (ACC), admin akan mengirimkan rincian total dan metode pembayaran (Transfer Bank / QRIS / E-Wallet). Begitu pelunasan terkonfirmasi, semua file final resolusi tinggi tanpa watermark langsung dikirim rapi melalui link Google Drive.",
  },
];

export function FaqSection() {
  const { settings } = useSiteSettings();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const waAskUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    `Halo Mindaooo (${settings.brand_name || "ALAMDA CREACTIVE STUDIO"})! Saya mau tanya-tanya dulu sebelum order desain ✨`
  );

  return (
    <MotionSection
      id="faq"
      className="scroll-mt-24 bg-transparent py-20 sm:py-28"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-[#1D1D1F] dark:text-zinc-200">
            <HelpCircle
              className="h-3.5 w-3.5"
              style={{ color: "var(--accent-color)" }}
            />
            <span>Q&amp;A · Pertanyaan Umum</span>
          </div>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-5xl">
            Ada Pertanyaan? Kami Jawab.
          </h2>
          <p className="mt-3 text-base text-[#52525B] dark:text-slate-300 sm:text-lg">
            Info lengkap seputar sistem tanpa DP, antrean &amp; layanan Fast
            Track, revisi tanpa batas, hingga cara kirim foto.
          </p>
        </div>

        {/* Apple Liquid Glass Accordion List */}
        <div className="mt-12 space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className={cn(
                  "liquid-glass-card overflow-hidden rounded-[24px] transition-all duration-300",
                  isOpen && "ring-1"
                )}
                style={
                  isOpen ? { borderColor: "var(--neon-border)" } : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-7 sm:py-5"
                >
                  <span className="text-sm font-bold leading-snug text-[#1D1D1F] dark:text-white sm:text-base">
                    {item.question}
                  </span>
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5F5F7] text-[#1D1D1F] transition-transform duration-300 dark:bg-white/[0.08] dark:text-white",
                      isOpen && "rotate-180"
                    )}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-black/[0.05] px-5 pb-5 pt-3.5 text-sm leading-relaxed text-[#6E6E73] dark:border-white/[0.06] dark:text-zinc-300 sm:px-7 sm:pb-6 sm:text-[15px]">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Bottom Direct Consultation Liquid Glass Card */}
        <div className="liquid-glass-card mt-10 flex flex-col items-start justify-between gap-4 rounded-[28px] p-6 sm:flex-row sm:items-center sm:px-8">
          <div>
            <h3 className="text-base font-bold text-[#1D1D1F] dark:text-white sm:text-lg">
              Masih punya pertanyaan lain?
            </h3>
            <p className="mt-1 text-xs text-[#6E6E73] dark:text-slate-300 sm:text-sm">
              Konsultasi gratis dulu soal konsep, jumlah slide, atau kebutuhan
              khususmu langsung dengan Mindaooo.
            </p>
          </div>
          <a
            href={waAskUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="liquid-glass-btn-primary inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-3 text-xs font-bold text-white transition-all hover:scale-[1.02] active:scale-95 sm:text-sm"
          >
            <MessageCircle className="h-4 w-4" />
            Tanya Mindaooo di WhatsApp
          </a>
        </div>
      </div>
    </MotionSection>
  );
}
