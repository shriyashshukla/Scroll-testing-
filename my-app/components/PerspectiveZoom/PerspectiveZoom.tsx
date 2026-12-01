"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { Navbar } from "@/components/Navbar";
import { PerspectiveDebugPanel } from "./PerspectiveDebugPanel";
import { PerspectiveDebugState } from "./types";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/*
 * EXACT HTML STRUCTURE from the CodePen (translated to JSX):
 *
 * <div class="zoom-container">
 *   <h1 class="heading">...</h1>          ← nth-child(1)  ← NOT a zoom-item
 *   <div class="zoom-item" data-layer="2"> ← nth-child(2)
 *   <div class="zoom-item" data-layer="2"> ← nth-child(3)
 *   <div class="zoom-item" data-layer="1"> ← nth-child(4)
 *   <div class="zoom-item" data-layer="2"> ← nth-child(5)
 *   <div class="zoom-item" data-layer="3"> ← nth-child(6)
 *   <div class="zoom-item" data-layer="1"> ← nth-child(7)
 *   <div class="zoom-item" data-layer="3"> ← nth-child(8)
 *   <div class="zoom-item" data-layer="3"> ← nth-child(9)
 *   <div class="zoom-item" data-layer="1"> ← nth-child(10)
 *   <div class="zoom-item" data-layer="3"> ← nth-child(11)
 *   <div class="zoom-item" data-layer="2"> ← nth-child(12)
 *   <div class="zoom-item" data-layer="1"> ← nth-child(13)
 * </div>
 *
 * The CSS positions each item by nth-child selector:
 *   :nth-child(2) → left: 15vw; top: 21%;  width: 11.5vw;
 *   :nth-child(3) → left: 29%;  top: 15%;  width: 9.2vw;
 *   etc.
 */

/*
 * 17 ARTWORKS FROM: C:\Users\haris\OneDrive\Pictures\artworks
 *
 * Each artwork has a proper, individual representation:
 * - Hand-calibrated coordinates with GENEROUS GAPS (10vw+ between items).
 * - Distinct, elegant framed card with subtle badge (#01 through #17 + Parallax Layer).
 * - Calibrated widths (5.8vw - 7.2vw) so when GSAP zooms them up to 5x in 3D perspective,
 *   they fly outwards gracefully without overlapping or blocking the center heading.
 */
interface ZoomItemData {
  id: number;
  num: string;
  layer: 1 | 2 | 3;
  img: string;
  alt: string;
  style: React.CSSProperties;
}

