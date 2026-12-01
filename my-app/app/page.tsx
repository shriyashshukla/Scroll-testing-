import { Navbar } from "@/components/Navbar";
import { PrintToFrameHero } from "@/components/PrintToFrame/PrintToFrameHero";
import { StoreCollectionSection } from "@/components/PrintToFrame/StoreCollectionSection";

export const metadata = {
  title: "Print Studio & Lucknow Flagship Store • Scroll-Driven 3D Showcase",
  description:
    "Interactive Three.js & GSAP ScrollTrigger 3D studio printer to framed artwork experience, transitioning into our Lucknow flagship store showcase.",
};

export default function Home() {
  return (
    <main className="bg-[#06070a] min-h-screen">
      <Navbar />
      <PrintToFrameHero />
      <StoreCollectionSection />
    </main>
  );
}
