"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpIcon, BlueYardLogoSvg } from "@/components/BlueYardIcons";

export default function LegalPage() {
  return (
    <div className="min-h-screen bg-[#fff6f4] text-[#090b11]/80 px-4 md:px-6 pt-6 pb-24">
      <header className="mb-20">
        <Link
          href="/"
          className="inline-flex items-center justify-center w-[64px] h-[48px] text-[#090b11] hover:opacity-75 transition-opacity"
        >
          <BlueYardLogoSvg className="w-[64px] h-[42px]" />
        </Link>
      </header>

      <main className="site-grid">
        <div className="col-span-12 md:col-start-6 md:col-span-20 space-y-10">
          <h1 className="font-sans font-normal text-[3rem] md:text-[4.5rem] leading-none tracking-[-0.03em] text-[#090b11]">
            Legal Notice
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-4 font-sans text-[1.1rem] leading-[1.5]">
            <div className="space-y-2 bg-white border border-[#090b11]/15 p-6">
              <h2 className="font-mono text-[0.85rem] font-medium uppercase tracking-[0.04em] text-[#090b11]">
                BY Capital Management GmbH
              </h2>
              <p>Berlin, Germany</p>
              <p className="text-[#090b11]/65 text-[0.95rem]">
                General Partners: Ciarán O’Leary, Chad Fowler, David Byrd, Jason
                Whitmire, Mike Wax
              </p>
              <p className="font-mono text-[0.8rem] text-[#090b11]/55 pt-2">
                HRB 170693 B · VAT ID: DE 302210327
              </p>
            </div>

            <div className="space-y-2 bg-white border border-[#090b11]/15 p-6">
              <h2 className="font-mono text-[0.85rem] font-medium uppercase tracking-[0.04em] text-[#090b11]">
                BY Crypto Management, LLC
              </h2>
              <p>Little Rock, Arkansas, USA</p>
              <p className="text-[#090b11]/65 text-[0.95rem]">
                General Manager: Chad Fowler
              </p>
              <p className="font-mono text-[0.8rem] text-[#090b11]/55 pt-2">
                Contact: legal@blueyard.com
              </p>
            </div>
          </div>

          <div className="pt-10 border-t border-[#090b11]/15">
            <Link href="/" className="group inline-flex items-center gap-4">
              <span className="w-[48px] h-[48px] bg-white border border-[#090b11]/25 flex items-center justify-center text-[#090b11] group-hover:bg-[#090b11] group-hover:text-white transition-colors">
                <ArrowUpIcon className="w-4 h-4 -rotate-90" />
              </span>
              <span className="font-mono text-[0.85rem] font-medium uppercase tracking-[0.05em] text-[#090b11]">
                Back home
              </span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
