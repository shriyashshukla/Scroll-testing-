import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { FrameStyleId } from "./config";
import type { FrameFinishTextureSpec } from "./textures";

export interface MiteredRailSet {
  top: THREE.Mesh;
  bottom: THREE.Mesh;
  left: THREE.Mesh;
  right: THREE.Mesh;
}

export interface ShippingBoxRig {
  group: THREE.Group;
  openShellGroup: THREE.Group;
  sealedCubeGroup: THREE.Group;
  frontFlapPivot: THREE.Group;
  backFlapPivot: THREE.Group;
  leftFlapPivot: THREE.Group;
  rightFlapPivot: THREE.Group;
  sealGroup: THREE.Group;
}

export interface PrintedArtworkRig {
  /** Root container holding both innerContentGroup and outer shippingBox */
  productGroup: THREE.Group;
  /** Group housing print, frames, backing, glass & bubble wrap so the whole wrapped frame slides cleanly into the box */
  innerContentGroup: THREE.Group;
  /** Physical 3D cotton-rag paper slab that bends smoothly on feed and flattens flat */
  paperGroup: THREE.Group;
  paperMesh: THREE.Mesh;
  /** Update feed bend & progressive print reveal (0 -> 1) */
  updatePrintState: (options: {
    printReveal: number;
    bendAmount: number;
    clipActive: boolean;
    clipPlaneZ: number;
  }) => void;
  /** 4 Active Mitered Frame Rails */
  rails: MiteredRailSet;
  /** Switch active 4 mitered rails live to any ClickedArt pattern/finish */
  setFrameStyle: (styleId: FrameStyleId) => void;
  /** Physical Green Conservation Backing Panel + brass turn-clips & hanger */
  backingGroup: THREE.Group;
  /** UV Tempered Anti-Reflective Museum Glass Pane with internal optical sheen */
  glassGroup: THREE.Group;
  updateGlassSheen: (sweepOffset: number, intensity: number) => void;
  /** Translucent Honeycomb 3D Bubble Wrap Envelope, Instanced Air Bubbles & Corner Guards */
  bubbleWrapGroup: THREE.Group;
  cornerGuards: THREE.Group[];
  /** Corrugated Kraft Art Shipping Crate with 4 hinged folding top flaps & shipping seal */
  shippingBox: ShippingBoxRig;
  dispose: () => void;
}

/**
 * Generates an accurate 45-degree mitered frame rail with chamfered front lip,
 * rear rabbet pocket, and grain/brushing UVs aligned along the rail length.
 */
