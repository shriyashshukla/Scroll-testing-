"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Navbar } from "@/components/Navbar";
import { UP_DISTRICTS, UP_MAP_VIEWBOX } from "./upMapData";
import { LucknowDebugPanel, LucknowDebugState } from "./LucknowDebugPanel";
import "./lucknow.css";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface StorePhoto {
  id: number;
  title: string;
  subtitle: string;
  src: string;
}

const STORE_BASE_PHOTOS: StorePhoto[] = [
  { id: 16, title: "Main Gallery Walkthrough", subtitle: "Flagship Art & Decor Store • Lucknow", src: "/store/store-16.jpg" },
  { id: 5, title: "Exhibition Hall & Collections", subtitle: "Framed Works, Sculptures & Lighting", src: "/store/store-5.jpg" },
  { id: 12, title: "Curated Easel & Wall Displays", subtitle: "Original Paintings & Modern Prints", src: "/store/store-12.jpg" },
  { id: 3, title: "Wildlife & Ceramic Shelves", subtitle: "Framed Prints & Handcrafted Planters", src: "/store/store-3.jpg" },
  { id: 8, title: "Fine Art Photography Grid", subtitle: "Architectural & Landscape Editions", src: "/store/store-8.jpg" },
  { id: 14, title: "Nature & Wildlife Series", subtitle: "Signed Fine Art Collector Frames", src: "/store/store-14.jpg" },
  { id: 1, title: "Artist Consultation Lounge", subtitle: "Original Canvases & Textile Cushions", src: "/store/store-1.jpg" },
  { id: 6, title: "Equestrian Canvas Feature Wall", subtitle: "Large-Format Art & Living Space Styling", src: "/store/store-6.jpg" },
  { id: 10, title: "Panoramas & Red Gallery Bays", subtitle: "Devotional, Floral & Heritage Works", src: "/store/store-10.jpg" },
  { id: 2, title: "Visitors Exploring Collections", subtitle: "Framed Miniatures & Print Editions", src: "/store/store-2.jpg" },
  { id: 4, title: "Storefront Curations", subtitle: "Handpicked Wall Art & Decor Pieces", src: "/store/store-4.jpg" },
  { id: 7, title: "Home Textiles & Wall Hangings", subtitle: "Embroidered Cushions & Quilts Section", src: "/store/store-7.jpg" },
  { id: 9, title: "Collector Preview Floor", subtitle: "Custom Framing & Interactive Catalog", src: "/store/store-9.jpg" },
  { id: 11, title: "Studio Lighting & Red Accents", subtitle: "Warm Bamboo Pendants & Track Gallery", src: "/store/store-11.jpg" },
  { id: 13, title: "Close-Up Artworks & Framing", subtitle: "Gallery-Grade Mounting & Finishes", src: "/store/store-13.jpg" },
  { id: 15, title: "Portrait & Contemporary Corner", subtitle: "Minimalist & Pop Art Selection", src: "/store/store-15.jpg" },
  { id: 17, title: "Full Flagship Store Overview", subtitle: "Art & Decor Store • Lucknow, Uttar Pradesh", src: "/store/store-17.jpg" },
];

// 21 cards = 3 even masonry columns (all 17 unique store photos + 4 gallery highlights)
const GALLERY_CARDS: (StorePhoto & { keyId: string })[] = [
  ...STORE_BASE_PHOTOS.map((p) => ({ ...p, keyId: `primary-${p.id}` })),
  ...STORE_BASE_PHOTOS.slice(0, 4).map((p) => ({ ...p, keyId: `encore-${p.id}` })),
];

const LUCKNOW_LETTERS = ["L", "U", "C", "K", "N", "O", "W"];

