"use client";

import React, { useCallback, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface SpatialCard3DProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  intensity?: "subtle" | "medium" | "card";
  glare?: boolean;
  className?: string;
}

const MAX_TILT: Record<NonNullable<SpatialCard3DProps["intensity"]>, number> = {
  subtle: 4.5,
  medium: 7.5,
  card: 11,
};

/**
 * Apple Spatial 3D Interactive Surface
 * - Hardware-accelerated perspective tilt + dynamic specular edge reflection
 * - Automatically stays flat on touch devices & prefers-reduced-motion
 */
export function SpatialCard3D({
  children,
  intensity = "subtle",
  glare = true,
  className,
  style,
  onMouseMove,
  onMouseLeave,
  ...rest
}: SpatialCard3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 20,
    active: false,
  });

  const maxDeg = MAX_TILT[intensity];

  const handleMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      onMouseMove?.(e);
      if (
        typeof window !== "undefined" &&
        (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
          window.matchMedia("(pointer: coarse)").matches)
      ) {
        return;
      }
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;

      setTilt({
        rx: (0.5 - py) * maxDeg * 2,
        ry: (px - 0.5) * maxDeg * 2,
        gx: px * 100,
        gy: py * 100,
        active: true,
      });
    },
    [maxDeg, onMouseMove]
  );

  const handleLeave = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      onMouseLeave?.(e);
      setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
    },
    [onMouseLeave]
  );

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        ...style,
        transform: tilt.active
          ? `perspective(1100px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translate3d(0, -3px, 0)`
          : "perspective(1100px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)",
        transition: tilt.active
          ? "transform 130ms cubic-bezier(0.22, 1, 0.36, 1)"
          : "transform 480ms cubic-bezier(0.22, 1, 0.36, 1)",
        transformStyle: "preserve-3d",
      }}
      className={cn("relative will-change-transform", className)}
      {...rest}
    >
      {children}
      {glare && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(circle 340px at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.16), transparent 65%)`,
          }}
        />
      )}
    </div>
  );
}
