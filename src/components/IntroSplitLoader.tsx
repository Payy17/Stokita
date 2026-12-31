"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { motion } from "framer-motion";

type Phase = "idle" | "loading" | "crack" | "split" | "reduced" | "done";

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

function StokitaSealEmblem({ scaleUp }: { scaleUp: boolean }) {
  return (
    <motion.div
      animate={{ scale: scaleUp ? 1.18 : 1 }}
      transition={{ duration: 0.7, ease: SPLIT_EASE }}
      className="relative flex flex-col items-center justify-center select-none"
    >
      <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#066839] shadow-[0_20px_50px_-14px_rgba(0,0,0,0.65)] ring-1 ring-[#fcfbf9]/15 flex items-center justify-center">
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="52"
            stroke="#fcfbf9"
            strokeOpacity="0.22"
            strokeWidth="1.25"
            strokeDasharray="3 4"
          />
          <rect x="28" y="28" width="64" height="64" rx="20" fill="#fcfbf9" fillOpacity="0.12" />
          <path
            d="M46 42C41.58 42 38 45.58 38 50C38 53 39.6 55.6 42.1 57.1L67.6 72.8C69.9 74.2 71.4 76.7 71.4 79.3C71.4 83.72 67.82 87.3 63.4 87.3H55.4C50.98 87.3 47.4 83.72 47.4 79.3"
            stroke="#fcfbf9"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <path
            d="M74 78C78.42 78 82 74.42 82 70C82 67 80.4 64.4 77.9 62.9L52.4 47.2C50.1 45.8 48.6 43.3 48.6 40.7C48.6 36.28 52.18 32.7 56.6 32.7H64.6C69.02 32.7 72.6 36.28 72.6 40.7"
            stroke="#fcfbf9"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <line
            x1="60"
            y1="10"
            x2="60"
            y2="110"
            stroke="#0a1a13"
            strokeOpacity="0.28"
            strokeWidth="1"
          />
        </svg>
      </div>
    </motion.div>
  );
}

export function IntroSplitLoader({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<Phase>("idle");

  const finish = useCallback(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {}
    setPhase("done");
  }, []);

  useIsomorphicLayoutEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const forceReplay = params.get("replay") === "1";
    let played = false;
    try {
      played = sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {}

    if (played && !forceReplay) {
      setPhase("done");
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setPhase("reduced");
      const timer = window.setTimeout(finish, 140);
      return () => window.clearTimeout(timer);
    }

    setPhase("loading");
    const tCrack = window.setTimeout(() => setPhase("crack"), 650);
    const tSplit = window.setTimeout(() => setPhase("split"), 900);
    const tDone = window.setTimeout(finish, 1620);

    return () => {
      window.clearTimeout(tCrack);
      window.clearTimeout(tSplit);
      window.clearTimeout(tDone);
    };
  }, [finish]);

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
              <StokitaSealEmblem scaleUp={false} />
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
                <p className="absolute top-8 sm:top-10 inset-x-0 text-center text-[11px] font-bold uppercase tracking-[0.38em] text-[#fcfbf9]/45">
                  STOKITA
                </p>
                <StokitaSealEmblem scaleUp={phase === "split"} />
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
                <p className="absolute top-8 sm:top-10 inset-x-0 text-center text-[11px] font-bold uppercase tracking-[0.38em] text-[#fcfbf9]/45">
                  STOKITA
                </p>
                <StokitaSealEmblem scaleUp={phase === "split"} />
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
