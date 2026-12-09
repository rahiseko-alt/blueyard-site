"use client";

import React from "react";
import type { PortfolioCompany } from "@/data/blueyardData";
import { CompanyGlyph } from "./BlueYardIcons";

export function PortfolioCard({
  company,
  className = "",
}: {
  company: PortfolioCompany;
  className?: string;
}) {
  return (
    <article className={`by-card group cursor-pointer ${className}`}>
      {/* Notched Header Row: left white tab + top-right Geist Mono company name */}
      <div className="by-card__top-row">
        <div className="by-card__tab" />
        <span className="font-mono font-medium text-[0.75rem] tracking-[0.02em] leading-none uppercase text-[#fff6f4]/90 pb-1.5 pr-0.5 truncate">
          {company.name}
        </span>
      </div>

      {/* Main White Card Body */}
      <div className="by-card__main">
        <div className="flex flex-col items-center justify-center text-center gap-2 transition-transform duration-300 group-hover:scale-[1.03]">
          <div className="flex items-center gap-2 text-[#090b11]">
            <CompanyGlyph glyph={company.glyph} className="w-5 h-5 shrink-0" />
            <span className="font-sans font-medium text-[1.25rem] tracking-[-0.02em] leading-none">
              {company.name}
            </span>
          </div>
          <span className="font-mono text-[0.65rem] tracking-[0.02em] text-[#090b11]/55 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            {company.tagline}
          </span>
        </div>

        {/* Bottom-Left Flags (Exit / Prior Work) */}
        {(company.exit || company.priorWork) && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5">
            {company.exit && (
              <span className="by-card__flag-exit font-mono font-medium text-[0.5625rem] tracking-[0.04em] uppercase px-1.5 py-0.5 leading-none">
                Exit
              </span>
            )}
            {company.priorWork && (
              <span className="by-card__flag-prior font-mono font-medium text-[0.5625rem] tracking-[0.04em] uppercase px-1.5 py-0.5 leading-none">
                Prior Work
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
