"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, MessageCircle } from "lucide-react";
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
      "Estimasi pengerjaan reguler menyesuaikan antrean studio serta jumlah slide yang dipesan. Kalau kamu butuh hasil lebih cepat untuk jadwal posting atau deadline mepet, tersedia juga layanan Fast Track (prioritas pengerjaan cepat). Cukup aktifkan opsi Fast Track di Form Order atau konsultasikan langsung dengan admin via WhatsApp.",
  },
  {
    question: "Apakah desainnya pakai template atau dibuat custom dari nol?",
    answer:
      "100% custom dibuat dari nol tanpa template pasaran. Setiap proyek kami sesuaikan dengan mood fotomu, kategori momen (pendakian gunung, wisuda, wedding, canyoning, event, brand, dll.), dan konsep desain pilihanmu: mulai dari Seamless Carousel, Editorial Clean Typography, Moody Cinematic, hingga Magazine Layout.",
  },
  {
    question: "Bagaimana kalau hasilnya belum sesuai? Bisa revisi berapa kali?",
    answer:
      "Kami memberikan garansi revisi tanpa batas sampai kamu benar-benar puas. Kamu bebas meminta penyesuaian tone warna, tata letak, tipografi, pembersihan objek, atau urutan slide sebelum desain di-ACC.",
  },
  {
    question: "Apa saja yang sudah termasuk dalam harga per slide?",
    answer:
      "Setiap order sudah termasuk color grading profesional yang hidup dan dramatis, perbaikan foto (cleanup objek mengganggu, koreksi warna, dan retouch detail), tipografi yang serasi dengan tema, serta tata letak feed atau story siap upload ke Instagram.",
  },
  {
    question:
      "Apa bedanya layanan Feed Carousel, Instastory, dan Add-On Footage?",
    answer:
      "Feed Carousel adalah desain swipe untuk postingan profil Instagram (tarif mulai Rp 12.000 hingga Rp 15.000/slide, semakin banyak slide semakin hemat, tersedia rekomendasi 5/10/15/20 slide atau custom). Instastory adalah desain vertikal 9:16 untuk story IG (Rp 15.000/story). Sedangkan Add-On Footage (+Rp 15.000 Flat Fee untuk semua foto) memberikan seluruh file foto mentah yang sudah di-color grading secara terpisah.",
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
    `Halo Mindaooo (${settings.brand_name || "ALAMDA CREACTIVE STUDIO"})! Saya mau tanya-tanya dulu sebelum order desain.`
  );

  return (
    <MotionSection
      id="faq"
      className="flex min-h-0 scroll-mt-16 flex-col justify-center bg-[#FBFBFD] py-10 transition-colors duration-300 dark:bg-[#1C1C1C] sm:py-12 lg:min-h-[calc(100dvh-4rem)]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Sticky Left Column: Heading + Direct Consultation */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E6E73] dark:text-[#8E8E93]">
                Pertanyaan Umum
              </p>
              <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.03em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-4xl">
                Ada Pertanyaan? Kami Jawab.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#6E6E73] dark:text-zinc-400 sm:text-base">
                Info lengkap seputar sistem tanpa DP, antrean dan layanan Fast
                Track, revisi tanpa batas, hingga cara kirim foto.
              </p>

              <div className="liquid-glass-card mt-8 rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-white">
                  Masih punya pertanyaan lain?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6E6E73] dark:text-zinc-400">
                  Konsultasi gratis soal konsep, jumlah slide, atau kebutuhan
                  khususmu langsung bersama Mindaooo.
                </p>
                <a
                  href={waAskUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-glass-btn-primary mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white sm:text-[13px]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Tanya Mindaooo di WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Clean Apple Accordion List */}
          <div className="space-y-2.5 lg:col-span-8">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={item.question}
                  className="liquid-glass-card overflow-hidden rounded-2xl transition-colors duration-200"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
                  >
                    <span className="text-sm font-semibold leading-snug text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-[15px]">
                      {item.question}
                    </span>
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5F5F7] text-[#1D1D1F] transition-transform duration-200 dark:bg-white/[0.08] dark:text-white",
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
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-black/[0.06] px-5 pb-5 pt-3.5 text-sm leading-relaxed text-[#6E6E73] dark:border-white/[0.08] dark:text-zinc-300 sm:px-6 sm:pb-6">
                          {item.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </MotionSection>
  );
}
