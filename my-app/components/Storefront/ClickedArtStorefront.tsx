"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { FRAME_CATALOG } from "@/components/PrintToFrame/config";

interface CategoryCardItem {
  id: string;
  category: "photos" | "artworks" | "prints" | "frames";
  label: string;
  title: string;
  meta: string;
  imageSrc: string;
  href?: string;
  studioProgress?: number;
}

const SHOWCASE_CARDS: CategoryCardItem[] = [
  {
    id: "card-landscapes",
    category: "photos",
    label: "Photography",
    title: "Golden Landscapes & Skies",
    meta: "High-res curated editions",
    imageSrc: "/artworks/artwork-16.jpg",
    studioProgress: 0.13,
  },
  {
    id: "card-creators",
    category: "photos",
    label: "Creators",
    title: "Authentic Field Photographers",
    meta: "Zero AI-generated imagery",
    imageSrc: "/storefront/photographer-field.jpg",
    href: "/lucknow",
  },
  {
    id: "card-fineart",
    category: "artworks",
    label: "Illustrations & Fine Art",
    title: "Vibrant Painterly Editions",
    meta: "310gsm cotton rag ready",
    imageSrc: "/artworks/artwork-13.jpg",
    studioProgress: 0.39,
  },
  {
    id: "card-framing",
    category: "frames",
    label: "Minimal & Framing",
    title: "Custom Hardwood Moulding",
    meta: "6 interactive 3D frame finishes",
    imageSrc: "/artworks/artwork-11.jpg",
    studioProgress: 0.985,
  },
];

const CONTENT_FILTER_OPTIONS = [
  { id: "all", label: "All content" },
  { id: "photos", label: "Photography" },
  { id: "artworks", label: "Fine Art" },
  { id: "prints", label: "Archival Prints" },
  { id: "frames", label: "Framed Editions" },
] as const;

type ContentFilterId = (typeof CONTENT_FILTER_OPTIONS)[number]["id"];

