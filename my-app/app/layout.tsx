import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter, Jost } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const interSans = Inter({
  variable: "--font-clickedart-sans",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

const jost = Jost({
  variable: "--font-jost",
  weight: ["400", "600", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ClickedArt • Authentic Photography, Fine Art Prints & 3D Framing Studio",
  description:
    "Explore authentic Indian photography, custom-framed fine art prints, and our interactive 3D Print-to-Frame studio & Lucknow flagship gallery.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${interSans.variable} ${jost.variable} min-h-full antialiased`}
    >
      <body className="min-h-full bg-[#050507] text-[#ededed] antialiased">
        {children}
      </body>
    </html>
  );
}
