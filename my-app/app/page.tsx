import { Navbar } from "@/components/Navbar";
import { PrintToFrameHero } from "@/components/PrintToFrame/PrintToFrameHero";

export const metadata = {
  title: "Print Studio & Lucknow Flagship Store • Scroll-Driven 3D Showcase",
  description:
    "Interactive Three.js & GSAP ScrollTrigger 3D studio printer to framed artwork experience, delivered to your doorstep.",
};

export default function Home() {
  return (
    <main className="bg-[#faf5ef] text-zinc-900 min-h-screen">
      <Navbar />
      <PrintToFrameHero />
    </main>
  );
}
