import { Navbar } from "@/components/Navbar";
import { PrintToFrameHero } from "@/components/PrintToFrame/PrintToFrameHero";

export const metadata = {
  title: "ClickedArt Print Studio • Interactive 3D Printer to Gallery Frame",
  description:
    "Full dedicated 10-stage Three.js Print-to-Frame experience: plot on cotton rag, choose custom frames, ship to doorstep, and preview in living room.",
};

export default function PrintStudioPage() {
  return (
    <main className="bg-[#faf5ef] text-zinc-900 min-h-screen">
      <Navbar />
      <PrintToFrameHero />
    </main>
  );
}
