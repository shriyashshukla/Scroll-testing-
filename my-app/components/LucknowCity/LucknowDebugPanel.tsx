"use client";

import React, { useState } from "react";

export interface LucknowDebugState {
  progress: number;
  hoveredDistrict: string | null;
  galleryUnlocked: boolean;
  isManualOverride: boolean;
  manualProgress: number;
}

interface LucknowDebugPanelProps {
  state: LucknowDebugState;
  onChange: (patch: Partial<LucknowDebugState>) => void;
}

export const LucknowDebugPanel: React.FC<LucknowDebugPanelProps> = ({
  state,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"controls" | "timeline" | "svg">("controls");

  const pct = (state.isManualOverride ? state.manualProgress : state.progress) * 100;

  const getStageLabel = (p: number) => {
    if (p < 0.22) return "01 / Hero Title Exit + SVG Enter";
    if (p < 0.45) return "02 / 75 UP Districts Stroke Draw";
    if (p < 0.65) return "03 / Lucknow Highlight + Text Stagger";
    return "04 / Title Dock + Store Gallery Flow";
  };

  return (
    <>
      {/* Floating District Tooltip (bottom-left) */}
      {state.hoveredDistrict && (
        <div className="fixed bottom-6 left-6 z-50 px-3.5 py-2 rounded-full bg-zinc-900/90 border border-zinc-700/80 text-xs font-mono text-zinc-200 backdrop-blur-md shadow-xl pointer-events-none flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              state.hoveredDistrict === "Lucknow" ? "bg-red-500 animate-ping" : "bg-zinc-400"
            }`}
          />
          <span>District:</span>
          <strong className={state.hoveredDistrict === "Lucknow" ? "text-red-400" : "text-white"}>
            {state.hoveredDistrict}
          </strong>
        </div>
      )}

      {/* Floating Inspector Toggle (bottom-right) */}
      <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-zinc-900/90 text-zinc-100 border border-zinc-700/80 shadow-2xl backdrop-blur-md hover:bg-zinc-800 transition-all text-xs font-mono tracking-wider cursor-pointer active:scale-95"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
          </span>
          {isOpen ? "CLOSE MAP INSPECTOR" : "UP MAP INSPECTOR"}
        </button>
      </div>

      {/* Slide-out Educational Inspector Panel */}
      {isOpen && (
        <div className="fixed top-20 right-6 bottom-20 z-50 w-full max-w-lg bg-zinc-950/95 text-zinc-200 border border-zinc-800 rounded-2xl shadow-2xl backdrop-blur-xl flex flex-col overflow-hidden">
          <div className="p-4 border-b border-zinc-800/80 flex items-center justify-between bg-zinc-900/50">
            <div>
              <h2 className="text-sm font-semibold text-white tracking-wide">
                Uttar Pradesh &amp; Lucknow Map Inspector
              </h2>
              <p className="text-xs text-zinc-400 font-mono">
                75-District SVG Draw + GSAP Timeline
              </p>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 text-sm transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="flex border-b border-zinc-800/80 bg-zinc-900/30 text-xs font-mono">
            <button
              onClick={() => setActiveTab("controls")}
              className={`flex-1 py-2.5 px-3 border-b-2 transition-all cursor-pointer ${
                activeTab === "controls"
                  ? "border-red-500 text-red-400 bg-red-500/10 font-medium"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Scrub &amp; Status
            </button>
            <button
              onClick={() => setActiveTab("timeline")}
              className={`flex-1 py-2.5 px-3 border-b-2 transition-all cursor-pointer ${
                activeTab === "timeline"
                  ? "border-red-500 text-red-400 bg-red-500/10 font-medium"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              GSAP Stages
            </button>
            <button
              onClick={() => setActiveTab("svg")}
              className={`flex-1 py-2.5 px-3 border-b-2 transition-all cursor-pointer ${
                activeTab === "svg"
                  ? "border-red-500 text-red-400 bg-red-500/10 font-medium"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              SVG &amp; Observer
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs text-zinc-300">
            {activeTab === "controls" && (
              <>
                <div className="grid grid-cols-2 gap-2 font-mono">
                  <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800/80">
                    <span className="text-zinc-500 text-[10px] block">TIMELINE PROGRESS</span>
                    <span className="text-red-400 text-base font-semibold">
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800/80">
                    <span className="text-zinc-500 text-[10px] block">GALLERY SCROLL</span>
                    <span
                      className={`text-base font-semibold ${
                        state.galleryUnlocked ? "text-emerald-400" : "text-amber-400"
                      }`}
                    >
                      {state.galleryUnlocked ? "UNLOCKED" : "LOCKED"}
                    </span>
                  </div>
                </div>

                <div className="bg-zinc-900/70 p-3.5 rounded-xl border border-zinc-800 font-mono">
                  <span className="text-zinc-500 text-[10px] block mb-1">ACTIVE STAGE</span>
                  <span className="text-white text-xs font-semibold">
                    {getStageLabel(pct / 100)}
                  </span>
                </div>

                <div className="bg-zinc-900/60 p-4 rounded-xl border border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-white block">Manual Timeline Scrub</span>
                      <span className="text-[11px] text-zinc-400">
                        Pause scroll-binding and scrub the UP → Lucknow reveal frame-by-frame.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={state.isManualOverride}
                      onChange={(e) => onChange({ isManualOverride: e.target.checked })}
                      className="w-4 h-4 accent-red-500 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-mono text-[11px] mb-1">
                      <span className="text-zinc-400">Timeline Position</span>
                      <span className="text-red-400">{(state.manualProgress * 100).toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.005"
                      value={state.manualProgress}
                      onChange={(e) =>
                        onChange({
                          isManualOverride: true,
                          manualProgress: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-red-500 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-red-950/20 border border-red-900/40 text-zinc-300 leading-relaxed">
                  <strong className="text-red-300 block mb-1">How to use this page:</strong>
                  Scroll down smoothly to draw all <strong>75 districts of Uttar Pradesh</strong>,
                  watch <strong>Lucknow (#UP-Lucknow)</strong> ignite in red at the center of the
                  state, and continue scrolling through our 3-column Lucknow flagship store gallery.
                </div>
              </>
            )}

            {activeTab === "timeline" && (
              <div className="space-y-3 leading-relaxed">
                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800">
                  <span className="font-mono text-red-400 text-[11px]">STAGE 1 — &quot;intro&quot;</span>
                  <h4 className="text-white font-semibold mt-0.5">Title Slides Out &amp; UP Enters</h4>
                  <p className="text-zinc-400 mt-1">
                    Each <code>.title span</code> shifts right (<code>x: 100</code>) with a{" "}
                    <code>0.3s</code> stagger while the Uttar Pradesh SVG fades in from{" "}
                    <code>x: -100</code>.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800">
                  <span className="font-mono text-red-400 text-[11px]">STAGE 2 — &quot;intro+=.5&quot;</span>
                  <h4 className="text-white font-semibold mt-0.5">75-District Stroke Animation</h4>
                  <p className="text-zinc-400 mt-1">
                    Every district path starts with <code>stroke-dashoffset</code> equal to its
                    perimeter, then animates to <code>0</code> with <code>stagger: 0.04</code>.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800">
                  <span className="font-mono text-red-400 text-[11px]">STAGE 3 — &quot;lko&quot;</span>
                  <h4 className="text-white font-semibold mt-0.5">Lucknow Highlight &amp; Letter Stagger</h4>
                  <p className="text-zinc-400 mt-1">
                    <code>#UP-Lucknow</code> fills bright red while the other 74 UP districts dim to{" "}
                    <code>opacity: 0.35</code>. Meanwhile <code>L-U-C-K-N-O-W</code> snaps into
                    place from alternating <code>±40px</code> vertical offsets.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800">
                  <span className="font-mono text-red-400 text-[11px]">STAGE 4 — &quot;dock&quot;</span>
                  <h4 className="text-white font-semibold mt-0.5">Title Docks + Native Gallery Flow</h4>
                  <p className="text-zinc-400 mt-1">
                    Once <code>LUCKNOW</code> docks cleanly at the top, <code>ScrollTrigger</code>{" "}
                    un-pins the map and the normal-flow <code>.lucknow-content</code> store gallery
                    scrolls smoothly through every card without any nested scroll traps.
                  </p>
                </div>
              </div>
            )}

            {activeTab === "svg" && (
              <div className="space-y-3 leading-relaxed">
                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800">
                  <h4 className="text-white font-semibold">Real Uttar Pradesh GeoJSON → SVG</h4>
                  <p className="text-zinc-400 mt-1">
                    All 75 UP districts (Saharanpur down to Sonbhadra, Lalitpur to Ballia, with{" "}
                    <strong>Lucknow</strong> centered between Hardoi, Sitapur, Barabanki, Rae
                    Bareli, and Unnao) were projected at ~27°N latitude and simplified into clean
                    SVG paths in <code>upMapData.ts</code>.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800">
                  <h4 className="text-white font-semibold">IntersectionObserver Grayscale Reveal</h4>
                  <p className="text-zinc-400 mt-1">
                    An <code>IntersectionObserver</code> (<code>rootMargin: &quot;200px 0px&quot;</code>,{" "}
                    <code>threshold: 0.01</code>) watches each <code>.lucknow-card</code> and
                    smoothly transitions its photo to full color as you scroll down the page.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
