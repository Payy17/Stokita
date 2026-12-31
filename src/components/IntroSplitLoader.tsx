"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { motion } from "framer-motion";

type Phase = "boot" | "loading" | "crack" | "split" | "reduced" | "done";

const STORAGE_KEY = "stokita_intro_played";
const SPLIT_EASE = [0.76, 0, 0.24, 1] as const;
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const SEAM_POINTS: ReadonlyArray<[number, number]> = [
  [0.5, 0],
  [0.493, 0.08],
  [0.507, 0.16],
  [0.491, 0.25],
  [0.508, 0.34],
  [0.494, 0.43],
  [0.506, 0.51],
  [0.492, 0.6],
  [0.507, 0.69],
  [0.493, 0.78],
  [0.506, 0.87],
  [0.495, 0.94],
  [0.5, 1],
];

const LEFT_PATH =
  `M 0 0 L ${SEAM_POINTS.map(([x, y]) => `${x} ${y}`).join(" L ")} L 0 1 Z`;

const RIGHT_PATH =
  `M 1 0 L 1 1 L ${[...SEAM_POINTS].reverse().map(([x, y]) => `${x} ${y}`).join(" L ")} Z`;

const SHARDS = [
  { id: "s1", top: "36%", dx: -34, dy: -22, rot: -28, size: 7 },
  { id: "s2", top: "48%", dx: 38, dy: -12, rot: 34, size: 6 },
  { id: "s3", top: "55%", dx: -28, dy: 24, rot: -42, size: 5 },
  { id: "s4", top: "63%", dx: 30, dy: 20, rot: 26, size: 7 },
] as const;

function StokitaMonogram({ scaleUp }: { scaleUp: boolean }) {
  return (
    <motion.div
      animate={{ scale: scaleUp ? 1.18 : 1 }}
      transition={{ duration: 0.7, ease: SPLIT_EASE }}
      className="relative flex items-center justify-center select-none"
    >
      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] bg-[#066839] shadow-[0_24px_54px_-16px_rgba(0,0,0,0.7)] ring-1 ring-[#fcfbf9]/18 flex items-center justify-center">
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" fill="none" aria-hidden="true">
          <path
            d="M32 28C32 21.37 37.37 16 44 16H64C67.31 16 70 18.69 70 22V26C70 29.31 67.31 32 64 32H46C43.79 32 42 33.79 42 36C42 37.65 43.02 39.13 44.56 39.72L58.44 45.06C65.4 47.74 70 54.42 70 61.88V64C70 72.84 62.84 80 54 80H32C28.69 80 26 77.31 26 74V70C26 66.69 28.69 64 32 64H52C54.21 64 56 62.21 56 60C56 58.35 54.98 56.87 53.44 56.28L39.56 50.94C32.6 48.26 28 41.58 28 34.12V32C28 29.79 29.79 28 32 28Z"
            fill="#fcfbf9"
          />
        </svg>
      </div>
    </motion.div>
  );
}

