import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export interface DoorstepRig {
  group: THREE.Group;
  porchLight: THREE.PointLight;
  sunsetLight: THREE.DirectionalLight;
  groundShadowMat: THREE.ShadowMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  /** Smoothly illuminates the opaque 3D porch architecture out of backdrop color (0 -> 1) */
  setReveal: (alpha: number) => void;
  /** Drives the Stage 09 door opening and closing swing animation */
  setDoorAnimation: (openAmt: number) => void;
  dispose: () => void;
}

interface ColorTrackEntry {
  material: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
  targetColor: THREE.Color;
  targetEmissiveIntensity: number;
  baseOpacity: number;
}

/**
 * Builds the complete golden-hour architectural 3D house porch matching the
 * turquoise craft doorway, glowing 6-pane window & transom, hanging warm porch
 * lantern, left terracotta mailbox, right sunlit window, 5 descending wooden
 * stairs, and flanked turquoise railings — anchored with (0, 0, 0) flush at
 * the center of the top doorstep landing so the Stage 10 parcel sits directly
 * inside real unified 3D perspective and lighting.
 */
export function createDoorstepRig(): DoorstepRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const revealTracks: ColorTrackEntry[] = [];
  const darkVoidColor = new THREE.Color(0xf6ede8);

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const trackStdMat = (
    params: THREE.MeshStandardMaterialParameters
  ): THREE.MeshStandardMaterial => {
    const mat = new THREE.MeshStandardMaterial(params);
    materials.push(mat);
    revealTracks.push({
      material: mat,
      targetColor: mat.color.clone(),
      targetEmissiveIntensity: mat.emissiveIntensity ?? 0,
      baseOpacity: mat.opacity ?? 1,
    });
    return mat;
  };

  const trackBasicMat = (
    params: THREE.MeshBasicMaterialParameters
  ): THREE.MeshBasicMaterial => {
    const mat = new THREE.MeshBasicMaterial(params);
    materials.push(mat);
    revealTracks.push({
      material: mat,
      targetColor: mat.color.clone(),
      targetEmissiveIntensity: 0,
      baseOpacity: mat.opacity ?? 1,
    });
    return mat;
  };

  // =========================================================================
  // 1. PROCEDURAL GOLDEN-HOUR ARCHITECTURAL TEXTURES
  // =========================================================================
  const createWoodPlankTexture = (): THREE.CanvasTexture => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d")!;

    const baseGrad = g.createLinearGradient(0, 0, 512, 512);
    baseGrad.addColorStop(0, "#cc865e");
    baseGrad.addColorStop(0.55, "#b36c4e");
    baseGrad.addColorStop(1, "#7f4d43");
    g.fillStyle = baseGrad;
    g.fillRect(0, 0, 512, 512);

    // Horizontal timber porch boards + bevel seams
    const plankCount = 6;
    const plankH = 512 / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const y0 = i * plankH;
      g.fillStyle = i % 2 === 0 ? "rgba(255,190,130,0.09)" : "rgba(40,18,12,0.08)";
      g.fillRect(0, y0, 512, plankH - 3);
      g.fillStyle = "rgba(38, 18, 16, 0.55)";
      g.fillRect(0, y0 + plankH - 3, 512, 3);

      // Subtle wood grain fibers
      g.strokeStyle = "rgba(64, 28, 18, 0.14)";
      g.lineWidth = 1.5;
      for (let s = 0; s < 14; s++) {
        const yy = y0 + 6 + ((s * 7.3) % (plankH - 12));
        g.beginPath();
        g.moveTo(0, yy);
        g.bezierCurveTo(170, yy + ((s % 3) - 1) * 4, 340, yy - ((s % 2) - 0.5) * 4, 512, yy);
        g.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    textures.push(tex);
    return tex;
  };

  const createFacadeWallTexture = (): THREE.CanvasTexture => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d")!;

    g.clearRect(0, 0, 512, 512);
    // Warm golden-hour plaster blending transparently into red & off-white studio backdrop
    const wallGrad = g.createRadialGradient(268, 230, 42, 256, 256, 238);
    wallGrad.addColorStop(0.0, "rgba(255, 232, 210, 1.0)");
    wallGrad.addColorStop(0.38, "rgba(236, 194, 180, 0.96)");
    wallGrad.addColorStop(0.68, "rgba(196, 118, 112, 0.58)");
    wallGrad.addColorStop(0.88, "rgba(180, 82, 78, 0.16)");
    wallGrad.addColorStop(1.0, "rgba(250, 245, 239, 0.0)");
    g.fillStyle = wallGrad;
    g.fillRect(0, 0, 512, 512);

    // Architectural panel grid lines subtly fading inside center facade
    g.strokeStyle = "rgba(110, 38, 34, 0.16)";
    g.lineWidth = 1.5;
    for (let x = 112; x <= 400; x += 64) {
      g.beginPath();
      g.moveTo(x, 72);
      g.lineTo(x, 405);
      g.stroke();
    }
    for (let y = 84; y <= 400; y += 72) {
      g.beginPath();
      g.moveTo(104, y);
      g.lineTo(408, y);
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    textures.push(tex);
    return tex;
  };

  const createWarmCurtainTexture = (): THREE.CanvasTexture => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const g = c.getContext("2d")!;

    const glow = g.createLinearGradient(0, 0, 256, 512);
    glow.addColorStop(0, "#ffe49a");
    glow.addColorStop(0.45, "#ffba57");
    glow.addColorStop(1, "#db6d27");
    g.fillStyle = glow;
    g.fillRect(0, 0, 256, 512);

    // Subtle vertical curtain pleats glowing inside the room
    for (let x = 0; x < 256; x += 22) {
      const fold = g.createLinearGradient(x, 0, x + 22, 0);
      fold.addColorStop(0, "rgba(180, 72, 16, 0.26)");
      fold.addColorStop(0.5, "rgba(255, 248, 210, 0.30)");
      fold.addColorStop(1, "rgba(180, 72, 16, 0.24)");
      g.fillStyle = fold;
      g.fillRect(x, 0, 22, 512);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    textures.push(tex);
    return tex;
  };

  const woodPlankTex = createWoodPlankTexture();
  const wallTex = createFacadeWallTexture();
  const curtainTex = createWarmCurtainTexture();

  // =========================================================================
  // 2. ARCHITECTURAL MATERIALS
  // =========================================================================
  const stepWoodMat = trackStdMat({
    map: woodPlankTex,
    color: 0xf4c8a6,
    roughness: 0.72,
    metalness: 0.04,
  });
  const riserMat = trackStdMat({
    color: 0x4b3438,
    roughness: 0.85,
    metalness: 0.02,
  });
  const tealDoorMat = trackStdMat({
    color: 0x058eb2,
    roughness: 0.38,
    metalness: 0.10,
  });
  const tealTrimMat = trackStdMat({
    color: 0x047494,
    roughness: 0.44,
    metalness: 0.12,
  });
  const tealRailMat = trackStdMat({
    color: 0x0c7f99,
    roughness: 0.46,
    metalness: 0.10,
  });
  const railCapMat = trackStdMat({
    color: 0x62737c,
    roughness: 0.56,
    metalness: 0.08,
  });
  const wallMat = trackStdMat({
    map: wallTex,
    color: 0xffffff,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    roughness: 0.88,
    metalness: 0.02,
  });
  const curtainGlassMat = trackStdMat({
    map: curtainTex,
    color: 0xffd28c,
    emissive: 0xff9b3d,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.05,
  });
  const copperMat = trackStdMat({
    color: 0xc97b5d,
    roughness: 0.34,
    metalness: 0.62,
  });
  const brassMat = trackStdMat({
    color: 0xe3a06c,
    roughness: 0.28,
    metalness: 0.78,
  });
  const lanternIronMat = trackStdMat({
    color: 0x4a332b,
    roughness: 0.52,
    metalness: 0.55,
  });
  const lanternGlowMat = trackStdMat({
    color: 0xffe4a8,
    emissive: 0xffa436,
    emissiveIntensity: 2.1,
    roughness: 0.15,
  });

  // =========================================================================
  // 3. TOP PORCH LANDING, 5 DESCENDING STAIRS & SHADOW CATCHER (y = 0 at deck)
  // =========================================================================
  const deckW = 2.84;
  const deckD = 1.62;
  const deckThickness = 0.14;

  const landingDeck = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(deckW, deckThickness, deckD, 3, 0.015)),
    stepWoodMat
  );
  landingDeck.position.set(0, -deckThickness / 2, -0.08);
  landingDeck.receiveShadow = true;
  group.add(landingDeck);

  // Subtle ground shadow catcher & soft rounded isometric contact shadow
  const groundShadowMat = trackMat(
    new THREE.ShadowMaterial({ opacity: 0.22 })
  );
  function trackMat<T extends THREE.Material>(m: T): T {
    materials.push(m);
    return m;
  }
  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.2, 2.0)),
    groundShadowMat
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.002, -0.02);
  shadowPlane.receiveShadow = true;
  group.add(shadowPlane);

  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 512;
  shadowCanvas.height = 512;
  const sCtx = shadowCanvas.getContext("2d");
  if (sCtx) {
    sCtx.save();
    sCtx.translate(256, 256);
    const outerGrad = sCtx.createRadialGradient(0, 0, 40, 0, 0, 236);
    outerGrad.addColorStop(0.0, "rgba(22, 10, 6, 0.42)");
    outerGrad.addColorStop(0.55, "rgba(24, 12, 8, 0.16)");
    outerGrad.addColorStop(1.0, "rgba(24, 12, 8, 0.0)");
    sCtx.fillStyle = outerGrad;
    sCtx.fillRect(-256, -256, 512, 512);

    sCtx.shadowColor = "rgba(20, 8, 4, 0.50)";
    sCtx.shadowBlur = 42;
    sCtx.fillStyle = "rgba(20, 8, 4, 0.36)";
    sCtx.beginPath();
    sCtx.roundRect(-122, -110, 244, 220, 28);
    sCtx.fill();
    sCtx.restore();
  }
  const contactTex = new THREE.CanvasTexture(shadowCanvas);
  textures.push(contactTex);

  const contactShadowMat = trackBasicMat({
    map: contactTex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const contactDisc = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.2, 3.0)),
    contactShadowMat
  );
  contactDisc.rotation.x = -Math.PI / 2;
  contactDisc.position.set(-0.04, 0.004, 0.02);
  group.add(contactDisc);

  // 5 Descending Stair Treads + Recessed Risers
  const numStairs = 5;
  const stepRise = 0.21;
  const stepRun = 0.37;
  const firstStepZ = 0.72;

  for (let i = 0; i < numStairs; i++) {
    const sy = -(i + 1) * stepRise;
    const sz = firstStepZ + i * stepRun;

    // Chamfered wooden tread
    const tread = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(deckW, 0.08, stepRun + 0.05, 2, 0.012)),
      stepWoodMat
    );
    tread.position.set(0, sy + 0.04, sz + stepRun / 2);
    tread.castShadow = true;
    tread.receiveShadow = true;
    group.add(tread);

    // Shadowed vertical riser beneath step lip
    const riser = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(deckW - 0.02, stepRise, 0.05)),
      riserMat
    );
    riser.position.set(0, sy + stepRise / 2 + 0.01, sz);
    riser.receiveShadow = true;
    group.add(riser);
  }

  // =========================================================================
  // 4. TWIN TURQUOISE STAIR RAILINGS, BALUSTERS & NEWEL POSTS
  // =========================================================================
  const railZTop = 0.56;
  const railZBot = firstStepZ + numStairs * stepRun - 0.06;
  const railYTop = 0.0;
  const railYBot = -numStairs * stepRise;
  const railSpanZ = railZBot - railZTop;
  const railSpanY = railYBot - railYTop;
  const railLen = Math.hypot(railSpanZ, railSpanY);
  const railAngle = Math.atan2(-railSpanY, railSpanZ); // downward pitch along +Z

  [-1.44, 1.44].forEach((rx) => {
    // Upper newel post at porch landing corner
    const topPost = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.11, 1.15, 0.11, 2, 0.012)),
      tealRailMat
    );
    topPost.position.set(rx, 0.57, railZTop);
    topPost.castShadow = true;
    group.add(topPost);

    // Lower newel post at foot of stairs
    const botPost = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.11, 1.15, 0.11, 2, 0.012)),
      tealRailMat
    );
    botPost.position.set(rx, railYBot + 0.57, railZBot);
    botPost.castShadow = true;
    group.add(botPost);

    // Grey-taupe sloped handrail cap
    const handRail = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.125, 0.075, railLen + 0.14, 2, 0.014)),
      railCapMat
    );
    handRail.position.set(rx, (railYTop + railYBot) / 2 + 1.08, (railZTop + railZBot) / 2);
    handRail.rotation.x = railAngle;
    handRail.castShadow = true;
    group.add(handRail);

    // Lower turquoise stringer rail along stair carriages
    const botStringer = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.16, railLen + 0.12)),
      tealTrimMat
    );
    botStringer.position.set(rx, (railYTop + railYBot) / 2 + 0.08, (railZTop + railZBot) / 2);
    botStringer.rotation.x = railAngle;
    botStringer.castShadow = true;
    group.add(botStringer);

    // Crisp turquoise vertical baluster spindles along sloped span
    const picketCount = 8;
    const picketGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.94, 0.042));
    for (let k = 1; k < picketCount; k++) {
      const f = k / picketCount;
      const pz = railZTop + railSpanZ * f;
      const py = railYTop + railSpanY * f + 0.56;
      const spindle = new THREE.Mesh(picketGeo, tealRailMat);
      spindle.position.set(rx, py, pz);
      spindle.castShadow = true;
      group.add(spindle);
    }
  });

  // =========================================================================
  // 5. ARCHITECTURAL EXTERIOR WALL & RIGHT SUNLIT CURTAIN WINDOW
  // =========================================================================
  const wallZ = -0.96;
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-6.65, -2.95);
  wallShape.lineTo(6.85, -2.95);
  wallShape.lineTo(6.85, 5.65);
  wallShape.lineTo(-6.65, 5.65);
  wallShape.closePath();

  const doorHole = new THREE.Path();
  doorHole.moveTo(-0.72, 0.0);
  doorHole.lineTo(-0.72, 2.24);
  doorHole.lineTo(0.72, 2.24);
  doorHole.lineTo(0.72, 0.0);
  doorHole.closePath();
  wallShape.holes.push(doorHole);

  const wallGeo = trackGeo(new THREE.ShapeGeometry(wallShape));
  const wallPos = wallGeo.attributes.position;
  const wallUvs = new Float32Array(wallPos.count * 2);
  for (let i = 0; i < wallPos.count; i++) {
    wallUvs[i * 2] = (wallPos.getX(i) + 6.65) / 13.5;
    wallUvs[i * 2 + 1] = (wallPos.getY(i) + 2.95) / 8.6;
  }
  wallGeo.setAttribute("uv", new THREE.BufferAttribute(wallUvs, 2));

  const facadeWall = new THREE.Mesh(wallGeo, wallMat);
  facadeWall.position.set(0, 0, wallZ);
  facadeWall.receiveShadow = true;
  group.add(facadeWall);

  // Cozy enclosed interior hallway behind doorway opening (revealed when door swings open)
  const interiorWallMat = trackStdMat({
    color: 0x3b241d,
    roughness: 0.9,
    metalness: 0.02,
  });
  const interiorBackMat = trackStdMat({
    color: 0x261712,
    emissive: 0x452008,
    emissiveIntensity: 0.25,
    roughness: 0.92,
  });
  const hallW = 1.48;
  const hallH = 2.26;
  const hallD = 2.4;

  const hallBack = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(hallW, hallH)),
    interiorBackMat
  );
  hallBack.position.set(0, hallH / 2, wallZ - hallD);
  group.add(hallBack);

  const hallSideGeo = trackGeo(new THREE.PlaneGeometry(hallD, hallH));
  const hallLeft = new THREE.Mesh(hallSideGeo, interiorWallMat);
  hallLeft.rotation.y = Math.PI / 2;
  hallLeft.position.set(-hallW / 2, hallH / 2, wallZ - hallD / 2);
  const hallRight = new THREE.Mesh(hallSideGeo, interiorWallMat);
  hallRight.rotation.y = -Math.PI / 2;
  hallRight.position.set(hallW / 2, hallH / 2, wallZ - hallD / 2);
  group.add(hallLeft, hallRight);

  const hallFloorGeo = trackGeo(new THREE.PlaneGeometry(hallW, hallD));
  const hallFloor = new THREE.Mesh(hallFloorGeo, interiorWallMat);
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(0, 0.0, wallZ - hallD / 2);
  const hallCeil = new THREE.Mesh(hallFloorGeo, interiorBackMat);
  hallCeil.rotation.x = Math.PI / 2;
  hallCeil.position.set(0, hallH, wallZ - hallD / 2);
  group.add(hallFloor, hallCeil);

  const interiorLight = new THREE.PointLight(0xffcb82, 0, 5.2);
  interiorLight.position.set(0.25, 1.92, wallZ - 0.52);
  group.add(interiorLight);

  // Right exterior window with teal frame, coral sill & glowing amber drapes
  const winX = 2.02;
  const winY = 1.48;
  const winFrame = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.12, 1.48, 0.08, 2, 0.01)),
    tealTrimMat
  );
  winFrame.position.set(winX, winY, wallZ + 0.03);
  group.add(winFrame);

  const winPane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.92, 1.28)),
    curtainGlassMat
  );
  winPane.position.set(winX, winY, wallZ + 0.075);
  group.add(winPane);

  const winSill = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.22, 0.07, 0.14, 2, 0.01)),
    copperMat
  );
  winSill.position.set(winX, winY - 0.74, wallZ + 0.06);
  group.add(winSill);

  // =========================================================================
  // 6. TURQUOISE CRAFT FRONT DOOR, 6-PANE WINDOW, TRANSOM & HARDWARE
  // =========================================================================
  const doorZ = -0.84;
  const doorW = 1.44;
  const doorH = 2.24;

  // Outer stepped turquoise doorframe jambs & overhead transom architrave
  const frameOuterW = 1.72;
  const frameOuterH = 2.74;

  const leftJamb = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.16, frameOuterH, 0.16, 2, 0.012)),
    tealTrimMat
  );
  leftJamb.position.set(-doorW / 2 - 0.06, frameOuterH / 2, doorZ);
  leftJamb.castShadow = true;
  leftJamb.receiveShadow = true;
  group.add(leftJamb);

  const rightJamb = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.16, frameOuterH, 0.16, 2, 0.012)),
    tealTrimMat
  );
  rightJamb.position.set(doorW / 2 + 0.06, frameOuterH / 2, doorZ);
  rightJamb.castShadow = true;
  rightJamb.receiveShadow = true;
  group.add(rightJamb);

  const topLintel = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(frameOuterW + 0.08, 0.14, 0.18, 2, 0.012)),
    tealTrimMat
  );
  topLintel.position.set(0, frameOuterH - 0.05, doorZ + 0.01);
  topLintel.castShadow = true;
  group.add(topLintel);

  const transomDivider = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(doorW + 0.04, 0.10, 0.14)),
    tealTrimMat
  );
  transomDivider.position.set(0, doorH + 0.04, doorZ);
  group.add(transomDivider);

  // Transom skylight glass above the door
  const transomGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.18, 0.28)),
    curtainGlassMat
  );
  transomGlass.position.set(0, doorH + 0.26, doorZ + 0.02);
  group.add(transomGlass);

  // Left-hinged swinging turquoise door assembly (pivots inward around x = -doorW / 2)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-doorW / 2, 0, doorZ);
  group.add(doorPivot);
  const hingeOffset = doorW / 2;

  const doorSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(doorW, doorH, 0.07)),
    tealDoorMat
  );
  doorSlab.position.set(hingeOffset, doorH / 2, -0.03);
  doorSlab.castShadow = true;
  doorSlab.receiveShadow = true;
  doorPivot.add(doorSlab);

  // Upper 6-pane warm glowing window inset + crisp turquoise grid mullions
  const doorGlassY = 1.48;
  const doorGlassW = 0.72;
  const doorGlassH = 0.88;
  const doorGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(doorGlassW, doorGlassH)),
    curtainGlassMat
  );
  doorGlass.position.set(hingeOffset, doorGlassY, 0.008);
  doorPivot.add(doorGlass);

  // Window outer frame bezel
  const bezelVGeo = trackGeo(new THREE.BoxGeometry(0.05, doorGlassH + 0.08, 0.035));
  [-doorGlassW / 2 - 0.02, doorGlassW / 2 + 0.02].forEach((bx) => {
    const b = new THREE.Mesh(bezelVGeo, tealDoorMat);
    b.position.set(hingeOffset + bx, doorGlassY, 0.015);
    doorPivot.add(b);
  });
  // Center vertical & 2 horizontal mullions (creating 2x3 panes)
  const midMullionV = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.026, doorGlassH, 0.026)),
    tealDoorMat
  );
  midMullionV.position.set(hingeOffset, doorGlassY, 0.015);
  doorPivot.add(midMullionV);

  [-doorGlassH / 6, doorGlassH / 6].forEach((offsetY) => {
    const mullionH = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(doorGlassW, 0.026, 0.026)),
      tealDoorMat
    );
    mullionH.position.set(hingeOffset, doorGlassY + offsetY, 0.015);
    doorPivot.add(mullionH);
  });

  // Lower vertical tongue-and-groove recessed door slats
  const panelFrameY = 0.48;
  const panelW = 0.82;
  const panelH = 0.68;
  const panelRecess = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(panelW, panelH, 0.02)),
    tealTrimMat
  );
  panelRecess.position.set(hingeOffset, panelFrameY, 0.004);
  doorPivot.add(panelRecess);

  const slatGeo = trackGeo(new THREE.BoxGeometry(0.085, panelH - 0.06, 0.024));
  for (let s = -2; s <= 2; s++) {
    const slat = new THREE.Mesh(slatGeo, tealDoorMat);
    slat.position.set(hingeOffset + s * 0.145, panelFrameY, 0.012);
    slat.receiveShadow = true;
    doorPivot.add(slat);
  }

  // Brushed copper horizontal letter slot + right-edge side grip handle (near swinging edge)
  const mailSlot = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.32, 0.065, 0.028, 2, 0.008)),
    copperMat
  );
  mailSlot.position.set(hingeOffset, 0.94, 0.018);
  mailSlot.castShadow = true;
  doorPivot.add(mailSlot);

  const handleGroup = new THREE.Group();
  handleGroup.position.set(doorW - 0.22, 1.02, 0.025);
  const escutcheon = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.075, 0.24, 0.02, 2, 0.008)),
    brassMat
  );
  handleGroup.add(escutcheon);
  const gripBar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.19, 12)),
    brassMat
  );
  gripBar.position.set(0, 0, 0.042);
  handleGroup.add(gripBar);
  handleGroup.castShadow = true;
  doorPivot.add(handleGroup);

  // =========================================================================
  // 7. LEFT WALL MAILBOX & RIGHT HANGING SUNSET PORCH LANTERN
  // =========================================================================
  const mailbox = new THREE.Group();
  mailbox.position.set(-1.14, 1.36, wallZ + 0.09);
  const mbBody = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.28, 0.36, 0.16, 2, 0.015)),
    copperMat
  );
  mbBody.castShadow = true;
  mailbox.add(mbBody);
  const mbRoof = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.31, 0.055, 0.19, 2, 0.012)),
    copperMat
  );
  mbRoof.position.set(0, 0.175, 0.01);
  mbRoof.rotation.x = 0.08;
  mbRoof.castShadow = true;
  mailbox.add(mbRoof);
  const mbCard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.07, 0.012)),
    stepWoodMat
  );
  mbCard.position.set(0, -0.02, 0.082);
  mailbox.add(mbCard);
  group.add(mailbox);

  // Hanging golden-hour lantern on the upper right wall beside the doorframe
  const lanternX = 1.05;
  const lanternY = 2.18;
  const lanternZ = wallZ + 0.28;

  const armBracket = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.05, 0.05, 0.34, 2, 0.01)),
    lanternIronMat
  );
  armBracket.position.set(lanternX, lanternY + 0.28, wallZ + 0.17);
  group.add(armBracket);

  const dropRod = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 8)),
    lanternIronMat
  );
  dropRod.position.set(lanternX, lanternY + 0.16, lanternZ);
  group.add(dropRod);

  const lanternCap = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.14, 0.09, 6)),
    copperMat
  );
  lanternCap.position.set(lanternX, lanternY + 0.05, lanternZ);
  group.add(lanternCap);

  const lanternBulb = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.095, 0.07, 0.18, 6)),
    lanternGlowMat
  );
  lanternBulb.position.set(lanternX, lanternY - 0.06, lanternZ);
  group.add(lanternBulb);

  // =========================================================================
  // 8. PORCH LIGHTING (HANGING LANTERN POINT + RAKING SUNSET DIRECTIONAL)
  // =========================================================================
  const porchLight = new THREE.PointLight(0xffb45c, 2.6, 6.4);
  porchLight.position.set(lanternX, lanternY - 0.15, lanternZ + 0.35);
  group.add(porchLight);

  const sunsetLight = new THREE.DirectionalLight(0xffb27a, 1.85);
  sunsetLight.position.set(3.4, 3.6, 2.8);
  sunsetLight.target.position.set(0, 0.4, -0.5);
  group.add(sunsetLight);
  group.add(sunsetLight.target);

  group.visible = false;

  let lastRevealAlpha = 0;

  const setReveal = (alpha: number) => {
    const a = Math.max(0, Math.min(1, alpha));
    lastRevealAlpha = a;
    revealTracks.forEach((entry) => {
      entry.material.color.copy(darkVoidColor).lerp(entry.targetColor, a);
      if ("emissiveIntensity" in entry.material) {
        entry.material.emissiveIntensity = entry.targetEmissiveIntensity * a;
      }
    });
    wallMat.opacity = a;
    groundShadowMat.opacity = 0.24 * a;
    sunsetLight.intensity = 1.85 * a;
  };

  const setDoorAnimation: DoorstepRig["setDoorAnimation"] = (openAmt) => {
    const clampedOpen = Math.max(0, Math.min(1, openAmt));
    const doorAngle = clampedOpen * 1.04;
    doorPivot.rotation.y = doorAngle;
    interiorLight.intensity = lastRevealAlpha * (0.2 + 0.8 * clampedOpen) * 3.4;
  };

  setReveal(0);
  setDoorAnimation(0);

  return {
    group,
    porchLight,
    sunsetLight,
    groundShadowMat,
    contactShadowMat,
    setReveal,
    setDoorAnimation,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
