"use client";

import React from "react";
import Link from "next/link";
import { MANIFESTO_PARAGRAPHS } from "@/data/blueyardData";
import { ArrowUpIcon, BlueYardLogoSvg } from "@/components/BlueYardIcons";
import { BlueYardWebGL } from "@/components/BlueYardWebGL";

export default function ManifestoPage() {
  return (
    <div id="top" className="relative min-h-screen bg-[#fff6f4] text-[#090b11]/80">
      <BlueYardWebGL activeTheme="landing" scrollProgress={0.12} />

      <header className="fixed top-0 left-0 right-0 z-30 px-4 md:px-6 pt-4 md:pt-6">
        <Link
          href="/"
          className="inline-flex items-center justify-center w-[64px] h-[48px] text-[#090b11] hover:opacity-75 transition-opacity"
        >
          <BlueYardLogoSvg className="w-[64px] h-[42px]" />
        </Link>
      </header>

      <main className="relative z-10 px-4 md:px-6 pt-[22vh] pb-28">
        <div className="site-grid mb-20">
          <h1 className="col-span-12 md:col-start-5 md:col-span-24 text-center font-sans font-normal text-[3rem] md:text-[6.25rem] leading-none tracking-[-0.05em] text-[#090b11]">
            Put Your Hand in the Box:
            <br />
            The Spirit of BlueYard
          </h1>
        </div>

        <article className="site-grid">
          <div className="col-span-12 md:col-start-9 md:col-span-16 space-y-8 font-sans text-[1.35rem] md:text-[1.75rem] leading-[1.35] tracking-[-0.01em] text-[#090b11]/85">
            {MANIFESTO_PARAGRAPHS.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </article>

        <div className="site-grid mt-24 pt-10 border-t border-[#090b11]/15 items-center gap-y-6">
          <div className="col-span-6 md:col-start-5 md:col-span-12">
            <Link
              href="/"
              className="group inline-flex items-center gap-4"
            >
              <span className="w-[48px] h-[48px] bg-white border border-[#090b11]/25 flex items-center justify-center text-[#090b11] group-hover:bg-[#090b11] group-hover:text-white transition-colors">
                <ArrowUpIcon className="w-4 h-4 -rotate-90" />
              </span>
              <span className="font-mono text-[0.85rem] font-medium uppercase tracking-[0.05em] text-[#090b11]">
                Back home
              </span>
            </Link>
          </div>
          <div className="col-span-6 md:col-start-17 md:col-span-12 flex justify-end">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="group inline-flex items-center gap-4 cursor-pointer"
            >
              <span className="font-mono text-[0.85rem] font-medium uppercase tracking-[0.05em] text-[#090b11]">
                Back to top
              </span>
              <span className="w-[48px] h-[48px] bg-white border border-[#090b11]/25 flex items-center justify-center text-[#090b11] group-hover:bg-[#090b11] group-hover:text-white transition-colors">
                <ArrowUpIcon className="w-4 h-4" />
              </span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
