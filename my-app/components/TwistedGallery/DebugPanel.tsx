"use client";

import React, { useState } from "react";
import { DebugState } from "./types";

interface DebugPanelProps {
  state: DebugState;
  onChange: (patch: Partial<DebugState>) => void;
}

export const DebugPanel: React.FC<DebugPanelProps> = ({ state, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"controls" | "math" | "shaders" | "architecture">("controls");

  return (
    <>
      {/* Floating Toggle Button */}
      <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-zinc-900/90 text-zinc-100 border border-zinc-700/80 shadow-2xl backdrop-blur-md hover:bg-zinc-800 transition-all text-xs font-mono tracking-wider cursor-pointer active:scale-95"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          {isOpen ? "CLOSE INSPECTOR" : "INSPECTOR & MATH GUIDE"}
        </button>
      </div>

      {/* Main Slide-out Panel */}
      {isOpen && (
        <div className="fixed top-6 right-6 bottom-20 z-50 w-full max-w-lg bg-zinc-950/95 text-zinc-200 border border-zinc-800 rounded-2xl shadow-2xl backdrop-blur-xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-right-4 duration-300">
          {/* Header */}
          <div className="p-4 border-b border-zinc-800/80 flex items-center justify-between bg-zinc-900/50">
            <div>
              <h2 className="text-sm font-semibold text-white tracking-wide">Twisted Gallery Inspector</h2>
              <p className="text-xs text-zinc-400 font-mono">Next.js + Three.js + WebGL Shaders</p>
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
              onClick={() => setActiveTab("controls")}
              className={`flex-1 py-2.5 px-3 border-b-2 transition-all ${
                activeTab === "controls"
                  ? "border-emerald-500 text-emerald-400 bg-emerald-500/10 font-medium"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Controls & Telemetry
            </button>
            <button
              onClick={() => setActiveTab("math")}
              className={`flex-1 py-2.5 px-3 border-b-2 transition-all ${
                activeTab === "math"
                  ? "border-emerald-500 text-emerald-400 bg-emerald-500/10 font-medium"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              1:1 Pixel Math
            </button>
            <button
              onClick={() => setActiveTab("shaders")}
              className={`flex-1 py-2.5 px-3 border-b-2 transition-all ${
                activeTab === "shaders"
                  ? "border-emerald-500 text-emerald-400 bg-emerald-500/10 font-medium"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Shaders Explained
            </button>
            <button
              onClick={() => setActiveTab("architecture")}
              className={`flex-1 py-2.5 px-3 border-b-2 transition-all ${
                activeTab === "architecture"
                  ? "border-emerald-500 text-emerald-400 bg-emerald-500/10 font-medium"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Architecture
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs text-zinc-300">
            {activeTab === "controls" && (
              <>
                {/* Real-time Telemetry Cards */}
                <div>
                  <h3 className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono mb-2.5">
                    Live Telemetry
                  </h3>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800/80">
                      <span className="text-zinc-500 text-[10px] block">SCROLL SPEED</span>
                      <span className="text-emerald-400 text-base font-semibold">
                        {state.scrollSpeed.toFixed(2)} px/frame
                      </span>
                    </div>
                    <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800/80">
                      <span className="text-zinc-500 text-[10px] block">DISTORTION (uPower)</span>
                      <span className="text-cyan-400 text-base font-semibold">
                        {state.uPower.toFixed(3)}
                      </span>
                    </div>
                    <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800/80">
                      <span className="text-zinc-500 text-[10px] block">HOVERED IMAGE</span>
                      <span className="text-amber-400 text-base font-semibold">
                        {state.hoveredIndex !== null ? `#0${state.hoveredIndex + 1}` : "None"}
                      </span>
                    </div>
                    <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800/80">
                      <span className="text-zinc-500 text-[10px] block">CAMERA FOV (1:1 PIXEL)</span>
                      <span className="text-purple-400 text-base font-semibold">
                        {state.fov.toFixed(1)}° (Z: {state.cameraZ})
                      </span>
                    </div>
                  </div>
                </div>

                {/* Interactive Toggles */}
                <div>
                  <h3 className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono mb-2.5">
                    Visual Toggles
                  </h3>
                  <div className="space-y-2">
                    <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 cursor-pointer hover:bg-zinc-900 transition-colors">
                      <div>
                        <span className="font-medium text-zinc-200 block">Wireframe Mesh Mode</span>
                        <span className="text-[11px] text-zinc-500">
                          Inspect the 32x32 vertex grid undulating along the Z-axis
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={state.wireframe}
                        onChange={(e) => onChange({ wireframe: e.target.checked })}
                        className="rounded border-zinc-700 text-emerald-500 focus:ring-emerald-500 bg-zinc-800 w-4 h-4 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 cursor-pointer hover:bg-zinc-900 transition-colors">
                      <div>
                        <span className="font-medium text-zinc-200 block">Post-Processing Effect</span>
                        <span className="text-[11px] text-zinc-500">
                          Toggle the barrel/twist screen distortion on scroll
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={state.postprocessingEnabled}
                        onChange={(e) => onChange({ postprocessingEnabled: e.target.checked })}
                        className="rounded border-zinc-700 text-emerald-500 focus:ring-emerald-500 bg-zinc-800 w-4 h-4 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 cursor-pointer hover:bg-zinc-900 transition-colors">
                      <div>
                        <span className="font-medium text-zinc-200 block">Reveal DOM Bounding Rects</span>
                        <span className="text-[11px] text-zinc-500">
                          Displays red borders on the invisible HTML &lt;img&gt; elements
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={state.showDomOverlay}
                        onChange={(e) => onChange({ showDomOverlay: e.target.checked })}
                        className="rounded border-zinc-700 text-emerald-500 focus:ring-emerald-500 bg-zinc-800 w-4 h-4 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                {/* Parameter Sliders */}
                <div>
                  <h3 className="text-[11px] uppercase tracking-wider text-zinc-400 font-mono mb-2.5">
                    Shader Parameters
                  </h3>
                  <div className="space-y-3.5 bg-zinc-900/60 p-4 rounded-xl border border-zinc-800">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-zinc-300 font-mono">Wave Amplitude (uWaveAmp)</span>
                        <span className="text-emerald-400 font-mono">{state.waveAmp.toFixed(1)}px</span>
                      </div>
                      <input
                        type="range"
                        min="2"
                        max="35"
                        step="1"
                        value={state.waveAmp}
                        onChange={(e) => onChange({ waveAmp: parseFloat(e.target.value) })}
                        className="w-full accent-emerald-500 cursor-pointer"
                      />
                      <span className="text-[10px] text-zinc-500">Height of ripples when hovering on image.</span>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-zinc-300 font-mono">Lens Radius (uRadius)</span>
                        <span className="text-emerald-400 font-mono">{state.uRadius.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min="0.3"
                        max="1.5"
                        step="0.05"
                        value={state.uRadius}
                        onChange={(e) => onChange({ uRadius: parseFloat(e.target.value) })}
                        className="w-full accent-emerald-500 cursor-pointer"
                      />
                      <span className="text-[10px] text-zinc-500">Center radius for post-process distortion.</span>
                    </div>

                    <div className="pt-2 border-t border-zinc-800">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-mono text-zinc-300">Manual Distortion Override</span>
                        <input
                          type="checkbox"
                          checked={state.manualPowerOverride}
                          onChange={(e) => onChange({ manualPowerOverride: e.target.checked })}
                          className="rounded border-zinc-700 text-cyan-500 focus:ring-cyan-500 bg-zinc-800 w-4 h-4 cursor-pointer"
                        />
                      </div>
                      {state.manualPowerOverride && (
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-zinc-400 font-mono">Manual uPower</span>
                            <span className="text-cyan-400 font-mono">{state.manualPower.toFixed(2)}</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="2.0"
                            step="0.02"
                            value={state.manualPower}
                            onChange={(e) => onChange({ manualPower: parseFloat(e.target.value) })}
                            className="w-full accent-cyan-500 cursor-pointer"
                          />
                          <span className="text-[10px] text-zinc-500">
                            Slide to preview the barrel twist distortion without needing to scroll.
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === "math" && (
              <div className="space-y-4 leading-relaxed">
                <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800">
                  <h4 className="font-semibold text-emerald-400 text-sm mb-1.5">
                    How Three.js maps 1 Unit = 1 CSS Pixel
                  </h4>
                  <p className="text-zinc-400 text-[11px] mb-3">
                    In standard 3D rendering, units are arbitrary. But to synchronize WebGL meshes with HTML elements, we want <strong>1 unit in 3D space to equal exactly 1 pixel on the user&apos;s monitor</strong>.
                  </p>

                  <div className="bg-black/60 p-3 rounded-lg font-mono text-[11px] text-zinc-300 border border-zinc-800 space-y-1">
                    <p className="text-emerald-400 font-bold">// 1. Camera FOV Formula:</p>
                    <p>cameraZ = 600.0;</p>
                    <p>fov = 2.0 * atan((window.innerHeight / 2.0) / cameraZ) * (180.0 / PI);</p>
                    <p className="text-zinc-500 pt-1">// Visible height at Z = 0 becomes exactly window.innerHeight!</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800">
                  <h4 className="font-semibold text-emerald-400 text-sm mb-1.5">
                    DOM Coordinate Synchronization
                  </h4>
                  <p className="text-zinc-400 text-[11px] mb-2">
                    In DOM, origin (0, 0) is at the <strong>top-left</strong> with +Y pointing down. In Three.js, origin (0, 0, 0) is at the <strong>center</strong> with +Y pointing up.
                  </p>
                  <div className="bg-black/60 p-3 rounded-lg font-mono text-[11px] text-zinc-300 border border-zinc-800 space-y-1">
                    <p>const rect = imgElement.getBoundingClientRect();</p>
                    <p className="text-cyan-400 font-semibold">// Scale plane geometry to match element pixels:</p>
                    <p>mesh.scale.set(rect.width, rect.height, 1);</p>
                    <p className="text-cyan-400 font-semibold pt-1">// Position mesh at DOM center:</p>
                    <p>mesh.position.x = rect.left + rect.width / 2 - window.innerWidth / 2;</p>
                    <p>mesh.position.y = -(rect.top + rect.height / 2 - window.innerHeight / 2);</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "shaders" && (
              <div className="space-y-4 leading-relaxed">
                <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800">
                  <h4 className="font-semibold text-cyan-400 text-sm mb-1.5">
                    1. Vertex Ripple Wave Shader
                  </h4>
                  <p className="text-zinc-400 text-[11px] mb-2">
                    When you hover over an image, GSAP animates <code>uHoverState</code> from 0 to 1. The vertex shader computes distance from the mouse and offsets Z:
                  </p>
                  <pre className="bg-black/60 p-3 rounded-lg font-mono text-[10px] text-zinc-300 border border-zinc-800 overflow-x-auto">
{`float dist = distance(uv, uHoverUv);
// Sine wave ripples radiating outward from mouse
newPos.z += uWaveAmp * sin(10.0 * dist + uTime) * uHoverState;
float noise = sin(10.0 * dist - uTime) * uHoverState;`}
                  </pre>
                </div>

                <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800">
                  <h4 className="font-semibold text-purple-400 text-sm mb-1.5">
                    2. Post-processing Barrel / Twist Shader
                  </h4>
                  <p className="text-zinc-400 text-[11px] mb-2">
                    Applied over the entire render pass using <code>EffectComposer</code>. The distortion power <code>uPower</code> is linked to scroll velocity:
                  </p>
                  <pre className="bg-black/60 p-3 rounded-lg font-mono text-[10px] text-zinc-300 border border-zinc-800 overflow-x-auto">
{`vec2 pivot = vec2(0.5);
vec2 d = vUv - pivot;
float rDist = length(d);

// Non-linear power equation:
float gr = pow(rDist / uRadius, uPower);
float mag = 2.0 - cos(gr - 1.0);

// Offset UV coordinates from pivot
vec2 uvR = pivot + d * mag;
vec4 color = texture2D(tDiffuse, uvR);`}
                  </pre>
                  <p className="text-zinc-400 text-[10px] mt-2">
                    When not scrolling (<code>uPower = 0</code>), <code>gr = 1.0</code> and <code>mag = 1.0</code>, resulting in zero distortion!
                  </p>
                </div>
              </div>
            )}

            {activeTab === "architecture" && (
              <div className="space-y-4 leading-relaxed">
                <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800">
                  <h4 className="font-semibold text-emerald-400 text-sm mb-1.5">
                    Next.js App Router Architecture
                  </h4>
                  <ul className="list-disc pl-4 space-y-2 text-zinc-400 text-[11px]">
                    <li>
                      <strong className="text-zinc-200">&quot;use client&quot; Directive:</strong> WebGL renders directly to the browser DOM Canvas, so the gallery component runs on the client.
                    </li>
                    <li>
                      <strong className="text-zinc-200">Lenis Smooth Scroll:</strong> Replaces locomotive-scroll v4 for 120Hz smooth scrolling, zero SSR hydration issues, and direct velocity tracking.
                    </li>
                    <li>
                      <strong className="text-zinc-200">Invisible HTML Anchors:</strong> The DOM &lt;img&gt; elements define the layout, responsive spacing, and receive native mouse events. Three.js renders floating 3D quads right over them.
                    </li>
                    <li>
                      <strong className="text-zinc-200">Memory Cleanup:</strong> In <code>useEffect</code> return callback, all Three.js geometries, shader materials, textures, render targets, and event listeners are safely disposed to prevent memory leaks.
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
