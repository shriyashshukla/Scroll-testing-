"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import gsap from "gsap";
import Lenis from "lenis";
import {
  twistedGalleryMainVertexShader,
  twistedGalleryMainFragmentShader,
  twistedGalleryPostprocessingVertexShader,
  twistedGalleryPostprocessingFragmentShader,
} from "./shaders";
import { DebugPanel } from "./DebugPanel";
import { Navbar } from "@/components/Navbar";
import { GalleryItem, MeshItem, DebugState } from "./types";

// The 6 gallery images requested by the user, with local fallback paths
export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 1,
    title: "Mountain Solitude",
    subtitle: "01 / Alpine Peaks",
    url: "/images/img1.jpg",
    fallbackUrl: "https://i.loli.net/2019/11/16/cqyJiYlRwnTeHmj.jpg",
  },
  {
    id: 2,
    title: "Urban Architecture",
    subtitle: "02 / Structural Geometry",
    url: "/images/img2.jpg",
    fallbackUrl: "https://i.loli.net/2019/10/18/Ujf6n75o8TtIsWX.jpg",
  },
  {
    id: 3,
    title: "Silent Horizon",
    subtitle: "03 / Coastal Whispers",
    url: "/images/img3.jpg",
    fallbackUrl: "https://i.loli.net/2019/10/18/buDT4YS6zUMfHst.jpg",
  },
  {
    id: 4,
    title: "Minimalist Forms",
    subtitle: "04 / Monochromatic Study",
    url: "/images/img4.jpg",
    fallbackUrl: "https://i.loli.net/2019/10/18/uXF1Kx7lzELB6wf.jpg",
  },
  {
    id: 5,
    title: "Abstract Light",
    subtitle: "05 / Prismatic Reflections",
    url: "/images/img5.jpg",
    fallbackUrl: "https://i.loli.net/2019/11/03/RtVq2wxQYySDb8L.jpg",
  },
  {
    id: 6,
    title: "Nocturnal Shadows",
    subtitle: "06 / Evening Atmosphere",
    url: "/images/img6.jpg",
    fallbackUrl: "https://i.loli.net/2019/11/16/FLnzi5Kq4tkRZSm.jpg",
  },
];

