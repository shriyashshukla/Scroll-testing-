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
    title: "Crafted From Digital File to Museum Piece",
    description:
    "Hero load · Studio gantry printer centered with subtle idle motion and micron-precision pigment head.",
    align: "center",
    start: 0.0,
    end: 0.1,
    focusProgress: 0.0,
  },
  {
    id: 2,
    eyebrow: "02 / PRINT EMERGES",
    shortLabel: "02 Print emerges",
    title: "Printed Pass by Pass on Cotton Rag",
    description:
    "Scroll · Artwork progressively emerges across the build platen beneath the sweeping printhead.",
    align: "left",
    start: 0.1,
    end: 0.29,
    focusProgress: 0.21,
  },
  {
    id: 3,
    eyebrow: "03 / ZOOM & REPOSITION",
    shortLabel: "03 Zoom & reposition",
    title: "True Texture & Edge-to-Edge Precision",
    description:
    "Artwork zooms forward, flattens to museum tolerance, and shifts smoothly to the right showcase axis.",
    align: "left",
    start: 0.29,
    end: 0.45,
    focusProgress: 0.41,
  },
  {
    id: 4,
    eyebrow: "04 / FRAME ASSEMBLY",
    shortLabel: "04 Frame assembly",
    title: "Solid Walnut 45° Mitered Framing",
    description:
    "Four precision-milled top, bottom, left, and right hardwood rails converge cleanly around the print.",
    align: "left",
    start: 0.45,
    end: 0.63,
    focusProgress: 0.54,
  },
  {
    id: 5,
    eyebrow: "05 / 3D ROTATION",
    shortLabel: "05 3D rotation",
    title: "Carved Depth & Recessed Rabbet Pocket",
    description:
    "Completed frame rotates smoothly in 3D to reveal timber thickness, bevels, and recessed rear cavity.",
    align: "left",
    start: 0.63,
    end: 0.76,
    focusProgress: 0.74,
  },
  {
    id: 6,
    eyebrow: "06 / GREEN BACKING",
    shortLabel: "06 Green backing",
    title: "Acid-Free Green Backing Board",
    description:
    "Conservation green backing board slides in behind the frame and locks cleanly with brass turn-clips.",
    align: "left",
    start: 0.76,
    end: 0.89,
    focusProgress: 0.84,
  },
  {
    id: 7,
    eyebrow: "07 / FINAL REVEAL",
    shortLabel: "07 Final reveal",
    title: "Delivered Ready to Hang",
    description:
    "Fully assembled artwork settles into its museum display pose, ready to transition into our Lucknow collection.",
    align: "left",
    start: 0.89,
    end: 1.01,
    focusProgress: 0.97,
  },
];
