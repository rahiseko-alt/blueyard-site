"use client";

import React from "react";
import { useRive, Layout, Fit, Alignment } from "@rive-app/react-canvas";

export function RiveBadge({
  onClose,
}: {
  onClose: () => void;
}) {
  const { RiveComponent } = useRive({
    src: "https://cdn.rive.app/animations/vehicles.riv",
    stateMachines: "bumpy",
    autoplay: true,
    layout: new Layout({
      fit: Fit.Cover,
      alignment: Alignment.Center,
    }),
  });

  return (
    <div className="fixed bottom-16 right-4 md:bottom-20 md:right-6 z-40 w-[260px] bg-white/95 backdrop-blur-md border border-[#090b11]/20 shadow-xl overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#090b11]/12">
        <span className="font-mono text-[0.7rem] font-medium uppercase tracking-[0.06em] text-[#090b11]">
          Rive Runtime (.riv)
        </span>
        <button
          type="button"
          onClick={onClose}
          className="font-mono text-xs text-[#090b11]/60 hover:text-[#090b11] cursor-pointer"
          aria-label="Close Rive widget"
        >
          ×
        </button>
      </div>
      <div className="w-full h-[150px] bg-[#141722]">
        <RiveComponent className="w-full h-full" />
      </div>
      <div className="px-3 py-1.5 font-mono text-[0.65rem] text-[#090b11]/60">
        @rive-app/react-canvas · Click canvas to interact
      </div>
    </div>
  );
}
