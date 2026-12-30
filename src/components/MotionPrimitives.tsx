"use client";

import { useEffect, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";

export function AmbientBlobs() {
  const reduced = useReducedMotion();
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
      <motion.div
        className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#d1fae5]/60 blur-3xl"
        animate={reduced ? undefined : { x: [0, 18, 0], y: [0, 14, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-12 -right-24 w-96 h-96 rounded-full bg-[#fde68a]/45 blur-3xl"
        animate={reduced ? undefined : { x: [0, -16, 0], y: [0, 20, 0] }}
        transition={{ duration: 13, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -bottom-24 left-1/3 w-80 h-80 rounded-full bg-[#fed7aa]/40 blur-3xl"
        animate={reduced ? undefined : { x: [0, 14, 0], y: [0, -16, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

export function FloatingArt({
  children,
  className = "",
  amplitude = 6,
  duration = 4.2,
}: {
  children: React.ReactNode;
  className?: string;
  amplitude?: number;
  duration?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      animate={reduced ? undefined : { y: [0, -amplitude, 0] }}
      transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  );
}

export function CountUpValue({
  value,
  mode = "number",
}: {
  value: number;
  mode?: "rupiah" | "percent" | "number";
}) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 0.75,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => controls.stop();
  }, [reduced, value]);

  if (mode === "rupiah") {
    return (
      <>
        {new Intl.NumberFormat("id-ID", {
          style: "currency",
          currency: "IDR",
          maximumFractionDigits: 0,
        }).format(Math.round(display))}
      </>
    );
  }
  if (mode === "percent") {
    return <>{Math.round(display * 10) / 10}%</>;
  }
  return <>{Math.round(display)}</>;
}

export function RevealBlock({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
