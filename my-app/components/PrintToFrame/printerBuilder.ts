import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export interface StudioPrinterRig {
  group: THREE.Group;
  carriage: THREE.Group;
  bayLight: THREE.PointLight;
  /** Local Z behind which incoming paper stays concealed */
  feedClipZ: number;
  /** Local Z directly beneath the active printhead nozzle line */
  nozzleZ: number;
  /** Local Y surface height where the paper sheet feeds out the front output lip */
  slotY: number;
  dispose: () => void;
}

/**
 * Builds a multi-part floor-standing Canon imagePROGRAF PRO-series large-format
 * studio printer: matte charcoal cabinet with twin top ink-tank pods, signature
 * crimson front accent stripe, 3-bay smoked translucent print-head window with
 * moving carriage, star-wheel exit spurs, chrome release latch, top-right OLED
 * console, twin floor stand legs with angled chrome struts, caster wheels, and
 * curved canvas catch basket.
 */
export function createStudioPrinter(
  oledMap: THREE.Texture,
  paperMap: THREE.Texture
): StudioPrinterRig {
  const group = new THREE.Group();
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
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    extraTextures.push(t);
    return t;
  };

  // Procedural vertical fluted rib bump map for the 3 smoked output cover flaps
  const ribCanvas = document.createElement("canvas");
  ribCanvas.width = 256;
  ribCanvas.height = 64;
  const rCtx = ribCanvas.getContext("2d")!;
  rCtx.fillStyle = "#808080";
  rCtx.fillRect(0, 0, 256, 64);
  for (let x = 0; x < 256; x += 6) {
    rCtx.fillStyle = x % 12 === 0 ? "#b8b8b8" : "#5a5a5a";
    rCtx.fillRect(x, 0, 3, 64);
  }
  const ribBumpTex = trackTex(new THREE.CanvasTexture(ribCanvas));
  ribBumpTex.wrapS = THREE.RepeatWrapping;
  ribBumpTex.wrapT = THREE.RepeatWrapping;
  ribBumpTex.repeat.set(3, 1);

  // Crisp metallic badge texture ("Canon" emblem cleanly framed for front visor)
  const logoCanvas = document.createElement("canvas");
  logoCanvas.width = 512;
  logoCanvas.height = 128;
  const lCtx = logoCanvas.getContext("2d")!;
  lCtx.clearRect(0, 0, 512, 128);
  lCtx.fillStyle = "#f1f5f9";
  lCtx.font = "900 62px Georgia, serif";
  lCtx.textAlign = "center";
  lCtx.textBaseline = "middle";
  lCtx.fillText("Canon", 256, 66);
  const logoTex = trackTex(new THREE.CanvasTexture(logoCanvas));
  logoTex.colorSpace = THREE.SRGBColorSpace;
  logoTex.anisotropy = 4;

  // Materials calibrated for dark obsidian backdrop readability
  const chassisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2c303a,
      roughness: 0.42,
      metalness: 0.34,
    })
  );
  const visorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x353a46,
      roughness: 0.36,
      metalness: 0.38,
    })
  );
  const deepSlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x181b22,
      roughness: 0.56,
      metalness: 0.22,
    })
  );
  const crimsonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x450a0a,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.45,
    })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbe2ee,
      roughness: 0.16,
      metalness: 0.9,
    })
  );
  const brushedSilverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9aa3b2,
      roughness: 0.28,
      metalness: 0.78,
    })
  );
  const smokedBayMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x4b5263,
      bumpMap: ribBumpTex,
      bumpScale: 0.012,
      roughness: 0.26,
      metalness: 0.12,
      transparent: true,
      opacity: 0.62,
      clearcoat: 0.75,
    })
  );
  const basketClothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2128,
      map: paperMap,
      roughness: 0.92,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const spurWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.38,
      metalness: 0.22,
    })
  );
  const oledMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: oledMap,
      emissiveMap: oledMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.88,
      roughness: 0.18,
      metalness: 0.1,
    })
  );

  const inkC = trackMat(new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.3 }));
  const inkM = trackMat(new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.3 }));
  const inkY = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.3 }));
  const inkK = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }));

  // =========================================================================
  // 1. UPPER PLOTTER ENGINE CABINET & TWIN TOP INK PODS
  // =========================================================================
  // Rear engine block
  const mainSpine = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(2.68, 0.66, 0.70, 4, 0.036)),
    chassisMat
  );
  mainSpine.position.set(0, 0.36, -0.08);
  mainSpine.castShadow = true;
  mainSpine.receiveShadow = true;
  group.add(mainSpine);

  // Upper roll-media spine hump between ink pods
  const rearDeck = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(2.44, 0.12, 0.42, 3, 0.024)),
    deepSlateMat
  );
  rearDeck.position.set(0, 0.70, -0.14);
  rearDeck.castShadow = true;
  group.add(rearDeck);

  // Iconic Left & Right Raised Ink-Tank Pods
  const leftPod = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.62, 0.17, 0.56, 4, 0.03)),
    visorMat
  );
  leftPod.position.set(-1.01, 0.76, -0.04);
  leftPod.castShadow = true;
  leftPod.receiveShadow = true;
  group.add(leftPod);

  const rightPod = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.66, 0.17, 0.56, 4, 0.03)),
    visorMat
  );
  rightPod.position.set(0.99, 0.76, -0.04);
  rightPod.castShadow = true;
  rightPod.receiveShadow = true;
  group.add(rightPod);

  // Left & Right Wrap-Around Front Cheek Modules
  const leftCheek = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.28, 0.60, 0.80, 4, 0.032)),
    chassisMat
  );
  leftCheek.position.set(-1.24, 0.34, 0.04);
  leftCheek.castShadow = true;
  leftCheek.receiveShadow = true;
  group.add(leftCheek);

  const rightCheek = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.42, 0.60, 0.80, 4, 0.032)),
    chassisMat
  );
  rightCheek.position.set(1.17, 0.34, 0.04);
  rightCheek.castShadow = true;
  rightCheek.receiveShadow = true;
  group.add(rightCheek);

  // Center Curved Upper Front Cover Visor + Canon Crimson Accent Stripe
  const frontVisor = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(2.08, 0.25, 0.48, 4, 0.038)),
    visorMat
  );
  frontVisor.position.set(-0.07, 0.53, 0.19);
  frontVisor.rotation.x = 0.08;
  frontVisor.castShadow = true;
  frontVisor.receiveShadow = true;
  group.add(frontVisor);

  // Signature horizontal Canon red line along visor lower edge
  const redStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.04, 0.015, 0.018)),
    crimsonMat
  );
  redStripe.position.set(-0.07, 0.42, 0.435);
  group.add(redStripe);

  // Vertical cover seam ticks matching visor panel breaks
  [-0.58, 0.44].forEach((sx) => {
    const seam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.01, 0.08, 0.02)),
      deepSlateMat
    );
    seam.position.set(sx, 0.38, 0.432);
    group.add(seam);
  });

  // Front Badge Emblem ("Canon")
  const logoBadge = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.28, 0.07)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: logoTex,
        transparent: true,
      })
    )
  );
  logoBadge.position.set(-0.07, 0.54, 0.438);
  group.add(logoBadge);

  // =========================================================================
  // 2. OPEN ILLUMINATED PRINT BAY, MOVING CARRIAGE & 3-PANEL SMOKED WINDOWS
  // =========================================================================
  // Deep bay backdrop + internal dark platen bed at y = 0.125
  const platenDeck = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(2.06, 0.04, 0.56, 2, 0.008)),
    deepSlateMat
  );
  platenDeck.position.set(-0.07, 0.125, 0.18);
  platenDeck.receiveShadow = true;
  group.add(platenDeck);

  // Internal brushed steel linear carriage rail
  const linearRailGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 1.96, 16));
  linearRailGeo.rotateZ(Math.PI / 2);
  const linearRail = new THREE.Mesh(linearRailGeo, chromeMat);
  linearRail.position.set(-0.07, 0.30, 0.16);
  group.add(linearRail);

  // Output front chrome pinch roller shaft (spans bay throat)
  const outputRollerGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 1.96, 16));
  outputRollerGeo.rotateZ(Math.PI / 2);
  const outputRoller = new THREE.Mesh(outputRollerGeo, chromeMat);
  outputRoller.position.set(-0.07, 0.15, 0.39);
  group.add(outputRoller);

  // Printhead Carriage (glides across X in Scene 2 behind the 3 translucent doors)
  const carriage = new THREE.Group();
  carriage.position.set(0, 0.28, 0.16);

  const carriageBody = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.26, 0.15, 0.16, 3, 0.02)),
    deepSlateMat
  );
  carriageBody.castShadow = true;
  carriage.add(carriageBody);

  const carriagePlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.04, 0.015)),
    brushedSilverMat
  );
  carriagePlate.position.set(0, 0.01, 0.082);
  carriage.add(carriagePlate);

  [inkC, inkM, inkY, inkK].forEach((mat, i) => {
    const jewel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.02, 0.03)), mat);
    jewel.position.set(-0.066 + i * 0.044, 0.08, 0.02);
    carriage.add(jewel);
  });

  const headLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.01, 0.02)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
  );
  headLed.position.set(0, -0.072, 0.05);
  carriage.add(headLed);
  group.add(carriage);

  const bayLight = new THREE.PointLight(0xbae6fd, 0.75, 2.2);
  bayLight.position.set(0, 0.25, 0.28);
  group.add(bayLight);

  // 3-Panel Smoked Ribbed Translucent Viewing Windows + Structural Dividers
  const panelCenters = [-0.74, -0.07, 0.60];
  panelCenters.forEach((px, i) => {
    const glassFlap = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.65, 0.18, 0.018, 2, 0.006)),
      smokedBayMat
    );
    glassFlap.position.set(px, 0.28, 0.415);
    glassFlap.rotation.x = -0.34;
    group.add(glassFlap);

    const upperSlat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.65, 0.035, 0.022)),
      deepSlateMat
    );
    upperSlat.position.set(px, 0.365, 0.40);
    upperSlat.rotation.x = -0.22;
    group.add(upperSlat);

    if (i < 2) {
      const divider = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.022, 0.175, 0.045)),
        deepSlateMat
      );
      divider.position.set(px + 0.335, 0.295, 0.415);
      divider.rotation.x = -0.34;
      group.add(divider);
    }
  });

  // Lower sloped dark guide apron + row of 8 white/silver exit spur-wheel rollers
  const outputApron = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(2.04, 0.06, 0.14, 2, 0.01)),
    chassisMat
  );
  outputApron.position.set(-0.07, 0.095, 0.415);
  outputApron.rotation.x = 0.25;
  group.add(outputApron);

  for (let i = 0; i < 8; i++) {
    const spurX = -0.89 + i * 0.235;
    const bracket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.038, 0.042, 0.055)),
      deepSlateMat
    );
    bracket.position.set(spurX, 0.052, 0.455);
    group.add(bracket);

    const tooth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.022, 10)),
      spurWhiteMat
    );
    tooth.rotation.z = Math.PI / 2;
    tooth.position.set(spurX, 0.042, 0.478);
    group.add(tooth);
  }

  // Right Bay Controls: Top-Right Sloped OLED Console & Vertical Silver Latch Handle
  const bezel = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.32, 0.036, 0.18, 2, 0.01)),
    deepSlateMat
  );
  bezel.position.set(1.19, 0.645, 0.25);
  bezel.rotation.x = 0.42;
  bezel.castShadow = true;
  group.add(bezel);

  const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.28, 0.14)), oledMat);
  screen.position.set(1.19, 0.662, 0.256);
  screen.rotation.x = -Math.PI / 2 + 0.42;
  group.add(screen);

  // Vertical Brushed-Silver Latch Handle on lower right front panel
  const silverLatch = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.055, 0.19, 0.045, 2, 0.012)),
    chromeMat
  );
  silverLatch.position.set(1.04, 0.125, 0.44);
  silverLatch.castShadow = true;
  group.add(silverLatch);

  // Subtle status LED under right bay
  const readyLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.045, 0.01, 0.012)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x10b981 }))
  );
  readyLed.position.set(1.24, 0.24, 0.445);
  group.add(readyLed);

  // =========================================================================
  // 3. TWIN STUDIO STAND LEGS, CHROME STRUTS, CASTERS & CANVAS CATCH BASKET
  // =========================================================================
  const legPostGeo = trackGeo(new RoundedBoxGeometry(0.11, 0.88, 0.14, 2, 0.018));
  const footShoeGeo = trackGeo(new RoundedBoxGeometry(0.14, 0.11, 0.70, 3, 0.02));
  const braceGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.56, 16));
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.036, 18));
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelForkGeo = trackGeo(new THREE.BoxGeometry(0.054, 0.06, 0.05));

  [-1, 1].forEach((side) => {
    const legX = side * 1.07;

    // Upright stand column
    const post = new THREE.Mesh(legPostGeo, deepSlateMat);
    post.position.set(legX, -0.42, -0.06);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);

    // Lower cast foot frame
    const shoe = new THREE.Mesh(footShoeGeo, chassisMat);
    shoe.position.set(legX, -0.89, 0.04);
    shoe.castShadow = true;
    shoe.receiveShadow = true;
    group.add(shoe);

    // Angled front chrome support arm for catch basket
    const chromeStrut = new THREE.Mesh(braceGeo, chromeMat);
    chromeStrut.position.set(side * 1.01, -0.58, 0.22);
    chromeStrut.rotation.x = 0.46;
    chromeStrut.castShadow = true;
    group.add(chromeStrut);

    // Outer chrome collar clamp on basket rail
    const collar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.065, 16)),
      deepSlateMat
    );
    collar.position.set(side * 1.01, -0.34, 0.35);
    group.add(collar);

    // Front & Rear dual swivel caster wheels touching floor at y = -1.03
    [0.31, -0.25].forEach((wz) => {
      const fork = new THREE.Mesh(wheelForkGeo, brushedSilverMat);
      fork.position.set(legX, -0.955, wz);
      group.add(fork);

      const wheel = new THREE.Mesh(wheelGeo, deepSlateMat);
      wheel.position.set(legX, -0.985, wz);
      wheel.castShadow = true;
      group.add(wheel);
    });
  });

  // Lower-right maintenance ink tank cartridge box
  const wasteTank = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.18, 0.16, 0.20, 3, 0.02)),
    deepSlateMat
  );
  wasteTank.position.set(1.20, -0.83, 0.06);
  wasteTank.castShadow = true;
  group.add(wasteTank);

  // Horizontal steel crossbars (upper rear spine + front chrome basket bar)
  const crossRearGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 2.08, 16));
  crossRearGeo.rotateZ(Math.PI / 2);
  const crossRear = new THREE.Mesh(crossRearGeo, deepSlateMat);
  crossRear.position.set(0, -0.34, -0.06);
  group.add(crossRear);

  const basketFrontBarGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 2.04, 16));
  basketFrontBarGeo.rotateZ(Math.PI / 2);
  const basketFrontBar = new THREE.Mesh(basketFrontBarGeo, chromeMat);
  basketFrontBar.position.set(0, -0.34, 0.35);
  group.add(basketFrontBar);

  // Curved Black Canvas Catch-Basket Sling (suspended between front bar & rear bar)
  const basketWidth = 1.92;
  const basketPts = [
    new THREE.Vector3(0, -0.345, -0.06),
    new THREE.Vector3(0, -0.68, -0.02),
    new THREE.Vector3(0, -0.82, 0.14),
    new THREE.Vector3(0, -0.68, 0.31),
    new THREE.Vector3(0, -0.345, 0.35),
  ];
  const basketCurve = new THREE.CatmullRomCurve3(basketPts);
  const sampleCount = 24;
  const sampled = basketCurve.getPoints(sampleCount);

  const bPositions: number[] = [];
  const bUvs: number[] = [];
  const bIndices: number[] = [];

  for (let i = 0; i <= sampleCount; i++) {
    const pt = sampled[i];
    const v = i / sampleCount;
    bPositions.push(-basketWidth / 2, pt.y, pt.z);
    bPositions.push(basketWidth / 2, pt.y, pt.z);
    bUvs.push(0, v, 1, v);
    if (i < sampleCount) {
      const base = i * 2;
      bIndices.push(base, base + 1, base + 2);
      bIndices.push(base + 1, base + 3, base + 2);
    }
  }
  const basketGeo = trackGeo(new THREE.BufferGeometry());
  basketGeo.setAttribute("position", new THREE.Float32BufferAttribute(bPositions, 3));
  basketGeo.setAttribute("uv", new THREE.Float32BufferAttribute(bUvs, 2));
  basketGeo.setIndex(bIndices);
  basketGeo.computeVertexNormals();

  const basketMesh = new THREE.Mesh(basketGeo, basketClothMat);
  basketMesh.castShadow = true;
  basketMesh.receiveShadow = true;
  group.add(basketMesh);

  return {
    group,
    carriage,
    bayLight,
    feedClipZ: -0.32,
    nozzleZ: 0.16,
    slotY: 0.148,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      extraTextures.forEach((t) => t.dispose());
    },
  };
}
