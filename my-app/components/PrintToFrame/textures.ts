import * as THREE from "three";

export interface GeneratedTextureSet {
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  goldMap: THREE.CanvasTexture;
  goldBump: THREE.CanvasTexture;
  paperMap: THREE.CanvasTexture;
  paperBump: THREE.CanvasTexture;
  greenMap: THREE.CanvasTexture;
  greenBump: THREE.CanvasTexture;
  bubbleBump: THREE.CanvasTexture;
  kraftMap: THREE.CanvasTexture;
  kraftBump: THREE.CanvasTexture;
  matMap: THREE.CanvasTexture;
  oledMap: THREE.CanvasTexture;
  disposeAll: () => void;
}

/** Deterministic pseudo-random helper so procedural grain stays stable across reloads. */
function hash2d(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

/**
 * Generates seamless procedural textures for natural walnut wood grain,
 * cotton rag archival paper, forest green backing board, and the printer OLED display.
 */
export function createStudioTextures(): GeneratedTextureSet {
  // 1. WALNUT / HARDWOOD GRAIN (color + bump)
  const [woodCanvas, wCtx] = makeCanvas(512, 512);
  const [woodBumpCanvas, wbCtx] = makeCanvas(512, 512);

  wCtx.fillStyle = "#6c4628";
  wCtx.fillRect(0, 0, 512, 512);
  wbCtx.fillStyle = "#808080";
  wbCtx.fillRect(0, 0, 512, 512);

  // Fine longitudinal grain lines & organic warm tone variation
  for (let y = 0; y < 512; y++) {
    const wave = Math.sin(y * 0.045) * 0.5 + Math.sin(y * 0.14) * 0.35 + (hash2d(y, 3) - 0.5) * 0.3;
    const tone = Math.max(0, Math.min(1, 0.5 + wave * 0.35));
    const r = Math.round(78 + tone * 52);
    const g = Math.round(48 + tone * 34);
    const b = Math.round(27 + tone * 21);
    wCtx.fillStyle = `rgb(${r},${g},${b})`;
    wCtx.fillRect(0, y, 512, 1);

    const bVal = Math.round(105 + tone * 50);
    wbCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    wbCtx.fillRect(0, y, 512, 1);
  }

  // Subtle dark wood pores
  for (let i = 0; i < 650; i++) {
    const px = hash2d(i, 11) * 512;
    const py = hash2d(i, 29) * 512;
    const len = 16 + hash2d(i, 47) * 65;
    wCtx.fillStyle = "rgba(38, 22, 11, 0.24)";
    wCtx.fillRect(px, py, len, 1.2);
    wbCtx.fillStyle = "rgba(40, 40, 40, 0.35)";
    wbCtx.fillRect(px, py, len, 1.2);
  }

  const woodMap = new THREE.CanvasTexture(woodCanvas);
  woodMap.wrapS = THREE.RepeatWrapping;
  woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.colorSpace = THREE.SRGBColorSpace;
  woodMap.anisotropy = 8;

  const woodBump = new THREE.CanvasTexture(woodBumpCanvas);
  woodBump.wrapS = THREE.RepeatWrapping;
  woodBump.wrapT = THREE.RepeatWrapping;

  // 2. ARCHIVAL COTTON RAG PAPER
  const [paperCanvas, pCtx] = makeCanvas(256, 256);
  const [paperBumpCanvas, pbCtx] = makeCanvas(256, 256);
  pCtx.fillStyle = "#f4f0e8";
  pCtx.fillRect(0, 0, 256, 256);
  pbCtx.fillStyle = "#888888";
  pbCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3200; i++) {
    const x = hash2d(i, 5) * 256;
    const y = hash2d(i, 19) * 256;
    const warm = hash2d(i, 37) > 0.5;
    pCtx.fillStyle = warm ? "rgba(255,252,245,0.22)" : "rgba(218,210,196,0.2)";
    pCtx.fillRect(x, y, 2, 1.5);
    pbCtx.fillStyle = warm ? "rgba(180,180,180,0.28)" : "rgba(95,95,95,0.28)";
    pbCtx.fillRect(x, y, 2, 2);
  }

  const paperMap = new THREE.CanvasTexture(paperCanvas);
  paperMap.wrapS = THREE.RepeatWrapping;
  paperMap.wrapT = THREE.RepeatWrapping;
  paperMap.repeat.set(3, 3);
  paperMap.colorSpace = THREE.SRGBColorSpace;

  const paperBump = new THREE.CanvasTexture(paperBumpCanvas);
  paperBump.wrapS = THREE.RepeatWrapping;
  paperBump.wrapT = THREE.RepeatWrapping;
  paperBump.repeat.set(4, 4);

  // 3. FOREST GREEN CONSERVATION BACKING PANEL
  const [greenCanvas, gCtx] = makeCanvas(512, 512);
  const [greenBumpCanvas, gbCtx] = makeCanvas(512, 512);

  gCtx.fillStyle = "#1c5838";
  gCtx.fillRect(0, 0, 512, 512);
  gbCtx.fillStyle = "#808080";
  gbCtx.fillRect(0, 0, 512, 512);

  // Acid-free pressed matboard fiber texture
  for (let i = 0; i < 4500; i++) {
    const x = hash2d(i, 7) * 512;
    const y = hash2d(i, 23) * 512;
    const light = hash2d(i, 41) > 0.5;
    gCtx.fillStyle = light ? "rgba(48, 128, 86, 0.18)" : "rgba(14, 48, 29, 0.22)";
    gCtx.fillRect(x, y, 2.5, 1.8);
    gbCtx.fillStyle = light ? "rgba(170,170,170,0.25)" : "rgba(85,85,85,0.25)";
    gbCtx.fillRect(x, y, 2, 2);
  }

  // Subtle archival stamp detail on rear board surface
  gCtx.strokeStyle = "rgba(198, 235, 212, 0.22)";
  gCtx.lineWidth = 2;
  gCtx.strokeRect(110, 185, 292, 142);
  gCtx.fillStyle = "rgba(214, 244, 224, 0.36)";
  gCtx.font = "600 16px monospace";
  gCtx.textAlign = "center";
  gCtx.fillText("ARCHIVAL BACKING BOARD", 256, 238);
  gCtx.font = "400 12px monospace";
  gCtx.fillStyle = "rgba(214, 244, 224, 0.26)";
  gCtx.fillText("ACID-FREE • MOISTURE SEALED • LUCKNOW STUDIO", 256, 266);
  gCtx.fillText("310GSM MUSEUM SPECIFICATION", 256, 290);

  const greenMap = new THREE.CanvasTexture(greenCanvas);
  greenMap.colorSpace = THREE.SRGBColorSpace;
  greenMap.anisotropy = 8;

  const greenBump = new THREE.CanvasTexture(greenBumpCanvas);
  greenBump.wrapS = THREE.RepeatWrapping;
  greenBump.wrapT = THREE.RepeatWrapping;

  // 4. PRINTER OLED DISPLAY
  const [oledCanvas, oCtx] = makeCanvas(512, 256);
  oCtx.fillStyle = "#080b10";
  oCtx.fillRect(0, 0, 512, 256);
  oCtx.strokeStyle = "#1e293b";
  oCtx.lineWidth = 4;
  oCtx.strokeRect(8, 8, 496, 240);

  oCtx.fillStyle = "#ef4444";
  oCtx.fillRect(28, 32, 12, 12);
  oCtx.fillStyle = "#e2e8f0";
  oCtx.font = "bold 24px monospace";
  oCtx.fillText("ATELIER PRO-12 GICLÉE", 52, 46);

  oCtx.fillStyle = "#94a3b8";
  oCtx.font = "18px monospace";
  oCtx.fillText("MEDIA : HAHNEMÜHLE 310GSM", 28, 92);
  oCtx.fillText("PROFILE: MUSEUM COLOR LAB", 28, 122);

  // CMYK pigment level bars
  const inks = [
    { label: "C", color: "#06b6d4" },
    { label: "M", color: "#ec4899" },
    { label: "Y", color: "#eab308" },
    { label: "K", color: "#cbd5e1" },
  ];
  inks.forEach((ink, i) => {
    const x = 28 + i * 116;
    oCtx.fillStyle = "#1e293b";
    oCtx.fillRect(x, 164, 96, 22);
    oCtx.fillStyle = ink.color;
    oCtx.fillRect(x + 2, 166, 86, 18);
    oCtx.fillStyle = "#e2e8f0";
    oCtx.font = "bold 14px monospace";
    oCtx.fillText(ink.label, x, 210);
  });

  const oledMap = new THREE.CanvasTexture(oledCanvas);
  oledMap.colorSpace = THREE.SRGBColorSpace;

  // 5. BRUSHED CHAMPAGNE GOLD LEAF / ANODIZED FILLET TEXTURE
  const [goldCanvas, gdCtx] = makeCanvas(256, 256);
  const [goldBumpCanvas, gdbCtx] = makeCanvas(256, 256);
  gdCtx.fillStyle = "#e7be5b";
  gdCtx.fillRect(0, 0, 256, 256);
  gdbCtx.fillStyle = "#808080";
  gdbCtx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const shimmer = 0.5 + 0.5 * Math.sin(y * 0.22 + hash2d(y, 13) * 1.8);
    const r = Math.round(218 + shimmer * 32);
    const g = Math.round(174 + shimmer * 36);
    const b = Math.round(78 + shimmer * 34);
    gdCtx.fillStyle = `rgb(${r},${g},${b})`;
    gdCtx.fillRect(0, y, 256, 1);

    const bVal = Math.round(108 + shimmer * 55);
    gdbCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    gdbCtx.fillRect(0, y, 256, 1);
  }

  const goldMap = new THREE.CanvasTexture(goldCanvas);
  goldMap.wrapS = THREE.RepeatWrapping;
  goldMap.wrapT = THREE.RepeatWrapping;
  goldMap.colorSpace = THREE.SRGBColorSpace;
  goldMap.anisotropy = 8;

  const goldBump = new THREE.CanvasTexture(goldBumpCanvas);
  goldBump.wrapS = THREE.RepeatWrapping;
  goldBump.wrapT = THREE.RepeatWrapping;

  // 6. HONEYCOMB AIR-POCKET BUBBLE-WRAP BUMP TEXTURE
  const [bubCanvas, bCtx] = makeCanvas(256, 256);
  bCtx.fillStyle = "#525252";
  bCtx.fillRect(0, 0, 256, 256);
  const stepX = 32;
  const stepY = 28;
  for (let row = 0; row < 10; row++) {
    const offsetX = row % 2 === 0 ? 0 : stepX * 0.5;
    for (let col = -1; col < 9; col++) {
      const cx = col * stepX + offsetX;
      const cy = row * stepY;
      const grad = bCtx.createRadialGradient(cx, cy, 1, cx, cy, 13);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.65, "#c4c4c4");
      grad.addColorStop(1, "#525252");
      bCtx.fillStyle = grad;
      bCtx.beginPath();
      bCtx.arc(cx, cy, 13, 0, Math.PI * 2);
      bCtx.fill();
    }
  }
  const bubbleBump = new THREE.CanvasTexture(bubCanvas);
  bubbleBump.wrapS = THREE.RepeatWrapping;
  bubbleBump.wrapT = THREE.RepeatWrapping;
  bubbleBump.repeat.set(4, 6);

  // 7. DOORSTEP COIR WELCOME MAT ("LUCKNOW • ATELIER DELIVERED")
  const [matCanvas, mCtx] = makeCanvas(512, 320);
  mCtx.fillStyle = "#2c241d";
  mCtx.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 6500; i++) {
    const x = hash2d(i, 9) * 512;
    const y = hash2d(i, 31) * 320;
    const bright = hash2d(i, 43) > 0.45;
    mCtx.fillStyle = bright ? "rgba(182, 138, 92, 0.25)" : "rgba(22, 16, 12, 0.32)";
    mCtx.fillRect(x, y, 2.5, 2);
  }
  mCtx.strokeStyle = "#b48a5a";
  mCtx.lineWidth = 8;
  mCtx.strokeRect(20, 20, 472, 280);
  mCtx.strokeStyle = "rgba(239, 68, 68, 0.72)";
  mCtx.lineWidth = 2;
  mCtx.strokeRect(32, 32, 448, 256);

  mCtx.fillStyle = "#e7d4ba";
  mCtx.font = "bold 30px monospace";
  mCtx.textAlign = "center";
  mCtx.fillText("WELCOME", 256, 145);
  mCtx.fillStyle = "#c9a679";
  mCtx.font = "600 15px monospace";
  mCtx.fillText("ATELIER LUCKNOW • DELIVERED", 256, 185);

  const matMap = new THREE.CanvasTexture(matCanvas);
  matMap.colorSpace = THREE.SRGBColorSpace;
  matMap.anisotropy = 8;

  // 8. CORRUGATED KRAFT ART SHIPPING CARDBOARD (color + flute bump + gallery stencil)
  const [kraftCanvas, kCtx] = makeCanvas(512, 512);
  const [kraftBumpCanvas, kbCtx] = makeCanvas(512, 512);
  kCtx.fillStyle = "#c49461";
  kCtx.fillRect(0, 0, 512, 512);
  kbCtx.fillStyle = "#808080";
  kbCtx.fillRect(0, 0, 512, 512);

  // Subtle vertical corrugation ribs & recycled pulp grain
  for (let x = 0; x < 512; x++) {
    const flute = 0.5 + 0.5 * Math.sin(x * 0.24);
    const delta = Math.round((flute - 0.5) * 14);
    kCtx.fillStyle = `rgb(${196 + delta},${148 + delta},${97 + Math.round(delta * 0.7)})`;
    kCtx.fillRect(x, 0, 1, 512);

    const bVal = Math.round(115 + flute * 36);
    kbCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    kbCtx.fillRect(x, 0, 1, 512);
  }
  for (let i = 0; i < 4000; i++) {
    const fx = hash2d(i, 17) * 512;
    const fy = hash2d(i, 41) * 512;
    kCtx.fillStyle = hash2d(i, 53) > 0.5 ? "rgba(128,88,52,0.16)" : "rgba(232,194,148,0.14)";
    kCtx.fillRect(fx, fy, 3, 1.5);
  }

  // Minimalist dark-ink gallery shipping stencil on corrugated cardboard panel
  kCtx.strokeStyle = "rgba(68, 42, 22, 0.45)";
  kCtx.lineWidth = 3;
  kCtx.strokeRect(48, 330, 416, 128);
  kCtx.fillStyle = "rgba(58, 34, 18, 0.72)";
  kCtx.font = "bold 20px monospace";
  kCtx.textAlign = "center";
  kCtx.fillText("ATELIER LUCKNOW • FINE ART", 256, 378);
  kCtx.font = "600 15px monospace";
  kCtx.fillStyle = "rgba(68, 42, 22, 0.62)";
  kCtx.fillText("▲ THIS SIDE UP   •   FRAGILE GLASS ▲", 256, 418);

  const kraftMap = new THREE.CanvasTexture(kraftCanvas);
  kraftMap.colorSpace = THREE.SRGBColorSpace;
  kraftMap.anisotropy = 8;

  const kraftBump = new THREE.CanvasTexture(kraftBumpCanvas);
  kraftBump.wrapS = THREE.RepeatWrapping;
  kraftBump.wrapT = THREE.RepeatWrapping;

  return {
    woodMap,
    woodBump,
    goldMap,
    goldBump,
    paperMap,
    paperBump,
    greenMap,
    greenBump,
    bubbleBump,
    kraftMap,
    kraftBump,
    matMap,
    oledMap,
    disposeAll: () => {
      woodMap.dispose();
      woodBump.dispose();
      goldMap.dispose();
      goldBump.dispose();
      paperMap.dispose();
      paperBump.dispose();
      greenMap.dispose();
      greenBump.dispose();
      bubbleBump.dispose();
      kraftMap.dispose();
      kraftBump.dispose();
      matMap.dispose();
      oledMap.dispose();
    },
  };
}
