"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * Opacity-only Route Transition
 * Uses opacity (never CSS transform / will-change: transform) so fixed elements
 * like Navbar and SpatialChapterRail remain permanently pinned to the viewport.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <>{children}</>;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
