export interface ZoomItemData {
  id: number;
  layer: 1 | 2 | 3;
  img: string;
  alt: string;
  fallbackUrl?: string;
  style: React.CSSProperties;
}

export interface PerspectiveDebugState {
  progress: number;
  perspective: number;
  layer1Z: number;
  layer2Z: number;
  layer3Z: number;
  headingZ: number;
  is3DTiltActive: boolean;
  tiltAngleX: number;
  tiltAngleY: number;
  manualProgress: number;
  isManualOverride: boolean;
}
