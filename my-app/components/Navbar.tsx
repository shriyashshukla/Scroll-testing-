"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const Navbar: React.FC = () => {
  const pathname = usePathname();

  const links = [
    {
      href: "/",
      label: "01 / Twisted Gallery",
      description: "Three.js WebGL Shaders & Distortion",
    },
    {
      href: "/perspective-zoom",
      label: "02 / Perspective Zoom",
      description: "CSS 3D Parallax & Stagger Reveal",
    },
    {
      href: "/lucknow",
      label: "03 / Lucknow Store",
      description: "UP Map Reveal & Flagship Store",
    },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-10 py-4 pointer-events-none">
      {/* Brand */}
      <div className="flex items-center gap-3 pointer-events-auto">
        <Link
          href="/"
          className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-black/60 border border-zinc-800 text-white backdrop-blur-md hover:border-zinc-600 transition-all text-xs font-mono tracking-wider"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-semibold text-zinc-100">SCROLL EXPERIMENTS</span>
        </Link>
      </div>

      {/* Navigation Pills */}
      <nav className="flex items-center gap-1.5 p-1 rounded-full bg-black/70 border border-zinc-800/90 backdrop-blur-md pointer-events-auto shadow-2xl">
        {links.map((link) => {
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`px-3.5 py-1.5 rounded-full text-xs font-mono transition-all duration-200 ${
                isActive
                  ? "bg-zinc-800 text-white font-medium shadow-sm border border-zinc-700/80"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      {/* External / Info tag */}
      <div className="hidden lg:flex items-center gap-3 text-xs font-mono text-zinc-500 pointer-events-auto">
        <span className="px-2.5 py-1 rounded-full bg-zinc-900/60 border border-zinc-800">
          NEXT.JS 16 • GSAP 3
        </span>
      </div>
    </header>
  );
};