export const TwistedGallery: React.FC = () => {
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const imageElementsRef = useRef<(HTMLImageElement | null)[]>([]);
  const sectionRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [debugState, setDebugState] = useState<DebugState>({
    scrollSpeed: 0,
    uPower: 0,
    uRadius: 0.75,
    waveAmp: 15.0,
    hoveredIndex: null,
    hoverUv: { x: 0.5, y: 0.5 },
    hoverState: 0,
    fov: 53.1,
    cameraZ: 600,
    wireframe: false,
    postprocessingEnabled: true,
    showDomOverlay: false,
    manualPowerOverride: false,
    manualPower: 0.85,
  });

  const debugRef = useRef<DebugState>(debugState);
  useEffect(() => {
    debugRef.current = debugState;
  }, [debugState]);

  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;

    // =========================================================================
    // 1. THREE.JS SCENE & CAMERA (1 Unit = 1 CSS Pixel Calibration)
    // =========================================================================
    const scene = new THREE.Scene();
    const clock = new THREE.Clock();
    const cameraZ = 600;

    const calculateScreenFov = (z: number, height: number) => {
      return 2 * Math.atan(height / 2 / z) * (180 / Math.PI);
    };

    const initialFov = calculateScreenFov(cameraZ, window.innerHeight);
    const camera = new THREE.PerspectiveCamera(
      initialFov,
      window.innerWidth / window.innerHeight,
      10,
      2000
    );
    camera.position.set(0, 0, cameraZ);
    camera.lookAt(0, 0, 0);

    // =========================================================================
    // 2. RENDERER SETUP
    // =========================================================================
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // =========================================================================
    // 3. POST-PROCESSING PIPELINE (Twist / Barrel Distortion on Scroll)
    // =========================================================================
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const customPass = new ShaderPass({
      vertexShader: twistedGalleryPostprocessingVertexShader,
      fragmentShader: twistedGalleryPostprocessingFragmentShader,
      uniforms: {
        tDiffuse: { value: null },
        uRadius: { value: 0.75 },
        uPower: { value: 0.0 },
      },
    });
    customPass.renderToScreen = true;
    composer.addPass(customPass);

    // =========================================================================
    // 4. MESH CREATION & DOM SYNCHRONIZATION
    // =========================================================================
    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin("anonymous");

    // 32x32 plane subdivisions allow the vertex shader to bend smoothly in 3D
    const planeGeometry = new THREE.PlaneGeometry(1, 1, 32, 32);
    const meshItems: MeshItem[] = [];

    const validImageElements = imageElementsRef.current.filter(
      (img): img is HTMLImageElement => img !== null
    );

    validImageElements.forEach((imgEl, index) => {
      const src = imgEl.src;
      const texture = textureLoader.load(src);
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;

      const material = new THREE.ShaderMaterial({
        vertexShader: twistedGalleryMainVertexShader,
        fragmentShader: twistedGalleryMainFragmentShader,
        side: THREE.DoubleSide,
        wireframe: debugRef.current.wireframe,
        uniforms: {
          uTime: { value: 0 },
          uTexture: { value: texture },
          uHoverUv: { value: new THREE.Vector2(0.5, 0.5) },
          uHoverState: { value: 0 },
          uWaveAmp: { value: debugRef.current.waveAmp },
        },
      });

      const mesh = new THREE.Mesh(planeGeometry, material);
      scene.add(mesh);

      const containerEl = sectionRefs.current[index] || imgEl.parentElement!;
      meshItems.push({
        id: index,
        el: imgEl,
        containerEl,
        mesh,
        material,
        texture,
      });

      // Mouse Hover Interactions
      const handleMouseEnter = () => {
        gsap.to(material.uniforms.uHoverState, {
          value: 1,
          duration: 0.6,
          ease: "power2.out",
        });
        setDebugState((prev) => ({
          ...prev,
          hoveredIndex: index,
          hoverState: 1,
        }));
      };

      const handleMouseLeave = () => {
        gsap.to(material.uniforms.uHoverState, {
          value: 0,
          duration: 0.6,
          ease: "power2.out",
        });
        setDebugState((prev) => ({
          ...prev,
          hoveredIndex: prev.hoveredIndex === index ? null : prev.hoveredIndex,
          hoverState: 0,
        }));
      };

      const handleMouseMove = (e: MouseEvent) => {
        const rect = imgEl.getBoundingClientRect();
        // Calculate UV coordinates relative to element: (0,0) bottom-left, (1,1) top-right
        const uvX = (e.clientX - rect.left) / rect.width;
        const uvY = 1.0 - (e.clientY - rect.top) / rect.height;

        material.uniforms.uHoverUv.value.set(uvX, uvY);
        setDebugState((prev) => ({
          ...prev,
          hoverUv: { x: parseFloat(uvX.toFixed(2)), y: parseFloat(uvY.toFixed(2)) },
        }));
      };

      imgEl.addEventListener("mouseenter", handleMouseEnter);
      imgEl.addEventListener("mouseleave", handleMouseLeave);
      imgEl.addEventListener("mousemove", handleMouseMove);

      (imgEl as any).__cleanupEvents = () => {
        imgEl.removeEventListener("mouseenter", handleMouseEnter);
        imgEl.removeEventListener("mouseleave", handleMouseLeave);
        imgEl.removeEventListener("mousemove", handleMouseMove);
      };
    });

    /**
     * Updates each 3D mesh's position and scale to match the DOM element's getBoundingClientRect()
     */
    const updateMeshPositions = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;

      meshItems.forEach(({ el, mesh }) => {
        const rect = el.getBoundingClientRect();

        // 1. Scale 1x1 geometry to match image pixel dimensions
        mesh.scale.set(rect.width, rect.height, 1);

        // 2. Map DOM coordinates (Top-Left origin) to Three.js coordinates (Center origin)
        const x = rect.left + rect.width / 2 - width / 2;
        const y = -(rect.top + rect.height / 2 - height / 2);

        mesh.position.set(x, y, 0);
      });
    };

    updateMeshPositions();

    // =========================================================================
    // 5. SMOOTH SCROLL INTEGRATION (Lenis)
    // =========================================================================
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    // =========================================================================
    // 6. WINDOW RESIZE HANDLER
    // =========================================================================
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;

      camera.aspect = w / h;
      camera.fov = calculateScreenFov(cameraZ, h);
      camera.updateProjectionMatrix();

      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      composer.setSize(w, h);

      updateMeshPositions();

      setDebugState((prev) => ({
        ...prev,
        fov: parseFloat(camera.fov.toFixed(1)),
      }));
    };

    window.addEventListener("resize", handleResize);

    // =========================================================================
    // 7. ANIMATION RENDER LOOP (Frame-Perfect Sync & Velocity Damping)
    // =========================================================================
    let animationFrameId: number;

    const renderLoop = (time: number) => {
      // 1. Update Lenis smooth scroll
      lenis.raf(time);

      // 2. Synchronize 3D meshes with DOM positions EVERY single frame!
      updateMeshPositions();

      const elapsedTime = clock.getElapsedTime();

      // 3. Update mesh uniforms
      meshItems.forEach(({ material }) => {
        material.uniforms.uTime.value = elapsedTime;
        material.uniforms.uWaveAmp.value = debugRef.current.waveAmp;
        material.wireframe = debugRef.current.wireframe;
      });

      // 4. Velocity-driven post-processing distortion:
      // In Lenis, lenis.velocity is smoothly tracked on every frame.
      // Scaling by 0.35 brings normal scroll to uPower ~0.6 - 1.5.
      const rawVelocity = Math.abs(lenis.velocity || 0);

      const targetPower = debugRef.current.manualPowerOverride
        ? debugRef.current.manualPower
        : Math.min(rawVelocity * 0.35, 1.8);

      // Smoothly lerp towards targetPower:
      // When scrolling, uPower quickly rises.
      // When scrolling stops, uPower smoothly and automatically returns to 0.0!
      const currentPower = customPass.uniforms.uPower.value;
      customPass.uniforms.uPower.value += (targetPower - currentPower) * 0.12;

      customPass.uniforms.uRadius.value = debugRef.current.uRadius;

      // 5. Render
      if (debugRef.current.postprocessingEnabled) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // Telemetry update throttling
      if (Math.random() < 0.15) {
        setDebugState((prev) => ({
          ...prev,
          scrollSpeed: parseFloat(rawVelocity.toFixed(2)),
          uPower: parseFloat(customPass.uniforms.uPower.value.toFixed(3)),
        }));
      }

      animationFrameId = requestAnimationFrame(renderLoop);
    };

    animationFrameId = requestAnimationFrame(renderLoop);

    // =========================================================================
    // 8. CLEANUP ON UNMOUNT
    // =========================================================================
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      lenis.destroy();

      validImageElements.forEach((imgEl) => {
        if ((imgEl as any).__cleanupEvents) {
          (imgEl as any).__cleanupEvents();
        }
      });

      planeGeometry.dispose();
      meshItems.forEach(({ mesh, material, texture }) => {
        scene.remove(mesh);
        material.dispose();
        texture.dispose();
      });

      renderPass.dispose();
      customPass.dispose();
      renderer.dispose();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full min-h-screen bg-[#050507] text-white selection:bg-emerald-500 selection:text-black">
      {/* 
        1. Fixed WebGL Canvas Container:
        - Exactly matches: <div class="twisted-gallery fixed z-0 w-screen h-screen pointer-events-none"></div>
      */}
      <div
        ref={canvasContainerRef}
        className="twisted-gallery fixed z-0 top-0 left-0 w-screen h-screen pointer-events-none"
      />

      {/* Top Navigation Bar */}
      <Navbar />

      {/* 
        2. Main Scrollable Container:
        - Matches user structure:
          <main class="overflow-hidden">
            <div class="bg-black" data-scroll>
              <div class="relative w-screen h-screen flex-center">
                <img class="w-240 h-120 opacity-0" src="..." alt="" crossorigin="anonymous" />
              </div>
      */}
      <main className="overflow-visible relative z-10" ref={scrollContainerRef}>
        <div className="bg-transparent" data-scroll>
          {GALLERY_ITEMS.map((item, index) => (
            <div
              key={item.id}
              ref={(el) => {
                sectionRefs.current[index] = el;
              }}
              className="relative w-screen h-screen flex-center flex-col select-none"
            >
              {/* Elegant Section Title */}
              <div className="absolute top-16 md:top-24 flex items-center gap-4 text-zinc-500 font-mono text-xs tracking-widest uppercase">
                <span>{item.subtitle}</span>
                <span className="w-12 h-px bg-zinc-800" />
                <span className="text-zinc-300 font-sans tracking-normal font-medium">
                  {item.title}
                </span>
              </div>

              {/* 
                The Core Anchor Image:
                - Classes 'w-240 h-120' match user's CSS
                - 'opacity-0' leaves room for the WebGL plane
              */}
              <div className="relative group cursor-pointer max-w-[92vw] max-h-[80vh] flex items-center justify-center">
                <img
                  ref={(el) => {
                    imageElementsRef.current[index] = el;
                  }}
                  className={`w-240 h-120 max-w-[90vw] max-h-[70vh] object-cover rounded-sm transition-all duration-300 ${
                    debugState.showDomOverlay
                      ? "opacity-40 border-2 border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.5)]"
                      : "opacity-0"
                  }`}
                  src={item.url}
                  alt={item.title}
                  crossOrigin="anonymous"
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (item.fallbackUrl && target.src !== item.fallbackUrl) {
                      target.src = item.fallbackUrl;
                    }
                  }}
                />

                {/* Interactive helper badge */}
                <div className="absolute -bottom-10 flex items-center gap-2 text-[11px] font-mono text-zinc-600 group-hover:text-emerald-400 transition-colors">
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  <span>HOVER FOR LIQUID RIPPLES • SCROLL FOR TWIST LENS</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Floating Footer Navigation Indicator */}
      <footer className="fixed bottom-6 left-8 z-40 text-xs font-mono text-zinc-500 flex items-center gap-4 pointer-events-none">
        <span>NEXT.JS 16 • THREE.JS SHADERS</span>
        <span className="text-zinc-700">|</span>
        <span>VELOCITY-DRIVEN POSTPROCESSING</span>
      </footer>

      {/* Interactive Educational Debug & Control HUD */}
      <DebugPanel
        state={debugState}
        onChange={(patch) => setDebugState((prev) => ({ ...prev, ...patch }))}
      />
    </div>
  );
};
