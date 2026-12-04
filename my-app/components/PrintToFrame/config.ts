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

export const PRINT_TO_FRAME_SCENES: SceneCopyItem[] = [
  {
    id: 1,
    eyebrow: "01 / PRINTER REVEAL",
    shortLabel: "01 Printer reveal",
    dockLabel: "Printer",
    title: "Crafted From Digital File to Museum Piece",
    description:
      "Hero load · Canon PRO-series studio plotter centered with subtle idle motion and 12-pigment precision.",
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
    end: 0.21,
    focusProgress: 0.16,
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
    start: 0.21,
    end: 0.31,
    focusProgress: 0.28,
  },
  {
    id: 4,
    eyebrow: "04 / WALNUT FRAME",
    shortLabel: "04 Walnut frame",
    dockLabel: "Walnut",
    title: "Solid Walnut 45° Mitered Framing",
    description:
      "Four precision-milled top, bottom, left, and right walnut rails converge cleanly around the artwork.",
    align: "left",
    start: 0.31,
    end: 0.42,
    focusProgress: 0.37,
  },
  {
    id: 5,
    eyebrow: "05 / GOLDEN FRAME",
    shortLabel: "05 Golden frame",
    dockLabel: "Gold",
    title: "24k Brushed Gold Gallery Frame",
    description:
      "The walnut frame parts smoothly as four full 24k brushed-gold mitered rails assemble, showcasing multiple frame finishes.",
    align: "left",
    start: 0.42,
    end: 0.54,
    focusProgress: 0.5,
  },
  {
    id: 6,
    eyebrow: "06 / 3D ROTATION",
    shortLabel: "06 3D rotation",
    dockLabel: "Rotate",
    title: "Carved Depth & Recessed Rabbet Pocket",
    description:
      "Completed 24k brushed-gold frame rotates in 3D to reveal chamfered metallic depth and rear cavity.",
    align: "left",
    start: 0.54,
    end: 0.64,
    focusProgress: 0.6,
  },
  {
    id: 7,
    eyebrow: "07 / GREEN BACKING",
    shortLabel: "07 Green backing",
    dockLabel: "Backing",
    title: "Acid-Free Green Backing Board",
    description:
      "Conservation green backing board slides into the rear rabbet pocket and locks with brass turn-clips.",
    align: "left",
    start: 0.64,
    end: 0.72,
    focusProgress: 0.68,
  },
  {
    id: 8,
    eyebrow: "08 / MUSEUM GLASS",
    shortLabel: "08 Museum glass",
    dockLabel: "Glass",
    title: "UV Anti-Reflective Gallery Glazing",
    description:
      "Optically clear tempered museum glass glides diagonally into the golden frame rabbet, sealing the artwork beneath.",
    align: "left",
    start: 0.72,
    end: 0.81,
    focusProgress: 0.765,
  },
  {
    id: 9,
    eyebrow: "09 / BUBBLE WRAP & BOX PACKING",
    shortLabel: "09 Pack & box",
    dockLabel: "Pack & Box",
    title: "Bubble-Wrapped & Packed Into Art Crate",
    description:
      "Honeycomb bubble wrap shields the glazed frame before sliding into an open corrugated kraft box that folds shut and seals.",
    align: "left",
    start: 0.80,
    end: 0.91,
    focusProgress: 0.855,
  },
  {
    id: 10,
    eyebrow: "10 / DOORSTEP DELIVERY",
    shortLabel: "10 Doorstep spin",
    dockLabel: "Doorstep",
    title: "Delivered Ready to Your Doorstep",
    description:
      "Sealed parcel spins 360°, travels back onto the sunlit porch doorstep, and rests ready to unbox.",
    align: "left",
    start: 0.91,
    end: 1.01,
    focusProgress: 0.985,
  },
];
