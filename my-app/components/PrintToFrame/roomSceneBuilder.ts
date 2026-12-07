import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export interface RoomRig {
  group: THREE.Group;
  setWallColor: (hex: string) => void;
  setResponsive: (isCompact: boolean) => void;
  setReveal: (alpha: number) => void;
  dispose: () => void;
}

/**
 * Creates the modern 3D Living Room finale matching the blue gallery wall,
 * crisp white baseboard & seamless light floor, woven basket prickly-pear
 * cactus (left), dove-grey 3-seat sofa (center), and oak-rattan credenza with
 * art books & botanical vases (right).
 */
export function createRoomRig(): RoomRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackStdMat = (
    params: THREE.MeshStandardMaterialParameters
  ): THREE.MeshStandardMaterial => {
    const m = new THREE.MeshStandardMaterial(params);
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // =========================================================================
  // 1. PROCEDURAL FURNITURE TEXTURES (SEAGRASS BASKET, RATTAN DOORS, CACTUS)
  // =========================================================================
  const createWeaveTexture = (base: string, lineA: string, lineB: string): THREE.CanvasTexture => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y += 16) {
      g.fillStyle = (y / 16) % 2 === 0 ? lineA : lineB;
      for (let x = 0; x < 256; x += 24) {
        g.fillRect(x + ((y / 16) % 2) * 10, y + 2, 18, 10);
      }
    }
    const tex = trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  };

  const createCactusTextures = (): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d")!;

    const b = document.createElement("canvas");
    b.width = 512;
    b.height = 512;
    const bg = b.getContext("2d")!;

    // Rich natural prickly-pear sage-emerald flesh gradient (darker near lower joint neck)
    const grad = g.createLinearGradient(0, 512, 0, 0);
    grad.addColorStop(0.0, "#3b6127");
    grad.addColorStop(0.18, "#4c7f33");
    grad.addColorStop(0.58, "#6aa848");
    grad.addColorStop(1.0, "#83c45c");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);

    bg.fillStyle = "#808080";
    bg.fillRect(0, 0, 512, 512);

    // Subtle vertical vascular leaf-pad ribs & soft natural chloroplast mottling
    for (let i = 0; i < 18; i++) {
      const rx = 40 + (i / 17) * 432;
      g.strokeStyle = i % 2 === 0 ? "rgba(42, 74, 24, 0.14)" : "rgba(170, 224, 124, 0.12)";
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(256 + (rx - 256) * 0.25, 512);
      g.quadraticCurveTo(rx, 240, 256 + (rx - 256) * 0.65, 20);
      g.stroke();

      bg.strokeStyle = i % 2 === 0 ? "rgba(95,95,95,0.28)" : "rgba(165,165,165,0.24)";
      bg.lineWidth = 8;
      bg.beginPath();
      bg.moveTo(256 + (rx - 256) * 0.25, 512);
      bg.quadraticCurveTo(rx, 240, 256 + (rx - 256) * 0.65, 20);
      bg.stroke();
    }

    // Staggered botanical areole clusters (dark velvety cushions + tiny cream micro-spines)
    for (let row = 0; row < 7; row++) {
      const y = 70 + row * 58;
      const cols = row % 2 === 0 ? 5 : 4;
      for (let col = 0; col < cols; col++) {
        const x = 90 + col * 84 + (row % 2 === 0 ? 0 : 42);
        // Dark green areole dimple
        g.fillStyle = "rgba(38, 66, 22, 0.58)";
        g.beginPath();
        g.arc(x, y, 4.2, 0, Math.PI * 2);
        g.fill();

        bg.fillStyle = "#ffffff";
        bg.beginPath();
        bg.arc(x, y, 5.5, 0, Math.PI * 2);
        bg.fill();

        // Warm tan center wool dot + crisp crossed delicate needles
        g.fillStyle = "#d9cfa0";
        g.beginPath();
        g.arc(x, y, 2.0, 0, Math.PI * 2);
        g.fill();

        g.strokeStyle = "rgba(244, 236, 198, 0.85)";
        g.lineWidth = 1.4;
        [
          [-7, -9],
          [0, -11],
          [7, -8],
        ].forEach(([dx, dy]) => {
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + dx, y + dy);
          g.stroke();
        });
      }
    }

    const map = trackTex(new THREE.CanvasTexture(c));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const bumpMap = trackTex(new THREE.CanvasTexture(b));
    bumpMap.anisotropy = 8;
    return { map, bumpMap };
  };

  const basketTex = createWeaveTexture("#d9be92", "rgba(182,145,92,0.42)", "rgba(245,232,202,0.35)");
  const rattanTex = createWeaveTexture("#ba8c57", "rgba(110,72,32,0.48)", "rgba(218,176,120,0.38)");
  const cactusTextures = createCactusTextures();

  // =========================================================================
  // 2. ARCHITECTURAL WALL, WHITE BASEBOARD & MATTE STUDIO FLOOR (floorY = -1.25)
  // =========================================================================
  const floorY = -1.25;
  const wallZ = -0.46;

  const wallMat = trackStdMat({
    color: 0x548cb3,
    roughness: 0.88,
    metalness: 0.02,
    transparent: true,
    opacity: 1,
  });
  const baseboardMat = trackStdMat({
    color: 0xf7f8fa,
    roughness: 0.55,
    metalness: 0.02,
    transparent: true,
    opacity: 1,
  });
  const floorMat = trackStdMat({
    color: 0xf1f3f5,
    roughness: 0.78,
    metalness: 0.02,
    transparent: true,
    opacity: 1,
  });

  const wallMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(24, 10)), wallMat);
  wallMesh.position.set(0.5, floorY + 5, wallZ);
  wallMesh.receiveShadow = true;
  group.add(wallMesh);

  const baseboardMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(24, 0.14, 0.04)),
    baseboardMat
  );
  baseboardMesh.position.set(0.5, floorY + 0.07, wallZ + 0.015);
  baseboardMesh.receiveShadow = true;
  group.add(baseboardMesh);

  const floorMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(24, 22)), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0.5, floorY, 6.2);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Subtle room key directional light for crisp wall drop-shadow beneath the hung frame
  const roomKeyLight = new THREE.DirectionalLight(0xfffcf6, 1.35);
  roomKeyLight.position.set(-1.6, 3.6, 4.2);
  roomKeyLight.target.position.set(0.5, 0.1, -0.4);
  roomKeyLight.castShadow = true;
  roomKeyLight.shadow.mapSize.width = 2048;
  roomKeyLight.shadow.mapSize.height = 2048;
  roomKeyLight.shadow.camera.left = -3.8;
  roomKeyLight.shadow.camera.right = 3.8;
  roomKeyLight.shadow.camera.top = 3.2;
  roomKeyLight.shadow.camera.bottom = -2.4;
  roomKeyLight.shadow.camera.near = 0.5;
  roomKeyLight.shadow.camera.far = 14;
  roomKeyLight.shadow.bias = -0.0005;
  group.add(roomKeyLight, roomKeyLight.target);

  // =========================================================================
  // 3. LEFT: SEAGRASS BELLY BASKET & ORGANIC BRANCHING PRICKLY-PEAR CACTUS
  // =========================================================================
  const cactusGroup = new THREE.Group();
  const basketMat = trackStdMat({
    map: basketTex,
    color: 0xffffff,
    roughness: 0.86,
    transparent: true,
    opacity: 1,
  });
  const soilMat = trackStdMat({
    color: 0x3b2a1e,
    roughness: 0.96,
    transparent: true,
    opacity: 1,
  });
  const cactusMat = trackStdMat({
    map: cactusTextures.map,
    bumpMap: cactusTextures.bumpMap,
    bumpScale: 0.015,
    color: 0xffffff,
    roughness: 0.64,
    metalness: 0.02,
    transparent: true,
    opacity: 1,
  });
  const cactusNeedleMat = trackStdMat({
    color: 0xf1e8c4,
    roughness: 0.7,
    transparent: true,
    opacity: 1,
  });

  // Smooth continuous lathe-turned woven seagrass belly planter (no sphere overlap seams)
  const basketProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.132, 0.0),
    new THREE.Vector2(0.175, 0.065),
    new THREE.Vector2(0.212, 0.145),
    new THREE.Vector2(0.205, 0.22),
    new THREE.Vector2(0.178, 0.295),
    new THREE.Vector2(0.184, 0.342),
    new THREE.Vector2(0.166, 0.346),
    new THREE.Vector2(0.158, 0.265),
  ];
  const basketMesh = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(basketProfile, 32)),
    basketMat
  );
  basketMesh.position.set(0, floorY, 0);
  basketMesh.castShadow = true;
  basketMesh.receiveShadow = true;
  cactusGroup.add(basketMesh);

  // Two woven seagrass loop side handles
  const basketHandleGeo = trackGeo(new THREE.TorusGeometry(0.044, 0.011, 8, 16, Math.PI));
  [-1, 1].forEach((side) => {
    const hMesh = new THREE.Mesh(basketHandleGeo, basketMat);
    hMesh.position.set(side * 0.176, floorY + 0.335, 0);
    hMesh.rotation.y = Math.PI / 2;
    hMesh.rotation.z = side * -0.22;
    cactusGroup.add(hMesh);
  });

  // Recessed soil disk sitting cleanly below the inner basket collar (zero z-fighting)
  const potSoil = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.156, 0.15, 0.024, 24)),
    soilMat
  );
  potSoil.position.set(0, floorY + 0.275, 0);
  cactusGroup.add(potSoil);

  // Organic beveled obovate teardrop prickly-pear paddle geometry anchored at base neck (0, 0, 0)
  const padShape = new THREE.Shape();
  padShape.moveTo(-0.04, 0.0);
  padShape.bezierCurveTo(-0.078, 0.095, -0.136, 0.19, -0.118, 0.285);
  padShape.bezierCurveTo(-0.098, 0.362, -0.028, 0.388, 0.008, 0.382);
  padShape.bezierCurveTo(0.056, 0.385, 0.116, 0.342, 0.12, 0.26);
  padShape.bezierCurveTo(0.124, 0.165, 0.072, 0.085, 0.04, 0.0);
  padShape.closePath();

  const organicPadGeo = trackGeo(
    new THREE.ExtrudeGeometry(padShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 4,
      curveSegments: 24,
    })
  );
  organicPadGeo.translate(0, 0, -0.013);
  const padPos = organicPadGeo.attributes.position;
  const padUvs = new Float32Array(padPos.count * 2);
  for (let i = 0; i < padPos.count; i++) {
    padUvs[i * 2] = Math.max(0, Math.min(1, (padPos.getX(i) + 0.15) / 0.3));
    padUvs[i * 2 + 1] = Math.max(0, Math.min(1, padPos.getY(i) / 0.4));
  }
  organicPadGeo.setAttribute("uv", new THREE.BufferAttribute(padUvs, 2));
  organicPadGeo.computeVertexNormals();

  // Delicate 3D rim spine needles mounted along outer upper edge of each cactus pad
  const rimNeedleGeo = trackGeo(new THREE.ConeGeometry(0.0042, 0.024, 4));
  const rimSpineSpecs: Array<[number, number, number]> = [
    [-0.122, 0.22, 1.32],
    [-0.108, 0.30, 0.92],
    [-0.046, 0.38, 0.24],
    [0.038, 0.382, -0.22],
    [0.108, 0.31, -0.88],
    [0.122, 0.22, -1.32],
  ];

  const createPaddle = (scaleX: number, scaleY: number, scaleZ = 1.0): THREE.Group => {
    const padGroup = new THREE.Group();
    const padMesh = new THREE.Mesh(organicPadGeo, cactusMat);
    padMesh.scale.set(scaleX, scaleY, scaleZ);
    padMesh.castShadow = true;
    padMesh.receiveShadow = true;
    padGroup.add(padMesh);

    rimSpineSpecs.forEach(([sx, sy, srz]) => {
      const sp = new THREE.Mesh(rimNeedleGeo, cactusNeedleMat);
      sp.position.set(sx * scaleX, sy * scaleY, 0);
      sp.rotation.z = srz;
      padGroup.add(sp);
    });
    return padGroup;
  };

  // Connected botanical hierarchy — each child pad anchors deep inside its parent shoulder (zero floating gaps)
  const trunkPad = createPaddle(1.12, 1.12, 1.08);
  trunkPad.position.set(0, floorY + 0.24, 0);
  trunkPad.rotation.set(0.02, 0.08, 0.03);
  cactusGroup.add(trunkPad);

  const leftArmLow = createPaddle(0.95, 0.98, 1.0);
  leftArmLow.position.set(-0.068, 0.30, 0.008);
  leftArmLow.rotation.set(0.03, 0.24, 0.44);
  trunkPad.add(leftArmLow);

  const leftArmOuter = createPaddle(0.84, 0.88, 0.94);
  leftArmOuter.position.set(-0.038, 0.295, 0.008);
  leftArmOuter.rotation.set(0.02, 0.16, 0.26);
  leftArmLow.add(leftArmOuter);

  const leftCrownBud = createPaddle(0.62, 0.66, 0.88);
  leftCrownBud.position.set(0.03, 0.285, -0.005);
  leftCrownBud.rotation.set(-0.02, -0.14, -0.18);
  leftArmOuter.add(leftCrownBud);

  const leftInnerEar = createPaddle(0.7, 0.74, 0.9);
  leftInnerEar.position.set(0.052, 0.305, -0.01);
  leftInnerEar.rotation.set(-0.02, -0.22, -0.34);
  leftArmLow.add(leftInnerEar);

  const centerMid = createPaddle(0.96, 1.02, 1.0);
  centerMid.position.set(0.018, 0.33, -0.006);
  centerMid.rotation.set(-0.02, -0.16, -0.08);
  trunkPad.add(centerMid);

  const centerCrown = createPaddle(0.78, 0.82, 0.92);
  centerCrown.position.set(-0.012, 0.315, 0.006);
  centerCrown.rotation.set(0.02, 0.18, 0.14);
  centerMid.add(centerCrown);

  const rightArmLow = createPaddle(0.88, 0.92, 0.96);
  rightArmLow.position.set(0.072, 0.275, 0.008);
  rightArmLow.rotation.set(0.02, -0.26, -0.46);
  trunkPad.add(rightArmLow);

  const rightArmTop = createPaddle(0.72, 0.76, 0.9);
  rightArmTop.position.set(-0.022, 0.295, 0.004);
  rightArmTop.rotation.set(-0.02, 0.2, 0.26);
  rightArmLow.add(rightArmTop);

  group.add(cactusGroup);

  // =========================================================================
  // 4. CENTER: MODERN DOVE-GREY 3-SEATER SOFA ON OAK LEGS
  // =========================================================================
  const sofaGroup = new THREE.Group();
  const sofaFabricMat = trackStdMat({
    color: 0xb6bdc4,
    roughness: 0.86,
    metalness: 0.02,
    transparent: true,
    opacity: 1,
  });
  const sofaShadeMat = trackStdMat({
    color: 0x9ea6ae,
    roughness: 0.9,
    transparent: true,
    opacity: 1,
  });
  const woodLegMat = trackStdMat({
    color: 0xdcc4a2,
    roughness: 0.58,
    transparent: true,
    opacity: 1,
  });

  // 4 tapered birch wood legs
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.016, 0.18, 10));
  [
    [-0.88, 0.28],
    [0.88, 0.28],
    [-0.88, -0.24],
    [0.88, -0.24],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, woodLegMat);
    leg.position.set(lx, floorY + 0.09, lz);
    leg.rotation.z = lx < 0 ? -0.1 : 0.1;
    leg.castShadow = true;
    sofaGroup.add(leg);
  });

  // Main sofa deck & slim track arms
  const deck = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.94, 0.16, 0.72, 3, 0.03)),
    sofaShadeMat
  );
  deck.position.set(0, floorY + 0.25, 0.02);
  deck.castShadow = true;
  deck.receiveShadow = true;
  sofaGroup.add(deck);

  const armGeo = trackGeo(new RoundedBoxGeometry(0.14, 0.54, 0.74, 3, 0.035));
  [-0.92, 0.92].forEach((ax) => {
    const arm = new THREE.Mesh(armGeo, sofaFabricMat);
    arm.position.set(ax, floorY + 0.45, 0.02);
    arm.castShadow = true;
    arm.receiveShadow = true;
    sofaGroup.add(arm);
  });

  // 3 seat cushions & 3 angled back cushions
  const seatCushionGeo = trackGeo(new RoundedBoxGeometry(0.55, 0.16, 0.64, 3, 0.04));
  const backCushionGeo = trackGeo(new RoundedBoxGeometry(0.54, 0.42, 0.16, 3, 0.045));
  [-0.56, 0, 0.56].forEach((cx) => {
    const seat = new THREE.Mesh(seatCushionGeo, sofaFabricMat);
    seat.position.set(cx, floorY + 0.4, 0.06);
    seat.castShadow = true;
    seat.receiveShadow = true;
    sofaGroup.add(seat);

    const back = new THREE.Mesh(backCushionGeo, sofaFabricMat);
    back.position.set(cx, floorY + 0.66, -0.22);
    back.rotation.x = -0.14;
    back.castShadow = true;
    back.receiveShadow = true;
    sofaGroup.add(back);
  });

  const rearBackPanel = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(1.76, 0.58, 0.09, 2, 0.02)),
    sofaShadeMat
  );
  rearBackPanel.position.set(0, floorY + 0.58, -0.32);
  rearBackPanel.castShadow = true;
  sofaGroup.add(rearBackPanel);
  group.add(sofaGroup);

  // =========================================================================
  // 5. RIGHT: OAK RATTAN-DOOR CREDENZA, MAGAZINES STACK & VASE PLANTS
  // =========================================================================
  const credenzaGroup = new THREE.Group();
  const oakMat = trackStdMat({
    color: 0xcfa16e,
    roughness: 0.62,
    metalness: 0.04,
    transparent: true,
    opacity: 1,
  });
  const rattanMat = trackStdMat({
    map: rattanTex,
    color: 0xffffff,
    roughness: 0.82,
    transparent: true,
    opacity: 1,
  });
  const ceramicWhiteMat = trackStdMat({
    color: 0xf7f8fa,
    roughness: 0.45,
    metalness: 0.04,
    transparent: true,
    opacity: 1,
  });
  const leafGreenMat = trackStdMat({
    color: 0x5d943c,
    roughness: 0.55,
    transparent: true,
    opacity: 1,
  });

  // Credenza tapered oak stand
  const standBase = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.92, 0.04, 0.4, 2, 0.01)),
    oakMat
  );
  standBase.position.set(0, floorY + 0.14, 0);
  credenzaGroup.add(standBase);

  [-0.4, 0.4].forEach((lx) => {
    [-0.14, 0.14].forEach((lz) => {
      const cLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.14, 0.035)), oakMat);
      cLeg.position.set(lx, floorY + 0.07, lz);
      credenzaGroup.add(cLeg);
    });
  });

  const cabinetBox = new THREE.Mesh(
    trackGeo(new RoundedBoxGeometry(0.96, 0.44, 0.42, 2, 0.015)),
    oakMat
  );
  cabinetBox.position.set(0, floorY + 0.38, 0);
  cabinetBox.castShadow = true;
  cabinetBox.receiveShadow = true;
  credenzaGroup.add(cabinetBox);

  const doorPaneGeo = trackGeo(new THREE.BoxGeometry(0.41, 0.36, 0.02));
  [-0.225, 0.225].forEach((dx) => {
    const caneDoor = new THREE.Mesh(doorPaneGeo, rattanMat);
    caneDoor.position.set(dx, floorY + 0.38, 0.21);
    credenzaGroup.add(caneDoor);
  });

  // Stack of magazines on left side of credenza top
  const cabTopY = floorY + 0.6;
  const bookMat = trackStdMat({ color: 0xe6e8eb, roughness: 0.72, transparent: true, opacity: 1 });
  const spineMat = trackStdMat({ color: 0x9aa3ad, roughness: 0.7, transparent: true, opacity: 1 });
  for (let b = 0; b < 8; b++) {
    const mag = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22 - (b % 3) * 0.01, 0.024, 0.17)),
      b % 2 === 0 ? bookMat : spineMat
    );
    mag.position.set(-0.24 + ((b % 3) - 1) * 0.008, cabTopY + 0.012 + b * 0.024, 0.02);
    mag.rotation.y = ((b % 4) - 1.5) * 0.05;
    mag.castShadow = true;
    credenzaGroup.add(mag);
  }

  // Small ceramic bowl succulent
  const smallPot = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.068, 16, 12)),
    ceramicWhiteMat
  );
  smallPot.scale.set(1, 0.68, 1);
  smallPot.position.set(0.08, cabTopY + 0.04, 0.05);
  credenzaGroup.add(smallPot);

  for (let l = 0; l < 5; l++) {
    const ang = (l / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.032, 10, 8)),
      leafGreenMat
    );
    leaf.scale.set(0.65, 1.3, 0.35);
    leaf.position.set(0.08 + Math.cos(ang) * 0.028, cabTopY + 0.1, 0.05 + Math.sin(ang) * 0.028);
    leaf.rotation.set(Math.sin(ang) * 0.4, 0, -Math.cos(ang) * 0.4);
    credenzaGroup.add(leaf);
  }

  // Tall fluted white vase + green snake-plant swords
  const tallVase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.072, 0.052, 0.16, 16)),
    ceramicWhiteMat
  );
  tallVase.position.set(0.27, cabTopY + 0.08, 0.0);
  tallVase.castShadow = true;
  credenzaGroup.add(tallVase);

  const bladeGeo = trackGeo(new THREE.ConeGeometry(0.026, 0.28, 6));
  [
    [-0.03, 0.22, 0.25],
    [0.0, 0.25, -0.05],
    [0.03, 0.21, -0.28],
    [-0.01, 0.19, 0.12],
    [0.02, 0.23, -0.15],
  ].forEach(([bx, by, rz], idx) => {
    const blade = new THREE.Mesh(bladeGeo, leafGreenMat);
    blade.position.set(0.27 + bx, cabTopY + by, (idx - 2) * 0.012);
    blade.rotation.z = rz;
    blade.castShadow = true;
    credenzaGroup.add(blade);
  });

  group.add(credenzaGroup);

  const setWallColor = (hex: string) => {
    wallMat.color.set(hex);
  };

  const setResponsive = (isCompact: boolean) => {
    if (isCompact) {
      cactusGroup.position.set(-1.02, floorY * (1 - 0.68), -0.08);
      cactusGroup.scale.setScalar(0.68);
      sofaGroup.position.set(0.0, floorY * (1 - 0.62), 0.02);
      sofaGroup.scale.setScalar(0.62);
      credenzaGroup.position.set(1.02, floorY * (1 - 0.62), -0.06);
      credenzaGroup.scale.setScalar(0.62);
    } else {
      cactusGroup.position.set(-0.74, 0, -0.08);
      cactusGroup.scale.setScalar(1.0);
      sofaGroup.position.set(0.68, 0, 0.02);
      sofaGroup.scale.setScalar(1.0);
      credenzaGroup.position.set(2.38, 0, -0.06);
      credenzaGroup.scale.setScalar(1.0);
    }
  };

  const setReveal = (alpha: number) => {
    const a = Math.max(0, Math.min(1, alpha));
    group.visible = a > 0.005;
    materials.forEach((m) => {
      if ("opacity" in m) {
        (m as THREE.MeshStandardMaterial).opacity = a;
      }
    });
    roomKeyLight.intensity = 1.25 * a;
  };

  setResponsive(false);
  setReveal(0);

  return {
    group,
    setWallColor,
    setResponsive,
    setReveal,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
