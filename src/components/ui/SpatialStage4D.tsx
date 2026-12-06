"use client";

import React, { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";

interface SpatialStage4DProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Restrained Scroll-Driven 3D Perspective Stage
 * Gently settles content into plane as it enters the viewport, with zero decorative blur blobs.
 */
export function SpatialStage4D({
  children,
  className,
}: SpatialStage4DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "center center"],
  });

  const rotateX = useTransform(scrollYProgress, [0, 1], [4, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.985, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [14, 0]);

  return (
    <div ref={containerRef} className={cn("perspective-1200 relative", className)}>
      <motion.div
        style={
          reduceMotion
            ? undefined
            : {
                rotateX,
                scale,
                y,
                transformOrigin: "center top",
              }
        }
        className="relative z-10 will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}