export function IntroSplitLoader({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<Phase>("boot");

  const clearBootFlag = useCallback(() => {
    try {
      delete document.documentElement.dataset.introPending;
    } catch {}
  }, []);

  const finish = useCallback(() => {
    clearBootFlag();
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {}
    setPhase("done");
  }, [clearBootFlag]);

  useIsomorphicLayoutEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const forceReplay = params.get("replay") === "1";
    let played = false;
    try {
      played = sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {}

    if (played && !forceReplay) {
      clearBootFlag();
      setPhase("done");
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      clearBootFlag();
      setPhase("reduced");
      const timer = window.setTimeout(finish, 140);
      return () => window.clearTimeout(timer);
    }

    setPhase("loading");
    clearBootFlag();
    const tCrack = window.setTimeout(() => setPhase("crack"), 650);
    const tSplit = window.setTimeout(() => setPhase("split"), 900);
    const tDone = window.setTimeout(finish, 1620);

    return () => {
      window.clearTimeout(tCrack);
      window.clearTimeout(tSplit);
      window.clearTimeout(tDone);
    };
  }, [clearBootFlag, finish]);

  useEffect(() => {
    const active = phase === "loading" || phase === "crack" || phase === "split" || phase === "reduced";
    if (!active) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [phase, finish]);

  const showOverlay = phase === "loading" || phase === "crack" || phase === "split" || phase === "reduced";
  const heroScale = phase === "loading" || phase === "crack" ? 0.97 : 1;
  const heroOpacity = phase === "loading" ? 0.9 : 1;
  const leftX = phase === "crack" ? "-14px" : phase === "split" ? "-105%" : "0%";
  const rightX = phase === "crack" ? "14px" : phase === "split" ? "105%" : "0%";

  return (
    <>
      {phase === "boot" && (
        <div
          aria-hidden="true"
          style={{
            background:
              "radial-gradient(circle at 50% 48%, #183628 0%, #10241b 55%, #0a1812 100%)",
          }}
          className="intro-curtain-boot fixed inset-0 z-50 items-center justify-center"
        />
      )}

      <motion.div
        animate={{ scale: heroScale, opacity: heroOpacity }}
        transition={{ duration: 0.65, ease: SPLIT_EASE }}
        style={{ transformOrigin: "50% 25%" }}
      >
        {children}
      </motion.div>

      {showOverlay && (
        <div
          aria-hidden="true"
          onClick={finish}
          className="fixed inset-0 z-50 overflow-hidden cursor-pointer select-none"
        >
          <svg width="0" height="0" className="absolute">
            <defs>
              <clipPath id="stokita-left-tear" clipPathUnits="objectBoundingBox">
                <path d={LEFT_PATH} />
              </clipPath>
              <clipPath id="stokita-right-tear" clipPathUnits="objectBoundingBox">
                <path d={RIGHT_PATH} />
              </clipPath>
            </defs>
          </svg>

          {phase === "reduced" ? (
            <motion.div
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="fixed inset-0 bg-[#0d1e16] flex flex-col items-center justify-center"
            >
              <StokitaMonogram scaleUp={false} />
            </motion.div>
          ) : (
            <>
              {phase === "loading" && (
                <div
                  style={{
                    background:
                      "radial-gradient(circle at 50% 48%, #183628 0%, #10241b 55%, #0a1812 100%)",
                  }}
                  className="fixed inset-0"
                />
              )}

              <motion.div
                initial={false}
                animate={{ x: leftX }}
                transition={{
                  duration: phase === "split" ? 0.7 : 0.24,
                  ease: SPLIT_EASE,
                }}
                style={{
                  clipPath: "url(#stokita-left-tear)",
                  background:
                    "radial-gradient(circle at 50% 48%, #183628 0%, #10241b 55%, #0a1812 100%)",
                }}
                className="fixed inset-0 flex items-center justify-center will-change-transform"
              >
                <StokitaMonogram scaleUp={phase === "split"} />
              </motion.div>

              <motion.div
                initial={false}
                animate={{ x: rightX }}
                transition={{
                  duration: phase === "split" ? 0.7 : 0.24,
                  ease: SPLIT_EASE,
                }}
                style={{
                  clipPath: "url(#stokita-right-tear)",
                  background:
                    "radial-gradient(circle at 50% 48%, #183628 0%, #10241b 55%, #0a1812 100%)",
                }}
                className="fixed inset-0 flex items-center justify-center will-change-transform"
              >
                <StokitaMonogram scaleUp={phase === "split"} />
              </motion.div>

              <motion.div
                initial={{ opacity: 1 }}
                animate={{ opacity: phase === "loading" ? 1 : 0 }}
                transition={{ duration: 0.16 }}
                className="pointer-events-none fixed inset-x-0 top-8 sm:top-10 flex justify-center"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.38em] text-[#fcfbf9]/50">
                  STOKITA
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 1 }}
                animate={{ opacity: phase === "loading" ? 1 : 0 }}
                transition={{ duration: 0.16 }}
                className="pointer-events-none fixed inset-x-0 top-1/2 mt-20 sm:mt-22 flex flex-col items-center gap-3"
              >
                <div className="h-[2px] w-28 sm:w-36 rounded-full bg-[#fcfbf9]/15 overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    style={{ transformOrigin: "left center" }}
                    className="h-full w-full bg-gradient-to-r from-[#066839] via-[#159259] to-[#dfb15b]"
                  />
                </div>
              </motion.div>

              {(phase === "crack" || phase === "split") &&
                SHARDS.map((shard) => (
                  <motion.span
                    key={shard.id}
                    initial={{ x: 0, y: 0, opacity: 0.9, rotate: 0, scale: 1 }}
                    animate={{
                      x: shard.dx,
                      y: shard.dy,
                      opacity: 0,
                      rotate: shard.rot,
                      scale: 0.5,
                    }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      top: shard.top,
                      width: shard.size,
                      height: shard.size,
                    }}
                    className="pointer-events-none fixed left-1/2 -ml-1 rounded-[2px] bg-[#dfb15b]/80"
                  />
                ))}
            </>
          )}
        </div>
      )}
    </>
  );
}
