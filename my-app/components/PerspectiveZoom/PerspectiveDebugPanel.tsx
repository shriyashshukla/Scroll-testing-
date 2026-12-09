"use client";

import React, { useState } from "react";
import { PerspectiveDebugState } from "./types";

interface PerspectiveDebugPanelProps {
  state: PerspectiveDebugState;
  onChange: (patch: Partial<PerspectiveDebugState>) => void;
}

export const PerspectiveDebugPanel: React.FC<PerspectiveDebugPanelProps> = ({
  state,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"telemetry" | "math" | "layers" | "code">("telemetry");

  return (
    <>
      {/* Floating Toggle Button */}
      <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-zinc-900/90 text-zinc-100 border border-zinc-700/80 shadow-2xl backdrop-blur-md hover:bg-zinc-800 transition-all text-xs font-mono tracking-wider cursor-pointer active:scale-95"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
          </span>
          {isOpen ? "CLOSE 3D INSPECTOR" : "3D PERSPECTIVE INSPECTOR"}
        </button>
      </div>

      {/* Main Slide-out Panel */}
      {isOpen && (
        <div className="fixed top-20 right-6 bottom-20 z-50 w-full max-w-lg bg-zinc-950/95 text-zinc-200 border border-zinc-800 rounded-2xl shadow-2xl backdrop-blur-xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-right-4 duration-300">
          {/* Header */}
          <div className="p-4 border-b border-zinc-800/80 flex items-center justify-between bg-zinc-900/50">
            <div>
              <h2 className="text-sm font-semibold text-white tracking-wide">
                Perspective Zoom Inspector
              </h2>
              <p className="text-xs text-zinc-400 font-mono">
                CSS 3D Perspective + GSAP ScrollTrigger
              </p>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 text-sm transition-colors"
            >
              ✕
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-zinc-800/80 bg-zinc-900/30 text-xs font-mono">
            <button
              onClick={() => setActiveTab("telemetry")}
              className={`flex-1 py-2.5 px-3 border-b-2 transition-all ${
                activeTab === "telemetry"
                  ? "border-cyan-500 text-cyan-400 bg-cyan-500/10 font-medium"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Controls & 3D Tilt
            </button>
            <button
              onClick={() => setActiveTab("math")}
              className={`flex-1 py-2.5 px-3 border-b-2 transition-all ${
                activeTab === "math"
                  ? "border-cyan-500 text-cyan-400 bg-cyan-500/10 font-medium"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Perspective Math
            </button>
            <button
              onClick={() => setActiveTab("layers")}
              className={`flex-1 py-2.5 px-3 border-b-2 transition-all ${
                activeTab === "layers"
                  ? "border-cyan-500 text-cyan-400 bg-cyan-500/10 font-medium"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Layer Staging
            </button>
            <button
              onClick={() => setActiveTab("code")}
              className={`flex-1 py-2.5 px-3 border-b-2 transition-all ${
                activeTab === "code"
                  ? "border-cyan-500 text-cyan-400 bg-cyan-500/10 font-medium"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              GSAP Scrubbing
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs text-zinc-300">
            {activeTab === "telemetry" && (
              <>
                {/* Real-time Telemetry Cards */}
                <div>
                  <h3 className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono mb-2.5">
                    Live 3D Coordinates
                  </h3>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800/80">
                      <span className="text-zinc-500 text-[10px] block">SCROLL PROGRESS</span>
                      <span className="text-cyan-400 text-base font-semibold">
                        {(state.progress * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800/80">
                      <span className="text-zinc-500 text-[10px] block">CSS PERSPECTIVE</span>
                      <span className="text-emerald-400 text-base font-semibold">
                        {state.perspective}px
                      </span>
                    </div>
                    <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800/80">
                      <span className="text-zinc-500 text-[10px] block">LAYER 3 Z-DEPTH</span>
                      <span className="text-amber-400 text-base font-semibold">
                        +{state.layer3Z.toFixed(0)}px
                      </span>
                    </div>
                    <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800/80">
                      <span className="text-zinc-500 text-[10px] block">HEADING Z-DEPTH</span>
                      <span className="text-purple-400 text-base font-semibold">
                        {state.headingZ.toFixed(0)}px
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3D Tilt View Feature */}
                <div>
                  <h3 className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono mb-2.5">
                    Spatial 3D Inspection Mode
                  </h3>
                  <div className="space-y-3 bg-zinc-900/60 p-4 rounded-xl border border-zinc-800">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <span className="font-medium text-zinc-200 block">
                          3D Side Angle Tilt View
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          Rotates the entire viewport in 3D to reveal how layers are physically stacked in Z-space!
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={state.is3DTiltActive}
                        onChange={(e) => onChange({ is3DTiltActive: e.target.checked })}
                        className="rounded border-zinc-700 text-cyan-500 focus:ring-cyan-500 bg-zinc-800 w-4 h-4 cursor-pointer"
                      />
                    </label>

                    {state.is3DTiltActive && (
                      <div className="pt-2 border-t border-zinc-800 space-y-3">
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-zinc-400 font-mono">Tilt Yaw (rotateY)</span>
                            <span className="text-cyan-400 font-mono">{state.tiltAngleY}°</span>
                          </div>
                          <input
                            type="range"
                            min="-45"
                            max="45"
                            step="1"
                            value={state.tiltAngleY}
                            onChange={(e) => onChange({ tiltAngleY: parseInt(e.target.value) })}
                            className="w-full accent-cyan-500 cursor-pointer"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-zinc-400 font-mono">Tilt Pitch (rotateX)</span>
                            <span className="text-cyan-400 font-mono">{state.tiltAngleX}°</span>
                          </div>
                          <input
                            type="range"
                            min="-30"
                            max="30"
                            step="1"
                            value={state.tiltAngleX}
                            onChange={(e) => onChange({ tiltAngleX: parseInt(e.target.value) })}
                            className="w-full accent-cyan-500 cursor-pointer"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Manual Scrub Slider */}
                <div>
                  <h3 className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono mb-2.5">
                    Manual Timeline Control
                  </h3>
                  <div className="space-y-3 bg-zinc-900/60 p-4 rounded-xl border border-zinc-800">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-medium text-zinc-200 block">
                          Manual Scrub Override
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          Scrub through the 3D zoom timeline without having to scroll.
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={state.isManualOverride}
                        onChange={(e) => onChange({ isManualOverride: e.target.checked })}
                        className="rounded border-zinc-700 text-cyan-500 focus:ring-cyan-500 bg-zinc-800 w-4 h-4 cursor-pointer"
                      />
                    </div>

                    {state.isManualOverride && (
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-zinc-400 font-mono">Scrub Position</span>
                          <span className="text-cyan-400 font-mono">
                            {(state.manualProgress * 100).toFixed(0)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.005"
                          value={state.manualProgress}
                          onChange={(e) => onChange({ manualProgress: parseFloat(e.target.value) })}
                          className="w-full accent-cyan-500 cursor-pointer"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Perspective Slider */}
                <div>
                  <h3 className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono mb-2.5">
                    Perspective Camera Distance
                  </h3>
                  <div className="bg-zinc-900/60 p-4 rounded-xl border border-zinc-800 space-y-2">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-zinc-300 font-mono">CSS perspective</span>
                      <span className="text-emerald-400 font-mono">{state.perspective}px</span>
                    </div>
                    <input
                      type="range"
                      min="400"
                      max="2000"
                      step="50"
                      value={state.perspective}
                      onChange={(e) => onChange({ perspective: parseInt(e.target.value) })}
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                    <span className="text-[10px] text-zinc-500 block">
                      Lower values = ultra-wide fish-eye lens. Higher values = telephoto flat lens.
                    </span>
                  </div>
                </div>
              </>
            )}

            {activeTab === "math" && (
              <div className="space-y-4 leading-relaxed">
                <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800">
                  <h4 className="font-semibold text-cyan-400 text-sm mb-1.5">
                    The Perspective Apparent Scale Equation
                  </h4>
                  <p className="text-zinc-400 text-[11px] mb-3">
                    When an element is inside a container with <code>perspective: d</code> and has <code>transform: translateZ(Z)</code>, the apparent scale multiplier is given by:
                  </p>

                  <div className="bg-black/60 p-3 rounded-lg font-mono text-[11px] text-zinc-300 border border-zinc-800 space-y-1">
                    <p className="text-emerald-400 font-bold">Apparent Scale = d / (d - Z)</p>
                    <p className="text-zinc-500 pt-1">{"// Example with perspective d = 1000px:"}</p>
                    <p>When Z = 0px:    Scale = 1000 / 1000 = 1.0x (Original size)</p>
                    <p>When Z = 500px:  Scale = 1000 / 500  = 2.0x (Twice as large)</p>
                    <p>When Z = 800px:  Scale = 1000 / 200  = 5.0x (Flys past screen!)</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800">
                  <h4 className="font-semibold text-cyan-400 text-sm mb-1.5">
                    Why Heading Starts at Z = -2000px
                  </h4>
                  <p className="text-zinc-400 text-[11px]">
                    The heading starts at <code>translate3d(-50%, -50%, -2000px)</code>.
                    <br />
                    At Z = -2000px, Scale = 1000 / (1000 - (-2000)) = 1000 / 3000 = 0.33x and opacity is 0.1, making it appear deeply submerged in the distance.
                    As you scroll, GSAP pulls it forward to Z = +50px, bringing it into sharp focus!
                  </p>
                </div>
              </div>
            )}

            {activeTab === "layers" && (
              <div className="space-y-4 leading-relaxed">
                <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800">
                  <h4 className="font-semibold text-amber-400 text-sm mb-1.5">
                    3-Tier Layer Staging
                  </h4>
                  <p className="text-zinc-400 text-[11px] mb-3">
                    Images are tagged with <code>data-layer=&quot;1&quot;</code>, <code>&quot;2&quot;</code>, or <code>&quot;3&quot;</code>. Each layer travels at a different Z-velocity to create the illusion of multi-layered spatial depth:
                  </p>
                  <div className="space-y-2 font-mono text-[11px]">
                    <div className="p-2.5 rounded-lg bg-black/40 border border-zinc-800 flex justify-between items-center">
                      <span className="text-amber-400">Layer 3 (Foreground)</span>
                      <span className="text-zinc-300">Z: 0 &rarr; 800px (Fastest)</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-black/40 border border-zinc-800 flex justify-between items-center">
                      <span className="text-cyan-400">Layer 2 (Midground)</span>
                      <span className="text-zinc-300">Z: 0 &rarr; 600px (Medium)</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-black/40 border border-zinc-800 flex justify-between items-center">
                      <span className="text-purple-400">Layer 1 (Background)</span>
                      <span className="text-zinc-300">Z: 0 &rarr; 400px (Slowest)</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "code" && (
              <div className="space-y-4 leading-relaxed">
                <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800">
                  <h4 className="font-semibold text-emerald-400 text-sm mb-1.5">
                    GSAP Pinning & Scrubbing
                  </h4>
                  <p className="text-zinc-400 text-[11px] mb-2">
                    <code>pin: true</code> fixes the container to the screen while you scroll through 150% of the viewport height:
                  </p>
                  <pre className="bg-black/60 p-3 rounded-lg font-mono text-[10px] text-zinc-300 border border-zinc-800 overflow-x-auto">
{`gsap.timeline({
  scrollTrigger: {
    trigger: ".zoom-container",
    start: "top top",
    end: "+=150%",
    pin: true,
    scrub: 1 // 1-second smooth catchup
  }
})
.to(".zoom-item[data-layer='3']", { opacity: 1, z: 800 }, 0)
.to(".zoom-item[data-layer='2']", { opacity: 1, z: 600 }, 0)
.to(".zoom-item[data-layer='1']", { opacity: 1, z: 400 }, 0)
.to(".heading-zoom", { opacity: 1, z: 50 }, 0);`}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