const ZOOM_ITEMS: ZoomItemData[] = [
  // ── Outer Top (Far left, outer-mid, far right) ───────────────────────────
  {
    id: 16,
    num: "01",
    layer: 2,
    img: "/artworks/artwork-16.jpg",
    alt: "Van Gogh Wheatfield with Cypresses",
    style: { left: "2.5vw", top: "9vh", width: "11.5vw" },
  },
  {
    id: 1,
    num: "02",
    layer: 3,
    img: "/artworks/artwork-1.jpg",
    alt: "Clock Tower from Window",
    style: { left: "16.5vw", top: "6.5vh", width: "11vw" },
  },
  {
    id: 4,
    num: "03",
    layer: 2,
    img: "/artworks/artwork-4.jpg",
    alt: "Abstract Ink Strokes",
    style: { right: "16.5vw", top: "6.5vh", width: "9vw" },
  },
  {
    id: 12,
    num: "04",
    layer: 3,
    img: "/artworks/artwork-12.jpg",
    alt: "Matisse Floral Poster",
    style: { right: "2.5vw", top: "9vh", width: "9vw" },
  },

  // ── Mid-Field Upper (Brought into the mid zone for balanced composition) ──
  {
    id: 2,
    num: "05",
    layer: 1,
    img: "/artworks/artwork-2.jpg",
    alt: "Winter Snow Cabin",
    style: { left: "27vw", top: "21vh", width: "11vw" },
  },
  {
    id: 6,
    num: "06",
    layer: 2,
    img: "/artworks/artwork-6.jpg",
    alt: "Square Art Composition",
    style: { right: "27vw", top: "21vh", width: "9.5vw" },
  },

  // ── Center Flanks (Far-outer and mid-flanks) ──────────────────────────────
  {
    id: 3,
    num: "07",
    layer: 3,
    img: "/artworks/artwork-3.jpg",
    alt: "Portrait Painting",
    style: { left: "2.5vw", top: "40vh", width: "8.8vw" },
  },
  {
    id: 9,
    num: "08",
    layer: 2,
    img: "/artworks/artwork-9.jpg",
    alt: "Impressionist Landscape",
    style: { left: "13.5vw", top: "37vh", width: "10.5vw" },
  },
  {
    id: 5,
    num: "09",
    layer: 1,
    img: "/artworks/artwork-5.jpg",
    alt: "Flower Crown Woman",
    style: { right: "13.5vw", top: "37vh", width: "9.2vw" },
  },
  {
    id: 11,
    num: "10",
    layer: 3,
    img: "/artworks/artwork-11.jpg",
    alt: "Vintage Portrait",
    style: { right: "2.5vw", top: "40vh", width: "8.8vw" },
  },

  // ── Mid-Field Lower (Brought into the mid zone for depth) ─────────────────
  {
    id: 7,
    num: "11",
    layer: 2,
    img: "/artworks/artwork-7.jpg",
    alt: "Cottage in Landscape",
    style: { left: "27vw", bottom: "19vh", width: "11.5vw" },
  },
  {
    id: 10,
    num: "12",
    layer: 2,
    img: "/artworks/artwork-10.jpg",
    alt: "Art Bohème Poster",
    style: { right: "27vw", bottom: "19vh", width: "9.2vw" },
  },

  // ── Outer Bottom (Far left, outer-mid, center, far right) ────────────────
  {
    id: 17,
    num: "13",
    layer: 1,
    img: "/artworks/artwork-17.jpg",
    alt: "Watercolor Art",
    style: { left: "2.5vw", bottom: "6.5vh", width: "9vw" },
  },
  {
    id: 8,
    num: "14",
    layer: 3,
    img: "/artworks/artwork-8.jpg",
    alt: "Green Path in Field",
    style: { left: "13.5vw", bottom: "6.5vh", width: "9vw" },
  },
  {
    id: 15,
    num: "15",
    layer: 1,
    img: "/artworks/artwork-15.jpg",
    alt: "Botanical Leaf Arch",
    style: { left: "45.5vw", bottom: "5.5vh", width: "9vw" },
  },
  {
    id: 14,
    num: "16",
    layer: 3,
    img: "/artworks/artwork-14.jpg",
    alt: "Modern Artwork",
    style: { right: "13.5vw", bottom: "6.5vh", width: "9vw" },
  },
  {
    id: 13,
    num: "17",
    layer: 2,
    img: "/artworks/artwork-13.jpg",
    alt: "Figures in Rain",
    style: { right: "2.5vw", bottom: "6.5vh", width: "11vw" },
  },
];

const quoteText =
  "Art is not what you see, but what you make others see. Every canvas holds a story waiting to unfold.";

