"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const CLICK_WORDS = [
  "💥 BAM!",
  "🥞 YUM!",
  "✨ POP!",
  "⚡ WOW!",
  "🔥 FRESH!",
  "🥤 SIP!",
];

interface ClickBurst {
  id: number;
  x: number;
  y: number;
  word: string;
}

export function RetroCursorAndPopups() {
  const shouldReduceMotion = useReducedMotion();
  const [finePointer, setFinePointer] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [isHoveringInteractive, setIsHoveringInteractive] = useState(false);
  const [bursts, setBursts] = useState<ClickBurst[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(pointer: fine)");
    setFinePointer(mq.matches);

    const onMediaChange = (e: MediaQueryListEvent) => setFinePointer(e.matches);
    mq.addEventListener?.("change", onMediaChange);

    const onMouseMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      setHasMoved(true);
      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest?.(
          'a, button, input, select, textarea, label, [role="button"], .cursor-pointer'
        )
      );
      setIsHoveringInteractive(interactive);
    };

    const onMouseLeave = () => {
      setHasMoved(false);
    };

    const onClick = (e: MouseEvent) => {
      if (shouldReduceMotion) return;
      const x = e.clientX;
      const y = e.clientY;
      // Skip synthetic keyboard-triggered 0,0 clicks
      if (x === 0 && y === 0) return;

      const word = CLICK_WORDS[Math.floor(Math.random() * CLICK_WORDS.length)];
      const id = Date.now() + Math.random();

      setBursts((prev) => [...prev.slice(-3), { id, x, y, word }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((item) => item.id !== id));
      }, 700);
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);
    window.addEventListener("click", onClick, { passive: true });

    return () => {
      mq.removeEventListener?.("change", onMediaChange);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("click", onClick);
    };
  }, [shouldReduceMotion]);

  return (
    <>
      {/* Demo-matched retro cursor overlay (desktop fine-pointer only) */}
      {finePointer && hasMoved && !shouldReduceMotion && (
        <>
          <motion.div
            aria-hidden="true"
            data-testid="retro-cursor-ring"
            animate={{
              x: pos.x - (isHoveringInteractive ? 20 : 12),
              y: pos.y - (isHoveringInteractive ? 20 : 12),
              width: isHoveringInteractive ? 40 : 24,
              height: isHoveringInteractive ? 40 : 24,
              backgroundColor: isHoveringInteractive ? "#FF2A55" : "#FFE15D",
              scale: isHoveringInteractive ? 1.15 : 1,
            }}
            transition={{
              type: "spring",
              damping: 28,
              stiffness: 450,
              mass: 0.2,
            }}
            className="fixed top-0 left-0 pointer-events-none z-[9998] rounded-full border-2 border-black flex items-center justify-center font-mono font-black select-none"
          >
            {isHoveringInteractive && (
              <span className="text-[10px] leading-none text-white select-none">✦</span>
            )}
          </motion.div>

          <div
            aria-hidden="true"
            data-testid="retro-cursor-dot"
            style={{ left: pos.x, top: pos.y }}
            className="fixed top-0 left-0 w-2.5 h-2.5 bg-black rounded-full pointer-events-none z-[9999] select-none -translate-x-1/2 -translate-y-1/2"
          />
        </>
      )}

      {/* Demo-matched retro comic word burst on click */}
      <AnimatePresence>
        {bursts.map((burst) => (
          <motion.div
            key={burst.id}
            aria-hidden="true"
            data-testid="click-word-burst"
            style={{ left: burst.x, top: burst.y }}
            initial={{ opacity: 1, scale: 0.6, y: 0 }}
            animate={{ opacity: 0, scale: 1.3, y: -30 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
            className="fixed pointer-events-none z-[9999] -translate-x-1/2 -translate-y-1/2"
          >
            <span className="inline-block px-2.5 py-0.5 bg-[#FFE15D] text-black border-2 border-black font-mono font-black text-xs uppercase tracking-wider rounded-md shadow-[3px_3px_0px_#000] -rotate-6 whitespace-nowrap">
              {burst.word}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </>
  );
}
