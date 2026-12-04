export interface ArtworkSpec {
  title: string;
  artistNote: string;
  medium: string;
  dimensions: string;
  frameFinish: string;
  backingSpec: string;
  textureSrc: string;
  /** Physical proportions inside the 3D scene (meters-like studio units) */
  paperWidth: number;
  paperHeight: number;
  artWidth: number;
  artHeight: number;
  frameWidth: number;
  frameDepth: number;
}

/**
 * Easy-to-swap artwork configuration.
 * Change `textureSrc` to any artwork in `/public/artworks/` or a custom URL.
 */
export const FEATURED_ARTWORK: ArtworkSpec = {
  title: "Flora Study No. 05",
  artistNote: "Studio Archival Edition",
  medium: "12-Color Pigment Ink on 310gsm Hahnemühle Cotton Rag",
  dimensions: "24 × 36 in • Museum Matted",
  frameFinish: "Hand-Finished Natural Walnut Hardwood",
  backingSpec: "Acid-Free Forest Green Conservation Board",
  textureSrc: "/artworks/artwork-5.jpg",
  paperWidth: 1.56,
  paperHeight: 2.22,
  artWidth: 1.38,
  artHeight: 2.02,
  frameWidth: 0.115,
  frameDepth: 0.14,
};

export interface SceneCopyItem {
  id: number;
  eyebrow: string;
  shortLabel: string;
  dockLabel: string;
  title: string;
  description: string;
  align: "center" | "left";
  start: number;
  end: number;
  /** Target scroll progress [0..1] when the user clicks this stage in the UI */
  focusProgress: number;
}

export type FrameStyleId =
  | "walnut"
  | "gold"
  | "black-floater"
  | "crimson-teak"
  | "ivory-oak"
  | "silver-fluted";

export interface FrameCatalogItem {
  id: FrameStyleId;
  name: string;
  patternLabel: string;
  swatchHex: string;
  accentHex?: string;
}

export const DEFAULT_FRAME_STYLE_ID: FrameStyleId = "walnut";

export const FRAME_CATALOG: FrameCatalogItem[] = [
  {
    id: "walnut",
    name: "Natural Walnut",
    patternLabel: "Warm Satin Hardwood Grain",
    swatchHex: "#6d442b",
    accentHex: "#3e2414",
  },
  {
    id: "gold",
    name: "24k Royal Gold",
    patternLabel: "Ornate Carved Filigree",
    swatchHex: "#d4af37",
    accentHex: "#8a6612",
  },
  {
    id: "black-floater",
    name: "Onyx Floater",
    patternLabel: "ClickedArt Matte Ebony",
    swatchHex: "#1c1c21",
    accentHex: "#52525b",
  },
  {
    id: "crimson-teak",
    name: "Crimson Rosewood",
    patternLabel: "Double-Bead Red Lacquer",
    swatchHex: "#9b1c24",
    accentHex: "#4c0a0f",
  },
  {
    id: "ivory-oak",
    name: "Off-White Oak",
    patternLabel: "Alabaster Linen & Gold Lip",
    swatchHex: "#ede6dc",
    accentHex: "#c9a659",
  },
  {
    id: "silver-fluted",
    name: "Silver Fluted",
    patternLabel: "Brushed Architectural Ridges",
    swatchHex: "#cbd5e1",
    accentHex: "#64748b",
  },
];

export const PRINT_TO_FRAME_SCENES: SceneCopyItem[] = [
  {
    id: 1,
    eyebrow: "01 / PRINTER REVEAL",
    shortLabel: "01 Printer reveal",
    dockLabel: "Printer",
    title: "Crafted From Digital File to Museum Piece",
    description:
      "Hero load · Canon PRO-series studio plotter centered on warm red & off-white canvas with subtle idle motion.",
    align: "center",
    start: 0.0,
    end: 0.08,
    focusProgress: 0.0,
  },
  {
    id: 2,
    eyebrow: "02 / PRINT EMERGES",
    shortLabel: "02 Print emerges",
    dockLabel: "Print",
    title: "Printed Pass by Pass on Cotton Rag",
    description:
      "Scroll · Artwork progressively emerges from the wide-format throat beneath the sweeping printhead.",
    align: "left",
    start: 0.08,
    end: 0.19,
    focusProgress: 0.14,
  },
  {
    id: 3,
    eyebrow: "03 / ZOOM & REPOSITION",
    shortLabel: "03 Zoom & reposition",
    dockLabel: "Zoom",
    title: "True Texture & Edge-to-Edge Precision",
    description:
      "Artwork clears the platen, flattens to museum tolerance, and glides smoothly to the showcase axis.",
    align: "left",
    start: 0.19,
    end: 0.28,
    focusProgress: 0.24,
  },
  {
    id: 4,
    eyebrow: "04 / CUSTOM FRAME STUDIO",
    shortLabel: "04 Frame studio",
    dockLabel: "Frames",
    title: "Default Joinery & Floating 3D Frames",
    description:
      "Your default walnut frame locks cleanly onto the print, then six empty patterned 3D frames glide in from left and right — click any to choose your frame.",
    align: "left",
    start: 0.28,
    end: 0.45,
    focusProgress: 0.425,
  },
  {
    id: 5,
    eyebrow: "05 / 3D ROTATION",
    shortLabel: "05 3D rotation",
    dockLabel: "Rotate",
    title: "Carved Depth & Recessed Rabbet Pocket",
    description:
      "Completed framed artwork rotates in 3D to reveal chamfered moulding depth, pattern grain, and rear pocket.",
    align: "left",
    start: 0.45,
    end: 0.56,
    focusProgress: 0.505,
  },
  {
    id: 6,
    eyebrow: "06 / GREEN BACKING",
    shortLabel: "06 Green backing",
    dockLabel: "Backing",
    title: "Acid-Free Green Backing Board",
    description:
      "Conservation green backing board slides into the rear rabbet pocket and locks with brass turn-clips.",
    align: "left",
    start: 0.56,
    end: 0.65,
    focusProgress: 0.605,
  },
  {
    id: 7,
    eyebrow: "07 / MUSEUM GLASS",
    shortLabel: "07 Museum glass",
    dockLabel: "Glass",
    title: "UV Anti-Reflective Gallery Glazing",
    description:
      "Optically clear tempered museum glass glides diagonally into the frame rabbet, sealing the artwork beneath.",
    align: "left",
    start: 0.65,
    end: 0.74,
    focusProgress: 0.695,
  },
  {
    id: 8,
    eyebrow: "08 / BUBBLE WRAP & CRATE",
    shortLabel: "08 Pack & box",
    dockLabel: "Pack & Box",
    title: "Bubble-Wrapped & Packed Into Art Crate",
    description:
      "Honeycomb bubble wrap shields the glazed frame before sliding into an open kraft carton that folds shut and seals.",
    align: "left",
    start: 0.74,
    end: 0.86,
    focusProgress: 0.80,
  },
  {
    id: 9,
    eyebrow: "09 / DOORSTEP DELIVERY",
    shortLabel: "09 Doorstep delivery",
    dockLabel: "Doorstep",
    title: "Delivered Ready to Your Doorstep",
    description:
      "Sealed parcel spins 360°, travels back onto the golden-hour 3D house porch steps, and lands in front of the doorway.",
    align: "left",
    start: 0.86,
    end: 1.01,
    focusProgress: 0.96,
  },
];
