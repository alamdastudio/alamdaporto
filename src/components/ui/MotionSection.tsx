"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface MotionSectionProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  delay?: number;
}

/**
 * Clean Editorial Section Reveal
 * Smoothly glides each section into view once without dimming tall sections
 * or causing scroll-linked 3D jank on mobile viewports.
 */
export function MotionSection({
  children,
  className,
  id,
  delay = 0,
}: MotionSectionProps) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return (
      <section id={id} className={cn("relative overflow-x-clip", className)}>
        {children}
      </section>
    );
  }

  return (
    <section id={id} className={cn("relative overflow-x-clip", className)}>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.99 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.06 }}
        transition={{
          duration: 0.62,
          delay,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </section>
  );
}
