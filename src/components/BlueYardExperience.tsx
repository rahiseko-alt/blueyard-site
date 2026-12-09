"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  HIGHLIGHT_COMPANIES,
  LIVE_TICKER_ITEMS,
  NAV_SECTIONS,
  THESIS_SECTIONS,
  type PortfolioCompany,
} from "@/data/blueyardData";
import { BlueYardWebGL, type WebGLThemeKey } from "./BlueYardWebGL";
import {
  ArrowUpIcon,
  BlueYardLogoSvg,
  ChevronIcon,
  CubePreloader,
  HamburgerIcon,
  PixelChevronDown,
} from "./BlueYardIcons";
import { PortfolioCard } from "./PortfolioCard";
import { TeamDial } from "./TeamDial";
import { SplineStage, SPLINE_PRESETS } from "./SplineStage";
import { RiveBadge } from "./RiveBadge";

gsap.registerPlugin(ScrollTrigger);

function StaggeredCardGrid({
  companies,
  className = "",
}: {
  companies: PortfolioCompany[];
  className?: string;
}) {
  // Distribute companies evenly across 4 columns; odd columns (0, 2) stagger down by 5rem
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
          className={`flex flex-col gap-8 ${
            colIdx % 2 === 0 ? "lg:mt-20" : ""
          }`}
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
  const [activeTheme, setActiveTheme] = useState<WebGLThemeKey>("landing");
  const [activeSectionNum, setActiveSectionNum] = useState(0); // 0=intro, 1..5=sections
  const [scrollProgress, setScrollProgress] = useState(0);
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [renderEngine, setRenderEngine] = useState<"spline" | "threejs">("spline");
  const [splineUrl, setSplineUrl] = useState<string>(SPLINE_PRESETS[0].url);
  const [customUrlInput, setCustomUrlInput] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [riveOpen, setRiveOpen] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);

  // 1. 3D Cube Preloader sequence (000% -> 100%)
  useEffect(() => {
    let val = 0;
    const interval = window.setInterval(() => {
      val += 14 + Math.random() * 18;
      if (val >= 100) {
        setLoadProgress(100);
        window.clearInterval(interval);
        window.setTimeout(() => {
          setPreloaderDone(true);
          setHeroRevealed(true);
        }, 200);
      } else {
        setLoadProgress(val);
      }
    }, 65);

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

    // GSAP ScrollTrigger entrance for notched cards
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".js-stagger-card");
      cards.forEach((card) => {
        gsap.fromTo(
          card,
          { y: 46, scale: 0.9, opacity: 0.2 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.85,
            ease: "power3.out",
            scrollTrigger: {
              trigger: card,
              start: "top 92%",
              end: "top 58%",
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

    // Section observer for WebGL palette + Odometer (01..05 / 05)
    const sectionNodes = Array.from(
      document.querySelectorAll<HTMLElement>("[data-webgl-section]")
    );
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          const key = el.dataset.webglSection as WebGLThemeKey | undefined;
          const num = Number(el.dataset.sectionNum ?? "0");
          if (key) setActiveTheme(key);
          setActiveSectionNum(num);
        });
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.01 }
    );
    sectionNodes.forEach((node) => observer.observe(node));

    return () => {
      cancelAnimationFrame(rafId);
      ctx.revert();
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Close menu on Escape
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

  const stepSection = (delta: -1 | 1) => {
    const targets = ["#top", "#section-0", "#section-1", "#section-2", "#section-3", "#section-4"];
    const nextIdx = Math.max(0, Math.min(targets.length - 1, activeSectionNum + delta));
    scrollToId(targets[nextIdx]);
  };

  const isDarkStage =
    renderEngine === "spline" && splineUrl === SPLINE_PRESETS[0].url;

  return (
    <div id="top" className={`relative min-h-screen ${isDarkStage ? "text-[#fff6f4]/90" : "text-[#090b11]/80"}`}>
      {/* 1. 3D Rotating Cube Preloader */}
      <CubePreloader progress={loadProgress} done={preloaderDone} />

      {/* 2. Fixed Full-Viewport 3D Background (Spline 3D or Three.js GLSL) */}
      {renderEngine === "spline" ? (
        <SplineStage
          key={splineUrl}
          sceneUrl={splineUrl}
          activeTheme={activeTheme}
        />
      ) : (
        <BlueYardWebGL activeTheme={activeTheme} scrollProgress={scrollProgress} />
      )}

      {/* 3. Fixed Header + Engine Switcher + Expanding Clip-Path Dropdown Menu */}
      <header className="js-header fixed top-0 left-0 right-0 z-40 px-4 md:px-6 pt-4 md:pt-6 pointer-events-none">
        <div className="flex items-start justify-between gap-4">
          {/* Top-Left Brand Mark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollToId("#top");
            }}
            aria-label="BlueYard Capital Home"
            className={`pointer-events-auto inline-flex items-center justify-center w-[64px] h-[48px] hover:opacity-75 transition-opacity ${
              isDarkStage ? "text-[#fff6f4]" : "text-[#090b11]"
            }`}
          >
            <BlueYardLogoSvg className="w-[64px] h-[42px]" />
          </a>

          {/* Top-Center Engine Switcher (SPLINE 3D / THREE.JS / RIVE) */}
          <div className="pointer-events-auto hidden sm:flex flex-col items-center gap-2">
            <div className="flex items-center bg-white/90 backdrop-blur-md border border-[#090b11]/20 p-1 gap-1 font-mono text-[0.72rem] uppercase tracking-[0.05em]">
              <button
                type="button"
                id="engine-spline-btn"
                onClick={() => setRenderEngine("spline")}
                className={`px-3 py-1.5 transition-colors cursor-pointer ${
                  renderEngine === "spline"
                    ? "bg-[#090b11] text-white"
                    : "text-[#090b11] hover:bg-[#090b11]/10"
                }`}
              >
                Spline 3D
              </button>
              <button
                type="button"
                id="engine-threejs-btn"
                onClick={() => setRenderEngine("threejs")}
                className={`px-3 py-1.5 transition-colors cursor-pointer ${
                  renderEngine === "threejs"
                    ? "bg-[#090b11] text-white"
                    : "text-[#090b11] hover:bg-[#090b11]/10"
                }`}
              >
                Three.js GLSL
              </button>
              <button
                type="button"
                id="toggle-rive-btn"
                onClick={() => setRiveOpen((o) => !o)}
                className={`px-3 py-1.5 transition-colors cursor-pointer border-l border-[#090b11]/15 ${
                  riveOpen
                    ? "bg-[#6344d5] text-white"
                    : "text-[#090b11] hover:bg-[#090b11]/10"
                }`}
              >
                Rive {riveOpen ? "ON" : "OFF"}
              </button>
            </div>

            {renderEngine === "spline" && (
              <div className="flex items-center gap-1.5 bg-white/85 backdrop-blur-md border border-[#090b11]/15 px-2 py-1 font-mono text-[0.65rem] uppercase tracking-[0.04em]">
                {SPLINE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSplineUrl(preset.url)}
                    className={`px-2 py-0.5 transition-colors cursor-pointer ${
                      splineUrl === preset.url
                        ? "bg-[#090b11] text-white"
                        : "text-[#090b11]/70 hover:text-[#090b11]"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowCustomInput((v) => !v)}
                  className="px-2 py-0.5 text-[#090b11]/70 hover:text-[#090b11] border-l border-[#090b11]/15 cursor-pointer"
                >
                  + URL
                </button>
              </div>
            )}

            {renderEngine === "spline" && showCustomInput && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (customUrlInput.trim()) {
                    setSplineUrl(customUrlInput.trim());
                    setShowCustomInput(false);
                  }
                }}
                className="flex items-center gap-1 bg-white border border-[#090b11]/25 p-1 shadow-lg"
              >
                <input
                  type="url"
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  placeholder="https://prod.spline.design/.../scene.splinecode"
                  className="w-72 px-2 py-1 font-mono text-[0.7rem] text-[#090b11] focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 bg-[#090b11] text-white font-mono text-[0.68rem] uppercase cursor-pointer"
                >
                  Load
                </button>
              </form>
            )}
          </div>

          {/* Top-Right Hamburger + Expanding Dropdown Container */}
          <div className="relative pointer-events-auto">
            <button
              type="button"
              id="blueyard-menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="blueyard-nav-dropdown"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              onClick={() => setMenuOpen((o) => !o)}
              className={`relative z-20 flex items-center justify-center w-[48px] h-[48px] border border-[#090b11]/15 transition-colors duration-200 cursor-pointer ${
                menuOpen
                  ? "bg-[#36363c] text-white"
                  : "bg-white text-[#090b11] hover:bg-[#36363c] hover:text-white"
              }`}
            >
              <HamburgerIcon open={menuOpen} />
            </button>

            {/* Expanding Clip-Path Dropdown */}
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
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToId(item.href);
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

              {/* Bottom Utility Links */}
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
                  href="/manifesto"
                  onClick={() => setMenuOpen(false)}
                  className="button-underline"
                >
                  Press
                </Link>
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

      {/* MAIN CONTENT */}
      <main className="relative z-10">
        {/* SECTION 0 — INTRODUCTION */}
        <section
          aria-label="Introduction"
          data-webgl-section="landing"
          data-section-num="0"
          className="gradient-header pb-[12vh]"
        >
          {/* Hero Headline (Centered in top 52vh) */}
          <div className="min-h-screen w-full px-4 md:px-6 flex flex-col">
            <div className="h-[52vh] site-grid items-center">
              <h1
                className={`col-span-12 md:col-start-9 md:col-span-16 text-center font-sans font-normal text-[2.4rem] sm:text-[3rem] md:text-[4rem] leading-none tracking-[-0.03em] ${
                  isDarkStage ? "text-[#fff6f4]" : "text-[#090b11]"
                }`}
                style={{
                  textShadow: isDarkStage
                    ? "0 4px 28px rgba(0, 0, 0, 0.45)"
                    : "0 0 28px rgba(255, 246, 244, 0.75)",
                }}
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
          <div className="min-h-[85vh] w-full px-4 md:px-6 site-grid content-end pb-20 mb-[36vh]">
            <div className="col-span-12 md:col-start-20 md:col-span-11 space-y-8">
              <p className="font-sans font-medium text-[1.45rem] md:text-[2rem] leading-[1.2] tracking-[-0.01em] text-[#090b11]/85">
                The world feels full of potential, yet completely off its axis.
                The band of possible outcomes has widened, and the margin for
                error is deadly sharp. At BlueYard, we invest in only two kinds
                of technologies: those that move us toward utopia, and those
                that hold the line against oblivion.
              </p>
              <div>
                <Link
                  href="/manifesto"
                  id="read-manifesto-cta"
                  className="inline-flex items-center gap-3 px-5 py-3 bg-white border border-[#090b11]/20 font-mono text-[0.875rem] font-medium uppercase tracking-[0.04em] text-[#090b11] hover:bg-[#090b11] hover:text-white transition-colors"
                >
                  <span>Read the manifesto</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Selected Track Record Highlights (12 staggered notched cards) */}
          <div className="w-full px-4 md:px-6 my-[28vh]">
            <div className="site-grid mb-12">
              <h2 className="col-span-12 md:col-start-9 md:col-span-16 text-center font-mono font-medium text-[0.95rem] md:text-[1rem] tracking-[0.04em] leading-none uppercase text-[#090b11]">
                Selected Track Record Highlights
              </h2>
            </div>

            <div className="site-grid">
              <div className="col-span-12 md:col-start-5 md:col-span-24 lg:col-start-6 lg:col-span-22">
                <StaggeredCardGrid companies={HIGHLIGHT_COMPANIES} />
              </div>
            </div>
          </div>

          {/* Transition Statement + Downward Pixel Chevron */}
          <div className="w-full px-4 md:px-6 py-[24vh] site-grid">
            <div className="col-span-12 md:col-start-9 md:col-span-16 flex flex-col items-center text-center gap-6">
              <p className="font-sans font-normal text-[2rem] md:text-[3rem] leading-[1.1] tracking-[-0.025em] text-[#090b11]">
                N-of-1 visions for an era of Black Swans.
              </p>
              <button
                type="button"
                onClick={() => scrollToId("#section-0")}
                className="group inline-flex flex-col items-center gap-4 font-mono text-[0.875rem] font-medium uppercase tracking-[0.04em] text-[#090b11] cursor-pointer"
              >
                <span className="button-underline">View our full portfolio</span>
                <PixelChevronDown className="w-5 h-7 group-hover:translate-y-1.5 transition-transform duration-300" />
              </button>
            </div>
          </div>
        </section>

        {/* SECTIONS 01–04 — THESIS PILLARS & PORTFOLIO GRIDS */}
        {THESIS_SECTIONS.map((sec, idx) => (
          <section
            key={sec.id}
            id={sec.id}
            aria-label={sec.title}
            data-webgl-section={sec.webglKey}
            data-section-num={String(idx + 1)}
            className={`${sec.gradientClass} w-full px-4 md:px-6 py-[16vh]`}
          >
            {/* Asymmetric Thesis Copy Block (alternating Left / Right) */}
            <div className="min-h-[70vh] site-grid content-center mb-[18vh]">
              <div
                className={
                  sec.align === "left"
                    ? "col-span-12 md:col-start-3 md:col-span-10"
                    : "col-span-12 md:col-start-21 md:col-span-9"
                }
              >
                <h2 className="font-mono font-medium text-[0.95rem] md:text-[1rem] tracking-[0.03em] leading-none uppercase text-[#090b11] mb-4 flex items-center gap-3">
                  <span className="text-[#090b11]/45">{sec.index}</span>
                  <span>{sec.title}</span>
                </h2>
                <p className="font-sans font-medium text-[1.45rem] md:text-[2rem] leading-[1.2] tracking-[-0.01em] text-[#090b11]/85">
                  {sec.copy}
                </p>
              </div>
            </div>

            {/* 4-Column Staggered Notched Card Grid */}
            <div className="site-grid">
              <div className="col-span-12 md:col-start-5 md:col-span-24 lg:col-start-6 lg:col-span-22">
                <StaggeredCardGrid companies={sec.companies} />
              </div>
            </div>
          </section>
        ))}

        {/* SECTION 05 — WHO WE ARE & CIRCULAR ROTATING TEAM DIAL */}
        <section
          id="section-4"
          aria-label="Team"
          data-webgl-section="team"
          data-section-num="5"
          className="gradient-team w-full pt-[20vh] pb-28"
        >
          <div className="px-4 md:px-6 site-grid mb-20">
            <div className="col-span-12 md:col-start-3 md:col-span-10">
              <h2 className="font-mono font-medium text-[0.95rem] md:text-[1rem] tracking-[0.03em] leading-none uppercase text-[#090b11] mb-4 flex items-center gap-3">
                <span className="text-[#090b11]/45">05</span>
                <span>Who We Are</span>
              </h2>
              <p className="font-sans font-medium text-[1.45rem] md:text-[2rem] leading-[1.2] tracking-[-0.01em] text-[#090b11]/85">
                We are a small and equal partnership based in the US and Europe,
                founded in 2016, managing $500M in AuM, and deploying our third
                fund. BlueYard invests $500K – $5M in pre-seed to Series A
                rounds as a lead or co-lead investor.
              </p>
            </div>
          </div>

          {/* Scroll-Driven Circular Rotating Team Wheel */}
          <TeamDial />

          {/* Bottom Back-to-Top & Footer Links */}
          <div className="px-4 md:px-6 pt-16 site-grid items-center gap-y-8 border-t border-[#090b11]/10">
            <div className="col-span-12 md:col-start-3 md:col-span-14 flex flex-wrap items-center gap-6 font-mono text-[0.8rem] uppercase tracking-[0.04em] text-[#090b11]/70">
              <span>© BlueYard Capital</span>
              <Link href="/manifesto" className="button-underline text-[#090b11]">
                Manifesto
              </Link>
              <Link href="/legal" className="button-underline text-[#090b11]">
                Legal Notice
              </Link>
              <a
                href="https://x.com/blueyard"
                target="_blank"
                rel="noreferrer"
                className="button-underline text-[#090b11]"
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
                <span className="font-mono text-[0.85rem] font-medium uppercase tracking-[0.05em] text-[#090b11]">
                  Back to top
                </span>
                <span className="w-[48px] h-[48px] bg-white border border-[#090b11]/25 flex items-center justify-center text-[#090b11] group-hover:bg-[#090b11] group-hover:text-white transition-colors">
                  <ArrowUpIcon className="w-4 h-4" />
                </span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* 4. FIXED CHROME: Bottom-Left Section Odometer (01..05 / 05) */}
      <aside
        aria-label="Section Progress"
        className={`fixed bottom-4 left-4 md:bottom-6 md:left-6 z-30 flex items-stretch bg-white/15 backdrop-blur-xs border border-[#090b11]/20 transition-all duration-500 ${
          activeSectionNum > 0
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-4 pointer-events-none"
        }`}
      >
        <div className="flex items-baseline gap-1.5 px-4 py-2 text-[#090b11]">
          <div className="h-[3.75rem] overflow-hidden leading-none">
            <div
              className="transition-transform duration-500"
              style={{
                transform: `translateY(-${Math.max(0, activeSectionNum - 1) * 3.75}rem)`,
                transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              {["01", "02", "03", "04", "05"].map((num) => (
                <div
                  key={num}
                  className="h-[3.75rem] flex items-center font-mono font-light text-[3.75rem] tracking-[-0.03em] leading-none"
                >
                  {num}
                </div>
              ))}
            </div>
          </div>
          <span className="font-mono font-medium text-[0.875rem] text-[#090b11]/55">
            / 05
          </span>
        </div>

        {/* Stacked Up / Down Section Stepper Buttons */}
        <div className="flex flex-col w-[38px] border-l border-[#090b11]/25">
          <button
            type="button"
            aria-label="Previous section"
            onClick={() => stepSection(-1)}
            className="flex-1 flex items-center justify-center text-[#090b11] hover:bg-[#090b11]/85 hover:text-white transition-colors border-b border-[#090b11]/20 cursor-pointer"
          >
            <ChevronIcon direction="up" />
          </button>
          <button
            type="button"
            aria-label="Next section"
            onClick={() => stepSection(1)}
            className="flex-1 flex items-center justify-center text-[#090b11] hover:bg-[#090b11]/85 hover:text-white transition-colors cursor-pointer"
          >
            <ChevronIcon direction="down" />
          </button>
        </div>
      </aside>

      {/* 5. FIXED CHROME: Bottom-Right Live News Ticker Bar */}
      <div className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-30 flex items-center max-w-[calc(100vw-2rem)]">
        <div
          className={`flex items-center overflow-hidden transition-all duration-500 ${
            tickerOpen ? "max-w-[26rem] sm:max-w-[34rem] opacity-100" : "max-w-0 opacity-0"
          }`}
        >
          {/* #F92413 Live Pill with pulsing 6px white dot */}
          <div className="h-[36px] px-3 bg-[#f92413] text-white flex items-center gap-2 shrink-0">
            <span className="relative flex w-1.5 h-1.5">
              <span className="live-dot-ring absolute inset-0 rounded-full bg-white" />
              <span className="relative w-1.5 h-1.5 rounded-full bg-white" />
            </span>
            <span className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.06em] leading-none">
              live
            </span>
          </div>

          {/* White Marquee Strip */}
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

        {/* 36x36 Bordered Toggle Button (+ / ×) */}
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

      {/* 6. Interactive Rive Runtime Widget */}
      {riveOpen && <RiveBadge onClose={() => setRiveOpen(false)} />}
    </div>
  );
}
