"use client";

import React, { useState, useEffect } from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-[#070b0a] text-neutral-200 font-sans relative overflow-hidden flex items-center justify-center py-12 px-4 selection:bg-[#5ed29c]/20 selection:text-white">
      {/* Fullscreen Video Background */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {mounted && (
          <video
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover opacity-50"
          >
            <source src="/TensorPix - 720.mp4" type="video/mp4" />
          </video>
        )}

        {/* Gradient overlays matching landing page */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#070b0a] via-[#070b0a]/60 to-[#070b0a]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070b0a] via-transparent to-transparent" />
      </div>

      {/* Grid line overlay */}
      <div className="pointer-events-none absolute inset-0 z-10 flex justify-between px-4 md:px-12 lg:px-24">
        <div className="w-[1px] h-full bg-white/[0.04]" />
        <div className="w-[1px] h-full bg-white/[0.04]" />
      </div>

      {/* Central SVG Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0">
        <div className="w-[450px] h-[450px] rounded-full bg-radial-gradient from-[#5ed29c]/10 via-cyan-500/3 to-transparent blur-[90px]" />
      </div>

      {/* Auth content card wrapper */}
      <div className="relative w-full max-w-md z-20 animate-fade-in">
        {children}
      </div>
    </div>
  );
}
