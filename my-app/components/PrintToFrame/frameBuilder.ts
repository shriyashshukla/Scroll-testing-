import * as THREE from "three";

export interface PrintedArtworkRig {
  /** Root container for the print + 4 wooden rails + green backing panel */
  productGroup: THREE.Group;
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
  /** 4 Mitered Wooden Frame Rails */
  rails: {
    top: THREE.Mesh;
    bottom: THREE.Mesh;
    left: THREE.Mesh;
    right: THREE.Mesh;
  };
  /** Physical Green Conservation Backing Panel + brass turn-clips & hanger */
  backingGroup: THREE.Group;
  dispose: () => void;
}

/**
 * Generates an accurate 45-degree mitered wooden frame rail with:
 * - Chamfered gallery front molding
 * - Front overhang lip concealing paper edges cleanly
 * - Stepped rear rabbet pocket so the green backing board locks flush in Scene 6
 * - Wood-grain aligned UVs along the rail's longitudinal axis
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
  const rabbetStep = 0.055; // rear recess opening overlap for paper & green backing
  const frontLipZ = halfDepth - 0.025;
  const rearPocketZ = -0.022;

  // Profile cross-section points in (across, z), where across=0 is inner opening edge and across=frameW is outer perimeter.
  // Ordered counter-clockwise around the cross-section.
  const profile: [number, number][] = [
    [0, frontLipZ - 0.015],        // 0: inner front lip bottom
    [0.012, halfDepth],            // 1: chamfered front inner top
    [frameW - 0.016, halfDepth],   // 2: chamfered front outer top
    [frameW, halfDepth - 0.016],   // 3: outer front edge
    [frameW, -halfDepth],          // 4: outer back corner
    [rabbetStep, -halfDepth],      // 5: back outer step before rabbet pocket
    [rabbetStep, rearPocketZ],     // 6: rabbet inner depth wall
    [0, rearPocketZ],              // 7: rabbet ceiling behind paper front lip
  ];

  // Helper mapping (lengthCoord, across, z) -> world (x, y, z) inside frame coordinates
  // For each rail, `across = 0..frameW` points outward from the opening center.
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

  const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ua: [number, number], ub: [number, number], uc: [number, number]) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };

  const n = profile.length;
  // Side longitudinal quads around the profile loop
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

  // Cap both 45-degree miter ends cleanly (important when pieces fly in before assembly!)
  const addMiterCap = (uSign: -1 | 1, reverse: boolean) => {
    // Fan triangulate around profile centroid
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

export interface FrameBuildParams {
  artworkTexture: THREE.Texture;
  woodMap: THREE.Texture;
  woodBump: THREE.Texture;
  paperMap: THREE.Texture;
  paperBump: THREE.Texture;
  greenMap: THREE.Texture;
  greenBump: THREE.Texture;
  paperWidth: number;
  paperHeight: number;
  artWidth: number;
  artHeight: number;
  frameWidth: number;
  frameDepth: number;
}

/**
 * Creates the full physical print sheet, 4 mitered hardwood frame rails,
 * and rear green conservation backing panel with brass turn-clips and hanging wire plate.
 */
