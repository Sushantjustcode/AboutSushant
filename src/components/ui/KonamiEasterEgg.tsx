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
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] paper !rounded-[4px] p-4 sm:p-5 border-2 border-ink flex items-center gap-4 max-w-[90vw] sm:max-w-md animate-in fade-in slide-in-from-bottom-6 duration-300"
      style={{
        background: "#fbf7ee",
        boxShadow: "4px 4px 0 rgba(42,40,49,0.22)",
      }}
    >
      <div className="w-10 h-10 rounded-[3px] bg-butter border border-ink/25 flex items-center justify-center font-mono text-xs font-bold text-ink shrink-0">
        +30
      </div>
      <div className="min-w-0 flex-1">
        <span className="font-display font-bold text-sm sm:text-base text-ink block">
          Konami Code Activated
        </span>
        <p className="font-sans text-xs text-ink-soft mt-0.5">
          Dual craftsman mode unlocked: MERN engineering + 3D atmospheric worldcraft.
        </p>
      </div>
      <button
        type="button"
        onClick={() => setTriggered(false)}
        className="w-7 h-7 rounded-[3px] border border-ink/20 bg-cream hover:bg-ink hover:text-ivory text-ink-soft text-xs flex items-center justify-center transition-colors cursor-pointer"
        aria-label="Dismiss easter egg notification"
      >
        ✕
      </button>
    </div>
  );
}
