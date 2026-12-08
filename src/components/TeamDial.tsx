"use client";

import React, { useEffect, useRef, useState } from "react";
import { TEAM_MEMBERS } from "@/data/blueyardData";

/**
 * Scroll-driven Circular Rotating Team Dial (.js-team-list):
 * Sticky viewport-height stage with 20 team members arranged on a radial wheel
 * spaced at 11deg intervals, rotating smoothly with scroll progress.
 */
export function TeamDial() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollAngle, setScrollAngle] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  const stepDeg = 11;
  const maxAngle = (TEAM_MEMBERS.length - 1) * stepDeg;

  useEffect(() => {
    const onScroll = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      const angle = progress * maxAngle;
      setScrollAngle(angle);
      const idx = Math.min(
        TEAM_MEMBERS.length - 1,
        Math.max(0, Math.round(angle / stepDeg))
      );
      setActiveIndex(idx);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [maxAngle]);

  const jumpToMember = (idx: number) => {
    const el = containerRef.current;
    if (!el) return;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetTop = el.offsetTop + (idx / (TEAM_MEMBERS.length - 1)) * scrollable;
    window.scrollTo({ top: targetTop, behavior: "smooth" });
  };

  const activeMember = TEAM_MEMBERS[activeIndex];

  return (
    <div
      ref={containerRef}
      className="js-team-list relative w-full"
      style={{ height: "3400px" }}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center">
        {/* Left-edge circular rotating radial wheel */}
        <div
          className="relative h-full w-full flex items-center"
          style={{ perspective: "1000px" }}
        >
          {/* Decorative circular dial arc on the left */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute left-[-18vw] top-1/2 -translate-y-1/2 w-[36vw] h-[36vw] rounded-full border border-[#090b11]/12 pointer-events-none"
          />

          {/* Radial rotating spokes */}
          <div
            className="absolute left-[-14vw] md:left-[-10vw] top-1/2 w-[62vw] h-0"
            style={{
              transform: `translateY(-50%) rotate(${-scrollAngle}deg)`,
              transition: "transform 0.08s linear",
            }}
          >
            {TEAM_MEMBERS.map((member, idx) => {
              const itemDeg = idx * stepDeg;
              const diffDeg = Math.abs(itemDeg - scrollAngle);
              const opacity = Math.max(0.08, 1 - diffDeg / 52);
              const isFocused = idx === activeIndex;

              return (
                <button
                  key={member.name}
                  type="button"
                  onClick={() => jumpToMember(idx)}
                  style={{
                    transform: `rotate(${itemDeg}deg)`,
                    transformOrigin: "0% 50%",
                    opacity,
                  }}
                  className="absolute left-0 top-0 -translate-y-1/2 flex items-center gap-3 pl-[18vw] md:pl-[20vw] text-left whitespace-nowrap cursor-pointer transition-opacity duration-150"
                >
                  <span className="font-mono text-[0.75rem] tracking-[0.04em] text-[#090b11]/45 w-6">
                    {(idx + 1).toString().padStart(2, "0")}
                  </span>
                  <span
                    className={`font-sans text-[1.45rem] md:text-[2.1rem] tracking-[-0.02em] leading-none transition-colors ${
                      isFocused ? "text-[#090b11] font-medium" : "text-[#090b11]/65 font-normal"
                    }`}
                  >
                    {member.name}
                  </span>
                  <span className="text-sm" aria-label={member.country}>
                    {member.flag}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right-hand active pointer bar showing role & social links */}
          <div className="hidden md:flex absolute right-6 lg:right-10 top-1/2 -translate-y-1/2 w-[38vw] items-center justify-between border-t border-[#090b11]/25 pt-3">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[0.75rem] uppercase tracking-[0.06em] text-[#090b11]/55">
                {activeMember.role}
              </span>
              <span className="font-sans text-[1.15rem] font-medium text-[#090b11]">
                {activeMember.name} ({activeMember.country})
              </span>
            </div>

            <div className="flex items-center gap-3 font-mono text-[0.75rem] uppercase tracking-[0.05em]">
              {activeMember.linkedin && (
                <a
                  href={activeMember.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 bg-white border border-[#090b11]/20 text-[#090b11] hover:bg-[#090b11] hover:text-white transition-colors"
                >
                  IN
                </a>
              )}
              {activeMember.x && (
                <a
                  href={activeMember.x}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 bg-white border border-[#090b11]/20 text-[#090b11] hover:bg-[#090b11] hover:text-white transition-colors"
                >
                  X
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
