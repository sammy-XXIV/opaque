"use client";

import React, { useMemo } from "react";

interface GlitchRedactProps {
  children?: React.ReactNode;
  revealed?: boolean;
  proving?: boolean;
  seed?: number;
  variant?: "inline" | "bar" | "block" | "hero";
  label?: string;
  className?: string;
  onClick?: () => void;
}

// Deterministic PRNG so SSR and client hydration always match 100%
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Fragment {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  opacity?: number;
}

function generateGlitchFragments(
  seed: number,
  density: number,
  viewW: number,
  viewH: number
): Fragment[] {
  const rand = mulberry32(seed);
  const frags: Fragment[] = [];

  // Core inset margins so fragments scatter outward into the white canvas
  const padX = Math.round(viewW * 0.08);
  const padY = Math.round(viewH * 0.14);
  const coreX = padX;
  const coreY = padY;
  const coreW = viewW - padX * 2;
  const coreH = viewH - padY * 2;

  // Left & right horizontal scanline comb slices + cyan/magenta chromatic edge ticks
  const edgeRows = Math.max(8, Math.round(density * 1.4));
  for (let i = 0; i < edgeRows; i++) {
    const y = coreY + Math.floor(rand() * coreH);
    const h = rand() > 0.65 ? 2 : 1;

    // Left edge slice
    const leftLen = Math.floor(4 + rand() * (padX * 0.95));
    const leftX = Math.max(1, coreX - leftLen);
    frags.push({ x: leftX, y, w: leftLen + 2, h, fill: "#050505" });

    // Cyan chromatic micro-fringe on some left edges
    if (rand() > 0.68) {
      frags.push({
        x: Math.max(0, leftX - 2),
        y,
        w: Math.max(2, Math.floor(leftLen * 0.35)),
        h: Math.max(1.5, h),
        fill: "#00E5C3",
        opacity: 0.9,
      });
    }

    // Right edge slice
    const rightLen = Math.floor(4 + rand() * (padX * 0.95));
    frags.push({
      x: coreX + coreW - 2,
      y: coreY + Math.floor(rand() * coreH),
      w: rightLen + 2,
      h,
      fill: "#050505",
    });

    // Magenta / cyan micro-fringe on some right edges
    if (rand() > 0.64) {
      const ry = coreY + Math.floor(rand() * coreH);
      frags.push({
        x: coreX + coreW + Math.floor(rand() * 3),
        y: ry,
        w: Math.max(2, Math.floor(rightLen * 0.4)),
        h: 1.5,
        fill: rand() > 0.45 ? "#FF2A85" : "#00E5C3",
        opacity: 0.88,
      });
    }
  }

  // Scattered outer micro-pixels (the signature disintegrating pixel dust)
  const dustCount = Math.max(12, Math.round(density * 2.1));
  for (let i = 0; i < dustCount; i++) {
    const side = rand();
    let x = 0;
    let y = 0;
    if (side < 0.35) {
      // Left scatter
      x = Math.floor(rand() * padX);
      y = Math.floor(rand() * viewH);
    } else if (side < 0.7) {
      // Right scatter
      x = coreX + coreW + Math.floor(rand() * padX);
      y = Math.floor(rand() * viewH);
    } else if (side < 0.85) {
      // Top scatter
      x = coreX + Math.floor(rand() * coreW);
      y = Math.floor(rand() * padY);
    } else {
      // Bottom scatter
      x = coreX + Math.floor(rand() * coreW);
      y = coreY + coreH + Math.floor(rand() * padY);
    }
    const w = rand() > 0.75 ? Math.floor(3 + rand() * 8) : Math.floor(1.5 + rand() * 2.5);
    const h = rand() > 0.8 ? 2 : 1.5;
    frags.push({ x, y, w, h, fill: "#050505" });
  }

  // Subtle white hairline glitch cuts inside the black core near edges
  const cuts = Math.max(4, Math.round(density * 0.5));
  for (let i = 0; i < cuts; i++) {
    const fromLeft = rand() > 0.5;
    const w = Math.floor(6 + rand() * (coreW * 0.14));
    const x = fromLeft ? coreX : coreX + coreW - w;
    const y = coreY + Math.floor(rand() * coreH);
    frags.push({ x, y, w, h: 1, fill: "#FAFAFA", opacity: 0.75 });
  }

  return frags;
}

