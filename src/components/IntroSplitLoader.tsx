"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { motion } from "framer-motion";

type Phase = "boot" | "loading" | "fade" | "crack" | "split" | "reduced" | "done";

const STORAGE_KEY = "stokita_intro_played";
const SPLIT_EASE = [0.76, 0, 0.24, 1] as const;
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const LEFT_CLIP =
  "polygon(0% 0%, 50% 0%, 49.4% 10%, 50.6% 20%, 49.3% 30%, 50.5% 40%, 50% 45%, 49.7% 50%, 50.3% 55%, 50% 60%, 49.4% 70%, 50.6% 80%, 49.5% 90%, 50% 100%, 0% 100%)";

const RIGHT_CLIP =
  "polygon(50% 0%, 100% 0%, 100% 100%, 50% 100%, 49.5% 90%, 50.6% 80%, 49.4% 70%, 50% 60%, 50.3% 55%, 49.7% 50%, 50% 45%, 50.5% 40%, 49.3% 30%, 50.6% 20%, 49.4% 10%)";

const CURTAIN_BG =
  "radial-gradient(circle at 50% 48%, #183628 0%, #10241b 55%, #0a1812 100%)";

const SHARDS = [
  { id: "s1", top: "36%", dx: -34, dy: -22, rot: -28, size: 7 },
  { id: "s2", top: "48%", dx: 38, dy: -12, rot: 34, size: 6 },
  { id: "s3", top: "55%", dx: -28, dy: 24, rot: -42, size: 5 },
  { id: "s4", top: "63%", dx: 30, dy: 20, rot: 26, size: 7 },
] as const;

function StokitaMarkSvg() {
  return (
    <svg viewBox="0 0 100 100" className="w-16 h-16 sm:w-20 sm:h-20" fill="none" aria-hidden="true">
      <path
        d="M14 40C14 21 26 12 45 12H55C73 12 86 24 86 43V46L61 29C53 23.5 42 25.5 36.5 33.5C31 41.5 33 52.5 41 58L47 62C42.5 64.5 36.5 63.5 32 60.5L14 48V40Z"
        fill="#066839"
      />
      <path
        d="M86 60C86 79 74 88 55 88H45C27 88 14 76 14 57V54L39 71C47 76.5 58 74.5 63.5 66.5C69 58.5 67 47.5 59 42L53 38C57.5 35.5 63.5 36.5 68 39.5L86 52V60Z"
        fill="#066839"
      />
    </svg>
  );
}

function StokitaMonogram({ scaleUp }: { scaleUp: boolean }) {
  return (
    <motion.div
      animate={{ scale: scaleUp ? 1.18 : 1 }}
      transition={{ duration: 0.7, ease: SPLIT_EASE }}
      className="relative flex items-center justify-center select-none"
    >
      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] bg-[#fcfbf9] flex items-center justify-center">
        <StokitaMarkSvg />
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
    const tFade = window.setTimeout(() => setPhase("fade"), 520);
    const tCrack = window.setTimeout(() => setPhase("crack"), 660);
    const tSplit = window.setTimeout(() => setPhase("split"), 910);
    const tDone = window.setTimeout(finish, 1620);

    return () => {
      window.clearTimeout(tFade);
      window.clearTimeout(tCrack);
      window.clearTimeout(tSplit);
      window.clearTimeout(tDone);
    };
  }, [clearBootFlag, finish]);

  useEffect(() => {
    const active =
      phase === "loading" ||
      phase === "fade" ||
      phase === "crack" ||
      phase === "split" ||
      phase === "reduced";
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

  const showOverlay =
    phase === "loading" ||
    phase === "fade" ||
    phase === "crack" ||
    phase === "split" ||
    phase === "reduced";
  const isIntact = phase === "loading" || phase === "fade";
  const heroScale = phase === "loading" || phase === "fade" || phase === "crack" ? 0.97 : 1;
  const heroOpacity = phase === "loading" || phase === "fade" ? 0.9 : 1;
  const leftX = phase === "crack" ? "-14px" : phase === "split" ? "-105%" : "0%";
  const rightX = phase === "crack" ? "14px" : phase === "split" ? "105%" : "0%";

  return (
    <>
      {phase === "boot" && (
        <div
          aria-hidden="true"
          style={{ background: CURTAIN_BG }}
          className="intro-curtain-boot fixed inset-0 z-50 items-center justify-center"
        >
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] bg-[#fcfbf9] flex items-center justify-center">
            <StokitaMarkSvg />
          </div>
        </div>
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
          {phase === "reduced" ? (
            <motion.div
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              style={{ background: CURTAIN_BG }}
              className="fixed inset-0 flex flex-col items-center justify-center"
            >
              <StokitaMonogram scaleUp={false} />
            </motion.div>
          ) : (
            <>
              {isIntact ? (
                <div
                  style={{ background: CURTAIN_BG }}
                  className="fixed inset-0 flex items-center justify-center"
                >
                  <StokitaMonogram scaleUp={false} />
                </div>
              ) : (
                <>
                  <motion.div
                    initial={{ x: "0%" }}
                    animate={{ x: leftX }}
                    transition={{
                      duration: phase === "split" ? 0.7 : 0.24,
                      ease: SPLIT_EASE,
                    }}
                    style={{
                      clipPath: LEFT_CLIP,
                      WebkitClipPath: LEFT_CLIP,
                      background: CURTAIN_BG,
                    }}
                    className="fixed inset-0 flex items-center justify-center will-change-transform"
                  >
                    <StokitaMonogram scaleUp={phase === "split"} />
                  </motion.div>

                  <motion.div
                    initial={{ x: "0%" }}
                    animate={{ x: rightX }}
                    transition={{
                      duration: phase === "split" ? 0.7 : 0.24,
                      ease: SPLIT_EASE,
                    }}
                    style={{
                      clipPath: RIGHT_CLIP,
                      WebkitClipPath: RIGHT_CLIP,
                      background: CURTAIN_BG,
                    }}
                    className="fixed inset-0 flex items-center justify-center will-change-transform"
                  >
                    <StokitaMonogram scaleUp={phase === "split"} />
                  </motion.div>
                </>
              )}

              {isIntact && (
                <>
                  <motion.div
                    initial={{ opacity: 1 }}
                    animate={{ opacity: phase === "loading" ? 1 : 0 }}
                    transition={{ duration: 0.11 }}
                    className="pointer-events-none fixed inset-x-0 top-8 sm:top-10 flex justify-center"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-[0.38em] text-[#fcfbf9]/55">
                      STOKITA
                    </p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 1 }}
                    animate={{ opacity: phase === "loading" ? 1 : 0 }}
                    transition={{ duration: 0.11 }}
                    className="pointer-events-none fixed inset-x-0 top-1/2 mt-20 sm:mt-22 flex flex-col items-center gap-3"
                  >
                    <div className="h-[2px] w-28 sm:w-36 rounded-full bg-[#fcfbf9]/15 overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                        style={{ transformOrigin: "left center" }}
                        className="h-full w-full bg-gradient-to-r from-[#066839] via-[#159259] to-[#dfb15b]"
                      />
                    </div>
                  </motion.div>
                </>
              )}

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
