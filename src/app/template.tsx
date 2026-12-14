"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * Smooth App Router Page Transition
 * Applies a subtle fade + 8px vertical glide on every route navigation
 * (Home <-> Portfolio Detail <-> Admin) without blocking scroll or interactions.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <>{children}</>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
