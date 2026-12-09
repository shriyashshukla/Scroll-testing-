"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  DEFAULT_FRAME_STYLE_ID,
  DEFAULT_WALL_COLOR_ID,
  FEATURED_ARTWORK,
  FRAME_CATALOG,
  PRINT_TO_FRAME_SCENES,
  WALL_COLOR_CATALOG,
  type FrameStyleId,
} from "./config";
import { createStudioTextures } from "./textures";
import { createStudioPrinter } from "./printerBuilder";
import { createFramedArtworkRig, type MiteredRailSet } from "./frameBuilder";
import { createDoorstepRig } from "./doorstepBuilder";
import { createFloatingFramesRig } from "./floatingFramesBuilder";
import { createRoomRig } from "./roomSceneBuilder";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

function animateRailSet(
  rails: MiteredRailSet,
  progress: number,
  travel: number,
  startZOffset: number,
  baseZ = 0
) {
  const visible = progress > 0.002;
  const railEase = easeOutCubic(smoothstep(0.0, 0.92, progress));

  rails.top.visible = visible;
  rails.bottom.visible = visible;
  rails.left.visible = visible;
  rails.right.visible = visible;

  rails.top.position.set(0, lerp(travel, 0, railEase), baseZ + lerp(startZOffset, 0, railEase));
  rails.bottom.position.set(0, lerp(-travel, 0, railEase), baseZ + lerp(startZOffset, 0, railEase));
  rails.left.position.set(lerp(-travel, 0, railEase), 0, baseZ + lerp(startZOffset, 0, railEase));
  rails.right.position.set(lerp(travel, 0, railEase), 0, baseZ + lerp(startZOffset, 0, railEase));
}