export function GlitchRedact({
  children,
  revealed = false,
  proving = false,
  seed = 42,
  variant = "bar",
  label,
  className = "",
  onClick,
}: GlitchRedactProps) {
  const dims =
    variant === "hero"
      ? { w: 420, h: 160, density: 28 }
      : variant === "block"
        ? { w: 360, h: 110, density: 22 }
        : variant === "inline"
          ? { w: 160, h: 32, density: 10 }
          : { w: 220, h: 36, density: 14 };

  const fragments = useMemo(
    () => generateGlitchFragments(seed, dims.density, dims.w, dims.h),
    [seed, dims.density, dims.w, dims.h]
  );

  const padX = Math.round(dims.w * 0.08);
  const padY = Math.round(dims.h * 0.14);

  if (revealed) {
    return (
      <span
        onClick={onClick}
        className={`relative inline-flex items-center transition-all duration-200 ${
          onClick ? "cursor-pointer" : ""
        } ${className}`}
      >
        {children}
      </span>
    );
  }

  if (variant === "inline") {
    return (
      <span
        onClick={onClick}
        role={onClick ? "button" : undefined}
        tabIndex={onClick ? 0 : undefined}
        className={`group relative inline-flex items-center justify-center align-baseline select-none ${
          onClick ? "cursor-pointer" : ""
        } ${className}`}
        style={{ minWidth: label ? "5.5rem" : "1.15em", height: "0.92em", transform: "translateY(0.06em)" }}
        title={onClick ? "Click to decrypt locally" : "Encrypted state (euint256)"}
      >
        <svg
          viewBox={`0 0 ${dims.w} ${dims.h}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible pointer-events-none"
          aria-hidden="true"
        >
          <rect
            x={padX}
            y={padY}
            width={dims.w - padX * 2}
            height={dims.h - padY * 2}
            fill="#050505"
          />
          {fragments.map((f, idx) => (
            <rect
              key={idx}
              x={f.x}
              y={f.y}
              width={f.w}
              height={f.h}
              fill={f.fill}
              opacity={f.opacity ?? 1}
            />
          ))}
        </svg>
        {label && (
          <span className="relative z-10 px-3 font-mono text-[10px] tracking-[0.18em] text-neutral-400 uppercase group-hover:text-[#00E5C3] transition-colors">
            {label}
          </span>
        )}
      </span>
    );
  }

  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`group relative select-none overflow-visible ${
        onClick ? "cursor-pointer" : ""
      } ${variant === "hero" ? "py-10 px-8" : variant === "block" ? "py-6 px-6" : "py-2 px-4"} ${className}`}
    >
      {/* Procedural SVG glitch-redaction monolith */}
      <svg
        viewBox={`0 0 ${dims.w} ${dims.h}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible pointer-events-none transition-transform duration-150 group-hover:scale-[1.005]"
        aria-hidden="true"
      >
        {/* Solid pitch-black redacted core */}
        <rect
          x={padX}
          y={padY}
          width={dims.w - padX * 2}
          height={dims.h - padY * 2}
          fill="#050505"
        />
        {/* Disintegrating scanlines, micro-pixels, and RGB chromatic edge ticks */}
        {fragments.map((f, idx) => (
          <rect
            key={idx}
            x={f.x}
            y={f.y}
            width={f.w}
            height={f.h}
            fill={f.fill}
            opacity={f.opacity ?? 1}
          />
        ))}
      </svg>

      {/* Proving / scanning horizontal cyan-magenta sweep */}
      {proving && (
        <div className="pointer-events-none absolute inset-[14%_8%] overflow-hidden z-10">
          <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-[#00E5C3]/35 to-[#FF2A85]/25 animate-scan-sweep" />
        </div>
      )}

      {/* Optional centered cryptographic stamp inside the black block */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center">
        {label ? (
          <span className="font-mono text-[11px] tracking-[0.2em] text-neutral-300 uppercase group-hover:text-white transition-colors">
            {label}
          </span>
        ) : (
          <span className="sr-only">Encrypted redacted content</span>
        )}
        {children && (
          <div className="mt-1.5 text-neutral-400">{children}</div>
        )}
      </div>
    </div>
  );
}
