"use client";

import React from "react";
import Link from "next/link";
import { STORE_BASE_PHOTOS } from "@/components/LucknowCity/storePhotos";
import { FEATURED_ARTWORK } from "./config";

const FEATURED_VIEWS = STORE_BASE_PHOTOS.slice(0, 6);

export const StoreCollectionSection: React.FC = () => {
  return (
    <section
      id="lucknow-collection"
      className="relative w-full bg-[#090a0e] text-white border-t border-white/10 px-6 md:px-12 py-20 md:py-28"
    >
      <div className="max-w-6xl mx-auto">
        {/* Transition header continuing naturally from Scene 7 */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-white/10">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.24em] text-red-400">
              NEXT • FROM OUR PRINT BENCH TO OUR FLOOR
            </span>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold tracking-tight text-white">
              Crafted &amp; Exhibited at Our Lucknow Store
            </h2>
            <p className="mt-3 text-sm text-zinc-400 max-w-2xl leading-relaxed">
              Every pigment edition printed on {FEATURED_ARTWORK.medium.toLowerCase()} and sealed in{" "}
              {FEATURED_ARTWORK.frameFinish.toLowerCase()} is curated alongside our wall decor and fine art collections in Lucknow, Uttar Pradesh.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/lucknow"
              className="px-5 py-2.5 rounded-full bg-red-500 hover:bg-red-400 text-white text-xs font-mono tracking-wider transition-colors"
            >
              Explore Lucknow Store →
            </Link>
            <Link
              href="/perspective-zoom"
              className="px-5 py-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-mono tracking-wider transition-colors"
            >
              Perspective Gallery
            </Link>
          </div>
        </div>

        {/* Store Highlights Grid */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURED_VIEWS.map((item) => (
            <figure
              key={item.id}
              className="group relative overflow-hidden rounded-xl bg-zinc-900/70 border border-white/10 shadow-xl"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src={item.src}
                  alt={`${item.title} — ${item.subtitle}`}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <figcaption className="p-4">
                <h3 className="text-sm font-semibold text-white tracking-wide">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs font-mono text-zinc-400">
                  {item.subtitle}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>

        <footer className="mt-16 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-zinc-500">
          <span>ATELIER PRINT STUDIO • LUCKNOW, UTTAR PRADESH</span>
          <span>THREE.JS • GSAP SCROLLTRIGGER • NEXT.JS 16</span>
        </footer>
      </div>
    </section>
  );
};
