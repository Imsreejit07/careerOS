"use client";

import { useEffect, useState } from "react";
import { cn, scoreColor } from "@/lib/utils";

interface ScoreRingProps {
  score: number;
  label?: string;
  size?: number;
  className?: string;
}

/** Animated circular score gauge used for ATS / match / health scores. */
export function ScoreRing({
  score,
  label,
  size = 120,
  className,
}: ScoreRingProps) {
  const [displayed, setDisplayed] = useState(0);
  const clamped = Math.max(0, Math.min(100, score));

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const duration = 900;
    const animate = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayed(Math.round(eased * clamped));
      if (t < 1) raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [clamped]);

  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (displayed / 100) * circumference;

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          className="fill-none stroke-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={cn(
            "fill-none transition-colors",
            scoreColor(clamped).replace("text-", "stroke-")
          )}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span
          className={cn(
            "text-2xl font-bold tabular-nums",
            scoreColor(clamped)
          )}
        >
          {displayed}
        </span>
        {label && (
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
