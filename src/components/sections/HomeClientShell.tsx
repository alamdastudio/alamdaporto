"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Portfolio, PortfolioCategory, Testimonial } from "@/types/database";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { SpatialChapterRail } from "@/components/ui/SpatialChapterRail";
import { HeroSection } from "@/components/sections/HeroSection";
import { AutoPlayShowcaseIntro } from "@/components/sections/AutoPlayShowcaseIntro";
import { PortfolioGridSection } from "@/components/sections/PortfolioGridSection";
import { HowToOrderSection } from "@/components/sections/HowToOrderSection";
import {
  PricingSection,
  SelectedOrderPreset,
} from "@/components/sections/PricingSection";
import { AboutTestimonialsSection } from "@/components/sections/AboutTestimonialsSection";
import { FaqSection } from "@/components/sections/FaqSection";
import { OrderFormModal } from "@/components/order/OrderFormModal";
import { PortfolioFormModal } from "@/components/admin/PortfolioFormModal";

interface HomeClientShellProps {
  initialPortfolios: Portfolio[];
  initialTestimonials: Testimonial[];
  initialIsAdmin?: boolean;
  storageMode?: "supabase" | "redis" | "local" | "vercel_ephemeral";
}

export function HomeClientShell({
  initialPortfolios,
  initialTestimonials,
  initialIsAdmin = false,
  storageMode = "local",
}: HomeClientShellProps) {
  const router = useRouter();
  const [portfolios, setPortfolios] = useState<Portfolio[]>(initialPortfolios);
  const [testimonials, setTestimonials] =
    useState<Testimonial[]>(initialTestimonials);
  const [isAdmin, setIsAdmin] = useState<boolean>(initialIsAdmin);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPortfolio, setEditingPortfolio] = useState<Portfolio | null>(
    null
  );
  const [toast, setToast] = useState("");
  const [selectedOrderPreset, setSelectedOrderPreset] =
    useState<SelectedOrderPreset>({
      serviceType: "feed",
      quantity: 10,
      includeAddon: false,
    });
  const [selectedOrderCategory, setSelectedOrderCategory] = useState<
    PortfolioCategory | undefined
  >(undefined);
  const [orderModalOpen, setOrderModalOpen] = useState(false);

  // Auto-open pop-up order modal when navigated via /?order=1 from subpages
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("order") === "1") {
      setOrderModalOpen(true);
      params.delete("order");
      const nextUrl =
        window.location.pathname +
        (params.toString() ? `?${params.toString()}` : "") +
        window.location.hash;
      window.history.replaceState({}, "", nextUrl);
    }
  }, []);

  const handleOpenOrderModal = (
    preset?: SelectedOrderPreset,
    category?: PortfolioCategory
  ) => {
    if (preset) {
      setSelectedOrderPreset(preset);
    }
    setSelectedOrderCategory(category);
    setOrderModalOpen(true);
  };

  useEffect(() => {
    setPortfolios(initialPortfolios);
  }, [initialPortfolios]);

  useEffect(() => {
    setTestimonials(initialTestimonials);
  }, [initialTestimonials]);

  useEffect(() => {
    setIsAdmin(initialIsAdmin);
  }, [initialIsAdmin]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3500);
  };

  const handlePortfolioSaved = (
    saved: Portfolio & { _storage?: string },
    isEdit: boolean
  ) => {
    const isEphemeral =
      saved._storage === "vercel_ephemeral" ||
      storageMode === "vercel_ephemeral";
    if (saved.status === "published") {
      setPortfolios((prev) =>
        isEdit
          ? prev.map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...prev]
      );
      showToast(
        isEphemeral
          ? "Tersimpan sementara di Vercel (/tmp). Hubungkan Upstash Redis / Supabase agar permanen."
          : isEdit
          ? "Perubahan portofolio berhasil disimpan."
          : "Portofolio baru langsung tayang."
      );
    } else {
      if (isEdit) {
        setPortfolios((prev) => prev.filter((p) => p.id !== saved.id));
      }
      showToast(
        isEphemeral
          ? "Draft tersimpan sementara (/tmp). Hubungkan Upstash Redis / Supabase di Vercel agar permanen."
          : "Tersimpan sebagai Draft di Dashboard Admin."
      );
    }
    setModalOpen(false);
    setEditingPortfolio(null);
    router.refresh();
  };

  const handleDeletePortfolio = async (item: Portfolio) => {
    const confirmed = window.confirm(
      `Hapus portofolio "${item.title}"?`
    );
    if (!confirmed) return;

    const res = await fetch(`/api/portfolios/${item.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      showToast("Gagal menghapus portofolio.");
      return;
    }

    setPortfolios((prev) => prev.filter((p) => p.id !== item.id));
    showToast(`"${item.title}" dihapus.`);
    router.refresh();
  };

  // Tampilkan HANYA portofolio yang dicentang / dipilih Admin untuk Showcase Highlight (is_featured_hero)
  const featuredPortfolios = useMemo(() => {
    return portfolios.filter((p) => p.is_featured_hero);
  }, [portfolios]);

  return (
    <div className="min-h-screen bg-transparent">
      <Navbar
        isAdmin={isAdmin}
        onOpenOrder={() => handleOpenOrderModal()}
      />
      <SpatialChapterRail />
      <main>
        <HeroSection featuredPortfolios={featuredPortfolios} />
        <AutoPlayShowcaseIntro
          portfolios={portfolios}
          onOpenOrderModal={handleOpenOrderModal}
        />
        <PortfolioGridSection
          portfolios={portfolios}
          isAdmin={isAdmin}
          onOpenUpload={() => {
            setEditingPortfolio(null);
            setModalOpen(true);
          }}
          onEditPortfolio={(item) => {
            setEditingPortfolio(item);
            setModalOpen(true);
          }}
          onDeletePortfolio={handleDeletePortfolio}
          onOrderTheme={(cat) => handleOpenOrderModal(undefined, cat)}
        />
        <HowToOrderSection
          selectedPreset={selectedOrderPreset}
          onOpenOrderModal={() => handleOpenOrderModal()}
        />
        <PricingSection
          onSelectOrder={setSelectedOrderPreset}
          onOpenOrderModal={handleOpenOrderModal}
        />
        <AboutTestimonialsSection testimonials={testimonials} />
        <FaqSection />
      </main>
      <Footer />

      {/* Interactive Order Form & Calculator Pop-Up Modal */}
      <OrderFormModal
        isOpen={orderModalOpen}
        selectedPreset={selectedOrderPreset}
        initialCategory={selectedOrderCategory}
        onClose={() => setOrderModalOpen(false)}
      />

      {/* Admin Edit Portofolio Modal */}
      {isAdmin && modalOpen && (
        <PortfolioFormModal
          existingPortfolio={editingPortfolio}
          storageMode={storageMode}
          onClose={() => {
            setModalOpen(false);
            setEditingPortfolio(null);
          }}
          onSaved={handlePortfolioSaved}
        />
      )}

      {/* Floating Success Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-[#1D1D1F] px-5 py-3.5 text-sm font-semibold text-white shadow-2xl dark:border dark:border-white/15 dark:bg-[#1C1C20]">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