export const PerspectiveZoom: React.FC = () => {
  const zoomTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const quoteCharsRef = useRef<(HTMLSpanElement | null)[]>([]);

  const [debugState, setDebugState] = useState<PerspectiveDebugState>({
    progress: 0,
    perspective: 1000,
    layer1Z: 0,
    layer2Z: 0,
    layer3Z: 0,
    headingZ: -2000,
    is3DTiltActive: false,
    tiltAngleX: 12,
    tiltAngleY: -22,
    manualProgress: 0,
    isManualOverride: false,
  });

  const debugRef = useRef<PerspectiveDebugState>(debugState);
  useEffect(() => {
    debugRef.current = debugState;
  }, [debugState]);

  // Manual scrub via inspector slider
  useEffect(() => {
    if (debugState.isManualOverride && zoomTimelineRef.current) {
      zoomTimelineRef.current.progress(debugState.manualProgress);
    }
  }, [debugState.isManualOverride, debugState.manualProgress]);

  useEffect(() => {
    // =========================================================================
    // LENIS SMOOTH SCROLL — replaces ScrollSmoother (which needs GSAP Club)
    // =========================================================================
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      smoothWheel: true,
    });

    // Wire Lenis into GSAP's ticker so ScrollTrigger scrubbing is frame-perfect
    lenis.on("scroll", ScrollTrigger.update);
    const onTick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // =========================================================================
    // SET INITIAL STATE  (mirrors the CSS starting values)
    // =========================================================================
    gsap.set(".heading", {
      xPercent: -50,
      yPercent: -50,
      z: -2000,
      opacity: 0.1,
    });
    gsap.set("[data-layer='3'].zoom-item", { z: 0, opacity: 0.6 });
    gsap.set("[data-layer='2'].zoom-item", { z: 0, opacity: 0.4 });
    gsap.set("[data-layer='1'].zoom-item", { z: 0, opacity: 0.2 });

    // =========================================================================
    // TIMELINE 1 — PERSPECTIVE ZOOM (matches the original CodePen exactly)
    //
    // Original:
    //   scrollTrigger: { trigger: ".zoom-container", start: "top top",
    //                    end: "+=150%", pin: true, scrub: 1 }
    //   .to(".zoom-item[data-layer='3']", { opacity: 1, z: 800 }, 0)
    //   .to(".zoom-item[data-layer='2']", { opacity: 1, z: 600 }, 0)
    //   .to(".zoom-item[data-layer='1']", { opacity: 1, z: 400 }, 0)
    //   .to(".heading",                   { opacity: 1, z:  50 }, 0)
    // =========================================================================
    const zoomTl = gsap.timeline({
      scrollTrigger: {
        trigger: ".zoom-container",
        start: "top top",
        end: "+=150%",
        pin: true,
        scrub: 1,
        onUpdate: (self) => {
          const p = self.progress;
          setDebugState((prev) => ({
            ...prev,
            progress: p,
            layer1Z: gsap.utils.interpolate(0, 400, p),
            layer2Z: gsap.utils.interpolate(0, 600, p),
            layer3Z: gsap.utils.interpolate(0, 800, p),
            headingZ: gsap.utils.interpolate(-2000, 50, p),
          }));
        },
      },
    });

    zoomTimelineRef.current = zoomTl;

    zoomTl
      .to(".zoom-item[data-layer='3']", { opacity: 1, z: 800, ease: "power1.inOut" }, 0)
      .to(".zoom-item[data-layer='2']", { opacity: 1, z: 600, ease: "power1.inOut" }, 0)
      .to(".zoom-item[data-layer='1']", { opacity: 1, z: 400, ease: "power1.inOut" }, 0)
      .to(".heading", { opacity: 1, z: 50, ease: "power1.inOut" }, 0);

    // =========================================================================
    // TIMELINE 2 — SPLIT TEXT OPACITY REVEAL
    //
    // Original used SplitText.create() (paid Club plugin).
    // We replicate it natively in React by rendering each character as its
    // own <span> and storing refs, then animating those refs with GSAP stagger.
    //
    // Original:
    //   scrollTrigger: { trigger: ".section-stick", pin: true,
    //                    start: "center center", end: "+=1500", scrub: 1 }
    //   .to(splitLetters.chars, { opacity: "1", duration: 1, stagger: 1 })
    //   .to({}, { duration: 10 })
    //   .to(".opacity-reveal", { opacity: "0", scale: 1.2, duration: 50 })
    // =========================================================================
    const chars = quoteCharsRef.current.filter((c): c is HTMLSpanElement => c !== null);
    gsap.set(chars, { opacity: 0.2 });

    gsap
      .timeline({
        scrollTrigger: {
          trigger: ".section-stick",
          pin: true,
          start: "center center",
          end: "+=1500",
          scrub: 1,
        },
      })
      .to(chars, { opacity: 1, duration: 1, ease: "none", stagger: 1 })
      .to({}, { duration: 10 })
      .to(".opacity-reveal", { opacity: 0, scale: 1.2, duration: 50 });

    // =========================================================================
    // CLEANUP
    // =========================================================================
    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      ScrollTrigger.getAll().forEach((t) => t.kill());
      gsap.killTweensOf(".heading, .zoom-item, .opacity-reveal");
    };
  }, []);

  return (
    <div className="bg-[var(--color-black)] text-[var(--color-white)] font-sans">
      <Navbar />

      {/* ======================================================================
          MAIN — matches: <main style="margin:0">
          ====================================================================== */}
      <main style={{ margin: 0 }}>

        {/* ====================================================================
            ZOOM CONTAINER — matches the original exactly:
            <div class="zoom-container">
              <h1 class="heading">...</h1>          ← child 1
              <div class="zoom-item" data-layer="2"> ← child 2 … 13
              ...
            </div>

            CSS perspective: 100svh is applied via the .zoom-container rule.
            The debug tilt is applied inline when the inspector toggle is ON.
            ==================================================================== */}
        <div
          className="zoom-container"
          style={
            debugState.is3DTiltActive
              ? {
                perspective: `${debugState.perspective}px`,
                transform: `rotateY(${debugState.tiltAngleY}deg) rotateX(${debugState.tiltAngleX}deg) scale(0.85)`,
                transition: "transform 0.5s ease",
              }
              : { perspective: `${debugState.perspective}px` }
          }
        >
          {/* h1.heading — nth-child(1) */}
          <h1 className="heading">
            Perspective Zoom Effect
            <br />
            on Scroll
          </h1>

          {/* 17 Artworks with clean spacing and individual representation */}
          {
            ZOOM_ITEMS.map((item) => (
              <div
                key={item.id}
                className="zoom-item group"
                data-layer={item.layer}
                style={item.style}
              >
                <div className="relative overflow-hidden rounded-md border border-white/20 bg-neutral-900/90 shadow-[0_12px_28px_rgba(0,0,0,0.7)] transition-all duration-300 hover:scale-105 hover:border-white/50 hover:shadow-[0_20px_45px_rgba(0,0,0,0.9)]">
                  <img
                    src={item.img}
                    alt={item.alt}
                    loading="eager"
                    className="w-full h-auto block object-cover"
                  />
                  {/* Discrete gallery identification pill */}
                  <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[8px] font-mono tracking-wider bg-black/75 backdrop-blur-sm text-white/90 border border-white/10 opacity-70 group-hover:opacity-100 transition-opacity">
                    #{item.num} <span className="text-zinc-400">L{item.layer}</span>
                  </div>
                </div>
              </div>
            ))
          }
        </div>

        {/* ======================================================================
            SECTION-STICK — matches:
            <section class="section-stick min-h-screen bg-black flex
                            justify-center items-center text-white">
              <p class="opacity-reveal text-7xl text-center w-3/5">...</p>
            </section>
            ====================================================================== */}
        <section className="section-stick min-h-screen bg-black flex justify-center items-center text-white">
          <p className="opacity-reveal text-7xl text-center w-3/5">
            {quoteText.split("").map((char, i) => (
              <span
                key={i}
                ref={(el) => { quoteCharsRef.current[i] = el; }}
              >
                {char}
              </span>
            ))}
          </p>
        </section>

        {/* Brief outro so the page has scroll room after unpin */}
        <section className="py-28 bg-[var(--color-black)] text-center">
          <p className="text-zinc-500 text-sm font-mono tracking-widest">
            NEXT.JS 16 • GSAP SCROLLTRIGGER • LENIS SMOOTH SCROLL
          </p>
        </section>
      </main>

      {/* Inspector HUD */}
      <PerspectiveDebugPanel
        state={debugState}
        onChange={(patch) => setDebugState((prev) => ({ ...prev, ...patch }))}
      />
    </div>
  );
};
