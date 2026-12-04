import * as THREE from "three";
import { FRAME_CATALOG, type FrameStyleId } from "./config";
import type { FrameFinishTextureSpec } from "./textures";
import { buildMiteredRailSet } from "./frameBuilder";

export interface FloatingFramesRig {
  group: THREE.Group;
  pickTargets: THREE.Object3D[];
  update: (params: {
    weight: number;
    elapsed: number;
    selectedId: FrameStyleId;
    hoveredId: FrameStyleId | null;
    isCompact: boolean;
    reducedMotion: boolean;
  }) => void;
  dispose: () => void;
}

interface FloatingFrameSlot {
  id: FrameStyleId;
  root: THREE.Group;
  haloMat: THREE.MeshBasicMaterial;
  baseX: number;
  baseY: number;
  baseZ: number;
  rotX: number;
  rotY: number;
  phase: number;
  speed: number;
  index: number;
  side: "left" | "right";
  currentScale: number;
  currentZBoost: number;
}

const SLOT_COORDS: Array<{
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  phase: number;
  speed: number;
  side: "left" | "right";
}> = [
  // Left wing frames — generously spaced between card, center artwork, and each other
  { x: -0.64, y: 1.36, z: -2.45, rx: 0.12, ry: 0.28, phase: 0.2, speed: 0.82, side: "left" },
  // Right wing frames — clear of hero right edge with open vertical breathing room
  { x: 2.86, y: 1.34, z: -2.42, rx: 0.10, ry: -0.32, phase: 1.4, speed: 0.88, side: "right" },
  { x: -0.68, y: 0.02, z: -2.55, rx: 0.03, ry: 0.24, phase: 2.6, speed: 0.76, side: "left" },
  { x: 3.02, y: 0.00, z: -2.35, rx: -0.02, ry: -0.34, phase: 3.7, speed: 0.84, side: "right" },
  { x: -0.62, y: -1.32, z: -2.45, rx: -0.12, ry: 0.26, phase: 4.8, speed: 0.80, side: "left" },
  { x: 2.86, y: -1.34, z: -2.44, rx: -0.10, ry: -0.30, phase: 5.9, speed: 0.86, side: "right" },
];

/**
 * Creates a floating 3D gallery of six empty (no-photo) ClickedArt-patterned frames
 * in the studio background that glide in from Left -> Center and Right -> Center,
 * bob softly in 3D space, and respond to pointer hover and click raycasting.
 */
