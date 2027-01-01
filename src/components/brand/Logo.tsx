"use client";

import React from "react";

interface LogoProps {
  className?: string;
  iconClassName?: string;
  iconOnly?: boolean;
}

/**
 * Proxima abstract geometric mark (no letters or typography inside the icon).
 * Two sweeping orbital arcs intersect around a crisp star beacon.
 */
export function Logo({ className = "", iconClassName = "h-7 w-7", iconOnly = false }: LogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${iconClassName}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="proxima-plate-grad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#12201b" />
            <stop offset="100%" stopColor="#080d0b" />
          </linearGradient>
          <linearGradient id="proxima-arc-grad" x1="10" y1="52" x2="54" y2="12" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#267a56" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#5ed29c" />
            <stop offset="100%" stopColor="#d8f9e9" />
          </linearGradient>
          <linearGradient id="proxima-core-grad" x1="24" y1="18" x2="42" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#9cf0c8" />
            <stop offset="100%" stopColor="#5ed29c" />
          </linearGradient>
        </defs>

        {/* Subtle obsidian frame */}
        <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#proxima-plate-grad)" />
        <rect
          x="2.5"
          y="2.5"
          width="59"
          height="59"
          rx="15.5"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />

        {/* Back orbital ring */}
        <ellipse
          cx="32"
          cy="32"
          rx="21"
          ry="9.5"
          transform="rotate(-32 32 32)"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="1.75"
        />

        {/* Primary trajectory arc */}
        <path
          d="M14.5 41.5C19.5 47.8 31.2 46.2 41.5 38.2C51.2 30.6 54.4 20.4 49.5 14.5"
          stroke="url(#proxima-arc-grad)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Secondary counter-orbit arc */}
        <path
          d="M46 43.2C39.8 47.2 27.6 44.2 19.8 35.8C13.6 29.1 12.2 21.4 16.2 16.8"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Abstract four-point diamond beacon (no letterforms) */}
        <path
          d="M32 16L36.2 27.8L48 32L36.2 36.2L32 48L27.8 36.2L16 32L27.8 27.8L32 16Z"
          fill="url(#proxima-core-grad)"
        />

        {/* Companion orbital node */}
        <circle cx="48.5" cy="15.5" r="3" fill="#5ed29c" />
      </svg>

      {!iconOnly && (
        <span className="font-display text-[1.125rem] font-semibold tracking-[-0.02em] text-white whitespace-nowrap shrink-0">
          Proxima
        </span>
      )}
    </div>
  );
}
