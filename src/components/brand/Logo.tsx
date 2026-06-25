"use client";

import React from "react";

interface LogoProps {
  className?: string;
  iconClassName?: string;
  iconOnly?: boolean;
}

export function Logo({ className = "", iconClassName = "h-8 w-8", iconOnly = false }: LogoProps) {
  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Precision Vector Reconstructed CareerOS Logo */}
      <svg
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconClassName}
      >
        {/* Core Diamond Ribbon Structure */}
        {/* Background glow shadow inside SVG */}
        <defs>
          <linearGradient id="greenGrad" x1="40" y1="40" x2="160" y2="160" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#5ed29c" />
            <stop offset="100%" stopColor="#2e855c" />
          </linearGradient>
          <linearGradient id="silverGrad" x1="40" y1="160" x2="160" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#a3a3a3" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.4" />
          </linearGradient>
          <filter id="glow" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Silver Ribbon - Left and Bottom section */}
        <path
          d="M 50 100 L 100 150 L 70 180 L 20 130 Z"
          fill="url(#silverGrad)"
          opacity="0.9"
        />
        <path
          d="M 50 100 L 100 50 L 130 80 L 100 110 L 85 95 L 100 80 L 80 60 L 50 90 Z"
          fill="url(#silverGrad)"
        />

        {/* Green Ribbon - Top and Right section */}
        <path
          d="M 100 50 L 150 100 L 120 130 L 100 110 L 115 95 L 130 110 L 150 90 L 100 40 Z"
          fill="url(#greenGrad)"
        />
        <path
          d="M 100 150 L 150 100 L 180 130 L 130 180 Z"
          fill="url(#greenGrad)"
        />

        {/* Overlapping joint highlights */}
        <path
          d="M 100 50 L 80 70 L 100 90 L 120 70 Z"
          fill="url(#greenGrad)"
          opacity="0.85"
        />
        <path
          d="M 100 150 L 120 130 L 100 110 L 80 130 Z"
          fill="url(#greenGrad)"
        />

        {/* Signature Green Dot Node on the right */}
        <circle
          cx="155"
          cy="100"
          r="16"
          fill="#5ed29c"
          filter="url(#glow)"
        />
      </svg>

      {!iconOnly && (
        <span className="font-display text-xl font-bold tracking-tight text-white flex items-center">
          Career<span className="text-[#5ed29c] font-semibold">OS</span>
        </span>
      )}
    </div>
  );
}
