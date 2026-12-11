"use client";

import React, { useState } from "react";
import Image from "next/image";
import plyPlanetLogo from "@/assets/plyplanet-logo.jpg";

interface BrandLoaderProps {
  message?: string;
}

/**
 * Full-screen branded loading indicator featuring an interactive Ply Planet logo ring.
 */
export default function BrandLoader({ message = "Loading..." }: BrandLoaderProps) {
  const [boosted, setBoosted] = useState(false);

  const handleInteract = () => {
    setBoosted(true);
    setTimeout(() => setBoosted(false), 600);
  };

  return (
    <div className="min-h-screen bg-bg-main flex items-center justify-center overflow-hidden relative select-none">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute w-72 h-72 bg-primary/10 rounded-full blur-3xl" />

      <div className="relative flex flex-col items-center gap-5 px-4">
        {/* Interactive rotating logo emblem */}
        <button
          type="button"
          onClick={handleInteract}
          aria-label="Ply Planet Loading"
          className="relative w-28 h-28 flex items-center justify-center group cursor-pointer focus:outline-none"
        >
          {/* Soft expanding pulse ring */}
          <span
            className={`absolute inset-0 rounded-full bg-primary/15 transition-transform duration-500 ${
              boosted ? "scale-125 opacity-0" : "animate-ping opacity-40"
            }`}
            style={{ animationDuration: "2.4s" }}
          />

          {/* Orbiting spinner ring */}
          <span
            className="absolute inset-1 rounded-full border-[3px] border-primary/15 border-t-primary border-r-primary/60 animate-spin transition-all"
            style={{ animationDuration: boosted ? "0.45s" : "1.3s" }}
          />

          {/* Crisp white badge for logo */}
          <span
            className={`relative w-22 h-22 rounded-full border border-border-crm shadow-lg shadow-primary/15 flex items-center justify-center p-3 transition-transform duration-300 group-hover:scale-105 group-active:scale-95 ${
              boosted ? "scale-110" : ""
            }`}
            style={{ backgroundColor: "#ffffff" }}
          >
            <Image
              src={plyPlanetLogo}
              alt="Ply Planet"
              className="w-full h-full object-contain transition-transform duration-300 group-hover:rotate-3"
              priority
            />
          </span>
        </button>

        {/* Brand & status text */}
        <div className="text-center space-y-1">
          <p className="text-sm font-extrabold text-primary tracking-wider uppercase">
            PLY PLANET
          </p>
          <p className="text-xs text-txt-secondary font-medium tracking-wide">
            {message}
          </p>
        </div>

        {/* Progress dots */}
        <div className="flex gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-[bounce_1s_infinite_0ms]" />
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-[bounce_1s_infinite_150ms]" />
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-[bounce_1s_infinite_300ms]" />
        </div>
      </div>
    </div>
  );
}
