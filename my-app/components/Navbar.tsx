"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const isHomeRoute = pathname === "/";
  const isLightStudioTheme = isHomeRoute || pathname === "/print-studio";
  const [scrolledToStudio, setScrolledToStudio] = useState(false);
  const showFloatingNav = !isHomeRoute || scrolledToStudio;

  useEffect(() => {
      if (!isHomeRoute) return;

      const updateVisibility = () => {
        const studioEl = document.getElementById("print-studio");
        if (!studioEl) {
          setScrolledToStudio(window.scrollY > 420);
          return;
        }
        const rect = studioEl.getBoundingClientRect();
        setScrolledToStudio(rect.top <= 48);
      };

      const rafId = window.requestAnimationFrame(updateVisibility);
      window.addEventListener("scroll", updateVisibility, { passive: true });
      window.addEventListener("resize", updateVisibility);
      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener("scroll", updateVisibility);
        window.removeEventListener("resize", updateVisibility);
      };
    }, [isHomeRoute]);

const links = [
  {
    href: "/",
    prefix: "",
    label: "Front Page",
    description: "ClickedArt Storefront",
    activeWhen: (p: string) => p === "/",
  },
  {
    href: "/print-studio",
    prefix: "",
    label: "Print Studio",
    description: "3D Printer to Framed Print Scroll",
    activeWhen: (p: string) => p === "/print-studio",
  },
  {
    href: "/perspective-zoom",
    prefix: "01 / ",
    label: "Perspective Zoom",
    description: "CSS 3D Parallax & Stagger Reveal",
    activeWhen: (p: string) => p === "/perspective-zoom",
  },
  {
    href: "/lucknow",
    prefix: "02 / ",
    label: "Lucknow Store",
    description: "UP Map Reveal & Flagship Store",
    activeWhen: (p: string) => p === "/lucknow",
  },
];

  return (
        <header
          className={`fixed top-0 left-0 right-0 z-50 flex items-center justify-center px-3 sm:px-6 md:px-10 py-3 sm:py-4 pointer-events-none transition-all duration-300 ${showFloatingNav
              ? "opacity-100 translate-y-0"
              : "opacity-0 -translate-y-4"
            }`}
    >
      {/* Navigation Pills */}
      <nav
        className={`flex items - center gap - 1 sm:gap-1.5 p-1 rounded-full backdrop-blur-md shadow-xl max-w-full transition-colors duration-300 ${
            showFloatingNav ? "pointer-events-auto" : "pointer-events-none"
          } ${
            isLightStudioTheme
              ? "bg-[#fffcf9]/88 border border-red-900/15 shadow-red-950/10"
              : "bg-black/70 border border-zinc-800/90"
          }`}
      >
          {links.map((link) => {
            const isActive = link.activeWhen(pathname);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap px-2.5 sm:px-3.5 py-1.5 rounded-full text-[10px] sm:text-xs font-mono transition-all duration-200 ${isLightStudioTheme
                    ? isActive
                      ? "bg-red-600 text-white font-semibold shadow-sm border border-red-700/40"
                      : "text-zinc-700 hover:text-red-700 hover:bg-red-50/90"
                    : isActive
                      ? "bg-zinc-800 text-white font-medium shadow-sm border border-zinc-700/80"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60"
                  }`}
              >
                {link.prefix && (
                  <span className="hidden sm:inline">{link.prefix}</span>
                )}
                {link.label}
              </Link>
            );
          })}
        </nav>
    </header >
  );
};
