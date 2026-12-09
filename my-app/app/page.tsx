import { Navbar } from "@/components/Navbar";
import { ClickedArtStorefront } from "@/components/Storefront/ClickedArtStorefront";
import { PrintToFrameHero } from "@/components/PrintToFrame/PrintToFrameHero";

export const metadata = {
  title: "ClickedArt • Curated Photography, Fine Art Prints & 3D Framing Studio",
  description:
    "Explore authentic Indian photography, custom-framed fine art prints, and our interactive Three.js 3D studio printer to framed artwork experience.",
};

export default function Home() {
  return (
    <main className="bg-white text-zinc-900 min-h-screen">
      <Navbar />
      <ClickedArtStorefront />
      <PrintToFrameHero />
    </main>
  );
}
