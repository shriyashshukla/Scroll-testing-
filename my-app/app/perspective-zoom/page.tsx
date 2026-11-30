import { PerspectiveZoom } from "@/components/PerspectiveZoom/PerspectiveZoom";

export const metadata = {
  title: "Perspective Zoom Effect on Scroll • Next.js & GSAP",
  description:
    "Interactive CSS 3D perspective zoom effect on scroll with multi-layered Z-depth staging and character opacity reveal using GSAP ScrollTrigger.",
};

export default function PerspectiveZoomPage() {
  return <PerspectiveZoom />;
}