export const ClickedArtStorefront: React.FC = () => {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contentFilter, setContentFilter] = useState<ContentFilterId>("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [activeModal, setActiveModal] = useState<
    "pricing" | "signin" | "boards" | "visual-search" | null
  >(null);
  const [emailInput, setEmailInput] = useState("");
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);

  const selectedFilterLabel =
    CONTENT_FILTER_OPTIONS.find((opt) => opt.id === contentFilter)?.label ??
    "All content";

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SHOWCASE_CARDS.filter((item) => {
      const catMatch =
        contentFilter === "all" ||
        item.category === contentFilter ||
        (contentFilter === "prints" && item.category === "artworks");
      const queryMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [contentFilter, searchQuery]);

  const jumpToStudioStage = (progress = 0) => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
    window.dispatchEvent(
      new CustomEvent("clickedart:jump-studio", { detail: { progress } })
    );
  };

  const toggleSaveCard = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const gridEl = document.getElementById("storefront-showcase-grid");
    if (gridEl) {
      gridEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <section
      aria-label="ClickedArt front page storefront"
      className="relative w-full bg-white text-[#1e2325]"
      style={{
        fontFamily:
          'var(--font-clickedart-sans), ui-sans-serif, system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Top Dark Navigation Bar — matching reference slate header */}
      <header className="relative z-40 w-full h-[56px] sm:h-[58px] bg-[#0e1516] text-[#eff4f4] border-b border-white/[0.06]">
        <div className="h-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-7 flex items-center justify-between gap-4">
          {/* Left: ClickedArt stacked wordmark + category dropdown links */}
          <div className="flex items-center min-w-0">
            <Link
              href="/"
              className="flex flex-col leading-none shrink-0 group focus:outline-none"
            >
              <span className="text-[20px] sm:text-[21px] font-bold tracking-[-0.03em] text-white">
                ClickedArt
              </span>
              <span className="mt-[2px] text-[9.5px] font-normal tracking-[0.015em] text-[#aeb9b9] group-hover:text-white/80 transition-colors">
                by Indian Creators
              </span>
            </Link>

            {/* Primary Nav Items */}
            <nav
              aria-label="Primary storefront navigation"
              className="hidden lg:flex items-center ml-6 xl:ml-7 gap-4 xl:gap-5 text-[13.5px] font-normal text-[#edf2f2]"
            >
              {/* Dropdown helper buttons */}
              {[
                {
                  key: "photos",
                  label: "Photos",
                  items: [
                    { name: "Wildlife & Landscapes", action: () => setContentFilter("photos") },
                    { name: "Heritage & Architecture", href: "/lucknow" },
                    { name: "Perspective Gallery", href: "/perspective-zoom" },
                  ],
                },
                {
                  key: "artworks",
                  label: "Artworks",
                  items: [
                    { name: "Fine Art Editions", action: () => setContentFilter("artworks") },
                    { name: "Flora Study No. 05 (3D)", action: () => jumpToStudioStage(0) },
                    { name: "Browse Perspective Zoom", href: "/perspective-zoom" },
                  ],
                },
                {
                  key: "prints",
                  label: "Prints",
                  items: [
                    { name: "310gsm Cotton Rag Plotter", action: () => jumpToStudioStage(0.13) },
                    { name: "Conservation Green Backing", action: () => jumpToStudioStage(0.545) },
                    { name: "Museum UV Glazing", action: () => jumpToStudioStage(0.625) },
                  ],
                },
                {
                  key: "frames",
                  label: "Frames",
                  items: FRAME_CATALOG.slice(0, 4).map((frame) => ({
                    name: `${frame.name} — ${frame.patternLabel}`,
                    action: () => jumpToStudioStage(0.39),
                  })),
                },
              ].map((menu) => (
                <div
                  key={menu.key}
                  className="relative"
                  onMouseLeave={() =>
                    setOpenMenu((cur) => (cur === menu.key ? null : cur))
                  }
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenu((cur) => (cur === menu.key ? null : menu.key))
                    }
                    onMouseEnter={() => setOpenMenu(menu.key)}
                    aria-expanded={openMenu === menu.key}
                    className="inline-flex items-center gap-1 py-2 text-[#edf2f2] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{menu.label}</span>
                    <svg
                      className="w-3.5 h-3.5 text-[#b5c0c0]"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    >
                      <path d="M4.2 6.2 8 10l3.8-3.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>

                  {openMenu === menu.key && (
                    <div className="absolute left-0 top-full pt-1 w-60 z-50">
                      <div className="rounded-[4px] bg-[#141d1e] border border-white/12 shadow-2xl py-1.5">
                        {menu.items.map((item) =>
                          "href" in item && item.href ? (
                            <Link
                              key={item.name}
                              href={item.href}
                              onClick={() => setOpenMenu(null)}
                              className="block px-3.5 py-2 text-[12.5px] text-[#dfe7e7] hover:bg-white/10 hover:text-white transition-colors"
                            >
                              {item.name}
                            </Link>
                          ) : (
                            <button
                              key={item.name}
                              type="button"
                              onClick={() => {
                                item.action?.();
                                setOpenMenu(null);
                              }}
                              className="w-full text-left px-3.5 py-2 text-[12.5px] text-[#dfe7e7] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                            >
                              {item.name}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {/* Plain nav link matching Music placement */}
              <Link
                href="/lucknow"
                className="py-2 text-[#edf2f2] hover:text-white transition-colors whitespace-nowrap"
              >
                Lucknow
              </Link>

              {/* Highlighted AI-Tools position adapted to 3D Studio */}
              <div
                className="relative"
                onMouseLeave={() =>
                  setOpenMenu((cur) => (cur === "studio" ? null : cur))
                }
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu((cur) => (cur === "studio" ? null : "studio"))
                  }
                  onMouseEnter={() => setOpenMenu("studio")}
                  aria-expanded={openMenu === "studio"}
                  className="inline-flex items-center gap-1.5 py-2 text-[#edf2f2] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  {/* 4-point sparkle + mini sparkle SVG */}
                  <svg
                    className="w-4 h-4 text-white shrink-0"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M9.2 2.2 10.7 6.8 15.3 8.3 10.7 9.8 9.2 14.4 7.7 9.8 3.1 8.3 7.7 6.8Z" />
                    <path d="M15.6 12.2 16.2 14 18 14.6 16.2 15.2 15.6 17 15 15.2 13.2 14.6 15 14Z" />
                  </svg>
                  <span>3D Studio</span>
                  <svg
                    className="w-3.5 h-3.5 text-[#b5c0c0]"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    <path d="M4.2 6.2 8 10l3.8-3.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>

                {openMenu === "studio" && (
                  <div className="absolute left-0 top-full pt-1 w-64 z-50">
                    <div className="rounded-[4px] bg-[#141d1e] border border-white/12 shadow-2xl py-1.5">
                      <Link
                        href="/print-studio"
                        onClick={() => setOpenMenu(null)}
                        className="block px-3.5 py-2 text-[12.5px] font-semibold text-[#2dd4bf] hover:bg-white/10 transition-colors"
                      >
                        Open Print Studio Page →
                      </Link>
                      {[
                        { label: "01 • Plotter Print Reveal", p: 0.0 },
                        { label: "04 • Choose Custom Frame", p: 0.39 },
                        { label: "08 • Pack & Seal Crate", p: 0.72 },
                        { label: "09 • Doorstep Delivery", p: 0.845 },
                        { label: "10 • Hang in Living Room", p: 0.985 },
                      ].map((stage) => (
                        <button
                          key={stage.label}
                          type="button"
                          onClick={() => jumpToStudioStage(stage.p)}
                          className="w-full text-left px-3.5 py-2 text-[12.5px] text-[#dfe7e7] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                        >
                          {stage.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <span className="h-4 w-px bg-white/20 mx-0.5" aria-hidden="true" />

              {/* Resources dropdown */}
              <div
                className="relative"
                onMouseLeave={() =>
                  setOpenMenu((cur) => (cur === "resources" ? null : cur))
                }
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu((cur) => (cur === "resources" ? null : "resources"))
                  }
                  onMouseEnter={() => setOpenMenu("resources")}
                  aria-expanded={openMenu === "resources"}
                  className="inline-flex items-center gap-1 py-2 text-[#edf2f2] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Resources</span>
                  <svg
                    className="w-3.5 h-3.5 text-[#b5c0c0]"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    <path d="M4.2 6.2 8 10l3.8-3.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>

                {openMenu === "resources" && (
                  <div className="absolute left-0 top-full pt-1 w-56 z-50">
                    <div className="rounded-[4px] bg-[#141d1e] border border-white/12 shadow-2xl py-1.5">
                      <Link
                        href="/perspective-zoom"
                        onClick={() => setOpenMenu(null)}
                        className="block px-3.5 py-2 text-[12.5px] text-[#dfe7e7] hover:bg-white/10 hover:text-white"
                      >
                        01 / Perspective Zoom
                      </Link>
                      <Link
                        href="/lucknow"
                        onClick={() => setOpenMenu(null)}
                        className="block px-3.5 py-2 text-[12.5px] text-[#dfe7e7] hover:bg-white/10 hover:text-white"
                      >
                        02 / Lucknow Flagship Store
                      </Link>
                      <button
                        type="button"
                        onClick={() => jumpToStudioStage(0)}
                        className="w-full text-left px-3.5 py-2 text-[12.5px] text-[#dfe7e7] hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        Interactive 3D Print Studio
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </nav>
          </div>

          {/* Right: Pricing | Boards | Teal Sign in CTA */}
          <div className="flex items-center gap-3 sm:gap-4 text-[13.5px] font-normal text-[#edf2f2] shrink-0">
            <button
              type="button"
              onClick={() => setActiveModal("pricing")}
              className="hidden sm:inline-block hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Pricing
            </button>

            <span className="hidden sm:inline-block h-4 w-px bg-white/20" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setActiveModal("boards")}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <svg
                className="w-4 h-4 text-[#dfe7e7]"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <rect x="3.5" y="4.5" width="9" height="12" rx="1.2" />
                <path d="M6.5 2.8h8.2a1.2 1.2 0 0 1 1.2 1.2v10.5" strokeLinecap="round" />
                <path d="M6.2 7.5v5l1.8-1.3 1.8 1.3v-5Z" fill="currentColor" stroke="none" />
              </svg>
              <span className="hidden sm:inline">Boards</span>
              {savedIds.length > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-[#00a689] text-white font-semibold leading-none">
                  {savedIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveModal("signin")}
              className="px-3.5 sm:px-4 py-[7px] rounded-[3px] bg-[#00a689] hover:bg-[#009278] text-white text-[13px] sm:text-[13.5px] font-semibold leading-none transition-colors cursor-pointer whitespace-nowrap"
            >
              {signedInEmail ? "Studio Member" : "Sign in"}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-1.5 rounded border border-white/15 text-white hover:bg-white/10 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
                {mobileMenuOpen ? (
                  <path d="M5 5l10 10M15 5 5 15" strokeLinecap="round" />
                ) : (
                  <path d="M3 5.5h14M3 10h14M3 14.5h14" strokeLinecap="round" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden absolute inset-x-0 top-full bg-[#0e1516] border-b border-white/15 px-4 py-3 space-y-2 shadow-xl z-50">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => jumpToStudioStage(0)}
                className="text-left px-3 py-2 rounded bg-white/5 hover:bg-white/10 text-white cursor-pointer"
              >
                ✦ 3D Print Studio
              </button>
              <Link
                href="/lucknow"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded bg-white/5 hover:bg-white/10 text-white"
              >
                Lucknow Store
              </Link>
              <Link
                href="/perspective-zoom"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded bg-white/5 hover:bg-white/10 text-white"
              >
                Perspective Zoom
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setActiveModal("pricing");
                }}
                className="text-left px-3 py-2 rounded bg-white/5 hover:bg-white/10 text-white cursor-pointer"
              >
                Prints &amp; Pricing
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Full-Bleed Scenic Hero Banner */}
      <div className="relative w-full h-[53vh] min-h-[370px] max-h-[465px] overflow-hidden bg-[#142022] flex flex-col">
        <img
          src="/storefront/hero-vista.jpg"
          alt="ClickedArt curated scenic overlook photography"
          className="absolute inset-0 w-full h-full object-cover object-[50%_62%] select-none pointer-events-none"
        />

        {/* Atmospheric contrast gradients so white headline matches screenshot crispness */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0b1315]/40 via-[#0d191c]/22 to-[#0b1315]/32 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 64% 58% at 50% 56%, rgba(12, 23, 27, 0.56) 0%, rgba(12, 23, 27, 0.24) 62%, transparent 100%)",
          }}
        />

        {/* Top-Positioned Crisp White Search Bar (matching reference alignment) */}
        <div className="relative z-20 w-full max-w-[1392px] mx-auto px-3 sm:px-6 pt-3 sm:pt-3.5">
          <form
            onSubmit={handleSearchSubmit}
            className="w-full h-[46px] sm:h-[52px] bg-white rounded-[2px] shadow-[0_4px_18px_rgba(0,0,0,0.2)] flex items-stretch relative"
          >
            {/* Left Filter Dropdown Segment */}
            <div className="relative shrink-0 border-r border-[#e2e5e6]">
              <button
                type="button"
                onClick={() => setFilterOpen((v) => !v)}
                aria-expanded={filterOpen}
                className="h-full w-auto sm:w-[152px] px-2.5 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-2 text-[12.5px] sm:text-[13px] font-medium text-[#222829] hover:bg-[#f6f8f8] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
                  <svg
                    className="w-4 h-4 text-[#232829] shrink-0"
                    viewBox="0 0 18 18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    aria-hidden="true"
                  >
                    <rect x="2.2" y="2.2" width="5.2" height="5.2" rx="1" />
                    <rect x="10.6" y="2.2" width="5.2" height="5.2" rx="1" />
                    <rect x="2.2" y="10.6" width="5.2" height="5.2" rx="1" />
                    <rect x="10.6" y="10.6" width="5.2" height="5.2" rx="1" />
                  </svg>
                  <span className="sm:hidden">
                    {contentFilter === "all" ? "All" : selectedFilterLabel}
                  </span>
                  <span className="hidden sm:inline">{selectedFilterLabel}</span>
                </span>
                <svg
                  className="w-3.5 h-3.5 text-[#3f4648] shrink-0"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                >
                  <path d="M4.2 6.2 8 10l3.8-3.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              {filterOpen && (
                <div className="absolute left-0 top-full mt-1 w-48 bg-white rounded-[3px] border border-zinc-200 shadow-xl py-1 z-40">
                  {CONTENT_FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setContentFilter(opt.id);
                        setFilterOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-[13px] cursor-pointer transition-colors ${
                        contentFilter === opt.id
                          ? "bg-[#eef7f6] text-[#028675] font-semibold"
                          : "text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Center Search Input */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search photos, fine art & prints"
              aria-label="Search photos, fine art and custom prints"
              className="flex-1 min-w-0 h-full px-3 sm:px-4 text-[13px] sm:text-[14.5px] font-normal text-[#1e2325] placeholder:text-[#666e71] bg-transparent outline-none"
            />

            {/* Right Visual Search Button */}
            <button
              type="button"
              onClick={() => setActiveModal("visual-search")}
              className="shrink-0 w-[76px] sm:w-[126px] border-l border-[#e2e5e6] px-1.5 sm:px-2 flex flex-col items-center justify-center text-center text-[#2c3234] hover:bg-[#f4f7f7] transition-colors cursor-pointer"
            >
              <svg
                className="w-[18px] h-[16px] sm:w-[19px] sm:h-[17px] text-[#232829] mb-0.5"
                viewBox="0 0 22 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                aria-hidden="true"
              >
                <rect x="1.5" y="2.5" width="14" height="12" rx="1.6" />
                <circle cx="5.5" cy="6.6" r="1.3" />
                <path d="m2.5 12.6 4.2-3.8 3.2 2.9 2.2-1.9 2.4 2.8" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M18.2 1.8v5.4M15.8 4.1 18.2 1.7l2.4 2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sm:hidden text-[9.5px] leading-[1.1] font-medium">
                By image
              </span>
              <span className="hidden sm:block text-[10px] leading-[1.12] font-medium">
                Search by image
              </span>
              <span className="hidden sm:block text-[9.5px] leading-[1.1] text-[#4b5356]">
                or studio
              </span>
            </button>
          </form>
        </div>

        {/* Center Hero Headline, Subtitle & Action Button */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-4 sm:px-8 pb-5 sm:pb-7">
          <h1 className="text-[26px] sm:text-[34px] md:text-[38px] font-semibold tracking-[-0.015em] text-white leading-[1.16] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] max-w-3xl">
            Curated imagery, always Creator made
          </h1>
          <p className="mt-2 sm:mt-2.5 text-[13.5px] sm:text-[15.5px] font-normal text-white/95 tracking-[-0.004em] drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)] max-w-2xl">
            ClickedArt empowers real photographers and fine artists across India.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => jumpToStudioStage(0)}
              className="px-5 py-[9px] rounded-[3px] border border-white/85 bg-black/15 hover:bg-white/15 backdrop-blur-[2px] text-white text-[13px] sm:text-[13.5px] font-medium tracking-[0.005em] transition-all cursor-pointer"
            >
              Learn more
            </button>
            <Link
              href="/print-studio"
              className="px-5 py-[9px] rounded-[3px] border border-[#00a689] bg-[#00a689] hover:bg-[#009278] text-white text-[13px] sm:text-[13.5px] font-semibold tracking-[0.005em] shadow-md transition-all cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>Explore Page</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        {/* Bottom-Right Subtle Attribution ID */}
        <span className="hidden sm:block absolute right-4 bottom-2.5 z-10 text-[11px] font-normal text-white/85 drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)] select-none">
          #CA-21973546, clickedart
        </span>
      </div>

      {/* Lower White Storefront Band + 4-Card Category Shelf */}
      <div className="w-full bg-white text-[#1e2325] pt-8 sm:pt-10 pb-8 sm:pb-10 px-4 sm:px-6 lg:px-8 border-b border-[#e9eced]">
        <div className="max-w-[1340px] mx-auto">
          {/* Two-Line Centered Editorial Value Prop */}
          <div className="text-center max-w-4xl mx-auto">
            <h2 className="text-[20px] sm:text-[24px] md:text-[27px] font-normal tracking-[-0.012em] text-[#1f2426] leading-[1.3]">
              Find high-quality visuals, at the right price.{" "}
              <button
                type="button"
                onClick={() => setActiveModal("pricing")}
                className="text-[#028771] hover:text-[#006958] hover:underline font-normal inline-flex items-center cursor-pointer transition-colors"
              >
                View prints and pricing
                <span className="ml-1 text-[22px] leading-none" aria-hidden="true">
                  ›
                </span>
              </button>
            </h2>
            <p className="mt-2 text-[13.5px] sm:text-[14.5px] text-[#3c4347] font-normal">
              Choose with confidence from{" "}
              <strong className="font-semibold text-[#1f2426]">
                genuine creator photography
              </strong>{" "}
              crafted for{" "}
              <strong className="font-semibold text-[#1f2426]">
                archival framing
              </strong>
            </p>
          </div>

          {/* 4-Column Rounded Card Showcase */}
          <div
            id="storefront-showcase-grid"
            className="mt-7 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {filteredCards.map((card) => {
              const isSaved = savedIds.includes(card.id);
              const handleCardClick = () => {
                if (typeof card.studioProgress === "number") {
                  jumpToStudioStage(card.studioProgress);
                }
              };

              return (
                <div key={card.id} className="group flex flex-col">
                  <div
                    onClick={card.href ? undefined : handleCardClick}
                    className="relative aspect-[16/10] rounded-[6px] overflow-hidden bg-[#f3f5f6] cursor-pointer shadow-[0_1px_3px_rgba(0,0,0,0.06)] hover:shadow-[0_10px_24px_rgba(0,0,0,0.12)] transition-shadow duration-300"
                  >
                    {card.href ? (
                      <Link href={card.href} className="block w-full h-full">
                        <img
                          src={card.imageSrc}
                          alt={card.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </Link>
                    ) : (
                      <img
                        src={card.imageSrc}
                        alt={card.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    )}

                    {/* Subtle Save-to-Board button visible on hover or if saved */}
                    <button
                      type="button"
                      onClick={(e) => toggleSaveCard(card.id, e)}
                      aria-label={isSaved ? `Remove ${card.title} from boards` : `Save ${card.title} to boards`}
                      className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-[3px] text-[11px] font-semibold backdrop-blur-sm transition-all cursor-pointer ${
                        isSaved
                          ? "bg-[#00a689] text-white opacity-100"
                          : "bg-black/55 text-white opacity-0 group-hover:opacity-100 hover:bg-black/75"
                      }`}
                    >
                      {isSaved ? "Saved" : "+ Board"}
                    </button>
                  </div>

                  {/* Clean Metadata Caption sitting cleanly below image thumbnail */}
                  <div className="mt-2.5 flex items-baseline justify-between gap-2 px-0.5">
                    <div>
                      <p className="text-[13.5px] font-semibold text-[#1e2325]">
                        {card.title}
                      </p>
                      <p className="text-[12px] text-[#5c6467]">{card.meta}</p>
                    </div>
                    {card.href ? (
                      <Link
                        href={card.href}
                        className="text-[12px] font-medium text-[#028771] hover:underline shrink-0"
                      >
                        Visit ›
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={handleCardClick}
                        className="text-[12px] font-medium text-[#028771] hover:underline shrink-0 cursor-pointer"
                      >
                        Preview 3D ›
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Seamless Interactive Bridge to the 10-Stage 3D Print-to-Frame Experience Below */}
          <div className="mt-8 pt-6 border-t border-[#eef0f2] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-center sm:text-left">
              <span className="inline-flex items-center px-2.5 py-1 rounded-[3px] bg-[#0e1516] text-white text-[11px] font-semibold tracking-wide uppercase">
                Interactive 3D
              </span>
              <p className="text-[13.5px] text-[#3c4347]">
                Scroll down to watch fine art print on cotton rag, lock into walnut &amp; gold frames, ship to doorstep, and hang in 3D.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => jumpToStudioStage(0)}
                className="px-4 py-2 rounded-[3px] bg-[#00a689] hover:bg-[#008e75] text-white text-[13px] font-semibold transition-colors cursor-pointer"
              >
                Launch 3D Studio ↓
              </button>
              <Link
                href="/perspective-zoom"
                className="px-4 py-2 rounded-[3px] border border-[#d5dadb] hover:bg-[#f6f8f8] text-[#1e2325] text-[13px] font-medium transition-colors"
              >
                Perspective Zoom
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Lightweight Interactive Storefront Modals (Pricing / Boards / Visual Search / Sign in) */}
      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-lg rounded-[6px] bg-white text-[#1e2325] shadow-2xl border border-zinc-200 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <h3 className="text-[18px] font-semibold">
                {activeModal === "pricing" && "ClickedArt Archival Prints & Framing Pricing"}
                {activeModal === "boards" && "Saved Curated Boards"}
                {activeModal === "visual-search" && "Search by Image Style"}
                {activeModal === "signin" && "ClickedArt Collector & Creator Access"}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Close modal"
                className="p-1 text-zinc-500 hover:text-zinc-900 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {activeModal === "pricing" && (
              <div className="mt-4 space-y-3 text-[13.5px]">
                <div className="p-3.5 rounded-[4px] border border-zinc-200 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">Digital Creator License</p>
                    <p className="text-zinc-600 text-[12px]">High-resolution photography &amp; vector artwork download</p>
                  </div>
                  <span className="font-semibold text-[#028771]">Rs 1,299</span>
                </div>
                <div className="p-3.5 rounded-[4px] border border-[#00a689] bg-[#f3fbf9] flex items-center justify-between">
                  <div>
                    <p className="font-semibold">310gsm Cotton Rag Print Only</p>
                    <p className="text-zinc-600 text-[12px]">12-color archival pigment plot with acid-free matting</p>
                  </div>
                  <span className="font-semibold text-[#028771]">Rs 3,499</span>
                </div>
                <div className="p-3.5 rounded-[4px] border border-zinc-200 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">Hardwood Framed + Museum Glass</p>
                    <p className="text-zinc-600 text-[12px]">Hand-joined walnut, rosewood, or 24k gold moulding with crate delivery</p>
                  </div>
                  <span className="font-semibold text-[#028771]">Rs 6,850</span>
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal(null);
                      jumpToStudioStage(0.39);
                    }}
                    className="px-4 py-2 rounded-[3px] bg-[#00a689] hover:bg-[#008e75] text-white text-[13px] font-semibold cursor-pointer"
                  >
                    Customize Frame in 3D Studio
                  </button>
                </div>
              </div>
            )}

            {activeModal === "boards" && (
              <div className="mt-4 space-y-3 text-[13.5px]">
                {savedIds.length === 0 ? (
                  <p className="text-zinc-600">
                    No artworks saved yet. Hover any showcase card below and click{" "}
                    <strong>+ Board</strong> to curate your shortlist.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {SHOWCASE_CARDS.filter((c) => savedIds.includes(c.id)).map((c) => (
                      <li
                        key={c.id}
                        className="flex items-center justify-between p-2.5 rounded border border-zinc-200"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={c.imageSrc}
                            alt={c.title}
                            className="w-12 h-8 rounded object-cover"
                          />
                          <div>
                            <p className="font-semibold text-[13px]">{c.title}</p>
                            <p className="text-[11.5px] text-zinc-500">{c.label}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => toggleSaveCard(c.id, e)}
                          className="text-xs text-red-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeModal === "visual-search" && (
              <div className="mt-4 space-y-3 text-[13.5px]">
                <p className="text-zinc-600">
                  Pick a visual finish or mood to filter ClickedArt’s creator catalog right away:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Warm Landscapes", query: "Landscapes", filter: "photos" as const },
                    { label: "Field Photographers", query: "Photographer", filter: "photos" as const },
                    { label: "Botanical & Wildlife Art", query: "Vibrant", filter: "artworks" as const },
                    { label: "Hardwood Mouldings", query: "Hardwood", filter: "frames" as const },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setContentFilter(preset.filter);
                        setSearchQuery(preset.query);
                        setActiveModal(null);
                      }}
                      className="p-2.5 text-left rounded border border-zinc-200 hover:border-[#00a689] hover:bg-[#f3fbf9] font-medium cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeModal === "signin" && (
              <form
                className="mt-4 space-y-3 text-[13.5px]"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (emailInput.trim()) {
                    setSignedInEmail(emailInput.trim());
                    setActiveModal(null);
                  }
                }}
              >
                <label className="block text-[12.5px] font-medium text-zinc-700">
                  Email address
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="collector@clickedart.com"
                    className="mt-1 w-full px-3 py-2 rounded-[3px] border border-zinc-300 outline-none focus:border-[#00a689]"
                  />
                </label>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 rounded-[3px] border border-zinc-300 text-zinc-700 text-[13px] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-[3px] bg-[#00a689] hover:bg-[#008e75] text-white text-[13px] font-semibold cursor-pointer"
                  >
                    Continue
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