export const PrintToFrameHero: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const scrollToStageRef = useRef<(targetProgress: number) => void>(() => { });

  const [scrollProgress, setScrollProgress] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [selectedFrameId, setSelectedFrameId] = useState<FrameStyleId>(DEFAULT_FRAME_STYLE_ID);
  const [hoveredFrameId, setHoveredFrameId] = useState<FrameStyleId | null>(null);
  const [selectedWallId, setSelectedWallId] = useState<string>(DEFAULT_WALL_COLOR_ID);

  // Mirror React interaction state in refs for zero-overhead WebGL loop updates
  const selectedFrameIdRef = useRef<FrameStyleId>(DEFAULT_FRAME_STYLE_ID);
  const hoveredFrameIdRef = useRef<FrameStyleId | null>(null);
  const selectedWallIdRef = useRef<string>(DEFAULT_WALL_COLOR_ID);
  const frameSwapBounceRef = useRef(0);
  const replayRoomRequestRef = useRef(false);

  const selectFrame = (id: FrameStyleId) => {
    selectedFrameIdRef.current = id;
    setSelectedFrameId(id);
    frameSwapBounceRef.current = 1.0;
  };

  const selectWallColor = (id: string) => {
    selectedWallIdRef.current = id;
    setSelectedWallId(id);
  };

  const replayRoomHang = () => {
    replayRoomRequestRef.current = true;
  };

  const selectedFrameMeta =
    FRAME_CATALOG.find((f) => f.id === selectedFrameId) || FRAME_CATALOG[0];
  const selectedWallMeta =
    WALL_COLOR_CATALOG.find((w) => w.id === selectedWallId) || WALL_COLOR_CATALOG[0];
  const hoveredFrameMeta = hoveredFrameId
    ? FRAME_CATALOG.find((f) => f.id === hoveredFrameId) || null
    : null;

  const activeSceneIndex = Math.max(
    0,
    PRINT_TO_FRAME_SCENES.findIndex(
      (s, i) =>
        scrollProgress >= s.start &&
        (scrollProgress < s.end || i === PRINT_TO_FRAME_SCENES.length - 1)
    )
  );
  const activeScene = PRINT_TO_FRAME_SCENES[activeSceneIndex] || PRINT_TO_FRAME_SCENES[0];
  const isFrameStudioStep = scrollProgress >= 0.255 && scrollProgress < 0.415;
  const isRoomStep = scrollProgress >= 0.885;

  useEffect(() => {
    const section = sectionRef.current;
    const host = canvasHostRef.current;
    if (!section || !host) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduced = motionQuery.matches;
    setPrefersReducedMotion(reduced);

    // =========================================================================
    // 1. SMOOTH SCROLL (Lenis + GSAP ticker, respecting reduced-motion preference)
    // =========================================================================
    window.scrollTo(0, 0);
    const lenis = reduced
      ? null
      : new Lenis({
        duration: 1.1,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: "vertical",
        smoothWheel: true,
      });
    if (lenis) {
      lenis.on("scroll", ScrollTrigger.update);
    }
    const onTick = (time: number) => {
      if (lenis) lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // =========================================================================
    // 2. THREE.JS STUDIO SCENE, RED & OFF-WHITE LIGHTING & SHADOWS
    // =========================================================================
    const scene = new THREE.Scene();

    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;
    const aspect = width / Math.max(height, 1);

    const camera = new THREE.PerspectiveCamera(36, aspect, 0.1, 40);
    const getResponsiveLayout = (w: number, h: number) => {
      const asp = w / Math.max(h, 1);
      const isDesktop = w >= 1024;
      const isTablet = w >= 768 && w < 1024;
      const isCompact = w < 768;
      const printerCamZ = asp < 0.72 ? 7.4 : asp < 1.05 ? 6.4 : 6.0;
      const frameCamZ = asp < 0.72 ? 7.35 : asp < 1.05 ? 5.65 : 4.92;
      const stageScale = w < 640 ? 0.68 : isTablet ? 0.86 : 1.0;
      const rightOffset = isDesktop ? 0.62 : isTablet ? (asp >= 1.0 ? 0.52 : 0.32) : 0.0;
      const productY = isDesktop ? 0.02 : isTablet ? 0.05 : 0.68;
      const productScale = isDesktop ? 0.74 : isTablet ? 0.7 : 0.44;
      const doorDestX = isDesktop ? 1.32 : isTablet ? (asp >= 1.0 ? 0.84 : 0.48) : 0.0;
      const doorDestY = isDesktop ? -1.57 : isTablet ? -1.22 : -0.46;
      const doorDestZ = isDesktop ? -2.35 : isTablet ? -2.05 : -1.9;
      const doorScaleMult = isDesktop ? 0.52 : isTablet ? 0.62 : 0.8;
      const doorSceneScale = isDesktop ? 1.0 : isTablet ? 0.94 : 0.84;
      return {
        isCompact,
        printerCamZ,
        frameCamZ,
        stageScale,
        rightOffset,
        productY,
        productScale,
        doorDestX,
        doorDestY,
        doorDestZ,
        doorScaleMult,
        doorSceneScale,
      };
    };
    let layout = getResponsiveLayout(width, height);
    camera.position.set(0.32, 0.86, layout.printerCamZ);
    camera.lookAt(0, -0.14, 0.05);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.localClippingEnabled = true;

    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    // Warm Gallery Red & Off-White Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xfffcf8, 0xe8cbc6, 1.05);
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0xfff6f2, 0.48);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff9f2, 2.25);
    keyLight.position.set(3.4, 5.2, 4.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    const d = 4.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    // Warm ruby/crimson rim bounce & soft champagne gold rear rim
    const rimLight = new THREE.DirectionalLight(0xfca5a5, 1.35);
    rimLight.position.set(-4.4, 3.0, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xfff7f3, 1.15);
    fillLight.position.set(-3.0, 1.4, 3.4);
    scene.add(fillLight);

    const lowFrontFill = new THREE.DirectionalLight(0xfdf2f2, 0.72);
    lowFrontFill.position.set(0.5, 0.3, 4.5);
    scene.add(lowFrontFill);

    const rearGoldFill = new THREE.DirectionalLight(0xffe8c2, 1.35);
    rearGoldFill.position.set(3.4, 2.4, -4.0);
    scene.add(rearGoldFill);

    // Subtle soft studio floor shadow beneath Canon PRO printer on off-white floor
    const shadowFloorGeo = new THREE.PlaneGeometry(14, 14);
    shadowFloorGeo.rotateX(-Math.PI / 2);
    const shadowFloorMat = new THREE.ShadowMaterial({ opacity: 0.24 });
    const shadowFloor = new THREE.Mesh(shadowFloorGeo, shadowFloorMat);
    shadowFloor.position.y = -0.672;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    // =========================================================================
    // 3. TEXTURES, PRINTER, FRAMED ARTWORK, FLOATING GALLERY FRAMES & DOORSTEP
    // =========================================================================
    const textures = createStudioTextures();
    const textureLoader = new THREE.TextureLoader();
    const artworkTex = textureLoader.load(FEATURED_ARTWORK.textureSrc);
    artworkTex.colorSpace = THREE.SRGBColorSpace;
    artworkTex.anisotropy = 8;

    const printerRig = createStudioPrinter(textures.oledMap, textures.paperMap);
    printerRig.group.position.set(0, -0.22, 0);
    scene.add(printerRig.group);

    const framedRig = createFramedArtworkRig({
      artworkTexture: artworkTex,
      frameFinishes: textures.frameFinishes,
      paperMap: textures.paperMap,
      paperBump: textures.paperBump,
      greenMap: textures.greenMap,
      greenBump: textures.greenBump,
      bubbleBump: textures.bubbleBump,
      paperWidth: FEATURED_ARTWORK.paperWidth,
      paperHeight: FEATURED_ARTWORK.paperHeight,
      artWidth: FEATURED_ARTWORK.artWidth,
      artHeight: FEATURED_ARTWORK.artHeight,
      frameWidth: FEATURED_ARTWORK.frameWidth,
      frameDepth: FEATURED_ARTWORK.frameDepth,
    });
    scene.add(framedRig.productGroup);

    const floatingFramesRig = createFloatingFramesRig(textures.frameFinishes);
    scene.add(floatingFramesRig.group);

    const doorstepRig = createDoorstepRig();
    scene.add(doorstepRig.group);

    const roomRig = createRoomRig();
    roomRig.setResponsive(layout.isCompact);
    scene.add(roomRig.group);

    // =========================================================================
    // 5. RAYCASTER FOR INTERACTIVE BACKGROUND FLOATING 3D FRAMES + SCROLL STATE
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let floatingWeightLive = 0;
    let appliedFrameId: FrameStyleId = DEFAULT_FRAME_STYLE_ID;
    let appliedWallId: string = DEFAULT_WALL_COLOR_ID;

    const state = {
      progress: 0.0,
      mouseX: 0,
      mouseY: 0,
      smoothMouseX: 0,
      smoothMouseY: 0,
    };

    const pickFloatingFrame = (clientX: number, clientY: number): FrameStyleId | null => {
      if (floatingWeightLive < 0.25) return null;
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(floatingFramesRig.pickTargets, true);
      for (const hit of hits) {
        const fid = hit.object.userData?.frameId as FrameStyleId | undefined;
        if (fid) return fid;
      }
      return null;
    };

    const onWindowPointerMove = (e: PointerEvent) => {
      if (!reduced) {
        state.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
        state.mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
      }
      const hitId = pickFloatingFrame(e.clientX, e.clientY);
      if (hitId !== hoveredFrameIdRef.current) {
        hoveredFrameIdRef.current = hitId;
        setHoveredFrameId(hitId);
        host.style.cursor = hitId ? "pointer" : "default";
      }
    };

    const onCanvasClick = (e: MouseEvent) => {
      const hitId = pickFloatingFrame(e.clientX, e.clientY);
      if (hitId) {
        selectedFrameIdRef.current = hitId;
        setSelectedFrameId(hitId);
        frameSwapBounceRef.current = 1.0;
      }
    };

    window.addEventListener("pointermove", onWindowPointerMove, { passive: true });
    host.addEventListener("click", onCanvasClick);

    let lastReportedPct = -1;

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: () => `+=${Math.round(window.innerHeight * 7.2)}`,
      pin: true,
      scrub: reduced ? true : 0.7,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        state.progress = self.progress;
        const quantized = Math.round(self.progress * 100);
        if (quantized !== lastReportedPct) {
          lastReportedPct = quantized;
          setScrollProgress(self.progress);
        }
      },
    });

    const jumpToStage = (targetProgress: number) => {
      const span = trigger.end - trigger.start;
      const targetY = Math.round(trigger.start + span * clamp01(targetProgress));
      if (lenis) {
        lenis.scrollTo(targetY, { duration: 1.0 });
      } else {
        window.scrollTo({ top: targetY, behavior: "auto" });
      }
    };
    scrollToStageRef.current = jumpToStage;

    const onStorefrontJump = (ev: Event) => {
      const customEv = ev as CustomEvent<{ progress?: number }>;
      jumpToStage(customEv.detail?.progress ?? 0);
    };
    const onWindowLoad = () => ScrollTrigger.refresh();
    window.addEventListener("clickedart:jump-studio", onStorefrontJump);
    window.addEventListener("load", onWindowLoad);

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      layout = getResponsiveLayout(w, h);
      roomRig.setResponsive(layout.isCompact);
      ScrollTrigger.refresh();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(host);

    // =========================================================================
    // 6. PER-FRAME 3D SCENE EVALUATOR (SCENES 01 -> 10)
    // =========================================================================
    const clock = new THREE.Clock();
    let rafId = 0;
    let prevElapsed = 0;
    let prevWallMs = 0;
    let doorstepSpinTime = 0;
    let doorCycleTime = 0;
    let roomAutoTime = 0;

    const feedClipZLocal = printerRig.feedClipZ;
    const nozzleZLocal = printerRig.nozzleZ;
    const halfPaperH = FEATURED_ARTWORK.paperHeight / 2;
    const paperStartZ = feedClipZLocal - halfPaperH - 0.04;
    const paperExitZ = 0.46 + halfPaperH + 0.06;

    const renderFrame = () => {
      rafId = window.requestAnimationFrame(renderFrame);
      const elapsed = clock.getElapsedTime();
      const dt = Math.min(Math.max(elapsed - prevElapsed, 0), 0.25);
      prevElapsed = elapsed;
      const nowMs = performance.now();
      const wallDt =
        prevWallMs === 0 ? 0 : Math.min(Math.max((nowMs - prevWallMs) / 1000, 0), 0.5);
      prevWallMs = nowMs;
      const p = state.progress;

      // Sync active frame texture & living room wall color without scene teardown
      if (appliedFrameId !== selectedFrameIdRef.current) {
        appliedFrameId = selectedFrameIdRef.current;
        framedRig.setFrameStyle(appliedFrameId);
      }
      if (appliedWallId !== selectedWallIdRef.current) {
        appliedWallId = selectedWallIdRef.current;
        const wallItem = WALL_COLOR_CATALOG.find((w) => w.id === appliedWallId);
        if (wallItem) roomRig.setWallColor(wallItem.hex);
      }
      if (frameSwapBounceRef.current > 0.001) {
        frameSwapBounceRef.current = Math.max(0, frameSwapBounceRef.current - dt * 3.2);
      }
      const swapPulse = Math.sin(frameSwapBounceRef.current * Math.PI);

      // Smooth pointer parallax
      state.smoothMouseX = lerp(state.smoothMouseX, state.mouseX, 0.06);
      state.smoothMouseY = lerp(state.smoothMouseY, state.mouseY, 0.06);
      const parallaxX = reduced ? 0 : state.smoothMouseX * 0.09;
      const parallaxY = reduced ? 0 : state.smoothMouseY * 0.05;

      // Continuous 10-stage scroll progress curves:
      const s2Print = smoothstep(0.075, 0.175, p);      // 02: Print emerges
      const s3ZoomMove = smoothstep(0.175, 0.255, p);   // 03: Zooms & shifts right
      const s4FrameIn = smoothstep(0.255, 0.335, p);    // 04a: Default frame locks onto print first
      const s5Rotate = smoothstep(0.415, 0.505, p);     // 05: 3D rotation to expose bevel depth & rear cavity
      const s6Backing = smoothstep(0.505, 0.585, p);    // 06: Green conservation backing panel inserts
      const s7Glass = smoothstep(0.585, 0.665, p);      // 07: Return front & UV museum glass glides in
      const s8Packing = smoothstep(0.665, 0.775, p);    // 08: Bubble wrap -> slides into honey-kraft crate -> seals
      const s9Doorstep = smoothstep(0.775, 0.84, p);    // 09: Parcel lands on 3D house porch steps & greeting opens
      const s10Room = smoothstep(0.88, 0.915, p);       // 10: Living room enters; human unboxes & hangs framed photo on wall
      const roomEase = easeOutCubic(s10Room);

      // Live turntable spin & brisk doorway open/peek/close cycle while viewing Stage 09 porch
      const onPorchFactor = s9Doorstep * (1 - roomEase);
      if (onPorchFactor > 0.2 && !reduced) {
        doorstepSpinTime += wallDt;
      } else {
        doorstepSpinTime = lerp(doorstepSpinTime, 0, 0.18);
      }

      if (onPorchFactor > 0.35) {
        doorCycleTime += wallDt;
      } else {
        doorCycleTime = 0;
      }

      // Live take-out-of-box & mount-on-wall animation inside Stage 10 Living Room
      if (s10Room > 0.35) {
        if (replayRoomRequestRef.current) {
          roomAutoTime = 0;
          replayRoomRequestRef.current = false;
        }
        roomAutoTime += wallDt;
      } else {
        roomAutoTime = 0;
      }
      const roomAnim = clamp01(roomAutoTime / 4.0);

      const doorArrivalWeight = smoothstep(0.45, 0.92, s9Doorstep) * (1 - roomEase);
      const cycleDuration = 4.0;
      const cyclePhase = ((doorCycleTime + 0.5) % cycleDuration) / cycleDuration;
      const cycleOpenClose =
        cyclePhase < 0.28
          ? easeOutCubic(smoothstep(0.0, 0.28, cyclePhase))
          : cyclePhase < 0.52
            ? 1.0
            : cyclePhase < 0.8
              ? 1.0 - smoothstep(0.52, 0.8, cyclePhase)
              : 0.0;
      const doorOpenAmount = doorArrivalWeight * cycleOpenClose;

      // ── Idle Motion (Scene 1 before scroll begins)
      const idleAmt = reduced ? 0 : 1 - smoothstep(0.01, 0.12, p);
      const idleFloatY = Math.sin(elapsed * 1.4) * 0.012 * idleAmt;
      const idleYaw = Math.sin(elapsed * 0.75) * 0.035 * idleAmt;

      // ── 1. PRINTER RIG TRANSFORM & PRINTHEAD CARRIAGE
      const printerDrop = easeOutCubic(s3ZoomMove);
      const printShiftX = easeOutCubic(smoothstep(0.08, 0.18, p)) * (layout.rightOffset * 0.72);
      const printerBaseY = -0.36;
      printerRig.group.position.set(
        printShiftX + lerp(0, -1.65, printerDrop),
        printerBaseY + idleFloatY - printerDrop * 1.85,
        lerp(0, -3.8, printerDrop)
      );
      printerRig.group.rotation.y = idleYaw + printerDrop * -0.45;
      printerRig.group.rotation.x = printerDrop * 0.22;
      const printerScale = lerp(layout.stageScale, layout.stageScale * 0.55, printerDrop);
      printerRig.group.scale.setScalar(printerScale);
      printerRig.group.visible = printerDrop < 0.98;

      shadowFloor.position.y = printerBaseY - 1.035 * layout.stageScale;
      shadowFloorMat.opacity = 0.24 * (1 - printerDrop);

      if (s2Print > 0.01 && s2Print < 0.99) {
        printerRig.carriage.position.x = reduced
          ? lerp(-0.62, 0.5, (s2Print * 3) % 1)
          : -0.07 + Math.sin(p * 115.0) * 0.62;
        printerRig.bayLight.intensity = reduced
          ? 2.1
          : 2.2 + Math.sin(p * 180.0) * 0.35;
      } else {
        printerRig.carriage.position.x = lerp(
          printerRig.carriage.position.x,
          -0.07 + Math.sin(elapsed * 1.1) * 0.14 * idleAmt,
          0.1
        );
        printerRig.bayLight.intensity = 0.85 + idleAmt * 0.25;
      }
      printerRig.bayLight.position.x = printerRig.carriage.position.x;

      // ── 2. PAPER SHEET FEED, PROGRESSIVE INK PRINT & UPRIGHT LIFT
      const feedZ = lerp(paperStartZ, paperExitZ, easeOutCubic(s2Print));
      const vAtNozzle = clamp01(0.5 - (nozzleZLocal - feedZ) / FEATURED_ARTWORK.paperHeight);
      const finalReveal = s2Print >= 0.98 ? 1.0 : vAtNozzle;

      const bendAmount = Math.sin(s2Print * Math.PI * 0.85) * (1 - easeOutCubic(s3ZoomMove));
      const clipActive = s2Print < 0.97 && s3ZoomMove < 0.02;

      framedRig.updatePrintState({
        printReveal: finalReveal,
        bendAmount,
        clipActive,
        clipPlaneZ: feedClipZLocal * layout.stageScale,
      });

      // Product group transform across Stages 03 -> 10
      const zoomEase = easeOutCubic(s3ZoomMove);
      const packLiftArc =
        Math.sin(clamp01((s8Packing - 0.16) / 0.78) * Math.PI) *
        (s8Packing > 0.16 && s8Packing < 0.95 ? 1 : 0) *
        (1 - roomEase);
      const doorEase = easeOutCubic(s9Doorstep);
      const slotAlignY = printerBaseY + printerRig.slotY * layout.stageScale;
      const inspectShiftX = Math.sin(s5Rotate * Math.PI) * -0.18 * (layout.rightOffset > 0 ? 1 : 0);
      const preRoomX =
        lerp(printShiftX, lerp(layout.rightOffset, layout.doorDestX, doorEase), zoomEase) +
        inspectShiftX * (1 - roomEase);
      const flightHopY = Math.sin(doorEase * Math.PI) * 0.24 * (1 - roomEase);
      const destY = lerp(layout.productY, layout.doorDestY, doorEase) + flightHopY;
      const preRoomY = lerp(slotAlignY + idleFloatY, destY, zoomEase) - packLiftArc * 0.36;
      const preRoomZ = lerp(0, lerp(0.42, layout.doorDestZ, doorEase), zoomEase) + swapPulse * 0.09;
      const preRoomScale =
        lerp(layout.stageScale, layout.productScale, zoomEase) *
        lerp(1.0, 0.64, packLiftArc) *
        lerp(1.0, layout.doorScaleMult, doorEase) *
        (1 + swapPulse * 0.045);

      // Stage 10 Living Room unboxing -> lifting -> hanging targets
      const roomCenterX = layout.isCompact ? 0.0 : 0.68;
      const roomFloorY = -1.25;
      const roomBoxY = roomFloorY + 0.34;
      const roomBoxZ = 0.52;
      const roomBoxScale = layout.isCompact ? 0.34 : 0.48;
      const roomWallY = layout.isCompact ? 0.02 : 0.58;
      const roomWallZ = -0.37;
      const roomWallScale = layout.isCompact ? 0.4 : 0.54;

      const roomLiftPhase = easeOutCubic(smoothstep(0.14, 0.74, roomAnim));
      const roomTargetY = lerp(roomBoxY, roomWallY, roomLiftPhase);
      const roomTargetZ = lerp(roomBoxZ, roomWallZ, roomLiftPhase);
      const roomTargetScale = lerp(roomBoxScale, roomWallScale, roomLiftPhase);

      const targetX = lerp(preRoomX, roomCenterX, roomEase);
      const targetY = lerp(preRoomY, roomTargetY, roomEase);
      const targetZ = lerp(preRoomZ, roomTargetZ, roomEase);
      const finalProductScale = lerp(preRoomScale, roomTargetScale, roomEase);

      framedRig.productGroup.position.set(targetX, targetY, targetZ);
      framedRig.productGroup.scale.setScalar(finalProductScale);
      framedRig.productGroup.rotation.z = 0;

      framedRig.paperGroup.position.set(0, 0, lerp(feedZ, 0, zoomEase));
      framedRig.paperGroup.rotation.x = lerp(-Math.PI / 2, 0, zoomEase);
      framedRig.paperGroup.rotation.y = 0;
      framedRig.paperGroup.visible = s2Print > 0.005 || s3ZoomMove > 0;

      // ── 3. ONE UNIFIED FRAMING STEP (4 Mitered Rails — Default Walnut or Picked Pattern)
      animateRailSet(framedRig.rails, s4FrameIn, 1.05, 0.35, 0);

      // ── 4. FLOATING EMPTY 3D FRAMES (Arrive Left -> Center & Right -> Center AFTER hero frame locks in)
      const stage4FloatWeight = smoothstep(0.335, 0.395, p) * (1 - smoothstep(0.415, 0.47, p));
      floatingWeightLive = stage4FloatWeight;

      floatingFramesRig.update({
        weight: floatingWeightLive,
        elapsed,
        selectedId: selectedFrameIdRef.current,
        hoveredId: hoveredFrameIdRef.current,
        isCompact: layout.isCompact,
        reducedMotion: reduced,
      });

      const doorAppear = smoothstep(0.775, 0.815, p) * (1 - roomEase);
      const doorAppearEase = easeOutCubic(doorAppear);

      // ── 5. 3D ROTATION ACROSS FRAMING, BACKING, BOX PACKING, DOORSTEP SPIN & ROOM HANG
      const tiltOnFrame = lerp(0, -0.18, easeOutCubic(s4FrameIn));
      const turnToBack = lerp(0, -2.3, smoothstep(0.0, 1.0, s5Rotate));
      const slightPartialReturn = lerp(0, 0.22, smoothstep(0.0, 0.8, s6Backing));
      const returnTo3QuarterForGlass = lerp(0, 1.76, smoothstep(0.0, 0.3, s7Glass));
      const settleFrontAfterGlass = lerp(0, 0.32, smoothstep(0.78, 1.0, s7Glass));
      const returnToFrontForGlass = returnTo3QuarterForGlass + settleFrontAfterGlass;

      const boxInspectYaw =
        Math.sin(clamp01((s8Packing - 0.2) / 0.78) * Math.PI) *
        -0.44 *
        (s8Packing > 0.2 ? 1 : 0);
      const doorstepScrollSpin =
        easeOutCubic(s9Doorstep) * (Math.PI * 2) + lerp(0, -0.44, easeOutCubic(s9Doorstep));
      const doorstepLiveSpin = onPorchFactor * doorstepSpinTime * 0.42;

      const preRoomRotY =
        tiltOnFrame +
        turnToBack +
        slightPartialReturn +
        returnToFrontForGlass +
        boxInspectYaw +
        doorstepScrollSpin +
        doorstepLiveSpin +
        swapPulse * 0.14;

      framedRig.productGroup.rotation.y =
        preRoomRotY * (1 - roomEase) + parallaxX * lerp(0.5, 0.06, roomEase);

      const xTiltInspect = lerp(
        0,
        0.1,
        Math.sin(clamp01(s5Rotate * 0.5 + (1 - s7Glass) * 0.5) * Math.PI) *
        (s5Rotate > 0 ? 1 : 0)
      );
      const boxTopViewTiltX =
        Math.sin(clamp01((s8Packing - 0.22) / 0.72) * Math.PI) *
        0.3 *
        (s8Packing > 0.22 ? 1 : 0);
      const preRoomRotX =
        (s5Rotate > 0 ? lerp(0.08, 0.0, smoothstep(0.0, 0.42, s7Glass)) * s5Rotate : 0) +
        boxTopViewTiltX +
        xTiltInspect * 0.25;
      framedRig.productGroup.rotation.x =
        preRoomRotX * (1 - roomEase) + parallaxY * lerp(0.3, 0.05, roomEase);

      // ── 6. GREEN BACKING PANEL & UV MUSEUM GLASS GLAZING
      framedRig.backingGroup.visible = s6Backing > 0.005;
      const backEase = easeOutCubic(s6Backing);
      framedRig.backingGroup.position.set(0, 0, lerp(-1.25, -0.044, backEase));

      const glassInsert = smoothstep(0.14, 0.88, s7Glass);
      framedRig.glassGroup.visible = glassInsert > 0.005;
      const glassEase = easeOutCubic(glassInsert);
      framedRig.glassGroup.position.set(
        lerp(-0.24, 0, glassEase),
        lerp(0.42, 0, glassEase),
        lerp(0.76, 0.052, glassEase)
      );
      framedRig.glassGroup.rotation.y = lerp(-0.12, 0, glassEase);
      framedRig.updateGlassSheen(
        lerp(-0.42, 0.25, s7Glass) + Math.sin(elapsed * 0.8) * 0.08 * roomEase,
        0.78 + Math.sin(glassInsert * Math.PI) * 0.65
      );

      // ── 7. STAGE 08 PACKING -> STAGE 09 PORCH -> STAGE 10 ROOM UNBOXING
      const wrapEase = easeOutCubic(smoothstep(0.0, 0.3, s8Packing));
      const guardEase = easeOutCubic(smoothstep(0.1, 0.36, s8Packing));
      const liftAboveBoxEase = easeOutCubic(smoothstep(0.22, 0.42, s8Packing));
      const dropIntoBoxEase = clamp01((s8Packing - 0.4) / 0.4);
      const dropSmooth = dropIntoBoxEase * dropIntoBoxEase * (3 - 2 * dropIntoBoxEase);
      const dustFlapClose = easeOutCubic(smoothstep(0.76, 0.89, s8Packing));
      const mainFlapClose = easeOutCubic(smoothstep(0.82, 0.95, s8Packing));
      const boxAppearEase = easeOutCubic(smoothstep(0.24, 0.44, s8Packing));
      const boxSealEase = easeOutCubic(smoothstep(0.9, 1.0, s8Packing));

      const roomOpenEase = easeOutCubic(smoothstep(0.0, 0.22, roomAnim));
      const roomUnwrapFade = 1 - smoothstep(0.1, 0.26, roomAnim);
      const roomBoxFade = 1 - smoothstep(0.26, 0.5, roomAnim);

      const effectiveMainFlap = mainFlapClose * (1 - roomOpenEase * roomEase);
      const effectiveDustFlap = dustFlapClose * (1 - roomOpenEase * roomEase);

      const showPackShell = s8Packing > 0.005 && (roomEase < 0.05 || roomUnwrapFade > 0.02);
      framedRig.bubbleWrapGroup.visible = showPackShell;
      framedRig.bubbleWrapGroup.scale.set(
        lerp(1.14, 1.0, wrapEase),
        lerp(1.12, 1.0, wrapEase),
        lerp(1.85, 1.0, wrapEase) * lerp(1.0, 1.18, (1 - roomUnwrapFade) * roomEase)
      );
      framedRig.cornerGuards.forEach((cg) => {
        const bx = cg.userData.baseX as number;
        const by = cg.userData.baseY as number;
        const sx = cg.userData.sx as number;
        const sy = cg.userData.sy as number;
        const guardRetract = roomEase > 0.05 ? 1 - roomUnwrapFade : 1 - guardEase;
        cg.position.set(bx + sx * 0.38 * guardRetract, by + sy * 0.38 * guardRetract, 0);
        cg.visible = showPackShell && s8Packing > 0.08;
      });

      const innerLiftY = lerp(0, 1.85, liftAboveBoxEase) * (1 - dropSmooth) * (1 - roomEase);
      framedRig.innerContentGroup.position.set(0, innerLiftY, 0);
      framedRig.innerContentGroup.visible = effectiveMainFlap < 0.96;

      const box = framedRig.shippingBox;
      const boxShown = s8Packing > 0.22 && (roomEase < 0.05 || roomBoxFade > 0.02);
      box.group.visible = boxShown;
      const invProductScale = 1 / Math.max(0.1, finalProductScale);
      box.group.position.set(
        0,
        lerp(lerp(-1.35, 0, boxAppearEase), (roomBoxY - targetY) * invProductScale, roomEase),
        lerp(0, (roomBoxZ - targetZ) * invProductScale, roomEase)
      );
      const baseBoxScale =
        lerp(0.86, 1.0, boxAppearEase) *
        lerp(1.0, roomBoxFade * roomBoxScale * invProductScale, roomEase);
      box.group.scale.set(
        baseBoxScale,
        baseBoxScale * lerp(lerp(1.0, 0.72, doorEase), 0.72, roomEase),
        baseBoxScale * lerp(lerp(1.0, 1.24, doorEase), 1.24, roomEase)
      );

      box.leftFlapPivot.rotation.z = lerp(1.95, 0, effectiveDustFlap);
      box.rightFlapPivot.rotation.z = lerp(-1.95, 0, effectiveDustFlap);
      box.frontFlapPivot.rotation.x = lerp(2.22, 0, effectiveMainFlap);
      box.backFlapPivot.rotation.x = lerp(-2.22, 0, effectiveMainFlap);

      const useSealedCube =
        effectiveMainFlap >= 0.94 || (s9Doorstep > 0.01 && roomEase < 0.35);
      box.openShellGroup.visible = !useSealedCube;
      box.sealedCubeGroup.visible = useSealedCube;

      box.sealGroup.visible =
        boxShown &&
        (boxSealEase > 0.02 || s9Doorstep > 0.01) &&
        (roomEase < 0.08 || roomOpenEase < 0.35);
      box.sealGroup.position.set(0, lerp(0.16, 0, Math.max(boxSealEase, doorEase)), 0);

      // ── 8. STAGE 09 3D HOUSE PORCH + STAGE 10 3D LIVING ROOM GALLERY DISPLAY
      doorstepRig.group.visible = doorAppear > 0.005;
      doorstepRig.setReveal(doorAppear);
      doorstepRig.setDoorAnimation(doorOpenAmount);

      const settledBoxScale = layout.productScale * layout.doorScaleMult;
      const halfSettledBoxH = 0.9288 * settledBoxScale;
      const stepWorldY = layout.doorDestY - halfSettledBoxH;
      doorstepRig.group.position.set(
        layout.doorDestX,
        lerp(stepWorldY - 0.32, stepWorldY, doorAppearEase),
        lerp(layout.doorDestZ - 0.85, layout.doorDestZ, doorAppearEase)
      );
      doorstepRig.group.scale.setScalar(layout.doorSceneScale);
      const touchProximity = clamp01(1 - Math.max(0, destY - layout.doorDestY) / 0.42);
      doorstepRig.groundShadowMat.opacity = 0.22 * doorAppear * touchProximity;
      doorstepRig.contactShadowMat.opacity = 0.88 * doorAppear * (0.18 + 0.82 * touchProximity);
      doorstepRig.porchLight.intensity = 2.6 * doorAppear;

      roomRig.setReveal(roomEase);

      // ── 9. CAMERA POSITION & TARGET LOOK
      const camZoom = easeOutCubic(s3ZoomMove);
      const feedPullback = Math.sin(s2Print * Math.PI * 0.85) * (1 - camZoom);
      const roomCamZ = layout.isCompact ? 8.35 : 5.42;
      const roomCamY = layout.isCompact ? -0.52 : 0.06;
      const roomLookY = layout.isCompact ? -0.68 : -0.05;

      const preRoomCamZ =
        lerp(layout.printerCamZ, layout.frameCamZ, camZoom) +
        feedPullback * 0.55 +
        packLiftArc * 0.95 +
        lerp(0, 0.14, doorEase);
      const preRoomCamY =
        lerp(0.86, 0.04, camZoom) +
        feedPullback * 0.65 +
        lerp(0, 1.14, doorEase);
      const preRoomLookY =
        lerp(-0.14, -0.02, camZoom) - feedPullback * 0.14 - lerp(0, 0.5, doorEase);

      const finalCamZ = lerp(preRoomCamZ, roomCamZ, roomEase);
      const camX = lerp(0.32, 0.0, camZoom) * (1 - roomEase) + parallaxX * lerp(1, 0.35, roomEase);
      const camY = lerp(preRoomCamY, roomCamY, roomEase) + parallaxY * lerp(1, 0.35, roomEase);

      camera.position.set(camX, camY, finalCamZ);
      camera.lookAt(
        lerp(0, 0.06, camZoom) * (1 - roomEase) + lerp(0, layout.isCompact ? 0.0 : 0.25, roomEase),
        lerp(preRoomLookY, roomLookY, roomEase),
        lerp(0.05, 0.0, camZoom) + feedPullback * 0.46 * (1 - roomEase)
      );

      renderer.render(scene, camera);
    };

    renderFrame();

    // =========================================================================
    // 7. CLEANUP ALL THREE.JS & GSAP / LENIS RESOURCES
    // =========================================================================
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("clickedart:jump-studio", onStorefrontJump);
      window.removeEventListener("load", onWindowLoad);
      window.removeEventListener("pointermove", onWindowPointerMove);
      host.removeEventListener("click", onCanvasClick);
      resizeObserver.disconnect();
      trigger.kill();
      gsap.ticker.remove(onTick);
      if (lenis) lenis.destroy();
      printerRig.dispose();
      framedRig.dispose();
      floatingFramesRig.dispose();
      doorstepRig.dispose();
      roomRig.dispose();
      textures.disposeAll();
      artworkTex.dispose();
      shadowFloorGeo.dispose();
      shadowFloorMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <section
      id="print-studio"
      ref={sectionRef}
      aria-label="Scroll-driven 3D print to framed artwork showcase"
      className="relative w-full h-screen overflow-hidden bg-[radial-gradient(circle_at_64%_42%,#ffffff_0%,#faf5ef_46%,#f3e6e2_80%,#ebd4ce_100%)] text-zinc-900 select-none"
    >
      {/* Warm Crimson Studio Aura & Architectural Dot Matrix */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 66% 48%, rgba(220, 38, 38, 0.14) 0%, rgba(185, 28, 28, 0.05) 38%, transparent 72%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(185, 28, 28, 0.14) 1px, transparent 0)",
          backgroundSize: "34px 34px",
        }}
      />

      {/* Full-Viewport Interactive Three.js WebGL Stage */}
      <div
        ref={canvasHostRef}
        className="absolute inset-0 w-full h-full z-10 pointer-events-auto"
      />

      {/* Floating 3D Frame Hover Tooltip Pill */}
      {hoveredFrameMeta && isFrameStudioStep && (
        <div className="pointer-events-none fixed top-20 right-6 z-40 hidden md:flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[#fffcf9]/95 border border-red-600/35 shadow-lg backdrop-blur-md">
          <span
            className="w-3.5 h-3.5 rounded-full border border-black/15"
            style={{ backgroundColor: hoveredFrameMeta.swatchHex }}
          />
          <span className="text-[11px] font-mono text-zinc-800">
            Click to apply <strong className="text-red-700">{hoveredFrameMeta.name}</strong>
          </span>
        </div>
      )}

      {/* Scene 1 — Top Center Editorial Header (fades cleanly as scroll begins) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-16 sm:top-14 z-20 flex flex-col items-center text-center px-5 sm:px-6 transition-all duration-500"
        style={{
          opacity: clamp01(1 - scrollProgress * 9),
          transform: prefersReducedMotion ? "none" : `translateY(${scrollProgress * -40}px)`,
        }}
      >
        <span className="text-[10px] md:text-xs font-mono tracking-[0.28em] uppercase text-red-600 font-semibold mb-1">
          CLICKEDART PRINT &amp; FRAMING STUDIO
        </span>
        <h1 className="text-2xl md:text-4xl font-bold tracking-tight text-zinc-900 max-w-2xl leading-[1.08]">
          From Studio Pigment <span className="text-red-600">to Gallery Frame</span>
        </h1>
        <p className="mt-1.5 text-xs md:text-sm text-zinc-600 max-w-xl">
          Scroll to print {FEATURED_ARTWORK.title}, explore floating 3D frames, pack for doorstep delivery, and choose your finish.
        </p>
      </div>

      {/* Bottom Scroll Prompt (Scene 1 only, above interactive stage dock) */}
      <div
        className="pointer-events-none absolute bottom-16 sm:bottom-20 inset-x-0 z-20 flex flex-col items-center gap-1.5 transition-opacity duration-300"
        style={{
          opacity: clamp01(1 - scrollProgress * 12),
        }}
      >
        <div className="w-5 h-7 rounded-full border border-red-900/30 bg-white/70 flex items-start justify-center p-1">
          <span
            className={`w-1 h-1.5 rounded-full bg-red-600 ${prefersReducedMotion ? "" : "animate-bounce"
              }`}
          />
        </div>
        <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-zinc-600">
          Scroll or pick a stage below
        </span>
      </div>

      {/* Scenes 2–10 — Left-Aligned Editorial Card + Frame Studio + Room Wall Customizer */}
      <div
        className={`pointer-events-none absolute z-20 inset-x-3 sm:inset-x-4 bottom-14 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:left-10 lg:left-14 md:right-auto transition-all duration-300 ${isRoomStep ? "md:max-w-[380px]" : "md:max-w-md"
          }`}
        style={{
          opacity: scrollProgress >= 0.075 ? clamp01((scrollProgress - 0.055) * 14) : 0,
        }}
      >
        <div className="pointer-events-auto p-3 md:p-6 rounded-xl md:rounded-2xl bg-[#fffcf8]/92 backdrop-blur-md border border-red-900/15 shadow-[0_24px_60px_-15px_rgba(153,27,27,0.16)]">
          <div className="flex items-center justify-between gap-4 mb-1">
            <span className="text-[9.5px] md:text-xs font-mono tracking-[0.2em] uppercase text-red-600 font-semibold">
              {activeScene.eyebrow}
            </span>
            <span className="text-[10px] font-mono text-zinc-500">
              {Math.round(scrollProgress * 100)}%
            </span>
          </div>

          <h2 className="text-base sm:text-xl md:text-2xl font-bold tracking-tight text-zinc-900 leading-tight">
            {activeScene.title}
          </h2>
          <p className="mt-1 md:mt-1.5 text-[11px] md:text-sm text-zinc-600 leading-snug md:leading-relaxed line-clamp-2 md:line-clamp-none">
            {activeScene.description}
          </p>

          {/* Compact Specification Table */}
          <div className="mt-2 pt-2 md:mt-3 md:pt-3 border-t border-red-900/10 grid grid-cols-2 gap-x-3 md:gap-x-4 gap-y-1 md:gap-y-1.5 text-[10px] md:text-[11px] font-mono">
            <div>
              <span className="text-zinc-500 block text-[8.5px] md:text-[9px] uppercase">Artwork</span>
              <span className="text-zinc-900 font-medium">{FEATURED_ARTWORK.title}</span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[8.5px] md:text-[9px] uppercase">Frame Finish</span>
              <span className="text-red-700 font-semibold">{selectedFrameMeta.name}</span>
            </div>
            <div className="hidden md:block">
              <span className="text-zinc-500 block text-[9px] uppercase">Glazing</span>
              <span className={scrollProgress >= 0.585 ? "text-teal-700 font-medium" : "text-zinc-800"}>
                {scrollProgress >= 0.585 ? "UV Museum Glass" : FEATURED_ARTWORK.dimensions}
              </span>
            </div>
            <div className="hidden md:block">
              <span className="text-zinc-500 block text-[9px] uppercase">Status</span>
              <span className="text-emerald-700 font-medium">
                {isRoomStep
                  ? "Hung on Gallery Wall"
                  : scrollProgress >= 0.775
                    ? "Doorstep Delivered"
                    : scrollProgress >= 0.665
                      ? "Honeycomb Box Crate"
                      : "Green Acid-Free Seal"}
              </span>
            </div>
          </div>

          {/* Interactive ClickedArt Patterned Frame Swatch Selector (Stage 04) */}
          {isFrameStudioStep && (
            <div className="mt-2 pt-2 md:mt-3 md:pt-3 border-t border-red-900/10">
              <div className="flex items-center justify-between mb-1.5 md:mb-2">
                <span className="text-[9px] md:text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  Patterned 3D Frames <span className="hidden sm:inline">(or click in scene)</span>
                </span>
                <span className="text-[9px] md:text-[10px] font-mono text-red-600 truncate max-w-[130px] md:max-w-[145px]">
                  {selectedFrameMeta.patternLabel}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1 md:gap-1.5">
                {FRAME_CATALOG.map((item) => {
                  const active = item.id === selectedFrameId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectFrame(item.id)}
                      aria-pressed={active}
                      aria-label={`Select frame ${item.name}`}
                      title={`${item.name} — ${item.patternLabel}`}
                      className={`group flex flex-col items-center gap-0.5 md:gap-1 p-1 md:p-1.5 rounded-lg md:rounded-xl border transition-colors duration-100 cursor-pointer ${active
                        ? "border-red-600 bg-red-50/90 ring-2 ring-red-600/20 shadow-sm"
                        : "border-zinc-200 bg-white/80 hover:border-red-300 hover:bg-red-50/40"
                        }`}
                    >
                      <span
                        className="w-5 h-5 md:w-6 md:h-6 rounded-md border border-black/15 shadow-inner block relative overflow-hidden"
                        style={{
                          background: item.accentHex
                            ? `linear-gradient(135deg, ${item.swatchHex} 60%, ${item.accentHex} 100%)`
                            : item.swatchHex,
                        }}
                      />
                      <span className="text-[8px] md:text-[9px] font-mono text-zinc-700 leading-none truncate w-full text-center">
                        {item.name.split(" ").pop()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stage 10 Live Wall Colour Switcher (matching Living Room preview) */}
          {isRoomStep && (
            <div className="mt-2 pt-2 md:mt-3 md:pt-3 border-t border-red-900/10">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[9px] md:text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  Wall Colour
                </span>
                <span className="text-[9px] md:text-[10px] font-mono text-sky-700 font-medium">
                  {selectedWallMeta.name}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {WALL_COLOR_CATALOG.map((wall) => {
                  const active = wall.id === selectedWallId;
                  return (
                    <button
                      key={wall.id}
                      type="button"
                      onClick={() => selectWallColor(wall.id)}
                      aria-pressed={active}
                      aria-label={`Set wall colour ${wall.name}`}
                      title={wall.name}
                      className={`h-7 flex-1 rounded-lg border transition-transform cursor-pointer ${active
                        ? "border-red-600 ring-2 ring-red-600/25 scale-[1.03]"
                        : "border-zinc-300 hover:border-zinc-500"
                        }`}
                      style={{ backgroundColor: wall.hex }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Stage 09 Doorstep -> Room Transition CTA & Stage 10 Replay / Store CTAs */}
          <div
            className="mt-2.5 md:mt-3.5 flex flex-wrap items-center gap-1.5 md:gap-2 transition-all duration-300"
            style={{
              opacity: scrollProgress >= 0.775 ? 1 : 0,
              pointerEvents: scrollProgress >= 0.775 ? "auto" : "none",
            }}
          >
            {scrollProgress >= 0.775 && !isRoomStep && (
              <button
                type="button"
                onClick={() => scrollToStageRef.current(0.985)}
                className="px-3 py-1.5 md:px-3.5 md:py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-[11px] md:text-xs font-mono tracking-wider transition-colors cursor-pointer shadow-sm"
              >
                Unbox In Room →
              </button>
            )}
            {isRoomStep && (
              <button
                type="button"
                onClick={replayRoomHang}
                className="px-3 py-1.5 md:px-3.5 md:py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-[11px] md:text-xs font-mono tracking-wider transition-colors cursor-pointer shadow-sm"
              >
                Replay Hang
              </button>
            )}
            <Link
              href="/lucknow"
              className="px-3 py-1.5 md:px-3.5 md:py-2 rounded-full bg-zinc-900 hover:bg-zinc-800 text-white text-[11px] md:text-xs font-mono tracking-wider transition-colors"
            >
              Visit Lucknow Store →
            </Link>
            <Link
              href="/perspective-zoom"
              className="px-3 py-1.5 md:px-3.5 md:py-2 rounded-full bg-white hover:bg-red-50 border border-red-900/20 text-zinc-800 text-[11px] md:text-xs font-mono tracking-wider transition-colors"
            >
              Browse Artworks
            </Link>
          </div>
        </div>
      </div>

      {/* Interactive 01–10 Stage Scrubber Dock (Red & Off-White Pill Chrome) */}
      <div className="pointer-events-none absolute bottom-3 sm:bottom-5 inset-x-2 sm:inset-x-3 z-30 flex justify-center">
        <nav
          aria-label="3D Animation Stages"
          className="pointer-events-auto flex items-center gap-0.5 sm:gap-1 p-1 rounded-full bg-[#fffcf8]/90 border border-red-900/15 backdrop-blur-md shadow-[0_10px_30px_rgba(127,29,29,0.14)] max-w-full overflow-x-auto"
        >
          {PRINT_TO_FRAME_SCENES.map((sceneItem, idx) => {
            const isCurrent = idx === activeSceneIndex;
            const stageNum = String(sceneItem.id).padStart(2, "0");
            return (
              <button
                key={sceneItem.id}
                type="button"
                onClick={() => scrollToStageRef.current(sceneItem.focusProgress)}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`Jump to ${sceneItem.shortLabel}`}
                title={sceneItem.shortLabel}
                className={`whitespace-nowrap px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-full text-[9.5px] sm:text-[11px] font-mono transition-colors duration-75 cursor-pointer flex items-center gap-1 ${isCurrent
                  ? "bg-red-600 text-white font-semibold border border-red-700/40 shadow-[0_4px_14px_rgba(220,38,38,0.32)]"
                  : "bg-transparent text-zinc-600 hover:text-red-700 hover:bg-red-50 border border-transparent"
                  }`}
              >
                <span className={`transition-colors duration-75 ${isCurrent ? "text-red-100" : "text-zinc-400"}`}>
                  {stageNum}
                </span>
                <span className={`transition-colors duration-75 ${isCurrent ? "inline" : "hidden xl:inline"}`}>
                  {sceneItem.dockLabel}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Interactive Vertical Chapter Rail (Right Edge on XL screens) */}
      <div className="hidden xl:flex flex-col items-end gap-1.5 absolute right-5 top-1/2 -translate-y-1/2 z-30">
        {PRINT_TO_FRAME_SCENES.map((sceneItem, idx) => {
          const isCurrent = idx === activeSceneIndex;
          const isDone = scrollProgress > sceneItem.end;
          return (
            <button
              key={sceneItem.id}
              type="button"
              onClick={() => scrollToStageRef.current(sceneItem.focusProgress)}
              aria-label={`Jump to ${sceneItem.shortLabel}`}
              className="group flex items-center gap-2 py-0.5 cursor-pointer"
            >
              <span
                className={`text-[10px] font-mono tracking-wide px-2 py-0.5 rounded bg-[#fffcf8]/92 border border-red-900/15 shadow-sm transition-all duration-200 ${isCurrent
                  ? "opacity-100 text-red-700 font-semibold translate-x-0"
                  : "opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 text-zinc-700"
                  }`}
              >
                {sceneItem.shortLabel}
              </span>
              <span
                className={`w-1.5 rounded-full transition-all duration-300 block ${isCurrent
                  ? "h-6 bg-red-600 shadow-[0_0_10px_rgba(220,38,38,0.5)]"
                  : isDone
                    ? "h-2 bg-red-300 group-hover:bg-red-500"
                    : "h-2 bg-zinc-300 group-hover:bg-red-400"
                  }`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
};
