"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  HIGHLIGHT_COMPANIES,
  LIVE_TICKER_ITEMS,
  NAV_SECTIONS,
  type PortfolioCompany,
} from "@/data/blueyardData";
import {
  ArrowUpIcon,
  BlueYardLogoSvg,
  CubePreloader,
  HamburgerIcon,
  PixelChevronDown,
} from "./BlueYardIcons";
import { PortfolioCard } from "./PortfolioCard";

gsap.registerPlugin(ScrollTrigger);

const StudioOrbScene = dynamic(
  () => import("./StudioOrbScene").then((m) => m.StudioOrbScene),
  { ssr: false }
);

function StaggeredCardGrid({
  companies,
  className = "",
}: {
  companies: PortfolioCompany[];
  className?: string;
}) {
  const cols: PortfolioCompany[][] = [[], [], [], []];
  companies.forEach((c, idx) => {
    cols[idx % 4].push(c);
  });

  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8 ${className}`}
    >
      {cols.map((colItems, colIdx) => (
        <div
          key={colIdx}
          className={`flex flex-col gap-8 ${colIdx % 2 === 0 ? "lg:mt-20" : ""}`}
        >
          {colItems.map((company) => (
            <div key={company.name} className="js-stagger-card">
              <PortfolioCard company={company} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function BlueYardExperience() {
  const [loadProgress, setLoadProgress] = useState(0);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tickerOpen, setTickerOpen] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [heroRevealed, setHeroRevealed] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);

  // 1. 3D Cube Preloader sequence (000% -> 100%)
  useEffect(() => {
    let val = 0;
    const interval = window.setInterval(() => {
      val += 16 + Math.random() * 18;
      if (val >= 100) {
        setLoadProgress(100);
        window.clearInterval(interval);
        window.setTimeout(() => {
          setPreloaderDone(true);
          setHeroRevealed(true);
        }, 180);
      } else {
        setLoadProgress(val);
      }
    }, 55);

    return () => window.clearInterval(interval);
  }, []);

  // 2. Lenis smooth scroll + GSAP ScrollTrigger card choreography
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", () => {
      ScrollTrigger.update();
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".js-stagger-card");
      cards.forEach((card) => {
        gsap.fromTo(
          card,
          { y: 42, scale: 0.92, opacity: 0.2 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.85,
            ease: "power3.out",
            scrollTrigger: {
              trigger: card,
              start: "top 92%",
              end: "top 60%",
              scrub: 0.45,
            },
          }
        );
      });
    });

    const onScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      setScrollProgress(window.scrollY / maxScroll);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      ctx.revert();
      window.removeEventListener("scroll", onScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const scrollToId = (selector: string) => {
    setMenuOpen(false);
    const target = document.querySelector(selector);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target as HTMLElement, { offset: 0 });
    } else {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div id="top" className="relative min-h-screen text-[#fff6f4]/85">
      {/* 1. 3D Rotating Cube Preloader */}
      <CubePreloader progress={loadProgress} done={preloaderDone} />

      {/* 2. Swirling Luminous Light-Stream Sphere (R3F + Custom GLSL + Bloom) */}
      <StudioOrbScene scrollProgress={scrollProgress} />

      {/* 3. Pure Minimalist Fixed Header */}
      <header className="js-header fixed top-0 left-0 right-0 z-40 px-4 md:px-6 pt-4 md:pt-6 pointer-events-none">
        <div className="flex items-start justify-between">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollToId("#top");
            }}
            aria-label="BlueYard Capital Home"
            className="pointer-events-auto inline-flex items-center justify-center w-[64px] h-[48px] text-[#fff6f4] hover:opacity-75 transition-opacity"
          >
            <BlueYardLogoSvg className="w-[64px] h-[42px]" />
          </a>

          <div className="relative pointer-events-auto">
            <button
              type="button"
              id="blueyard-menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="blueyard-nav-dropdown"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              onClick={() => setMenuOpen((o) => !o)}
              className={`relative z-20 flex items-center justify-center w-[48px] h-[48px] border border-white/20 transition-colors duration-200 cursor-pointer ${
                menuOpen
                  ? "bg-[#36363c] text-white"
                  : "bg-white/95 text-[#090b11] hover:bg-[#36363c] hover:text-white"
              }`}
            >
              <HamburgerIcon open={menuOpen} />
            </button>

            <nav
              id="blueyard-nav-dropdown"
              aria-label="Primary Navigation"
              className={`nav-dropdown ${
                menuOpen ? "is-active" : ""
              } absolute top-0 right-0 z-10 w-[min(92vw,34rem)] bg-white border border-[#090b11]/15 shadow-2xl p-6 pt-16`}
            >
              <div className="flex flex-col">
                {NAV_SECTIONS.map((item) => (
                  <a
                    key={item.num}
                    href="#highlights"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToId("#highlights");
                    }}
                    className={`${item.gradientClass} group relative flex items-baseline gap-4 py-3.5 border-b border-[#090b11]/10 text-[#090b11] transition-colors`}
                  >
                    <span className="font-mono text-[0.875rem] font-medium text-[#090b11]/45 group-hover:text-[#090b11] transition-colors">
                      {item.num}
                    </span>
                    <span className="font-sans text-[1.25rem] md:text-[1.45rem] font-normal tracking-[-0.01em] group-hover:translate-x-1.5 transition-transform duration-300">
                      {item.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 h-[1.5px] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      style={{ backgroundImage: "var(--section-gradient)" }}
                    />
                  </a>
                ))}
              </div>

              <div className="pt-10 flex flex-wrap items-center gap-x-6 gap-y-3 font-mono text-[0.875rem] font-medium uppercase tracking-[0.04em] text-[#090b11]">
                <a
                  href="https://blueyard.medium.com"
                  target="_blank"
                  rel="noreferrer"
                  className="button-underline"
                >
                  Updates
                </a>
                <Link
                  href="/manifesto"
                  onClick={() => setMenuOpen(false)}
                  className="button-underline"
                >
                  Manifesto
                </Link>
                <a
                  href="https://x.com/blueyard"
                  target="_blank"
                  rel="noreferrer"
                  className="button-underline"
                >
                  X
                </a>
                <Link
                  href="/legal"
                  onClick={() => setMenuOpen(false)}
                  className="button-underline"
                >
                  Legal
                </Link>
              </div>
            </nav>
          </div>
        </div>
      </header>

      {/* 4. Focused Single-Page High-Craft Showcase */}
      <main className="relative z-10">
        <section
          aria-label="Introduction"
          className="gradient-header pb-24"
        >
          {/* Full-Viewport Hero — Crisp Headline cleanly above Fibrous Light-Yarn Sphere */}
          <div className="min-h-screen w-full px-4 md:px-6 flex flex-col">
            <div className="h-[26vh] site-grid items-center">
              <h1
                className="col-span-12 md:col-start-7 md:col-span-20 text-center font-sans font-normal text-[2.4rem] sm:text-[3.2rem] md:text-[4rem] leading-none tracking-[-0.03em] text-[#fff6f4]"
                style={{ textShadow: "0 4px 36px rgba(0, 0, 0, 0.55)" }}
              >
                <span className="split-line-wrap">
                  <span
                    className={`split-line-inner ${
                      heroRevealed ? "is-revealed" : ""
                    }`}
                  >
                    Will it be Utopia, or Oblivion?
                  </span>
                </span>
              </h1>
            </div>
          </div>

          {/* Right-Aligned Thesis Statement */}
          <div className="min-h-[75vh] w-full px-4 md:px-6 site-grid content-end pb-20 mb-[16vh]">
            <div className="col-span-12 md:col-start-20 md:col-span-11 space-y-8">
              <p className="font-sans font-medium text-[1.45rem] md:text-[2rem] leading-[1.2] tracking-[-0.01em] text-[#fff6f4]/90">
                The world feels full of potential, yet completely off its axis.
                The band of possible outcomes has widened, and the margin for
                error is deadly sharp. At BlueYard, we invest in only two kinds
                of technologies: those that move us toward utopia, and those
                that hold the line against oblivion.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/manifesto"
                  id="read-manifesto-cta"
                  className="inline-flex items-center gap-3 px-5 py-3 bg-white/95 border border-white/30 font-mono text-[0.875rem] font-medium uppercase tracking-[0.04em] text-[#090b11] hover:bg-[#ff6b4a] hover:border-[#ff6b4a] hover:text-white transition-colors"
                >
                  <span>Read the manifesto</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Selected Track Record Highlights (12 Staggered Notched Cards) */}
          <div id="highlights" className="w-full px-4 md:px-6 py-[14vh]">
            <div className="site-grid mb-14">
              <h2 className="col-span-12 md:col-start-9 md:col-span-16 text-center font-mono font-medium text-[0.95rem] md:text-[1rem] tracking-[0.06em] leading-none uppercase text-[#fff6f4]">
                Selected Track Record Highlights
              </h2>
            </div>

            <div className="site-grid">
              <div className="col-span-12 md:col-start-5 md:col-span-24 lg:col-start-6 lg:col-span-22">
                <StaggeredCardGrid companies={HIGHLIGHT_COMPANIES} />
              </div>
            </div>
          </div>

          {/* Closing Statement & Footer */}
          <div className="w-full px-4 md:px-6 pt-[14vh] pb-16 site-grid">
            <div className="col-span-12 md:col-start-9 md:col-span-16 flex flex-col items-center text-center gap-6">
              <p className="font-sans font-normal text-[2rem] md:text-[3rem] leading-[1.1] tracking-[-0.025em] text-[#fff6f4]">
                N-of-1 visions for an era of Black Swans.
              </p>
              <Link
                href="/manifesto"
                className="group inline-flex flex-col items-center gap-4 font-mono text-[0.875rem] font-medium uppercase tracking-[0.04em] text-[#fff6f4]"
              >
                <span className="button-underline">Read the full manifesto</span>
                <PixelChevronDown className="w-5 h-7 group-hover:translate-y-1.5 transition-transform duration-300" />
              </Link>
            </div>
          </div>

          <div className="px-4 md:px-6 pt-12 site-grid items-center gap-y-8 border-t border-white/15">
            <div className="col-span-12 md:col-start-3 md:col-span-14 flex flex-wrap items-center gap-6 font-mono text-[0.8rem] uppercase tracking-[0.04em] text-[#fff6f4]/65">
              <span>© BlueYard Capital</span>
              <Link href="/manifesto" className="button-underline text-[#fff6f4]">
                Manifesto
              </Link>
              <Link href="/legal" className="button-underline text-[#fff6f4]">
                Legal Notice
              </Link>
              <a
                href="https://x.com/blueyard"
                target="_blank"
                rel="noreferrer"
                className="button-underline text-[#fff6f4]"
              >
                X / Twitter
              </a>
            </div>

            <div className="col-span-12 md:col-start-22 md:col-span-9 flex md:justify-end">
              <button
                type="button"
                id="back-to-top-btn"
                onClick={() => scrollToId("#top")}
                className="group inline-flex items-center gap-4 cursor-pointer"
              >
                <span className="font-mono text-[0.85rem] font-medium uppercase tracking-[0.05em] text-[#fff6f4]">
                  Back to top
                </span>
                <span className="w-[48px] h-[48px] bg-white/95 border border-white/30 flex items-center justify-center text-[#090b11] group-hover:bg-[#ff6b4a] group-hover:border-[#ff6b4a] group-hover:text-white transition-colors">
                  <ArrowUpIcon className="w-4 h-4" />
                </span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* 5. Bottom-Right Live News Ticker Bar */}
      <div className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-30 flex items-center max-w-[calc(100vw-2rem)]">
        <div
          className={`flex items-center overflow-hidden transition-all duration-500 ${
            tickerOpen ? "max-w-[26rem] sm:max-w-[34rem] opacity-100" : "max-w-0 opacity-0"
          }`}
        >
          <div className="h-[36px] px-3 bg-[#f92413] text-white flex items-center gap-2 shrink-0">
            <span className="relative flex w-1.5 h-1.5">
              <span className="live-dot-ring absolute inset-0 rounded-full bg-white" />
              <span className="relative w-1.5 h-1.5 rounded-full bg-white" />
            </span>
            <span className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.06em] leading-none">
              live
            </span>
          </div>

          <div className="h-[36px] w-[18rem] sm:w-[26rem] bg-white border-y border-[#090b11]/20 overflow-hidden flex items-center">
            <div className="ticker-track font-mono text-[0.8rem] text-[#090b11] whitespace-nowrap">
              {[...LIVE_TICKER_ITEMS, ...LIVE_TICKER_ITEMS].map((item, idx) => (
                <span key={idx} className="mx-6">
                  {item}
                  <span className="ml-6 text-[#090b11]/30">•</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          id="live-ticker-toggle"
          aria-expanded={tickerOpen}
          aria-label={tickerOpen ? "Collapse live ticker" : "Expand live ticker"}
          onClick={() => setTickerOpen((o) => !o)}
          className="w-[36px] h-[36px] bg-white border border-[#090b11]/25 flex items-center justify-center text-[#090b11] hover:bg-[#090b11] hover:text-white transition-colors shrink-0 cursor-pointer"
        >
          <svg
            viewBox="0 0 18 18"
            fill="none"
            className={`w-[18px] h-[18px] transition-transform duration-300 ${
              tickerOpen ? "rotate-45" : "rotate-0"
            }`}
            aria-hidden="true"
          >
            <path d="M9 3V15M3 9H15" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>
      </div>
    </div>
  );
}
