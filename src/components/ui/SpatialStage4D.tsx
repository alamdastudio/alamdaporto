"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface SpatialStage4DProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Subtle Editorial Stage Reveal
 * Smooth entrance without scroll-coupled tilt jitter on mobile touchscreens.
 */
export function SpatialStage4D({
  children,
  className,
}: SpatialStage4DProps) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={cn("relative", className)}>{children}</div>;
  }

  return (
    <div className={cn("relative", className)}>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}