export function createFramedArtworkRig(params: FrameBuildParams): PrintedArtworkRig {
  const {
    artworkTexture,
    woodMap,
    woodBump,
    paperMap,
    paperBump,
    greenMap,
    greenBump,
    paperWidth,
    paperHeight,
    artWidth,
    artHeight,
    frameWidth,
    frameDepth,
  } = params;

  const productGroup = new THREE.Group();
  const paperGroup = new THREE.Group();
  productGroup.add(paperGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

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

  // Uniforms updated cleanly every frame based on scroll progress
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

  // Front print surface uses PBR cotton paper + custom progressive ink reveal in fragment shader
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
      .replace(
        "#include <common>",
        `#include <common>
         varying vec2 vPrintUv;`
      )
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
         vPrintUv = uv;`
      );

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
         // Artwork inset inside museum cotton border margin
         float inX = step(uMarginX, vPrintUv.x) * step(vPrintUv.x, 1.0 - uMarginX);
         float inY = step(uMarginY, vPrintUv.y) * step(vPrintUv.y, 1.0 - uMarginY);
         vec2 artUv = vec2(
           (vPrintUv.x - uMarginX) / max(1.0 - 2.0 * uMarginX, 0.001),
           (vPrintUv.y - uMarginY) / max(1.0 - 2.0 * uMarginY, 0.001)
         );
         vec4 artTexel = texture2D(uArtworkMap, clamp(artUv, 0.0, 1.0));

         // Print head sweeps cleanly from bottom leading edge (v=0) up to top edge (v=1)
         float printMask = 1.0 - smoothstep(uPrintReveal - 0.035, uPrintReveal + 0.005, vPrintUv.y);
         float inkFactor = inX * inY * printMask;

         // Subtle cyan/warm wet-ink line right at the active deposition band
         float activeBand = exp(-pow((vPrintUv.y - uPrintReveal) * 55.0, 2.0)) * inX * inY * step(0.01, uPrintReveal) * step(uPrintReveal, 0.99);
         diffuseColor.rgb = mix(diffuseColor.rgb, artTexel.rgb, inkFactor);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.85, 0.95), activeBand * 0.25);`
      );
  };

  // BoxGeometry face order: +x, -x, +y, -y, +z (front), -z (back)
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
  // Seat paper flush inside the front wood inner lip
  paperMesh.position.z = 0.004;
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

    // Gentle paper gravity droop along the emerging bottom edge while feeding
    const count = posAttr.count;
    for (let i = 0; i < count; i++) {
      const rx = restPositions[i * 3];
      const ry = restPositions[i * 3 + 1];
      const rz = restPositions[i * 3 + 2];

      // Distance toward bottom leading edge (y goes from +paperHeight/2 down to -paperHeight/2)
      const normalizedFromTop = (paperHeight / 2 - ry) / paperHeight; // 0 top .. 1 bottom
      const curve = Math.pow(Math.max(0, normalizedFromTop), 1.75) * 0.28 * bendAmount;
      posAttr.setXYZ(i, rx, ry, rz - curve);
    }
    posAttr.needsUpdate = true;
    paperGeo.computeVertexNormals();
  };

  // =========================================================================
  // 2. FOUR MITERED WOODEN FRAME RAILS (Top, Bottom, Left, Right)
  // Visible opening slightly overlaps the cotton paper outer margin (`0.04`)
  // while rear rabbet pocket (`1.59 x 2.25`) cleanly seats paper + backing board.
  // =========================================================================
  const openingW = paperWidth - 0.06;
  const openingH = paperHeight - 0.06;

  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: woodMap,
      bumpMap: woodBump,
      bumpScale: 0.012,
      roughness: 0.46,
      metalness: 0.08,
    })
  );

  const topRail = new THREE.Mesh(
    trackGeo(createMiteredRailGeometry("top", openingW, openingH, frameWidth, frameDepth)),
    woodMat
  );
  const bottomRail = new THREE.Mesh(
    trackGeo(createMiteredRailGeometry("bottom", openingW, openingH, frameWidth, frameDepth)),
    woodMat
  );
  const leftRail = new THREE.Mesh(
    trackGeo(createMiteredRailGeometry("left", openingW, openingH, frameWidth, frameDepth)),
    woodMat
  );
  const rightRail = new THREE.Mesh(
    trackGeo(createMiteredRailGeometry("right", openingW, openingH, frameWidth, frameDepth)),
    woodMat
  );

  [topRail, bottomRail, leftRail, rightRail].forEach((rail) => {
    rail.castShadow = true;
    rail.receiveShadow = true;
    rail.visible = false;
    productGroup.add(rail);
  });

  // =========================================================================
  // 3. PHYSICAL GREEN CONSERVATION BACKING PANEL + HARDWARE
  // Fits snugly inside the frame's rear rabbet pocket behind the artwork sheet.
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

  // Brass turn-button hardware clips on the rear green panel (visible in Scene 5/6)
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

  // Top center brushed steel sawtooth hanger bracket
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
  productGroup.add(backingGroup);

  return {
    productGroup,
    paperGroup,
    paperMesh,
    updatePrintState,
    rails: {
      top: topRail,
      bottom: bottomRail,
      left: leftRail,
      right: rightRail,
    },
    backingGroup,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
