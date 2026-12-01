import type { Metadata } from "next";
import { Geist, Geist_Mono, Jost } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const jost = Jost({
  variable: "--font-jost",
  weight: ["400", "600", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Twisted Gallery • Three.js & Next.js",
  description:
    "Interactive WebGL Twisted Gallery effect with vertex ripple displacement and scroll velocity-driven post-processing distortion.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${jost.variable} min-h-full antialiased`}
    >
      <body className="min-h-full bg-[#050507] text-[#ededed] antialiased">
        {children}
      </body>
    </html>
  );
}
