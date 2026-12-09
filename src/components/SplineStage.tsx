"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";

const Spline = dynamic(() => import("@splinetool/react-spline"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <span className="font-mono text-xs uppercase tracking-[0.06em] text-[#090b11]/60 animate-pulse">
        Loading Spline 3D Scene...
      </span>
    </div>
  ),
});

export const SPLINE_PRESETS = [
  {
    id: "scroll",
    label: "Spline Orb / Scroll",
    url: "https://prod.spline.design/LEvjG3OETYd2GsRw/scene.splinecode",
  },
  {
    id: "cursor",
    label: "Spline Interactive",
    url: "https://prod.spline.design/FVZWbQH2B6ndj9UU/scene.splinecode",
  },
  {
    id: "hero",
    label: "Spline Studio Demo",
    url: "https://prod.spline.design/6Wq1Q7YGyM-iab9i/scene.splinecode",
  },
] as const;

export function SplineStage({
  sceneUrl,
  onSceneLoad,
}: {
  sceneUrl: string;
  onSceneLoad?: () => void;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-gradient-to-br from-[#fff6f4] via-[#ffe6dc] to-[#eef0ff]">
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
