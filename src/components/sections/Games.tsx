import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { SectionHead } from "@/components/ui/Iso";
import { revealAll, useScrollScope } from "@/lib/motion";
import { sfx } from "@/lib/sfx";

const TowerStack = lazy(() => import("@/components/games/TowerStack").then((m) => ({ default: m.TowerStack })));
const AppleOfDestiny = lazy(() => import("@/components/games/AppleOfDestiny").then((m) => ({ default: m.AppleOfDestiny })));
const Puzzle = lazy(() => import("@/components/games/Puzzle").then((m) => ({ default: m.Puzzle })));

const CARTS = [
  { id: "stack", n: "01", name: "Tower Stack", kind: "Precision Stack", tone: "var(--color-sage)" },
  { id: "destiny", n: "02", name: "Apple Destiny", kind: "Spear Physics", tone: "var(--color-peach)" },
  { id: "mend", n: "03", name: "Circuit Mend", kind: "Puzzle", tone: "var(--color-lav)" },
] as const;

export function Games() {
  const root = useRef<HTMLElement>(null);
  const consoleRef = useRef<HTMLDivElement>(null);
  const [cart, setCart] = useState<(typeof CARTS)[number]["id"]>("stack");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isNearViewport, setIsNearViewport] = useState(false);

  // Lazy-mount mini-game canvas early (within 1200px) with fixed panel height so page height never jumps mid-scroll
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNearViewport(true);
          io.disconnect();
        }
      },
      { rootMargin: "1200px 0px 1200px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toggleFullscreen = () => {
    sfx.toggle(!isFullscreen);
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (consoleRef.current && !document.fullscreenElement) {
          if (consoleRef.current.requestFullscreen) {
            consoleRef.current.requestFullscreen().catch(() => { });
          }
        }
      } catch { }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => { });
        }
      } catch { }
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
        try {
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => { });
          }
        } catch { }
      }
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen]);

  // Lock body scroll in fullscreen to prevent page jumping during play
  useEffect(() => {
    if (isFullscreen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isFullscreen]);

  useScrollScope(root, ({ root, desktop, gsap }) => {
    if (!desktop) return;
    revealAll(root, "[data-reveal]", gsap);
    gsap.from("[data-console]", {
      y: 80,
      rotationX: 14,
      transformPerspective: 1200,
      opacity: 0,
      duration: 1.1,
      ease: "power3.out",
      scrollTrigger: { trigger: "[data-console]", start: "top 85%", once: true },
    });
  });

  return (
    <section
      ref={root}
      id="play"
      aria-labelledby="play-title"
      className="relative px-2.5 sm:px-6 md:px-10 py-14 sm:py-20 md:py-24"
      style={{ background: "linear-gradient(180deg, transparent, rgba(189,182,217,.26) 30%, rgba(189,182,217,.26) 80%, transparent)" }}
    >
      <div className="mx-auto max-w-[1000px]">
        <SectionHead
          num="06"
          label="Pocket Lab"
          tone="var(--color-sage)"
          title={
            <span id="play-title">
              Pocket <em className="font-light text-lav-deep">Arcade.</em>
            </span>
          }
          kicker="Small rules, clear tactile feedback, and interactive mechanics built from scratch with Canvas and React."
        />

        <div data-console className="mt-8 sm:mt-12 plastic p-2.5 sm:p-6 md:p-7 border border-ink/25" style={{ ["--tone" as string]: "#cfc7e6", borderRadius: 10 }}>
          {/* Cartridges Selection Row + Single Fullscreen Button */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5 sm:mb-5">
            <span className="deboss font-mono text-[0.64rem] font-bold tracking-wider sm:hidden order-1 px-0.5">
              SC-01 ARCADE
            </span>

            {/* Single Fullscreen Button */}
            <button
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
              title={isFullscreen ? "Exit Fullscreen (Esc)" : "Expand to Fullscreen"}
              className="order-1 sm:order-2 key !min-h-[34px] !min-w-0 !py-1.5 !px-2.5 sm:!py-2 sm:!px-3 text-xs items-center gap-1.5 sm:ml-auto"
              style={{ ["--tone" as string]: "var(--color-paper)" }}
            >
              <svg
                className="w-3.5 h-3.5 text-ink"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {isFullscreen ? (
                  <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7" />
                ) : (
                  <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                )}
              </svg>
              <span className="font-mono text-[0.65rem] sm:text-[0.68rem] font-bold uppercase tracking-wider text-ink">
                {isFullscreen ? "Exit" : "Fullscreen"}
              </span>
            </button>

            <div
              role="tablist"
              aria-label="Choose a game"
              className="order-2 sm:order-1 w-full sm:w-auto grid grid-cols-3 sm:flex sm:flex-wrap gap-1.5 sm:gap-2.5"
            >
              {CARTS.map((c) => (
                <button
                  key={c.id}
                  role="tab"
                  id={`tab-${c.id}`}
                  aria-selected={cart === c.id}
                  aria-controls="game-panel"
                  onClick={() => {
                    setCart(c.id);
                    sfx.tab();
                  }}
                  className={`key !min-w-0 !items-start !flex-col !gap-0 text-left !px-2.5 sm:!px-4 !py-1.5 sm:!py-2.5 !rounded-[4px] ${cart === c.id ? "ring-1 ring-ink/35" : "opacity-80"
                    }`}
                  style={{ ["--tone" as string]: cart === c.id ? c.tone : "var(--color-paper)" }}
                >
                  <span className="font-mono text-[0.58rem] sm:text-[0.62rem] opacity-65">CART {c.n}</span>
                  <span className="font-display text-xs sm:text-lg font-semibold leading-tight truncate w-full">{c.name}</span>
                  <span className="eyebrow !text-[0.58rem] hidden sm:block">{c.kind}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Screen Console Frame */}
          <div
            ref={consoleRef}
            className={`transition-all duration-300 ${isFullscreen
                ? "fixed inset-0 z-[9999] bg-[#1a1824] p-2.5 sm:p-5 md:p-8 flex flex-col justify-center items-center overflow-y-auto"
                : "rounded-[6px] p-1.5 sm:p-4"
              }`}
            style={
              isFullscreen
                ? { background: "#1b1926" }
                : {
                  background: "#2e2b38",
                  boxShadow: "inset 0 3px 8px rgba(0,0,0,.55)",
                }
            }
          >
            {/* Top Bar when in Fullscreen */}
            {isFullscreen && (
              <div className="w-full max-w-[960px] flex items-center justify-between mb-2 sm:mb-3 px-1 text-white shrink-0">
                <div className="flex items-center gap-3">
                  <span className="font-display font-bold text-sm sm:text-base tracking-tight text-white">
                    {CARTS.find((c) => c.id === cart)?.name}
                  </span>
                  <span className="hidden sm:inline font-mono text-[0.65rem] text-white/60 uppercase tracking-wider">
                    ESC TO EXIT
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="hidden sm:flex gap-1.5">
                    {CARTS.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => {
                          setCart(c.id);
                          sfx.tab();
                        }}
                        className={`px-2.5 py-1 rounded-[4px] text-[0.68rem] font-mono transition-colors ${cart === c.id
                            ? "bg-white text-ink font-bold"
                            : "bg-white/10 text-white/80 hover:bg-white/20"
                          }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={toggleFullscreen}
                    aria-label="Exit Fullscreen"
                    className="key !min-h-[34px] !min-w-0 !py-1 !px-2.5 sm:!py-1.5 sm:!px-3 text-xs flex items-center gap-1 font-bold"
                    style={{ ["--tone" as string]: "var(--color-peach)" }}
                    title="Exit Fullscreen (Esc)"
                  >
                    <span>✕</span>
                    <span className="font-mono text-[0.68rem] uppercase">Exit</span>
                  </button>
                </div>
              </div>
            )}

            <div
              id="game-panel"
              role="tabpanel"
              aria-labelledby={`tab-${cart}`}
              className={`rounded-[4px] p-1.5 sm:p-5 md:p-6 bg-paper flex flex-col overflow-x-hidden transition-all duration-300 ${isFullscreen
                  ? "w-full max-w-[960px] max-h-[90vh] sm:max-h-[86vh] flex-1 border border-white/20 overflow-y-auto"
                  : "min-h-[300px] sm:min-h-[590px]"
                }`}
              style={{ boxShadow: "inset 0 0 0 1px rgba(42,40,49,.12)" }}
            >
              <div className="w-full my-auto">
                <Suspense
                  fallback={
                    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                      <span className="w-8 h-8 border-3 border-ink/20 border-t-lav-deep rounded-full animate-spin" />
                      <span className="font-mono text-xs text-ink-soft">Inserting Cartridge...</span>
                    </div>
                  }
                >
                  {isNearViewport && cart === "stack" && <TowerStack />}
                  {isNearViewport && cart === "destiny" && <AppleOfDestiny />}
                  {isNearViewport && cart === "mend" && <Puzzle />}
                </Suspense>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between px-2">
            <div className="flex gap-1.5" aria-hidden>
              {[...Array(6)].map((_, i) => (
                <span key={i} className="w-1.5 h-8 rounded-full" style={{ background: "rgba(42,40,49,.25)", boxShadow: "inset 0 1px 2px rgba(0,0,0,.4), 0 1px 0 rgba(255,255,255,.5)" }} />
              ))}
            </div>
            <p className="deboss font-mono text-[0.68rem] tracking-widest font-bold">POCKET LAB · SC-01 ARCADE</p>
          </div>
        </div>
      </div>
    </section>
  );
}
