"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import type { WebGLThemeKey } from "./BlueYardWebGL";

const Spline = dynamic(() => import("@splinetool/react-spline"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <span className="font-mono text-xs uppercase tracking-[0.06em] text-[#090b11]/60 animate-pulse">
        Loading Spline 3D Sphere...
      </span>
    </div>
  ),
});

export const SPLINE_PRESETS = [
  {
    id: "particle-sphere",
    label: "3D Particle Sphere",
    url: "https://prod.spline.design/Klk6kydm2OqssauT/scene.splinecode",
    darkStage: true,
  },
  {
    id: "cursor",
    label: "Interactive 3D",
    url: "https://prod.spline.design/FVZWbQH2B6ndj9UU/scene.splinecode",
    darkStage: false,
  },
  {
    id: "hero",
    label: "Studio Glass 3D",
    url: "https://prod.spline.design/6Wq1Q7YGyM-iab9i/scene.splinecode",
    darkStage: false,
  },
] as const;

const THEME_BACKDROPS: Record<WebGLThemeKey, string> = {
  landing:
    "radial-gradient(circle at 50% 65%, rgba(255,148,118,0.55) 0%, rgba(212,130,145,0.45) 38%, rgba(28,20,34,0.92) 100%)",
  computing:
    "radial-gradient(circle at 65% 50%, rgba(123,76,226,0.6) 0%, rgba(83,173,239,0.4) 45%, rgba(18,16,38,0.94) 100%)",
  engineering:
    "radial-gradient(circle at 38% 50%, rgba(39,156,251,0.55) 0%, rgba(148,198,234,0.35) 45%, rgba(14,22,38,0.94) 100%)",
  biology:
    "radial-gradient(circle at 65% 50%, rgba(25,201,201,0.55) 0%, rgba(140,234,228,0.32) 45%, rgba(10,30,34,0.94) 100%)",
  crypto:
    "radial-gradient(circle at 35% 50%, rgba(175,127,210,0.58) 0%, rgba(249,170,184,0.38) 45%, rgba(24,14,34,0.94) 100%)",
  team:
    "radial-gradient(circle at 22% 50%, rgba(255,134,244,0.5) 0%, rgba(196,137,250,0.38) 45%, rgba(22,16,32,0.94) 100%)",
};

export function SplineStage({
  sceneUrl,
  activeTheme = "landing",
  onSceneLoad,
}: {
  sceneUrl: string;
  activeTheme?: WebGLThemeKey;
  onSceneLoad?: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const isParticleSphere =
    sceneUrl === SPLINE_PRESETS[0].url;

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden transition-all duration-1000"
      style={{
        background: isParticleSphere
          ? THEME_BACKDROPS[activeTheme]
          : "linear-gradient(135deg, #fff6f4 0%, #ffe8df 50%, #eef0ff 100%)",
      }}
    >
      <div
        className={`w-full h-full transition-opacity duration-700 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      >
        <Spline
          scene={sceneUrl}
          onLoad={() => {
            setLoaded(true);
            onSceneLoad?.();
          }}
          className="w-full h-full"
        />
      </div>
    </div>
  );
}
