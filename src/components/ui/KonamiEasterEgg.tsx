import { useEffect, useState, useCallback } from "react";
import { sfx } from "@/lib/sfx";

const KONAMI_CODE = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];

export function KonamiEasterEgg() {
  const [triggered, setTriggered] = useState(false);

  const triggerEasterEgg = useCallback(async () => {
    sfx.win();
    setTriggered(true);

    const { default: confetti } = await import("canvas-confetti");

    // Dynamic brand palette confetti blast
    const colors = ["#bdb6d9", "#ecd896", "#bccbad", "#f1c9aa", "#6f66a3", "#2a2831"];

    confetti({
      particleCount: 80,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.7 },
      colors,
    });
    confetti({
      particleCount: 80,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.7 },
      colors,
    });

    setTimeout(() => {
      confetti({
        particleCount: 100,
        spread: 100,
        origin: { y: 0.6 },
        colors,
      });
    }, 250);

    const timer = setTimeout(() => {
      setTriggered(false);
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let index = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const expectedKey = KONAMI_CODE[index].length === 1
        ? KONAMI_CODE[index].toLowerCase()
        : KONAMI_CODE[index];

      if (key === expectedKey) {
        index++;
        if (index === KONAMI_CODE.length) {
          triggerEasterEgg();
          index = 0;
        }
      } else {
        index = 0;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("trigger-konami", triggerEasterEgg);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("trigger-konami", triggerEasterEgg);
    };
  }, [triggerEasterEgg]);

  if (!triggered) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] paper !rounded-2xl p-4 sm:p-5 shadow-2xl border-2 border-lav-deep/40 flex items-center gap-3.5 max-w-[90vw] sm:max-w-md animate-in fade-in slide-in-from-bottom-6 duration-300"
      style={{
        background: "rgba(251,247,238,0.98)",
        boxShadow: "0 20px 40px -10px rgba(42,40,49,0.4), 0 0 20px rgba(189,182,217,0.3)",
      }}
    >
      <div className="w-10 h-10 rounded-xl bg-lav/40 border border-lav/60 flex items-center justify-center text-xl shrink-0 shadow-xs">
        🎮
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-display font-bold text-sm sm:text-base text-ink">
            Konami Code Activated!
          </span>
          <span className="chip !text-[0.62rem] !py-0.2 !px-1.5 font-mono bg-lav/30 font-bold">
            +30 LIVES
          </span>
        </div>
        <p className="font-sans text-xs text-ink-soft mt-0.5">
          Dual craftsman mode unlocked: MERN engineering + 3D atmospheric worldcraft.
        </p>
      </div>
      <button
        type="button"
        onClick={() => setTriggered(false)}
        className="w-7 h-7 rounded-lg bg-cream hover:bg-ink hover:text-ivory text-ink-soft text-xs flex items-center justify-center transition-colors"
        aria-label="Dismiss easter egg notification"
      >
        ✕
      </button>
    </div>
  );
}