function createMiteredRailGeometry(
  orientation: "top" | "bottom" | "left" | "right",
  openingW: number,
  openingH: number,
  frameW: number,
  frameD: number
): THREE.BufferGeometry {
  const halfInner = orientation === "top" || orientation === "bottom" ? openingW / 2 : openingH / 2;
  const halfOuter = halfInner + frameW;
  const halfDepth = frameD / 2;
  const rabbetStep = Math.min(0.055, frameW * 0.55);
  const frontLipZ = halfDepth - 0.025;
  const rearPocketZ = -0.022;

  const profile: [number, number][] = [
    [0, frontLipZ - 0.015],
    [0.012, halfDepth],
    [frameW - 0.014, halfDepth],
    [frameW, halfDepth - 0.014],
    [frameW, -halfDepth],
    [rabbetStep, -halfDepth],
    [rabbetStep, rearPocketZ],
    [0, rearPocketZ],
  ];

  const mapPoint = (uSign: -1 | 1, across: number, z: number): THREE.Vector3 => {
    const innerBase = orientation === "top" || orientation === "bottom" ? openingH / 2 : openingW / 2;
    const miterExtent = halfInner + across;
    const along = uSign * miterExtent;
    switch (orientation) {
      case "top":
        return new THREE.Vector3(along, innerBase + across, z);
      case "bottom":
        return new THREE.Vector3(-along, -(innerBase + across), z);
      case "left":
        return new THREE.Vector3(-(innerBase + across), along, z);
      case "right":
        return new THREE.Vector3(innerBase + across, -along, z);
    }
  };

  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    ua: [number, number],
    ub: [number, number],
    uc: [number, number]
  ) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };

  const n = profile.length;
  for (let i = 0; i < n; i++) {
    const [a0, z0] = profile[i];
    const [a1, z1] = profile[(i + 1) % n];

    const p00 = mapPoint(-1, a0, z0);
    const p10 = mapPoint(1, a0, z0);
    const p11 = mapPoint(1, a1, z1);
    const p01 = mapPoint(-1, a1, z1);

    const v0 = (i / n) * 0.8;
    const v1 = ((i + 1) / n) * 0.8;
    const uScale = Math.max(halfOuter * 0.8, 1);

    pushTri(p00, p10, p11, [0, v0], [uScale, v0], [uScale, v1]);
    pushTri(p00, p11, p01, [0, v0], [uScale, v1], [0, v1]);
  }

  const addMiterCap = (uSign: -1 | 1, reverse: boolean) => {
    let cx = 0;
    let cz = 0;
    profile.forEach(([a, z]) => {
      cx += a;
      cz += z;
    });
    cx /= n;
    cz /= n;
    const center = mapPoint(uSign, cx, cz);

    for (let i = 0; i < n; i++) {
      const [a0, z0] = profile[i];
      const [a1, z1] = profile[(i + 1) % n];
      const p0 = mapPoint(uSign, a0, z0);
      const p1 = mapPoint(uSign, a1, z1);
      if (reverse) {
        pushTri(center, p1, p0, [0.5, 0.5], [1, 0], [0, 1]);
      } else {
        pushTri(center, p0, p1, [0.5, 0.5], [0, 1], [1, 0]);
      }
    }
  };

  addMiterCap(-1, true);
  addMiterCap(1, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/** Shared helper that builds a 4-rail mitered set cleanly without code duplication. */
export function buildMiteredRailSet(
  openingW: number,
  openingH: number,
  railW: number,
  railD: number,
  material: THREE.Material,
  parent: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  zOffset = 0,
  initiallyVisible = false
): MiteredRailSet {
  const make = (dir: "top" | "bottom" | "left" | "right") => {
    const mesh = new THREE.Mesh(
      trackGeo(createMiteredRailGeometry(dir, openingW, openingH, railW, railD)),
      material
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.z = zOffset;
    mesh.visible = initiallyVisible;
    parent.add(mesh);
    return mesh;
  };
  return {
    top: make("top"),
    bottom: make("bottom"),
    left: make("left"),
    right: make("right"),
  };
}

export interface FrameBuildParams {
  artworkTexture: THREE.Texture;
  frameFinishes: Record<FrameStyleId, FrameFinishTextureSpec>;
  paperMap: THREE.Texture;
  paperBump: THREE.Texture;
  greenMap: THREE.Texture;
  greenBump: THREE.Texture;
  bubbleBump: THREE.Texture;
  paperWidth: number;
  paperHeight: number;
  artWidth: number;
  artHeight: number;
  frameWidth: number;
  frameDepth: number;
}

/**
 * Creates the full framed artwork rig:
 * cotton-rag print sheet -> swappable ClickedArt 45° mitered frame rails
 * -> conservation green backing panel -> UV museum glass glazing
 * -> honeycomb 3D bubble wrap + corner shields -> sealed honey-kraft shipping parcel.
 */
export function createFramedArtworkRig(params: FrameBuildParams): PrintedArtworkRig {
  const {
    artworkTexture,
    frameFinishes,
    paperMap,
    paperBump,
    greenMap,
    greenBump,
    bubbleBump,
    paperWidth,
    paperHeight,
    artWidth,
    artHeight,
    frameWidth,
    frameDepth,
  } = params;

  const productGroup = new THREE.Group();
  const innerContentGroup = new THREE.Group();
  productGroup.add(innerContentGroup);

  const paperGroup = new THREE.Group();
  innerContentGroup.add(paperGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const extraTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // =========================================================================
  // 1. PHYSICAL ARCHIVAL PAPER SHEET WITH PROGRESSIVE PRINT REVEAL SHADER
  // =========================================================================
  const paperThickness = 0.016;
  const paperGeo = trackGeo(new THREE.BoxGeometry(paperWidth, paperHeight, paperThickness, 20, 36, 1));
  const posAttr = paperGeo.attributes.position as THREE.BufferAttribute;
  const restPositions = new Float32Array(posAttr.array);

  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.55);

  const printUniforms = {
    uArtworkMap: { value: artworkTexture },
    uPrintReveal: { value: 0.0 },
    uMarginX: { value: (paperWidth - artWidth) / (2 * paperWidth) },
    uMarginY: { value: (paperHeight - artHeight) / (2 * paperHeight) },
  };

  const paperEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeae4d8,
      roughness: 0.9,
      metalness: 0.0,
      clippingPlanes: [clipPlane],
    })
  );

  const paperBackMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: paperMap,
      bumpMap: paperBump,
      bumpScale: 0.004,
      color: 0xf1ece2,
      roughness: 0.88,
      metalness: 0.0,
      clippingPlanes: [clipPlane],
    })
  );

  const paperFrontMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: paperMap,
      bumpMap: paperBump,
      bumpScale: 0.003,
      color: 0xf7f3eb,
      roughness: 0.82,
      metalness: 0.02,
      clippingPlanes: [clipPlane],
    })
  );

  paperFrontMat.onBeforeCompile = (shader) => {
    shader.uniforms.uArtworkMap = printUniforms.uArtworkMap;
    shader.uniforms.uPrintReveal = printUniforms.uPrintReveal;
    shader.uniforms.uMarginX = printUniforms.uMarginX;
    shader.uniforms.uMarginY = printUniforms.uMarginY;

    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n varying vec2 vPrintUv;`)
      .replace("#include <uv_vertex>", `#include <uv_vertex>\n vPrintUv = uv;`);

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform sampler2D uArtworkMap;
         uniform float uPrintReveal;
         uniform float uMarginX;
         uniform float uMarginY;
         varying vec2 vPrintUv;`
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
         vec2 artUv = vec2(
           (vPrintUv.x - uMarginX) / (1.0 - 2.0 * uMarginX),
           (vPrintUv.y - uMarginY) / (1.0 - 2.0 * uMarginY)
         );
         float inX = step(0.0, artUv.x) * step(artUv.x, 1.0);
         float inY = step(0.0, artUv.y) * step(artUv.y, 1.0);
         vec4 artTexel = texture2D(uArtworkMap, clamp(artUv, 0.0, 1.0));
         float printMask = smoothstep(vPrintUv.y - 0.035, vPrintUv.y + 0.005, uPrintReveal);
         float inkFactor = inX * inY * printMask;

         float activeBand = exp(-pow((vPrintUv.y - uPrintReveal) * 55.0, 2.0)) * inX * inY * step(0.01, uPrintReveal) * step(uPrintReveal, 0.99);
         diffuseColor.rgb = mix(diffuseColor.rgb, artTexel.rgb, inkFactor);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.85, 0.95), activeBand * 0.25);`
      );
  };

  const paperMesh = new THREE.Mesh(paperGeo, [
    paperEdgeMat,
    paperEdgeMat,
    paperEdgeMat,
    paperEdgeMat,
    paperFrontMat,
    paperBackMat,
  ]);
  paperMesh.castShadow = true;
  paperMesh.receiveShadow = true;
  paperMesh.position.z = 0.002;
  paperGroup.add(paperMesh);

  const updatePrintState: PrintedArtworkRig["updatePrintState"] = ({
    printReveal,
    bendAmount,
    clipActive,
    clipPlaneZ,
  }) => {
    printUniforms.uPrintReveal.value = printReveal;
    clipPlane.constant = -clipPlaneZ;

    const targetPlanes = clipActive ? [clipPlane] : null;
    if (paperFrontMat.clippingPlanes !== targetPlanes) {
      paperFrontMat.clippingPlanes = targetPlanes;
      paperBackMat.clippingPlanes = targetPlanes;
      paperEdgeMat.clippingPlanes = targetPlanes;
    }

    const count = posAttr.count;
    for (let i = 0; i < count; i++) {
      const rx = restPositions[i * 3];
      const ry = restPositions[i * 3 + 1];
      const rz = restPositions[i * 3 + 2];
      const normalizedFromTop = (paperHeight / 2 - ry) / paperHeight;
      const curve = Math.pow(Math.max(0, normalizedFromTop), 1.75) * 0.28 * bendAmount;
      posAttr.setXYZ(i, rx, ry, rz - curve);
    }
    posAttr.needsUpdate = true;
    paperGeo.computeVertexNormals();
  };

  // =========================================================================
  // 2. FOUR SWAPPABLE MITERED FRAME RAILS (Scene 4 & Customizer)
  // =========================================================================
  const openingW = paperWidth - 0.06;
  const openingH = paperHeight - 0.06;

  const initialFinish = frameFinishes.walnut;
  const activeFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: initialFinish.map,
      bumpMap: initialFinish.bumpMap,
      bumpScale: initialFinish.bumpScale,
      roughness: initialFinish.roughness,
      metalness: initialFinish.metalness,
      emissive: new THREE.Color(initialFinish.emissive),
      emissiveIntensity: initialFinish.emissiveIntensity,
    })
  );

  const setFrameStyle = (styleId: FrameStyleId) => {
    const spec = frameFinishes[styleId] || frameFinishes.walnut;
    activeFrameMat.map = spec.map;
    activeFrameMat.bumpMap = spec.bumpMap;
    activeFrameMat.bumpScale = spec.bumpScale;
    activeFrameMat.roughness = spec.roughness;
    activeFrameMat.metalness = spec.metalness;
    activeFrameMat.emissive.setHex(spec.emissive);
    activeFrameMat.emissiveIntensity = spec.emissiveIntensity;
    activeFrameMat.needsUpdate = true;
  };

  const rails = buildMiteredRailSet(
    openingW,
    openingH,
    frameWidth,
    frameDepth,
    activeFrameMat,
    innerContentGroup,
    trackGeo
  );

  // =========================================================================
  // 4. PHYSICAL GREEN CONSERVATION BACKING PANEL + HARDWARE (Scene 7)
  // =========================================================================
  const backingGroup = new THREE.Group();
  const backingW = paperWidth + 0.03;
  const backingH = paperHeight + 0.03;
  const backingD = 0.028;

  const greenEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16442b,
      roughness: 0.85,
      metalness: 0.02,
    })
  );
  const greenBackMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: greenMap,
      bumpMap: greenBump,
      bumpScale: 0.008,
      roughness: 0.78,
      metalness: 0.03,
    })
  );

  const backingBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(backingW, backingH, backingD)),
    [greenEdgeMat, greenEdgeMat, greenEdgeMat, greenEdgeMat, greenEdgeMat, greenBackMat]
  );
  backingBoard.castShadow = true;
  backingBoard.receiveShadow = true;
  backingGroup.add(backingBoard);

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4a953,
      roughness: 0.25,
      metalness: 0.88,
    })
  );
  const clipGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.035, 0.012));
  const rivetGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 12));
  rivetGeo.rotateX(Math.PI / 2);

  [
    [-backingW * 0.34, backingH * 0.45, 0],
    [backingW * 0.34, backingH * 0.45, 0],
    [-backingW * 0.34, -backingH * 0.45, 0],
    [backingW * 0.34, -backingH * 0.45, 0],
    [-backingW * 0.45, 0, Math.PI / 2],
    [backingW * 0.45, 0, Math.PI / 2],
  ].forEach(([cx, cy, rot]) => {
    const tab = new THREE.Mesh(clipGeo, brassMat);
    tab.position.set(cx, cy, -backingD / 2 - 0.006);
    tab.rotation.z = rot;
    backingGroup.add(tab);

    const rivet = new THREE.Mesh(rivetGeo, brassMat);
    rivet.position.set(cx, cy, -backingD / 2 - 0.009);
    backingGroup.add(rivet);
  });

  const hangerPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.06, 0.016)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.22,
        metalness: 0.9,
      })
    )
  );
  hangerPlate.position.set(0, backingH * 0.38, -backingD / 2 - 0.008);
  backingGroup.add(hangerPlate);

  backingGroup.visible = false;
  innerContentGroup.add(backingGroup);

  // =========================================================================
  // 5. TEMPERED UV MUSEUM GLASS GLAZING (Scene 8 — self-contained diagonal shine)
  // =========================================================================
  const glassGroup = new THREE.Group();
  const glassW = openingW + 0.025;
  const glassH = openingH + 0.025;
  const glassThick = 0.012;

  const glassUniforms = {
    uGlassSweep: { value: 0.0 },
    uGlassIntensity: { value: 0.85 },
  };

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdff4ff,
      transparent: true,
      opacity: 0.22,
      roughness: 0.04,
      metalness: 0.1,
      reflectivity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      depthWrite: false,
    })
  );

  // Diagonal reflection glare rendered strictly inside the glass pane UV surface
  glassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uGlassSweep = glassUniforms.uGlassSweep;
    shader.uniforms.uGlassIntensity = glassUniforms.uGlassIntensity;

    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n varying vec2 vGlassUv;`)
      .replace("#include <uv_vertex>", `#include <uv_vertex>\n vGlassUv = uv;`);

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uGlassSweep;
         uniform float uGlassIntensity;
         varying vec2 vGlassUv;`
      )
      .replace(
        "#include <dithering_fragment>",
        `float diag = vGlassUv.x * 0.72 + vGlassUv.y * 0.68 - uGlassSweep;
         float streakMain = exp(-pow((diag - 0.56) * 11.0, 2.0)) * 0.45;
         float streakFine = exp(-pow((diag - 0.69) * 26.0, 2.0)) * 0.22;
         float glint = (streakMain + streakFine) * uGlassIntensity;
         gl_FragColor.rgb += vec3(0.90, 0.98, 1.0) * glint;
         gl_FragColor.a = clamp(gl_FragColor.a + glint * 0.9, 0.0, 0.66);
         #include <dithering_fragment>`
      );
  };

  const glassEdgeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc,
      emissive: 0x0e7490,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.78,
      roughness: 0.06,
      metalness: 0.18,
      clearcoat: 1.0,
    })
  );

  const glassMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(glassW, glassH, glassThick)),
    [glassEdgeMat, glassEdgeMat, glassEdgeMat, glassEdgeMat, glassMat, glassMat]
  );
  glassGroup.add(glassMesh);

  const updateGlassSheen = (sweepOffset: number, intensity: number) => {
    glassUniforms.uGlassSweep.value = sweepOffset;
    glassUniforms.uGlassIntensity.value = intensity;
  };

  glassGroup.visible = false;
  innerContentGroup.add(glassGroup);

  // =========================================================================
  // 6. HONEYCOMB 3D BUBBLE WRAP + KRAFT CORNER GUARDS + SHIPPING SEAL (Scene 9)
  // =========================================================================
  const bubbleWrapGroup = new THREE.Group();
  const outerW = openingW + frameWidth * 2;
  const outerH = openingH + frameWidth * 2;
  const wrapW = outerW + 0.06;
  const wrapH = outerH + 0.06;
  const wrapD = frameDepth + 0.055;

  const wrapSleeveMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xeff6ff,
      bumpMap: bubbleBump,
      bumpScale: 0.022,
      transparent: true,
      opacity: 0.20,
      roughness: 0.20,
      metalness: 0.08,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      depthWrite: false,
    })
  );

  const wrapSleeve = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(wrapW, wrapH, wrapD, 4, 0.045)),
    wrapSleeveMat
  );
  bubbleWrapGroup.add(wrapSleeve);

  // Instanced 3D Honeycomb Air Bubbles studded cleanly across front and back faces (single draw call)
  const cols = 14;
  const rows = 20;
  const totalBubbles = cols * rows * 2;
  const bubbleDomeGeo = trackGeo(new THREE.SphereGeometry(0.028, 10, 8));
  bubbleDomeGeo.scale(1, 1, 0.45);
  const bubbleDomeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.16,
      roughness: 0.06,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false,
    })
  );
  const bubbleInstances = new THREE.InstancedMesh(bubbleDomeGeo, bubbleDomeMat, totalBubbles);
  const dummy = new THREE.Object3D();
  let instanceIdx = 0;

  for (const zSign of [1, -1]) {
    for (let r = 0; r < rows; r++) {
      const yPos = lerpRange(-wrapH * 0.46, wrapH * 0.46, r / (rows - 1));
      const staggerX = r % 2 === 0 ? -0.018 : 0.018;
      for (let c = 0; c < cols; c++) {
        const xPos = lerpRange(-wrapW * 0.44, wrapW * 0.44, c / (cols - 1)) + staggerX;
        dummy.position.set(xPos, yPos, zSign * (wrapD / 2 + 0.002));
        dummy.rotation.set(0, zSign < 0 ? Math.PI : 0, 0);
        dummy.updateMatrix();
        bubbleInstances.setMatrixAt(instanceIdx++, dummy.matrix);
      }
    }
  }
  bubbleInstances.instanceMatrix.needsUpdate = true;
  bubbleWrapGroup.add(bubbleInstances);

  // 4 Sculpted Kraft Cardboard Corner Protectors
  const kraftMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc29362,
      roughness: 0.88,
      metalness: 0.03,
    })
  );
  const cornerGuards: THREE.Group[] = [];
  const capThickness = 0.024;
  const armLen = 0.28;
  const armW = 0.15;
  const capD = wrapD + 0.03;

  const cornerSigns: [number, number][] = [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ];
  cornerSigns.forEach(([sx, sy]) => {
    const cg = new THREE.Group();
    const hArm = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(armLen, armW * 0.55, capD, 2, 0.008)),
      kraftMat
    );
    hArm.position.set(-sx * (armLen / 2 - capThickness), sy * (armW * 0.25), 0);
    hArm.castShadow = true;
    cg.add(hArm);

    const vArm = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(armW * 0.55, armLen, capD, 2, 0.008)),
      kraftMat
    );
    vArm.position.set(sx * (armW * 0.25), -sy * (armLen / 2 - capThickness), 0);
    vArm.castShadow = true;
    cg.add(vArm);

    cg.userData.baseX = sx * (wrapW / 2 - 0.015);
    cg.userData.baseY = sy * (wrapH / 2 - 0.015);
    cg.userData.sx = sx;
    cg.userData.sy = sy;
    cg.position.set(cg.userData.baseX, cg.userData.baseY, 0);

    bubbleWrapGroup.add(cg);
    cornerGuards.push(cg);
  });

  bubbleWrapGroup.visible = false;
  innerContentGroup.add(bubbleWrapGroup);

  // =========================================================================
  // 7. HONEY-KRAFT PARCEL BOX WITH FOLDING FLAPS & SEALED CUBE (Stage 09b->10)
  // Chunky shipping carton in warm honey-kraft with dark chocolate packing
  // tape, white shipping sticker, twin "this side up" arrows, cracked fragile
  // wineglass, and side recycling emblem.
  // =========================================================================
  const boxGroup = new THREE.Group();
  const openShellGroup = new THREE.Group();
  const sealedCubeGroup = new THREE.Group();
  boxGroup.add(openShellGroup);
  boxGroup.add(sealedCubeGroup);

  const boxW = 2.02;
  const boxH = 2.58;
  const boxD = 1.48;
  const wallT = 0.032;

  const createParcelFaceTexture = (mode: "front" | "side" | "top"): THREE.CanvasTexture => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d")!;

    // Clean warm kraft base per face angle
    const grad = g.createLinearGradient(0, 0, 0, 512);
    if (mode === "top") {
      grad.addColorStop(0, "#f5cc92");
      grad.addColorStop(1, "#ecc082");
    } else if (mode === "front") {
      grad.addColorStop(0, "#ebaF72");
      grad.addColorStop(1, "#e0a062");
    } else {
      grad.addColorStop(0, "#dc9a5c");
      grad.addColorStop(1, "#cf8b4e");
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);

    // Subtle matte recycled fiber specks
    for (let i = 0; i < 900; i++) {
      g.fillStyle = i % 2 === 0 ? "rgba(110,60,20,0.028)" : "rgba(255,245,225,0.035)";
      const fx = (i * 197) % 512;
      const fy = (i * 313) % 512;
      g.fillRect(fx, fy, 3, 2);
    }

    if (mode === "front") {
      // Bottom-left crisp white courier shipping sticker with horizontal lines
      g.fillStyle = "#f8fafc";
      g.beginPath();
      g.roundRect(54, 344, 148, 92, 8);
      g.fill();
      g.fillStyle = "#2b1710";
      g.fillRect(72, 366, 94, 9);
      g.fillRect(72, 386, 112, 8);
      g.fillRect(72, 405, 76, 8);

      // Bottom-right "THIS SIDE UP" twin arrows + Cracked Fragile Wine Glass
      g.fillStyle = "#1d100a";
      g.strokeStyle = "#1d100a";
      g.lineCap = "round";
      g.lineJoin = "round";

      // Underline bar beneath twin arrows
      g.fillRect(284, 428, 76, 8);
      // Two upward arrows
      [304, 340].forEach((ax) => {
        g.fillRect(ax - 5, 376, 10, 44);
        g.beginPath();
        g.moveTo(ax, 354);
        g.lineTo(ax - 15, 379);
        g.lineTo(ax + 15, 379);
        g.closePath();
        g.fill();
      });

      // Fragile cracked wineglass icon to the right
      const gx = 412;
      g.beginPath();
      g.moveTo(gx - 24, 354);
      g.lineTo(gx - 8, 354);
      g.lineTo(gx - 12, 368);
      g.lineTo(gx - 2, 376);
      g.lineTo(gx - 9, 386);
      g.lineTo(gx - 4, 373);
      g.lineTo(gx - 15, 365);
      g.lineTo(gx - 5, 354);
      g.lineTo(gx + 24, 354);
      g.bezierCurveTo(gx + 26, 396, gx + 12, 408, gx + 4, 410);
      g.lineTo(gx + 4, 428);
      g.lineTo(gx + 20, 428);
      g.lineTo(gx + 20, 436);
      g.lineTo(gx - 20, 436);
      g.lineTo(gx - 20, 428);
      g.lineTo(gx - 4, 428);
      g.lineTo(gx - 4, 410);
      g.bezierCurveTo(gx - 12, 408, gx - 26, 396, gx - 24, 354);
      g.closePath();
      g.fill();
    }

    if (mode === "side") {
      // Bottom-right bold 3-arrow recycling emblem
      const cx = 388;
      const cy = 382;
      const rOuter = 54;
      g.save();
      g.translate(cx, cy);
      g.fillStyle = "#1d100a";
      for (let k = 0; k < 3; k++) {
        g.save();
        g.rotate((k * Math.PI * 2) / 3);
        // Chasing ribbon arm + arrowhead along triangle edge
        g.beginPath();
        g.roundRect(-30, -rOuter, 38, 15, 4);
        g.fill();
        g.beginPath();
        g.moveTo(27, -rOuter + 7.5);
        g.lineTo(5, -rOuter - 12);
        g.lineTo(5, -rOuter + 27);
        g.closePath();
        g.fill();
        g.restore();
      }
      g.restore();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    extraTextures.push(tex);
    return tex;
  };

  const frontParcelTex = createParcelFaceTexture("front");
  const sideParcelTex = createParcelFaceTexture("side");
  const topParcelTex = createParcelFaceTexture("top");

  const parcelFrontMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: frontParcelTex,
      roughness: 0.78,
      metalness: 0.02,
    })
  );
  const parcelSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: sideParcelTex,
      roughness: 0.80,
      metalness: 0.02,
    })
  );
  const parcelTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: topParcelTex,
      roughness: 0.74,
      metalness: 0.02,
    })
  );
  const boxInnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c5434,
      roughness: 0.92,
      metalness: 0.01,
    })
  );

  // Open 5-wall hollow carton used while wrapped frame slides inside (Stage 09b)
  const makeWall = (
    w: number,
    h: number,
    d: number,
    px: number,
    py: number,
    pz: number,
    mats: THREE.Material | THREE.Material[]
  ) => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mats);
    m.position.set(px, py, pz);
    m.castShadow = true;
    m.receiveShadow = true;
    openShellGroup.add(m);
    return m;
  };

  makeWall(boxW, boxH, wallT, 0, 0, boxD / 2 - wallT / 2, [
    parcelSideMat,
    parcelSideMat,
    parcelTopMat,
    parcelTopMat,
    parcelFrontMat,
    boxInnerMat,
  ]);
  makeWall(boxW, boxH, wallT, 0, 0, -(boxD / 2 - wallT / 2), [
    parcelSideMat,
    parcelSideMat,
    parcelTopMat,
    parcelTopMat,
    boxInnerMat,
    parcelFrontMat,
  ]);
  makeWall(wallT, boxH, boxD - wallT * 2, -(boxW / 2 - wallT / 2), 0, 0, [
    boxInnerMat,
    parcelSideMat,
    parcelTopMat,
    parcelTopMat,
    parcelFrontMat,
    parcelFrontMat,
  ]);
  makeWall(wallT, boxH, boxD - wallT * 2, boxW / 2 - wallT / 2, 0, 0, [
    parcelSideMat,
    boxInnerMat,
    parcelTopMat,
    parcelTopMat,
    parcelFrontMat,
    parcelFrontMat,
  ]);
  makeWall(boxW, wallT, boxD, 0, -(boxH / 2 - wallT / 2), 0, parcelTopMat);

  // Articulated Hinged Top Flaps at y = +boxH / 2
  const rimY = boxH / 2;
  const flapThick = 0.024;

  const frontFlapPivot = new THREE.Group();
  frontFlapPivot.position.set(0, rimY, boxD / 2 - wallT / 2);
  const frontFlapMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(boxW - 0.015, flapThick, boxD * 0.52)),
    parcelTopMat
  );
  frontFlapMesh.position.set(0, flapThick / 2, -boxD * 0.25);
  frontFlapMesh.castShadow = true;
  frontFlapPivot.add(frontFlapMesh);
  openShellGroup.add(frontFlapPivot);

  const backFlapPivot = new THREE.Group();
  backFlapPivot.position.set(0, rimY, -(boxD / 2 - wallT / 2));
  const backFlapMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(boxW - 0.015, flapThick, boxD * 0.52)),
    parcelTopMat
  );
  backFlapMesh.position.set(0, flapThick / 2 - 0.004, boxD * 0.25);
  backFlapMesh.castShadow = true;
  backFlapPivot.add(backFlapMesh);
  openShellGroup.add(backFlapPivot);

  const leftFlapPivot = new THREE.Group();
  leftFlapPivot.position.set(-(boxW / 2 - wallT / 2), rimY - 0.008, 0);
  const leftFlapMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(boxW * 0.28, flapThick * 0.85, boxD - wallT * 2)),
    parcelTopMat
  );
  leftFlapMesh.position.set(boxW * 0.14, 0, 0);
  leftFlapPivot.add(leftFlapMesh);
  openShellGroup.add(leftFlapPivot);

  const rightFlapPivot = new THREE.Group();
  rightFlapPivot.position.set(boxW / 2 - wallT / 2, rimY - 0.008, 0);
  const rightFlapMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(boxW * 0.28, flapThick * 0.85, boxD - wallT * 2)),
    parcelTopMat
  );
  rightFlapMesh.position.set(-boxW * 0.14, 0, 0);
  rightFlapPivot.add(rightFlapMesh);
  openShellGroup.add(rightFlapPivot);

  // Smooth rounded-corner sealed courier parcel shell (matches user reference cleanly!)
  const cornerR = 0.11;
  const sealedCubeMesh = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(boxW, boxH, boxD, 5, cornerR)),
    [
      parcelSideMat,
      parcelSideMat,
      parcelTopMat,
      parcelTopMat,
      parcelFrontMat,
      parcelFrontMat,
    ]
  );
  sealedCubeMesh.castShadow = true;
  sealedCubeMesh.receiveShadow = true;
  sealedCubeGroup.add(sealedCubeMesh);
  sealedCubeGroup.visible = false;

  // Bold Dark Chocolate-Brown Center Packing Tape U-Strap wrapping top + front & rear drops
  const boxSealGroup = new THREE.Group();
  const darkTapeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3f2217,
      roughness: 0.36,
      metalness: 0.06,
    })
  );

  const halfD = boxD / 2 + 0.008;
  const topY = boxH / 2 + 0.01;
  const dropY = boxH * 0.10;
  const tThick = 0.014;
  const tR = cornerR + 0.01;

  const tapeShape = new THREE.Shape();
  tapeShape.moveTo(halfD, dropY);
  tapeShape.lineTo(halfD, topY - tR);
  tapeShape.absarc(halfD - tR, topY - tR, tR, 0, Math.PI / 2, false);
  tapeShape.lineTo(-(halfD - tR), topY);
  tapeShape.absarc(-(halfD - tR), topY - tR, tR, Math.PI / 2, Math.PI, false);
  tapeShape.lineTo(-halfD, dropY);
  tapeShape.lineTo(-(halfD - tThick), dropY);
  tapeShape.lineTo(-(halfD - tThick), topY - tR);
  tapeShape.absarc(-(halfD - tR), topY - tR, Math.max(0.02, tR - tThick), Math.PI, Math.PI / 2, true);
  tapeShape.lineTo(halfD - tR, topY - tThick);
  tapeShape.absarc(halfD - tR, topY - tR, Math.max(0.02, tR - tThick), Math.PI / 2, 0, true);
  tapeShape.lineTo(halfD - tThick, dropY);
  tapeShape.closePath();

  const tapeW = boxW * 0.24;
  const tapeGeo = trackGeo(
    new THREE.ExtrudeGeometry(tapeShape, {
      depth: tapeW,
      bevelEnabled: false,
      curveSegments: 10,
    })
  );
  // Extrude runs along +Z -> rotate Y by +PI/2 so cross-section lies in YZ plane and depth spans X!
  tapeGeo.rotateY(Math.PI / 2);
  tapeGeo.translate(-tapeW / 2, 0, 0);

  const tapeStrapMesh = new THREE.Mesh(tapeGeo, darkTapeMat);
  tapeStrapMesh.castShadow = true;
  boxSealGroup.add(tapeStrapMesh);

  boxSealGroup.visible = false;
  boxGroup.add(boxSealGroup);

  boxGroup.visible = false;
  productGroup.add(boxGroup);

  return {
    productGroup,
    innerContentGroup,
    paperGroup,
    paperMesh,
    updatePrintState,
    rails,
    setFrameStyle,
    backingGroup,
    glassGroup,
    updateGlassSheen,
    bubbleWrapGroup,
    cornerGuards,
    shippingBox: {
      group: boxGroup,
      openShellGroup,
      sealedCubeGroup,
      frontFlapPivot,
      backFlapPivot,
      leftFlapPivot,
      rightFlapPivot,
      sealGroup: boxSealGroup,
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      extraTextures.forEach((t) => t.dispose());
    },
  };
}

function lerpRange(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
