import * as THREE from "three";

export interface GeneratedTextureSet {
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  paperMap: THREE.CanvasTexture;
  paperBump: THREE.CanvasTexture;
  greenMap: THREE.CanvasTexture;
  greenBump: THREE.CanvasTexture;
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

  return {
    woodMap,
    woodBump,
    paperMap,
    paperBump,
    greenMap,
    greenBump,
    oledMap,
    disposeAll: () => {
      woodMap.dispose();
      woodBump.dispose();
      paperMap.dispose();
      paperBump.dispose();
      greenMap.dispose();
      greenBump.dispose();
      oledMap.dispose();
    },
  };
}
