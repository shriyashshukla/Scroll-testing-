"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { FEATURED_ARTWORK, PRINT_TO_FRAME_SCENES } from "./config";
import { createStudioTextures } from "./textures";
import { createStudioPrinter } from "./printerBuilder";
import { createFramedArtworkRig, type MiteredRailSet } from "./frameBuilder";
import { createDoorstepRig } from "./doorstepBuilder";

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
  const topBottomEase = easeOutCubic(smoothstep(0.0, 0.86, progress));
  const leftRightEase = easeOutCubic(smoothstep(0.14, 1.0, progress));

  rails.top.visible = visible;
  rails.bottom.visible = visible;
  rails.left.visible = visible;
  rails.right.visible = visible;

  rails.top.position.set(0, lerp(travel, 0, topBottomEase), baseZ + lerp(startZOffset, 0, topBottomEase));
  rails.bottom.position.set(0, lerp(-travel, 0, topBottomEase), baseZ + lerp(startZOffset, 0, topBottomEase));
  rails.left.position.set(lerp(-travel, 0, leftRightEase), 0, baseZ + lerp(startZOffset, 0, leftRightEase));
  rails.right.position.set(lerp(travel, 0, leftRightEase), 0, baseZ + lerp(startZOffset, 0, leftRightEase));
}

