import { TwistedGallery } from "@/components/TwistedGallery/TwistedGallery";

export const metadata = {
  title: "Twisted Gallery • Three.js WebGL & Next.js",
  description:
    "Interactive WebGL Twisted Gallery with vertex displacement, post-processing barrel lens distortion, and DOM-to-Three.js synchronization.",
};

export default function Home() {
  return <TwistedGallery />;
}