export const LucknowCity: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const flowRef = useRef<HTMLDivElement>(null);
  const runwayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [debugState, setDebugState] = useState<LucknowDebugState>({
    progress: 0,
    hoveredDistrict: null,
    galleryUnlocked: true,
    isManualOverride: false,
    manualProgress: 0,
  });

  // Handle manual timeline scrubbing from the Inspector HUD
  useEffect(() => {
    const tl = timelineRef.current;
    const st = scrollTriggerRef.current;
    if (!tl || !st) return;

    if (debugState.isManualOverride) {
      st.disable(false);
      tl.progress(debugState.manualProgress);
    } else {
      st.enable(false);
    }
  }, [debugState.isManualOverride, debugState.manualProgress]);

  useEffect(() => {
    const root = rootRef.current;
    const flowEl = flowRef.current;
    const runwayEl = runwayRef.current;
    const cityContent = contentRef.current;
    if (!root || !flowEl || !runwayEl || !cityContent) return;

    // Reset page scroll to top on mount so the opening hero title always plays cleanly
    window.scrollTo(0, 0);

    // =========================================================================
    // 1. PRELOAD IMAGES (replaces external imagesLoaded package cleanly)
    // =========================================================================
    const imgElements = Array.from(root.querySelectorAll<HTMLImageElement>(".lucknow-card img"));
    let settled = false;

    const unlockPage = () => {
      if (settled) return;
      settled = true;
      setIsLoading(false);
      ScrollTrigger.refresh();
    };

    const imagePromises = imgElements.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) return resolve();
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        })
    );

    // =========================================================================
    // 2. INTERSECTION OBSERVER — Grayscale -> Full Color on viewport scroll
    // Observe the .lucknow-card containers against the window viewport so
    // every single store photo animates into full color as the user scrolls.
    // =========================================================================
    const cards = Array.from(root.querySelectorAll<HTMLElement>(".lucknow-card"));

    const revealVisibleCards = () => {
      const vh = window.innerHeight;
      cards.forEach((card) => {
        const img = card.querySelector<HTMLImageElement>("img");
        if (!img) return;
        const rect = card.getBoundingClientRect();
        if (rect.bottom > -150 && rect.top < vh + 220) {
          img.style.opacity = "1";
          img.style.filter = "grayscale(0)";
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const img = entry.target.querySelector<HTMLImageElement>("img");
          if (!img) return;
          if (entry.isIntersecting) {
            img.style.opacity = "1";
            img.style.filter = "grayscale(0)";
          } else {
            img.style.opacity = "0.7";
            img.style.filter = "grayscale(0.85)";
          }
        });
      },
      { root: null, rootMargin: "200px 0px", threshold: 0.01 }
    );
    cards.forEach((card) => observer.observe(card));
    // Also run a reveal pass right when cards finish loading
    Promise.all(imagePromises).then(() => {
      unlockPage();
      revealVisibleCards();
    });

    // Safety fallback so a slow/blocked image never locks scroll
    const loadingFallback = window.setTimeout(() => {
      unlockPage();
      revealVisibleCards();
    }, 1600);

    window.addEventListener("scroll", revealVisibleCards, { passive: true });

    // =========================================================================
    // 3. GSAP TIMELINE + SCROLLTRIGGER (Uttar Pradesh 75-district SVG draw)
    // =========================================================================
    const ctx = gsap.context(() => {
      const introPaths = gsap.utils.toArray<SVGPathElement>(".lucknow-intro svg.up-map-svg path");
      const lucknowPath = "#UP-Lucknow";
      const otherPaths = ".lucknow-intro svg.up-map-svg path:not(#UP-Lucknow)";

      // Set exact stroke-dasharray / stroke-dashoffset per district path length
      // so both tiny districts (Shamli) and large ones (Lakhimpur Kheri) draw smoothly
      introPaths.forEach((p) => {
        const len = Math.max(Math.ceil(p.getTotalLength()), 200);
        p.style.strokeDasharray = `${len}`;
        p.style.strokeDashoffset = `${len}`;
      });

      const intro = gsap.timeline({ paused: true });
      timelineRef.current = intro;

      intro
        // Phase 1 ("intro"): Hero title slides out, scroll cue fades, UP SVG enters
        .to(
          ".lucknow-title span",
          {
            duration: 2,
            x: 100,
            stagger: 0.3,
            opacity: 0,
          },
          "intro"
        )
        .to(".lucknow-scroll", { y: 50, opacity: 0, duration: 3 }, "intro")
        .from(
          ".lucknow-intro svg.up-map-svg",
          {
            x: -100,
            opacity: 0,
            duration: 2,
          },
          "intro+=0.2"
        )
        // Phase 2: All 75 UP districts draw in with staggered stroke-dashoffset
        .to(
          introPaths,
          {
            strokeDashoffset: 0,
            stagger: 0.04,
            fill: "rgba(255,255,255,0.025)",
            duration: 3,
          },
          "intro+=0.5"
        )
        // Phase 3 ("lko"): Lucknow turns bright red; other 74 UP districts dim; letters stagger in
        .to(
          lucknowPath,
          {
            duration: 2.5,
            stroke: "#ef4444",
            fill: "#ef4444",
          },
          "lko"
        )
        .to(
          ".lucknow-intro-text span",
          {
            y: 0,
            opacity: 1,
            stagger: 0.22,
            duration: 2,
          },
          "lko-=0.15"
        )
        .to(
          otherPaths,
          {
            opacity: 0.35,
            duration: 2.5,
          },
          "lko-=0.15"
        )
        // Phase 4 ("dock"): Lift "LUCKNOW" gently above center so the gallery rises cleanly below it
        .to(
          ".lucknow-intro-text",
          {
            duration: 2.2,
            top: "24vh",
            y: 0,
          },
          "dock"
        );

      const st = ScrollTrigger.create({
        animation: intro,
        scrub: 0.9,
        trigger: flowEl,
        start: "top top",
        end: () => `+=${Math.max(runwayEl.offsetHeight, Math.round(window.innerHeight * 0.95))}`,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          setDebugState((prev) => ({
            ...prev,
            progress: self.progress,
            manualProgress: prev.isManualOverride ? prev.manualProgress : self.progress,
          }));
        },
        onLeave: () => {
          revealVisibleCards();
          setDebugState((prev) => ({ ...prev, galleryUnlocked: true }));
        },
      });

      scrollTriggerRef.current = st;
      ScrollTrigger.refresh();
    }, root);

    return () => {
      window.clearTimeout(loadingFallback);
      window.removeEventListener("scroll", revealVisibleCards);
      observer.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <div ref={rootRef} className="lucknow-page">
      <Navbar />

      {/* Loading Screen */}
      {isLoading && (
        <div className="lucknow-loading">
          <div className="lds-ripple">
            <div />
            <div />
          </div>
          <span>Please wait..</span>
        </div>
      )}

          {/* Sticky UP Map + LUCKNOW Reveal leading directly into Sliding Store Gallery */}
          <div ref={flowRef} className="lucknow-flow">
            <section className="lucknow-intro">
              <div className="lucknow-intro-stage">
                {/* Opening Hero Title */}
                <div className="lucknow-title">
                  <span>A QUICK LOOK — OUR STORE</span>
                  <span>AT LUCKNOW</span>
                  <span>IN UTTAR PRADESH</span>
                </div>

                  {/* Bottom Scroll Prompt */}
                  <div className="lucknow-scroll">
                    <svg
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="8 12 12 16 16 12" />
                      <line x1="12" y1="8" x2="12" y2="16" />
                    </svg>
                    <span className="text-[10px] font-mono tracking-widest uppercase text-zinc-400">
                      Scroll to locate our Lucknow store
                    </span>
                  </div>

                  {/* Authentic 75-District Uttar Pradesh Vector Map */}
                  <svg
                    className="up-map-svg"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox={UP_MAP_VIEWBOX}
                    aria-label="Map of Uttar Pradesh highlighting Lucknow"
                  >
                    <g id="uttar-pradesh">
                      {UP_DISTRICTS.map((district) => (
                        <path
                          key={district.id}
                          id={district.id}
                          data-name={district.name}
                          aria-label={`${district.name}, Uttar Pradesh`}
                          d={district.d}
                          onMouseEnter={() =>
                            setDebugState((prev) => ({ ...prev, hoveredDistrict: district.name }))
                          }
                          onMouseLeave={() =>
                            setDebugState((prev) => ({ ...prev, hoveredDistrict: null }))
                          }
                        />
                      ))}
                    </g>
                  </svg>

            {/* Staggered "LUCKNOW" Letters */ }
                      < div className = "lucknow-intro-text" aria - label= "Lucknow" >
                      {
                        LUCKNOW_LETTERS.map((letter, idx) => (
                          <span key={idx}>{letter}</span>
                        ))
                      }
              </div>
          </div>
      </section>

        {/* Exact runway for UP Map draw + LUCKNOW reveal; photos slide in right at 95vh */}
        <div ref={runwayRef} className="h-[95vh] pointer-events-none" aria-hidden="true" />

        {/* Normal-Flow 3-Column Store Masonry Gallery (slides right up over sticky map) */}
        <section ref={contentRef} className="lucknow-content">
          <div className="max-w-[1200px] mx-auto mb-6 pt-2 pb-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-red-400">
                Flagship Gallery &amp; Decor Experience Center
              </p>
              <h2 className="text-lg md:text-2xl font-semibold text-white tracking-wide">
                Our Store at Lucknow, Uttar Pradesh
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full bg-zinc-900 border border-zinc-700/80 text-[11px] font-mono text-zinc-300">
              17 Store Views • Fine Art, Photography &amp; Decor
            </span>
          </div>

        <div className="lucknow-inner">
          {GALLERY_CARDS.map((photo) => (
            <figure key={photo.keyId} className="lucknow-card group">
              <img src={photo.src} alt={`${photo.title} — ${photo.subtitle}`} loading="eager" />
              <figcaption className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                <div className="text-xs font-semibold text-white tracking-wide">
                  {photo.title}
                </div>
                <div className="text-[10px] font-mono text-zinc-300">
                  {photo.subtitle}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>

      {/* Clean Footer */}
      <footer className="max-w-[1200px] mx-auto mt-14 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-zinc-500">
        <span>OUR STORE • LUCKNOW, UTTAR PRADESH</span>
        <span>NEXT.JS 16 • GSAP SCROLLTRIGGER • 75-DISTRICT UP SVG</span>
      </footer>
  </section>
      </div >

  {/* Interactive Inspector HUD */ }
  < LucknowDebugPanel
state = { debugState }
onChange = {(patch) => setDebugState((prev) => ({ ...prev, ...patch }))}
      />
    </div >
  );
};
