import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export interface StudioPrinterRig {
  group: THREE.Group;
  carriage: THREE.Group;
  bayLight: THREE.PointLight;
  /** Z position (local) behind which incoming paper stays concealed */
  feedClipZ: number;
  /** Z position (local) directly beneath the active extruder/printhead nozzle */
  nozzleZ: number;
  /** Local Y surface height where the paper sheet glides across the print bed */
  slotY: number;
  dispose: () => void;
}

/**
 * Builds a realistic multi-part Open-Frame Gantry 3D Studio Printer:
 * matte ceramic-white base chassis, textured PEI print bed on linear Y-rails,
 * twin vertical Z-axis columns & lead-screws, top overhead crossbeam with mounted
 * spool wheel & arched Bowden tube, moving X-bridge printhead carriage,
 * capacitive OLED console, and slim rear cotton-rag feed support.
 */
export function createStudioPrinter(
  oledMap: THREE.Texture,
  paperMap: THREE.Texture
): StudioPrinterRig {
  const group = new THREE.Group();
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

  // Materials matching bright architectural ceramic/aluminum gantry hardware
  const ceramicWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe3e7ef,
      roughness: 0.34,
      metalness: 0.16,
    })
  );
  const brushedSilverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb7bfce,
      roughness: 0.28,
      metalness: 0.68,
    })
  );
  const slateTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e222d,
      roughness: 0.48,
      metalness: 0.3,
    })
  );
  const peiBedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262b38,
      roughness: 0.4,
      metalness: 0.38,
    })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.14,
      metalness: 0.92,
    })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4a448,
      roughness: 0.26,
      metalness: 0.88,
    })
  );
  const bowdenTubeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      roughness: 0.2,
      metalness: 0.05,
      transmission: 0.22,
      clearcoat: 0.6,
    })
  );

  const inkC = trackMat(new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.3 }));
  const inkM = trackMat(new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.3 }));
  const inkY = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.3 }));
  const inkK = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }));

  const oledMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: oledMap,
      emissiveMap: oledMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.1,
    })
  );
  const stackPaperMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: paperMap,
      color: 0xf4f0e8,
      roughness: 0.86,
      metalness: 0.0,
    })
  );

  // 1. Isolation Rubber Feet (resting nicely on studio shadow floor around y = -0.41)
  const footGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.06, 20));
  [
    [-1.02, -0.38, 0.54],
    [1.02, -0.38, 0.54],
    [-1.02, -0.38, -0.54],
    [1.02, -0.38, -0.54],
  ].forEach(([fx, fy, fz]) => {
    const foot = new THREE.Mesh(footGeo, slateTrimMat);
    foot.position.set(fx, fy, fz);
    foot.castShadow = true;
    group.add(foot);
  });

  // 2. Sculpted Ceramic-White Base Plinth & Recessed Y-Axis Rail Bed
  const lowerBase = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(2.38, 0.22, 1.32, 4, 0.042)),
    ceramicWhiteMat
  );
  lowerBase.position.set(0, -0.26, 0);
  lowerBase.castShadow = true;
  lowerBase.receiveShadow = true;
  group.add(lowerBase);

  const deckInlay = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.76, 0.025, 1.16, 2, 0.01)),
    slateTrimMat
  );
  deckInlay.position.set(0, -0.145, 0.02);
  deckInlay.receiveShadow = true;
  group.add(deckInlay);

  // Dual Chrome Y-Axis Guide Shafts visible beneath the build platen
  const yRailGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 1.12, 16));
  yRailGeo.rotateX(Math.PI / 2);
  [-0.54, 0.54].forEach((rx) => {
    const rail = new THREE.Mesh(yRailGeo, chromeMat);
    rail.position.set(rx, -0.125, 0.02);
    group.add(rail);
  });

  // 3. Machined Heated PEI Print Bed / Platen + Front Paper Output Roller
  const bedFrame = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.78, 0.036, 1.12, 2, 0.01)),
    brushedSilverMat
  );
  bedFrame.position.set(0, -0.095, 0.04);
  bedFrame.castShadow = true;
  bedFrame.receiveShadow = true;
  group.add(bedFrame);

  const peiSurface = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.66, 0.014, 1.04)),
    peiBedMat
  );
  peiSurface.position.set(0, -0.072, 0.04);
  peiSurface.receiveShadow = true;
  group.add(peiSurface);

  // Subtle metallic grid accent border along PEI plate
  const bedLip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.68, 0.008, 0.018)),
    brushedSilverMat
  );
  bedLip.position.set(0, -0.068, 0.56);
  group.add(bedLip);

  const rollerGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 1.66, 20));
  rollerGeo.rotateZ(Math.PI / 2);
  const frontGuideRoller = new THREE.Mesh(rollerGeo, chromeMat);
  frontGuideRoller.position.set(0, -0.088, 0.62);
  group.add(frontGuideRoller);

  // 4. Twin Open-Frame Vertical Z-Axis Gantry Towers + Z Lead Screws
  const towerGeo = trackGeo(new RoundedBoxGeometry(0.15, 1.18, 0.18, 3, 0.025));
  const towerInnerGeo = trackGeo(new THREE.BoxGeometry(0.032, 1.08, 0.075));
  const zRodGeo = trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 1.08, 14));

  [-1, 1].forEach((side) => {
    const col = new THREE.Mesh(towerGeo, ceramicWhiteMat);
    col.position.set(side * 1.0, 0.42, -0.02);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);

    const slotChannel = new THREE.Mesh(towerInnerGeo, slateTrimMat);
    slotChannel.position.set(side * 0.935, 0.42, -0.02);
    group.add(slotChannel);

    const zRod = new THREE.Mesh(zRodGeo, chromeMat);
    zRod.position.set(side * 0.905, 0.42, -0.02);
    group.add(zRod);

    // Gusset foot bracket anchoring tower to base plinth
    const bracket = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.18, 0.12, 0.34, 2, 0.015)),
      brushedSilverMat
    );
    bracket.position.set(side * 1.0, -0.1, -0.04);
    bracket.castShadow = true;
    group.add(bracket);
  });

  // 5. Overhead Top Gantry Crossbeam + Filament/Pigment Spool + Arched Bowden Tube
  const topBeam = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(2.18, 0.105, 0.17, 3, 0.024)),
    ceramicWhiteMat
  );
  topBeam.position.set(0, 1.0, -0.02);
  topBeam.castShadow = true;
  topBeam.receiveShadow = true;
  group.add(topBeam);

  const topTrimCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.94, 0.018, 0.09)),
    slateTrimMat
  );
  topTrimCap.position.set(0, 1.055, -0.02);
  group.add(topTrimCap);

  // Top-Mounted Spool Bracket & Brushed Titanium Spool Reel (Signature gantry 3D printer silhouette)
  const spoolArm = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.075, 0.20, 0.09, 2, 0.012)),
    brushedSilverMat
  );
  spoolArm.position.set(-0.56, 1.11, -0.04);
  spoolArm.rotation.z = 0.16;
  spoolArm.castShadow = true;
  group.add(spoolArm);

  const spoolHub = new THREE.Group();
  spoolHub.position.set(-0.58, 1.18, -0.04);
  const flangeGeo = trackGeo(new THREE.CylinderGeometry(0.165, 0.165, 0.014, 32));
  flangeGeo.rotateX(Math.PI / 2);
  [-0.045, 0.045].forEach((fz) => {
    const flange = new THREE.Mesh(flangeGeo, brushedSilverMat);
    flange.position.z = fz;
    flange.castShadow = true;
    spoolHub.add(flange);
  });
  const coilGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.074, 28));
  coilGeo.rotateX(Math.PI / 2);
  const coil = new THREE.Mesh(coilGeo, ceramicWhiteMat);
  spoolHub.add(coil);
  group.add(spoolHub);

  // Graceful Arched Tube curving from top distributor into the X-bridge umbilical manifold
  const tubeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.46, 1.16, 0.02),
    new THREE.Vector3(-0.22, 1.14, 0.14),
    new THREE.Vector3(-0.02, 0.90, 0.14),
    new THREE.Vector3(-0.08, 0.56, 0.11),
    new THREE.Vector3(-0.02, 0.39, 0.06),
  ]);
  const bowdenGeo = trackGeo(new THREE.TubeGeometry(tubeCurve, 32, 0.014, 10, false));
  const bowdenMesh = new THREE.Mesh(bowdenGeo, bowdenTubeMat);
  bowdenMesh.castShadow = true;
  group.add(bowdenMesh);

  // 6. Horizontal X-Axis Gantry Bridge & Detailed Extruder Printhead Carriage
  const xBeam = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.94, 0.085, 0.075, 2, 0.014)),
    brushedSilverMat
  );
  xBeam.position.set(0, 0.34, 0.02);
  xBeam.castShadow = true;
  group.add(xBeam);

  const xRailGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 1.88, 14));
  xRailGeo.rotateZ(Math.PI / 2);
  const xRail = new THREE.Mesh(xRailGeo, chromeMat);
  xRail.position.set(0, 0.34, 0.065);
  group.add(xRail);

  // Moving Extruder Printhead Carriage (`carriage` animated horizontally along X in Scene 2)
  const carriage = new THREE.Group();
  carriage.position.set(0, 0.32, 0.075);

  const shroud = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.24, 0.25, 0.19, 3, 0.032)),
    ceramicWhiteMat
  );
  shroud.castShadow = true;
  carriage.add(shroud);

  // Dark cooling fan intake ring + grille inset
  const fanHousing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.016, 24)),
    slateTrimMat
  );
  fanHousing.rotation.x = Math.PI / 2;
  fanHousing.position.set(0, -0.01, 0.095);
  carriage.add(fanHousing);

  const fanRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.056, 0.008, 10, 24)),
    brushedSilverMat
  );
  fanRing.position.set(0, -0.01, 0.102);
  carriage.add(fanRing);

  // Micro CMYK Pigment Jewels on top bezel of extruder carriage
  [inkC, inkM, inkY, inkK].forEach((mat, i) => {
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.034, 0.018, 0.05)), mat);
    cap.position.set(-0.063 + i * 0.042, 0.13, 0.03);
    carriage.add(cap);
  });

  // Brass Extruder Nozzle Cone underneath the printhead hovering close to bed
  const heatblock = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.05, 0.07)),
    brushedSilverMat
  );
  heatblock.position.set(0, -0.145, -0.01);
  carriage.add(heatblock);

  const nozzle = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.022, 0.055, 16)),
    brassMat
  );
  nozzle.rotation.x = Math.PI;
  nozzle.position.set(0, -0.195, -0.01);
  carriage.add(nozzle);

  // Workzone nozzle illumination strip
  const ledStrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.008, 0.016)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
  );
  ledStrip.position.set(0, -0.125, 0.085);
  carriage.add(ledStrip);

  group.add(carriage);

  // Bay PointLight follows printhead carriage smoothly across the bed during printing
  const bayLight = new THREE.PointLight(0xbae6fd, 0.55, 2.2);
  bayLight.position.set(0, 0.12, 0.16);
  group.add(bayLight);

  // 7. Front-Right Integrated Sloped OLED Console (mounted on base right deck)
  const bezel = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.42, 0.038, 0.23, 2, 0.012)),
    slateTrimMat
  );
  bezel.position.set(0.88, -0.115, 0.52);
  bezel.rotation.x = 0.42;
  bezel.castShadow = true;
  group.add(bezel);

  const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.36, 0.18)), oledMat);
  screen.position.set(0.88, -0.096, 0.528);
  screen.rotation.x = -Math.PI / 2 + 0.42;
  group.add(screen);

  // Subtle green status beacon on lower front bevel
  const accentLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.012, 0.012)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x10b981 }))
  );
  accentLed.position.set(1.06, -0.22, 0.66);
  group.add(accentLed);

  // 8. Low-Profile Rear Archival Cotton Sheet Input Support (sits cleanly behind bed without blocking top text)
  const rearSupport = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.66, 0.28, 0.036, 2, 0.01)),
    slateTrimMat
  );
  rearSupport.position.set(0, 0.06, -0.62);
  rearSupport.rotation.x = -0.56;
  rearSupport.castShadow = true;
  group.add(rearSupport);

  const paperStack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.54, 0.24, 0.028)),
    stackPaperMat
  );
  paperStack.position.set(0, 0.075, -0.585);
  paperStack.rotation.x = -0.56;
  paperStack.castShadow = true;
  paperStack.receiveShadow = true;
  group.add(paperStack);

  return {
    group,
    carriage,
    bayLight,
    feedClipZ: -0.52,
    nozzleZ: 0.06,
    slotY: -0.052,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
