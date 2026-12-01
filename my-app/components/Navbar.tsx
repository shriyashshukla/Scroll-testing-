"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const Navbar: React.FC = () => {
  const pathname = usePathname();

  const links = [
    {
      href: "/",
      prefix: "",
      label: "Print Studio",
      description: "3D Printer to Framed Print Scroll",
    },
    {
      href: "/perspective-zoom",
      prefix: "01 / ",
      label: "Perspective Zoom",
      description: "CSS 3D Parallax & Stagger Reveal",
    },
    {
      href: "/lucknow",
      prefix: "02 / ",
      label: "Lucknow Store",
      description: "UP Map Reveal & Flagship Store",
    },
  ];

  return (
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center px-3 sm:px-6 md:px-10 py-3 sm:py-4 pointer-events-none">
        {/* Navigation Pills */}
          <nav className="flex items-center gap-1 sm:gap-1.5 p-1 rounded-full bg-black/70 border border-zinc-800/90 backdrop-blur-md pointer-events-auto shadow-2xl max-w-full">
            {links.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                className={`whitespace-nowrap px-2.5 sm:px-3.5 py-1.5 rounded-full text-[10px] sm:text-xs font-mono transition-all duration-200 ${isActive
                    ? "bg-zinc-800 text-white font-medium shadow-sm border border-zinc-700/80"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60"
                    }`}
                >
                  {link.prefix && <span className="hidden sm:inline">{link.prefix}</span>}
                  {link.label}
                </Link>
              );
            })}
          </nav>
      </header>
      );
};