export function createFloatingFramesRig(
  frameFinishes: Record<FrameStyleId, FrameFinishTextureSpec>
): FloatingFramesRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const pickTargets: THREE.Object3D[] = [];
  const slots: FloatingFrameSlot[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const openW = 0.72;
  const openH = 0.96;
  const railW = 0.088;
  const railD = 0.11;
  const totalW = openW + railW * 2;
  const totalH = openH + railW * 2;

  // Invisible center hit plane so clicking inside an empty hollow frame still selects it
  const hitPlaneGeo = trackGeo(new THREE.PlaneGeometry(totalW, totalH));
  const hitPlaneMat = trackMat(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    })
  );

  // Open 4-bar outline halo around the frame exterior (keeps inner window completely transparent)
  const haloThick = 0.026;
  const haloDepth = 0.018;
  const haloTopGeo = trackGeo(new THREE.BoxGeometry(totalW + haloThick * 2, haloThick, haloDepth));
  const haloSideGeo = trackGeo(new THREE.BoxGeometry(haloThick, totalH, haloDepth));

  FRAME_CATALOG.forEach((item, index) => {
    const coord = SLOT_COORDS[index % SLOT_COORDS.length];
    const spec = frameFinishes[item.id];
    const root = new THREE.Group();

    const frameMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: spec.map,
        bumpMap: spec.bumpMap,
        bumpScale: spec.bumpScale,
        roughness: spec.roughness,
        metalness: spec.metalness,
        emissive: new THREE.Color(spec.emissive),
        emissiveIntensity: spec.emissiveIntensity,
      })
    );

    const railSet = buildMiteredRailSet(
      openW,
      openH,
      railW,
      railD,
      frameMat,
      root,
      trackGeo,
      0,
      true
    );

    [railSet.top, railSet.bottom, railSet.left, railSet.right].forEach((m) => {
      m.castShadow = false;
      m.receiveShadow = true;
      m.userData.frameId = item.id;
    });

    const hitMesh = new THREE.Mesh(hitPlaneGeo, hitPlaneMat);
    hitMesh.position.set(0, 0, 0.01);
    hitMesh.userData.frameId = item.id;
    root.add(hitMesh);

    const haloMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xdc2626,
        transparent: true,
        opacity: 0,
      })
    );
    const haloOffsetZ = -railD / 2 - 0.012;
    const hTop = new THREE.Mesh(haloTopGeo, haloMat);
    hTop.position.set(0, totalH / 2 + haloThick / 2, haloOffsetZ);
    const hBot = new THREE.Mesh(haloTopGeo, haloMat);
    hBot.position.set(0, -(totalH / 2 + haloThick / 2), haloOffsetZ);
    const hLeft = new THREE.Mesh(haloSideGeo, haloMat);
    hLeft.position.set(-(totalW / 2 + haloThick / 2), 0, haloOffsetZ);
    const hRight = new THREE.Mesh(haloSideGeo, haloMat);
    hRight.position.set(totalW / 2 + haloThick / 2, 0, haloOffsetZ);
    root.add(hTop, hBot, hLeft, hRight);

    pickTargets.push(root);
    group.add(root);

    slots.push({
      id: item.id,
      root,
      haloMat,
      baseX: coord.x,
      baseY: coord.y,
      baseZ: coord.z,
      rotX: coord.rx,
      rotY: coord.ry,
      phase: coord.phase,
      speed: coord.speed,
      index,
      side: coord.side,
      currentScale: 1,
      currentZBoost: 0,
    });
  });

  group.visible = false;

  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const easeOutCubic = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  const update: FloatingFramesRig["update"] = ({
    weight,
    elapsed,
    selectedId,
    hoveredId,
    isCompact,
    reducedMotion,
  }) => {
    group.visible = weight > 0.005;
    if (!group.visible) return;

    slots.forEach((slot) => {
      // Stagger pairs (0,1), (2,3), (4,5) cleanly as they sweep in from Left & Right
      const row = Math.floor(slot.index / 2);
      const localProgress = easeOutCubic(
        smoothstep(row * 0.1, 0.72 + row * 0.14, weight)
      );
      slot.root.visible = localProgress > 0.01;

      const isLeft = slot.side === "left";
      const targetBaseX = isCompact
        ? (isLeft ? -1.04 : 1.04) + (row === 1 ? (isLeft ? -0.08 : 0.08) : 0)
        : slot.baseX;
      const targetBaseY = isCompact ? 1.66 - row * 0.78 : slot.baseY;
      const targetBaseZ = isCompact ? -2.45 : slot.baseZ;
      const scaleNorm = isCompact ? 0.46 : 0.76;

      const isSelected = slot.id === selectedId;
      const isHovered = slot.id === hoveredId;

      const desiredScale =
        lerp(0.84, 1.0, localProgress) *
        scaleNorm *
        (isHovered ? 1.14 : isSelected ? 1.06 : 0.98);
      const desiredZBoost = isHovered ? 0.36 : isSelected ? 0.18 : 0;

      slot.currentScale = lerp(slot.currentScale, desiredScale, 0.16);
      slot.currentZBoost = lerp(slot.currentZBoost, desiredZBoost, 0.16);

      const bobY = reducedMotion
        ? 0
        : Math.sin(elapsed * slot.speed + slot.phase) * 0.06 * localProgress;
      const driftX = reducedMotion
        ? 0
        : Math.cos(elapsed * slot.speed * 0.68 + slot.phase) * 0.03 * localProgress;
      const swayY = reducedMotion
        ? 0
        : Math.sin(elapsed * slot.speed * 0.6 + slot.phase) * 0.1;
      const swayX = reducedMotion
        ? 0
        : Math.cos(elapsed * slot.speed * 0.5 + slot.phase) * 0.05;

      // Animate empty frames horizontally: Left -> Center and Right -> Center
      const offscreenOffset = isCompact ? 3.2 : 4.35;
      const startX = isLeft ? targetBaseX - offscreenOffset : targetBaseX + offscreenOffset;
      const startRotY = isLeft ? -0.78 : 0.78;

      slot.root.position.set(
        lerp(startX, targetBaseX, localProgress) + driftX,
        targetBaseY + bobY,
        targetBaseZ + slot.currentZBoost
      );

      const focusTurn = isHovered || isSelected ? 0.45 : 1.0;
      slot.root.rotation.set(
        lerp(slot.rotX * 0.4, slot.rotX * focusTurn + swayX, localProgress),
        lerp(startRotY, slot.rotY * focusTurn + swayY, localProgress),
        swayX * 0.25
      );

      slot.root.scale.setScalar(Math.max(0.001, slot.currentScale));

      const targetHalo = isHovered ? 0.9 : isSelected ? 0.68 : 0;
      slot.haloMat.opacity = lerp(slot.haloMat.opacity, targetHalo * localProgress, 0.16);
    });
  };

  return {
    group,
    pickTargets,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