export const PrintToFrameHero: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const scrollToStageRef = useRef<(targetProgress: number) => void>(() => { });

  const [scrollProgress, setScrollProgress] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Derive active scene from scroll progress
  const activeSceneIndex = Math.max(
    0,
    PRINT_TO_FRAME_SCENES.findIndex(
      (s, i) =>
        scrollProgress >= s.start &&
        (scrollProgress < s.end || i === PRINT_TO_FRAME_SCENES.length - 1)
    )
  );
  const activeScene = PRINT_TO_FRAME_SCENES[activeSceneIndex] || PRINT_TO_FRAME_SCENES[0];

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
    // 2. THREE.JS STUDIO SCENE, LIGHTING & SHADOWS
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
      const rightOffset = isDesktop ? 0.78 : isTablet ? (asp >= 1.0 ? 0.56 : 0.34) : 0.0;
      const productY = isDesktop ? 0.02 : isTablet ? 0.05 : 0.68;
      const productScale = isDesktop ? 0.76 : isTablet ? 0.72 : 0.5;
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
    renderer.toneMappingExposure = 1.08;
    renderer.localClippingEnabled = true;

    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    // Studio Lighting Rig (Key, Cool Rim, Warm Fill, Hemisphere Studio Bounce)
    const hemiLight = new THREE.HemisphereLight(0xeef4ff, 0x181a24, 0.65);
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0xdbe2f0, 0.5);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff5ea, 2.3);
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

    const rimLight = new THREE.DirectionalLight(0x9ec5ff, 2.15);
    rimLight.position.set(-4.2, 3.2, -3.4);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xffeedd, 1.25);
    fillLight.position.set(-3.0, 1.4, 3.4);
    scene.add(fillLight);

    const lowFrontFill = new THREE.DirectionalLight(0xcdd6f4, 0.85);
    lowFrontFill.position.set(0.5, 0.3, 4.5);
    scene.add(lowFrontFill);

    const rearGoldFill = new THREE.DirectionalLight(0xfff0cc, 1.45);
    rearGoldFill.position.set(3.4, 2.4, -4.0);
    scene.add(rearGoldFill);

    // Subtle studio floor shadow-catcher plane beneath the printer
    const shadowFloorGeo = new THREE.PlaneGeometry(14, 14);
    shadowFloorGeo.rotateX(-Math.PI / 2);
    const shadowFloorMat = new THREE.ShadowMaterial({ opacity: 0.42 });
    const shadowFloor = new THREE.Mesh(shadowFloorGeo, shadowFloorMat);
    shadowFloor.position.y = -0.672;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    // =========================================================================
    // 3. PROCEDURAL MATERIALS, ARTWORK TEXTURE, 3D PRINTER & FRAMED ARTWORK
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
      woodMap: textures.woodMap,
      woodBump: textures.woodBump,
      goldMap: textures.goldMap,
      goldBump: textures.goldBump,
      paperMap: textures.paperMap,
      paperBump: textures.paperBump,
      greenMap: textures.greenMap,
      greenBump: textures.greenBump,
      bubbleBump: textures.bubbleBump,
      kraftMap: textures.kraftMap,
      kraftBump: textures.kraftBump,
      paperWidth: FEATURED_ARTWORK.paperWidth,
      paperHeight: FEATURED_ARTWORK.paperHeight,
      artWidth: FEATURED_ARTWORK.artWidth,
      artHeight: FEATURED_ARTWORK.artHeight,
      frameWidth: FEATURED_ARTWORK.frameWidth,
      frameDepth: FEATURED_ARTWORK.frameDepth,
    });
    scene.add(framedRig.productGroup);

    const doorstepRig = createDoorstepRig();
    scene.add(doorstepRig.group);

    // =========================================================================
    // 4. SCROLL-DRIVEN CHOREOGRAPHY STATE (Always starts at Scene 1: 0.0)
    // =========================================================================
    const state = {
      progress: 0.0,
      mouseX: 0,
      mouseY: 0,
      smoothMouseX: 0,
      smoothMouseY: 0,
    };

    const onPointerMove = (e: PointerEvent) => {
      if (reduced) return;
      state.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      state.mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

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

    scrollToStageRef.current = (targetProgress: number) => {
      const span = trigger.end - trigger.start;
      const targetY = Math.round(trigger.start + span * clamp01(targetProgress));
      if (lenis) {
        lenis.scrollTo(targetY, { duration: 1.0 });
      } else {
        window.scrollTo({ top: targetY, behavior: "auto" });
      }
    };

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      layout = getResponsiveLayout(w, h);
      ScrollTrigger.refresh();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(host);

    // =========================================================================
    // 5. PER-FRAME 3D SCENE EVALUATOR (SCENES 1 -> 7)
    // =========================================================================
    const clock = new THREE.Clock();
    let rafId = 0;
    let prevElapsed = 0;
    let doorstepSpinTime = 0;

    const feedClipZLocal = printerRig.feedClipZ; // -0.32 (rear feed guide inside Canon cabinet)
    const nozzleZLocal = printerRig.nozzleZ;     // +0.16 (active printhead nozzle X-axis)
    const halfPaperH = FEATURED_ARTWORK.paperHeight / 2; // 1.11
    const paperStartZ = feedClipZLocal - halfPaperH - 0.04; // -1.47 (completely concealed in Scene 1)
    const paperExitZ = 0.46 + halfPaperH + 0.06; // +1.63 (fully cleared off front throat above basket)

    const renderFrame = () => {
      rafId = window.requestAnimationFrame(renderFrame);
      const elapsed = clock.getElapsedTime();
      const dt = Math.min(Math.max(elapsed - prevElapsed, 0), 0.05);
      prevElapsed = elapsed;
      const p = state.progress;

      // Smooth pointer parallax
      state.smoothMouseX = lerp(state.smoothMouseX, state.mouseX, 0.06);
      state.smoothMouseY = lerp(state.smoothMouseY, state.mouseY, 0.06);
      const parallaxX = reduced ? 0 : state.smoothMouseX * 0.09;
      const parallaxY = reduced ? 0 : state.smoothMouseY * 0.05;

      // Continuous 10-stage scroll progress curves:
      const s2Print = smoothstep(0.08, 0.21, p);        // 02: Print emerges from Canon PRO throat
      const s3ZoomMove = smoothstep(0.21, 0.31, p);     // 03: Zooms & shifts right
      const s4Walnut = smoothstep(0.31, 0.42, p);       // 04: 4 Walnut wood rails assemble
      const s5WalnutOut = smoothstep(0.42, 0.48, p);    // 05a: Brown walnut rails retract cleanly
      const s5Gold = smoothstep(0.45, 0.54, p);         // 05b: 4 Full 24k Gold rails assemble in place
      const s6Rotate = smoothstep(0.54, 0.64, p);       // 06: 3D rotation to expose gold depth & rear cavity
      const s7Backing = smoothstep(0.64, 0.72, p);      // 07: Green conservation backing panel inserts
      const s8Glass = smoothstep(0.72, 0.80, p);        // 08: Return to front & UV museum glass seats in
      const s9Packing = smoothstep(0.80, 0.91, p);      // 09: Bubble wrap -> slides into open crate -> flaps seal
      const s10Doorstep = smoothstep(0.91, 0.985, p);  // 10: Parcel spins 360° & lands back on sunlit doorstep in backdrop

      // Live turntable rotation accumulates gently while user rests in Stage 10
      if (s10Doorstep > 0.15 && !reduced) {
        doorstepSpinTime += dt;
      } else {
        doorstepSpinTime = lerp(doorstepSpinTime, 0, 0.12);
      }

      // ── Idle Motion (active strictly in Scene 1 idle before feed begins)
      const idleAmt = reduced ? 0 : (1 - smoothstep(0.01, 0.12, p));
      const idleFloatY = Math.sin(elapsed * 1.4) * 0.012 * idleAmt;
      const idleYaw = Math.sin(elapsed * 0.75) * 0.035 * idleAmt;

      // ── 1. PRINTER RIG TRANSFORM & PRINTHEAD CARRIAGE
      const printerDrop = easeOutCubic(s3ZoomMove);
      const printShiftX = easeOutCubic(smoothstep(0.08, 0.18, p)) * (layout.rightOffset * 0.72);
      const printerBaseY = -0.22;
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

      // Shadow floor rests flush underneath the four swivel caster wheels
      shadowFloor.position.y = printerBaseY - 1.035 * layout.stageScale;
      shadowFloorMat.opacity = 0.46 * (1 - printerDrop);

      // Printhead carriage sweeps smoothly inside the 3-bay window during Stage 02 printing
      if (s2Print > 0.01 && s2Print < 0.99) {
        printerRig.carriage.position.x = reduced
          ? lerp(-0.62, 0.50, (s2Print * 3) % 1)
          : -0.07 + Math.sin(p * 115.0) * 0.62;
        printerRig.bayLight.intensity = reduced
          ? 2.1
          : 2.2 + Math.sin(p * 180.0) * 0.35;
      } else {
        printerRig.carriage.position.x = lerp(printerRig.carriage.position.x, -0.07 + Math.sin(elapsed * 1.1) * 0.14 * idleAmt, 0.1);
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
      const packLiftArc = Math.sin(clamp01((s9Packing - 0.16) / 0.78) * Math.PI) * (s9Packing > 0.16 && s9Packing < 0.95 ? 1 : 0);
      const doorEase = easeOutCubic(s10Doorstep);
      const slotAlignY = printerBaseY + printerRig.slotY * layout.stageScale;
      const inspectShiftX = Math.sin(s6Rotate * Math.PI) * -0.18 * (layout.rightOffset > 0 ? 1 : 0);
      const targetX = lerp(printShiftX, lerp(layout.rightOffset, layout.doorDestX, doorEase), zoomEase) + inspectShiftX;
      const flightHopY = Math.sin(doorEase * Math.PI) * 0.24;
      const destY = lerp(layout.productY, layout.doorDestY, doorEase) + flightHopY;
      const targetY =
        lerp(slotAlignY + idleFloatY, destY, zoomEase) -
        packLiftArc * 0.36;
      const targetZ = lerp(0, lerp(0.42, layout.doorDestZ, doorEase), zoomEase);

      const finalProductScale =
        lerp(layout.stageScale, layout.productScale, zoomEase) *
        lerp(1.0, 0.64, packLiftArc) *
        lerp(1.0, layout.doorScaleMult, doorEase);

      framedRig.productGroup.position.set(targetX, targetY, targetZ);
      framedRig.productGroup.scale.setScalar(finalProductScale);
      framedRig.productGroup.rotation.z = 0;

      // Paper upright reveal inside productGroup
      framedRig.paperGroup.position.set(0, 0, lerp(feedZ, 0, zoomEase));
      framedRig.paperGroup.rotation.x = lerp(-Math.PI / 2, 0, zoomEase);
      framedRig.paperGroup.rotation.y = 0;
      framedRig.paperGroup.visible = s2Print > 0.005 || s3ZoomMove > 0;

      // ── 3. FOUR WALNUT RAILS (Stage 04, retract cleanly at Stage 05) -> FOUR GOLD RAILS (Stage 05+)
      const walnutVisibleProgress = s5WalnutOut > 0.001 ? 1 - s5WalnutOut : s4Walnut;
      animateRailSet(framedRig.rails, walnutVisibleProgress, 1.35, 0.45, 0);
      animateRailSet(framedRig.goldRails, s5Gold, 1.35, 0.45, 0);

      // ── 4. 3D ROTATION ACROSS FRAMING, BACKING, BOX PACKING & DOORSTEP SPIN
      const tiltOnWalnut = lerp(0, -0.18, easeOutCubic(s4Walnut));
      const goldShimmerSweep = Math.sin(s5Gold * Math.PI) * 0.14;
      const turnToBack = lerp(0, -2.30, smoothstep(0.0, 1.0, s6Rotate)); // Rear rabbet cavity
      const slightPartialReturn = lerp(0, 0.22, smoothstep(0.0, 0.8, s7Backing));
      const returnTo3QuarterForGlass = lerp(0, 1.76, smoothstep(0.0, 0.30, s8Glass));
      const settleFrontAfterGlass = lerp(0, 0.28, smoothstep(0.78, 1.0, s8Glass));
      const returnToFrontForGlass = returnTo3QuarterForGlass + settleFrontAfterGlass;
      // Rotate into crisp 3/4 view during box opening & insertion so interior depth stays readable
      const boxInspectYaw = Math.sin(clamp01((s9Packing - 0.20) / 0.78) * Math.PI) * -0.44 * (s9Packing > 0.20 ? 1 : 0);
      // Spin 360° while flying back onto the doorstep and settle at an isometric 3/4 corner angle (-0.66 rad)
      const doorstepScrollSpin = easeOutCubic(s10Doorstep) * (Math.PI * 2) + lerp(0, -0.44, doorEase);
      const doorstepLiveSpin = s10Doorstep * doorstepSpinTime * 0.42;

      framedRig.productGroup.rotation.y =
        tiltOnWalnut +
        goldShimmerSweep +
        turnToBack +
        slightPartialReturn +
        returnToFrontForGlass +
        boxInspectYaw +
        doorstepScrollSpin +
        doorstepLiveSpin +
        parallaxX * 0.5;

      const xTiltInspect = lerp(
        0,
        0.10,
        Math.sin(clamp01(s6Rotate * 0.5 + (1 - s8Glass) * 0.5) * Math.PI) * (s6Rotate > 0 ? 1 : 0)
      );
      const boxTopViewTiltX = Math.sin(clamp01((s9Packing - 0.22) / 0.72) * Math.PI) * 0.30 * (s9Packing > 0.22 ? 1 : 0);
      const finalFrontTiltX = 0;
      framedRig.productGroup.rotation.x =
        (s6Rotate > 0 ? lerp(0.08, 0.0, smoothstep(0.0, 0.42, s8Glass)) * s6Rotate : 0) +
        boxTopViewTiltX +
        finalFrontTiltX +
        xTiltInspect * 0.25 +
        parallaxY * 0.3;

      // ── 5. GREEN BACKING PANEL (Stage 07)
      const showBacking = s7Backing > 0.005;
      framedRig.backingGroup.visible = showBacking;
      const backEase = easeOutCubic(s7Backing);
      framedRig.backingGroup.position.set(0, 0, lerp(-1.25, -0.044, backEase));

      // ── 6. UV MUSEUM GLASS GLAZING (Stage 08)
      const glassInsert = smoothstep(0.14, 0.88, s8Glass);
      framedRig.glassGroup.visible = glassInsert > 0.005;
      const glassEase = easeOutCubic(glassInsert);
      framedRig.glassGroup.position.set(
        lerp(-0.24, 0, glassEase),
        lerp(0.42, 0, glassEase),
        lerp(0.76, 0.052, glassEase)
      );
      framedRig.glassGroup.rotation.y = lerp(-0.12, 0, glassEase);
      framedRig.updateGlassSheen(
        lerp(-0.42, 0.25, s8Glass) + Math.sin(elapsed * 0.8) * 0.08 * s10Doorstep,
        0.78 + Math.sin(glassInsert * Math.PI) * 0.65
      );

      // ── 7. STAGE 09: BUBBLE WRAP -> SLIDES INTO OPEN ART BOX -> FLAPS FOLD & SEAL
      const wrapEase = easeOutCubic(smoothstep(0.0, 0.30, s9Packing));
      const guardEase = easeOutCubic(smoothstep(0.10, 0.36, s9Packing));
      const liftAboveBoxEase = easeOutCubic(smoothstep(0.22, 0.42, s9Packing));
      const dropIntoBoxEase = clamp01((s9Packing - 0.40) / 0.40);
      const dropSmooth = dropIntoBoxEase * dropIntoBoxEase * (3 - 2 * dropIntoBoxEase);
      const dustFlapClose = easeOutCubic(smoothstep(0.76, 0.89, s9Packing));
      const mainFlapClose = easeOutCubic(smoothstep(0.82, 0.95, s9Packing));
      const boxAppearEase = easeOutCubic(smoothstep(0.24, 0.44, s9Packing));
      const boxSealEase = easeOutCubic(smoothstep(0.90, 1.0, s9Packing));

      // Step 09a: Bubble wrap & kraft corner guards envelop the glass-glazed frame
      framedRig.bubbleWrapGroup.visible = s9Packing > 0.005;
      framedRig.bubbleWrapGroup.scale.set(
        lerp(1.14, 1.0, wrapEase),
        lerp(1.12, 1.0, wrapEase),
        lerp(1.85, 1.0, wrapEase)
      );
      framedRig.cornerGuards.forEach((cg) => {
        const bx = cg.userData.baseX as number;
        const by = cg.userData.baseY as number;
        const sx = cg.userData.sx as number;
        const sy = cg.userData.sy as number;
        cg.position.set(bx + sx * 0.38 * (1 - guardEase), by + sy * 0.38 * (1 - guardEase), 0);
        cg.visible = s9Packing > 0.08;
      });

      // Step 09b: Wrapped frame hovers above rim then lowers linearly & clearly INTO open box
      const innerLiftY = lerp(0, 1.85, liftAboveBoxEase) * (1 - dropSmooth);
      framedRig.innerContentGroup.position.set(0, innerLiftY, 0);
      framedRig.innerContentGroup.visible = mainFlapClose < 0.96;

      // Step 09c: Honey-kraft carton opens beneath, receives frame, folds flaps & seals into rounded parcel cube
      const box = framedRig.shippingBox;
      box.group.visible = s9Packing > 0.22;
      box.group.position.set(0, lerp(-1.35, 0, boxAppearEase), 0);
      const baseBoxScale = lerp(0.86, 1.0, boxAppearEase);
      box.group.scale.set(
        baseBoxScale,
        baseBoxScale * lerp(1.0, 0.72, doorEase),
        baseBoxScale * lerp(1.0, 1.24, doorEase)
      );

      box.leftFlapPivot.rotation.z = lerp(1.95, 0, dustFlapClose);
      box.rightFlapPivot.rotation.z = lerp(-1.95, 0, dustFlapClose);
      box.frontFlapPivot.rotation.x = lerp(2.22, 0, mainFlapClose);
      box.backFlapPivot.rotation.x = lerp(-2.22, 0, mainFlapClose);

      const useSealedCube = mainFlapClose >= 0.94 || s10Doorstep > 0.01;
      box.openShellGroup.visible = !useSealedCube;
      box.sealedCubeGroup.visible = useSealedCube;

      box.sealGroup.visible = boxSealEase > 0.02 || s10Doorstep > 0.01;
      box.sealGroup.position.set(0, lerp(0.16, 0, Math.max(boxSealEase, doorEase)), 0);

      // ── 8. COMPLETE 3D ARCHITECTURAL HOUSE PORCH & LIGHTING (Stage 10)
      const doorAppear = smoothstep(0.91, 0.965, p);
      const doorAppearEase = easeOutCubic(doorAppear);
      doorstepRig.group.visible = doorAppear > 0.005;
      doorstepRig.setReveal(doorAppear);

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
      doorstepRig.groundShadowMat.opacity = 0.22 * doorEase * touchProximity;
      doorstepRig.contactShadowMat.opacity = 0.88 * doorEase * (0.18 + 0.82 * touchProximity);
      doorstepRig.porchLight.intensity = 2.6 * doorAppear;

      // ── 9. CAMERA POSITION & TARGET LOOK
      const camZoom = easeOutCubic(s3ZoomMove);
      const feedPullback = Math.sin(s2Print * Math.PI * 0.85) * (1 - camZoom);
      const finalCamZ =
        lerp(layout.printerCamZ, layout.frameCamZ, camZoom) +
        feedPullback * 0.55 +
        packLiftArc * 0.95 +
        lerp(0, 0.14, doorEase);
      const camX = lerp(0.32, 0.0, camZoom) + parallaxX;
      const camY =
        lerp(0.86, 0.04, camZoom) +
        feedPullback * 0.65 +
        lerp(0, 1.14, doorEase) +
        parallaxY;
      camera.position.set(camX, camY, finalCamZ);
      camera.lookAt(
        lerp(0, 0.06, camZoom),
        lerp(-0.14, -0.02, camZoom) - feedPullback * 0.14 - lerp(0, 0.50, doorEase),
        lerp(0.05, 0.0, camZoom) + feedPullback * 0.46
      );

      renderer.render(scene, camera);
    };

    renderFrame();

    // =========================================================================
    // 6. CLEANUP ALL THREE.JS & GSAP / LENIS RESOURCES
    // =========================================================================
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      resizeObserver.disconnect();
      trigger.kill();
      gsap.ticker.remove(onTick);
      if (lenis) lenis.destroy();
      printerRig.dispose();
      framedRig.dispose();
      doorstepRig.dispose();
      textures.disposeAll();
      artworkTex.dispose();
      shadowFloorGeo.dispose();
      shadowFloorMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Scroll-driven 3D print to framed artwork showcase"
      className="relative w-full h-screen overflow-hidden bg-[radial-gradient(circle_at_60%_38%,#1b1e28_0%,#0c0d12_58%,#06070a_100%)] text-white select-none"
    >
      {/* Subtle studio ambient vignette & grid sheen */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.06) 1px, transparent 0)",
          backgroundSize: "36px 36px",
        }}
      />

      {/* Full-Viewport Interactive Three.js WebGL Stage */}
      <div
        ref={canvasHostRef}
        className="absolute inset-0 w-full h-full z-10 pointer-events-none"
      />

      {/* Stage 10 Studio Perimeter Vignette (softly frames the 3D porch into obsidian HUD edges) */}
      <div
        className="pointer-events-none absolute inset-0 z-[15] transition-opacity duration-300"
        style={{
          opacity: smoothstep(0.91, 0.965, scrollProgress),
        }}
      >
        <div className="hidden md:block absolute inset-y-0 left-0 w-[44%] bg-gradient-to-r from-[#06070a] via-[#06070a]/72 to-transparent" />
        <div className="hidden md:block absolute inset-y-0 right-0 w-44 bg-gradient-to-l from-[#06070a] via-[#06070a]/65 to-transparent" />
        <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#06070a]/85 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-36 md:h-24 bg-gradient-to-t from-[#06070a] via-[#06070a]/70 to-transparent" />
      </div>

      {/* Scene 1 — Top Center Editorial Header (fades smoothly as scroll begins) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-20 sm:top-16 z-20 flex flex-col items-center text-center px-5 sm:px-6 transition-all duration-500"
        style={{
          opacity: clamp01(1 - scrollProgress * 9),
          transform: prefersReducedMotion ? "none" : `translateY(${scrollProgress * -40}px)`,
        }}
      >
        <span className="text-[10px] md:text-xs font-mono tracking-[0.28em] uppercase text-red-400 mb-1.5">
          ATELIER PRINT &amp; FRAMING STUDIO
        </span>
        <h1 className="text-2xl md:text-4xl lg:text-5xl font-bold tracking-tight text-white max-w-2xl leading-[1.08]">
          From Studio Pigment <span className="text-zinc-400">to Gallery Frame</span>
        </h1>
        <p className="mt-2 text-xs md:text-sm text-zinc-400 max-w-lg">
          Scroll to print {FEATURED_ARTWORK.title}, assemble the mitered walnut frame, and seal the archival green backing board.
        </p>
      </div>

      {/* Bottom Scroll Prompt (Scene 1 only, hovers neatly above interactive stage dock) */}
      <div
        className="pointer-events-none absolute bottom-16 sm:bottom-20 inset-x-0 z-20 flex flex-col items-center gap-1.5 transition-opacity duration-300"
        style={{
          opacity: clamp01(1 - scrollProgress * 12),
        }}
      >
        <div className="w-5 h-7 rounded-full border border-zinc-600 flex items-start justify-center p-1">
          <span className={`w-1 h-1.5 rounded-full bg-red-400 ${prefersReducedMotion ? "" : "animate-bounce"}`} />
        </div>
        <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-zinc-400">
          Scroll or pick a stage below
        </span>
      </div>

      {/* Scenes 2–7 — Left-Aligned Editorial Narrative Overlay (compact card above mobile dock) */}
      <div
        className="pointer-events-none absolute z-20 inset-x-3 sm:inset-x-4 bottom-16 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:left-10 lg:left-16 md:right-auto md:max-w-md transition-all duration-300"
        style={{
          opacity: scrollProgress >= 0.08 ? clamp01((scrollProgress - 0.06) * 14) : 0,
        }}
      >
        <div className="p-4 md:p-7 rounded-2xl bg-black/55 md:bg-black/40 backdrop-blur-md border border-white/10 shadow-2xl">
          <div className="flex items-center justify-between gap-4 mb-1.5 md:mb-2">
            <span className="text-[10px] md:text-xs font-mono tracking-[0.22em] uppercase text-red-400 font-semibold">
              {activeScene.eyebrow}
            </span>
            <span className="text-[10px] font-mono text-zinc-500">
              {Math.round(scrollProgress * 100)}%
            </span>
          </div>

          <h2 className="text-lg sm:text-xl md:text-3xl font-bold tracking-tight text-white leading-tight">
            {activeScene.title}
          </h2>
          <p className="mt-1.5 md:mt-2.5 text-xs md:text-sm text-zinc-300 leading-relaxed">
            {activeScene.description}
          </p>

          {/* Compact Specification Table (updates live with dual-frame, glazing & transit status) */}
          <div className="mt-3 md:mt-4 pt-3 md:pt-4 border-t border-white/10 grid grid-cols-2 gap-x-4 gap-y-1.5 md:gap-y-2 text-[10px] md:text-[11px] font-mono">
            <div>
              <span className="text-zinc-500 block text-[9px] uppercase">Artwork</span>
              <span className="text-zinc-200">{FEATURED_ARTWORK.title}</span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[9px] uppercase">Joinery</span>
              <span className={scrollProgress >= 0.43 ? "text-amber-300" : "text-zinc-200"}>
                {scrollProgress >= 0.43 ? "24k Brushed Gold" : "Natural Walnut Wood"}
              </span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[9px] uppercase">Glazing</span>
              <span className={scrollProgress >= 0.72 ? "text-cyan-300" : "text-zinc-200"}>
                {scrollProgress >= 0.72 ? "UV Museum Glass" : FEATURED_ARTWORK.dimensions}
              </span>
            </div>
            <div>
              <span className="text-zinc-500 block text-[9px] uppercase">Protection</span>
              <span className="text-emerald-400">
                {scrollProgress >= 0.91
                  ? "Sealed Box Delivered"
                  : scrollProgress >= 0.85
                    ? "Corrugated Art Crate"
                    : scrollProgress >= 0.80
                      ? "Honeycomb Bubble Wrap"
                      : "Green Acid-Free Seal"}
              </span>
            </div>
          </div>

          {/* Stage 10 Final Delivery CTAs */}
          <div
            className="mt-3.5 md:mt-5 flex flex-wrap items-center gap-2 md:gap-2.5 transition-all duration-300"
            style={{
              opacity: scrollProgress > 0.88 ? 1 : 0,
              pointerEvents: scrollProgress > 0.88 ? "auto" : "none",
            }}
          >
            <Link
              href="/lucknow"
              className="px-4 py-2 rounded-full bg-red-500 hover:bg-red-400 text-white text-xs font-mono tracking-wider transition-colors"
            >
              Visit Lucknow Store →
            </Link>
            <Link
              href="/perspective-zoom"
              className="px-4 py-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-mono tracking-wider transition-colors"
            >
              Browse Artworks
            </Link>
          </div>
        </div>
      </div>

      {/* Interactive 01–10 Stage Scrubber Dock */}
      <div className="pointer-events-none absolute bottom-3 sm:bottom-5 inset-x-2 sm:inset-x-3 z-30 flex justify-center">
        <nav
          aria-label="3D Animation Stages"
          className="pointer-events-auto flex items-center gap-0.5 sm:gap-1 p-1 rounded-full bg-black/75 border border-white/10 backdrop-blur-md shadow-2xl max-w-full overflow-x-auto"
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
                className={`whitespace-nowrap px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-full text-[9.5px] sm:text-[11px] font-mono transition-all duration-200 cursor-pointer flex items-center gap-1 ${isCurrent
                  ? "bg-zinc-800 text-white font-semibold border border-red-500/70 shadow-[0_0_12px_rgba(239,68,68,0.28)]"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/80 border border-transparent"
                  }`}
              >
                <span className={isCurrent ? "text-red-400" : "text-zinc-500"}>{stageNum}</span>
                <span className={isCurrent ? "inline" : "hidden xl:inline"}>{sceneItem.dockLabel}</span>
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
                className={`text-[10px] font-mono tracking-wide px-2 py-0.5 rounded bg-black/75 border border-white/10 transition-all duration-200 ${isCurrent
                  ? "opacity-100 text-white translate-x-0"
                  : "opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 text-zinc-300"
                  }`}
              >
                {sceneItem.shortLabel}
              </span>
              <span
                className={`w-1.5 rounded-full transition-all duration-300 block ${isCurrent
                  ? "h-6 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]"
                  : isDone
                    ? "h-2 bg-zinc-400 group-hover:bg-zinc-200"
                    : "h-2 bg-zinc-700 group-hover:bg-zinc-400"
                  }`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
};
