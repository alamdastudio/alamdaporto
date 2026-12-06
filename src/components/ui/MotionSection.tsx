"use client";

import React, { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { cn } from "@/lib/utils";

interface MotionSectionProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  delay?: number;
}

/**
 * 3D / 4D Spatial Scroll Chapter Transition
 * Continuously responds to viewport scroll position along X/Y/Z perspective
 * so moving between page sections feels alive, physical, and fluid.
 */
export function MotionSection({
  children,
  className,
  id,
}: MotionSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    mass: 0.35,
  });

  // 3D spatial arrival (bottom -> center) and subtle recession (center -> top)
  const rotateX = useTransform(smoothProgress, [0, 0.22, 0.82, 1], [6.5, 0, 0, -2.5]);
  const scale = useTransform(smoothProgress, [0, 0.22, 0.85, 1], [0.955, 1, 1, 0.98]);
  const y = useTransform(smoothProgress, [0, 0.22, 0.85, 1], [36, 0, 0, -14]);
  const opacity = useTransform(smoothProgress, [0, 0.16, 0.88, 1], [0.25, 1, 1, 0.85]);

  return (
    <section
      ref={sectionRef}
      id={id}
      className={cn("perspective-1200 relative overflow-x-clip", className)}
    >
      <motion.div
        style={
          reduceMotion
            ? undefined
            : {
                rotateX,
                scale,
                y,
                opacity,
                transformOrigin: "center top",
              }
        }
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </section>
  );
}
