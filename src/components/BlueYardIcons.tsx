"use client";

import React from "react";
import type { PortfolioCompany } from "@/data/blueyardData";

/**
 * Stacked geometric BLUE / YARD brand mark matching BlueYard's 64x42 header & cube SVG.
 */
export function BlueYardLogoSvg({
  className = "w-[64px] h-[42px]",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 42"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="BlueYard Capital"
    >
      <text
        x="1"
        y="17"
        fill="currentColor"
        fontFamily="var(--font-instrument-sans), sans-serif"
        fontWeight="500"
        fontSize="18"
        letterSpacing="-0.03em"
      >
        BLUE
      </text>
      <text
        x="1"
        y="36"
        fill="currentColor"
        fontFamily="var(--font-instrument-sans), sans-serif"
        fontWeight="500"
        fontSize="18"
        letterSpacing="-0.03em"
      >
        YARD
      </text>
      <rect x="52" y="4" width="10" height="2.2" fill="currentColor" />
      <rect x="52" y="34" width="10" height="2.2" fill="currentColor" />
    </svg>
  );
}

/**
 * 3D rotating cube preloader (#090B11 faces + white BLUE YARD mark + Geist Mono 000%-100%).
 */
export function CubePreloader({
  progress,
  done,
}: {
  progress: number;
  done: boolean;
}) {
  const formatted = `${Math.min(100, Math.round(progress))
    .toString()
    .padStart(3, "0")}%`;

  return (
    <div
      aria-hidden={done}
      className={`fixed inset-0 z-[1000] bg-[#fff6f4] flex flex-col items-center justify-center transition-all duration-700 ${
        done ? "opacity-0 pointer-events-none scale-[1.02]" : "opacity-100"
      }`}
    >
      <div className="cube-scene">
        <div className="cube-box">
          {(
            [
              "cube-front",
              "cube-back",
              "cube-right",
              "cube-left",
              "cube-top",
              "cube-bottom",
            ] as const
          ).map((face) => (
            <div key={face} className={`cube-face ${face} text-white`}>
              <BlueYardLogoSvg className="w-[68px] h-[44px]" />
            </div>
          ))}
        </div>
      </div>

      <div className="fixed bottom-8 left-0 right-0 flex justify-center">
        <span className="font-mono text-sm font-medium tracking-[0.06em] text-[#090b11] tabular-nums">
          {formatted}
        </span>
      </div>
    </div>
  );
}

/**
 * 3-line broken-dash hamburger SVG morphing into an X when open.
 */
export function HamburgerIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 18 14"
      fill="none"
      className="w-[18px] h-[14px] overflow-visible"
      aria-hidden="true"
    >
      <line
        x1="0"
        y1="1.5"
        x2={open ? "18" : "12"}
        y2="1.5"
        stroke="currentColor"
        strokeWidth="1.5"
        className="transition-all duration-300 origin-center"
        style={{
          transform: open ? "translateY(5.5px) rotate(45deg)" : "none",
        }}
      />
      <line
        x1="0"
        y1="7"
        x2="18"
        y2="7"
        stroke="currentColor"
        strokeWidth="1.5"
        className="transition-opacity duration-200"
        style={{ opacity: open ? 0 : 1 }}
      />
      <line
        x1={open ? "0" : "6"}
        y1="12.5"
        x2="18"
        y2="12.5"
        stroke="currentColor"
        strokeWidth="1.5"
        className="transition-all duration-300 origin-center"
        style={{
          transform: open ? "translateY(-5.5px) rotate(-45deg)" : "none",
        }}
      />
    </svg>
  );
}

export function PixelChevronDown({ className = "w-5 h-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 28" fill="none" className={className} aria-hidden="true">
      <rect x="9" y="0" width="2" height="2" fill="currentColor" opacity="0.3" />
      <rect x="9" y="4" width="2" height="2" fill="currentColor" opacity="0.55" />
      <rect x="9" y="8" width="2" height="2" fill="currentColor" opacity="0.8" />
      <rect x="9" y="12" width="2" height="8" fill="currentColor" />
      <path d="M4 16L10 22L16 16" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function ChevronIcon({
  direction = "down",
  className = "w-3 h-3",
}: {
  direction?: "up" | "down";
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 12 12"
      fill="none"
      className={`${className} ${direction === "up" ? "rotate-180" : ""}`}
      aria-hidden="true"
    >
      <path d="M2.5 4.25L6 7.75L9.5 4.25" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}

export function ArrowUpIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M8 13V3M8 3L3.5 7.5M8 3L12.5 7.5" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

/**
 * Geometric SVG company emblem for portfolio cards.
 */
export function CompanyGlyph({
  glyph,
  className = "w-6 h-6",
}: {
  glyph: PortfolioCompany["glyph"];
  className?: string;
}) {
  switch (glyph) {
    case "bars":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="4" width="4" height="16" fill="currentColor" />
          <rect x="10" y="8" width="4" height="12" fill="currentColor" />
          <rect x="17" y="4" width="4" height="8" fill="currentColor" />
        </svg>
      );
    case "orbit":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.5" />
          <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-30 12 12)" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        </svg>
      );
    case "prism":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <polygon points="12,3 21,19 3,19" stroke="currentColor" strokeWidth="1.5" />
          <polygon points="12,8 17,17 7,17" fill="currentColor" opacity="0.2" />
        </svg>
      );
    case "hex":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <polygon points="12,2.5 20,7.25 20,16.75 12,21.5 4,16.75 4,7.25" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        </svg>
      );
    case "wave":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M2 12C5 6 8 6 12 12C16 18 19 18 22 12" stroke="currentColor" strokeWidth="1.6" />
          <path d="M2 16C5 10 8 10 12 16C16 22 19 22 22 16" stroke="currentColor" strokeWidth="1.1" opacity="0.5" />
        </svg>
      );
    case "node":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="6" cy="6" r="2.5" fill="currentColor" />
          <circle cx="18" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="18" r="2.5" fill="currentColor" />
          <path d="M8 7L16 6.5M7 8.5L11 16M17 8.5L13 16" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      );
    case "delta":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 19L12 4L20 19H4Z" fill="currentColor" />
          <path d="M9.5 16L12 11L14.5 16H9.5Z" fill="#ffffff" />
        </svg>
      );
    case "grid":
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="6.5" height="6.5" fill="currentColor" />
          <rect x="13.5" y="4" width="6.5" height="6.5" stroke="currentColor" strokeWidth="1.4" />
          <rect x="4" y="13.5" width="6.5" height="6.5" stroke="currentColor" strokeWidth="1.4" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" fill="currentColor" />
        </svg>
      );
  }
}
