import * as THREE from "three";

export interface GalleryItem {
  id: number;
  title: string;
  subtitle: string;
  url: string;
  fallbackUrl?: string;
}

export interface MeshItem {
  id: number;
  el: HTMLImageElement;
  containerEl: HTMLElement;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  material: THREE.ShaderMaterial;
  texture: THREE.Texture;
}

export interface DebugState {
  scrollSpeed: number;
  uPower: number;
  uRadius: number;
  waveAmp: number;
  hoveredIndex: number | null;
  hoverUv: { x: number; y: number };
  hoverState: number;
  fov: number;
  cameraZ: number;
  wireframe: boolean;
  postprocessingEnabled: boolean;
  showDomOverlay: boolean;
  manualPowerOverride: boolean;
  manualPower: number;
}
