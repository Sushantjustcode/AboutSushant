import { useEffect, useRef, useState } from "react";
import { PROFILE } from "@/data/profile";
import { Magnetic } from "@/components/ui/Magnetic";
import { useScrollScope, smoothScrollTo } from "@/lib/motion";
import { downloadResume } from "@/lib/resume";
import { sfx } from "@/lib/sfx";
import sushantAvatar2 from "@/assets/sushant_2.webp";
import sushantAvatarBlink from "@/assets/sushant_blink.webp";
import sushantAvatarSmile from "@/assets/sushant_smile.webp";

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [isSmiling, setIsSmiling] = useState(false);
  const [enableSecondary, setEnableSecondary] = useState(false);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Defer pre-decoding secondary avatar poses until after the initial render/LCP paint
  useEffect(() => {
    if (typeof window === "undefined") return;
    const idleId = (window.requestIdleCallback || window.setTimeout)(() => {
      setEnableSecondary(true);
      [sushantAvatar2, sushantAvatarBlink, sushantAvatarSmile].forEach((src) => {
        const img = new Image();
        img.src = src;
      });
    }, { timeout: 1200 });

    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(idleId as number);
      else clearTimeout(idleId);
    };
  }, []);

  // Living avatar: frequent crisp blinking + occasional warm smile (always alive)
  useEffect(() => {
    let blinkTimer: ReturnType<typeof setTimeout>;
    let smileTimer: ReturnType<typeof setTimeout>;
    let active = true;

    // Crisp, frequent blinks: every 2.2s to 3.6s, holding shut for 200ms with 30% double-blinks
    const runBlink = () => {
      const delay = Math.random() * 1400 + 2200; // 2.2s - 3.6s
      blinkTimer = setTimeout(() => {
        if (!active || (typeof document !== "undefined" && document.hidden)) return runBlink();

        setIsBlinking(true);
        setTimeout(() => {
          if (!active) return;
          setIsBlinking(false);

          // 30% chance for an expressive double flutter-blink
          if (Math.random() < 0.3) {
            setTimeout(() => {
              if (!active) return;
              setIsBlinking(true);
              setTimeout(() => {
                if (!active) return;
                setIsBlinking(false);
                runBlink();
              }, 170);
            }, 90);
          } else {
            runBlink();
          }
        }, 200);
      }, delay);
    };

    // Occasional gentle smile: every 7s to 12s, lasting ~2.6s
    const runSmile = () => {
      const delay = Math.random() * 5000 + 7000;
      smileTimer = setTimeout(() => {
        if (!active || (typeof document !== "undefined" && document.hidden)) return runSmile();
        setIsSmiling(true);
        setTimeout(() => {
          if (!active) return;
          setIsSmiling(false);
          runSmile();
        }, 2600);
      }, delay);
    };

    // First blink triggers after 1.8s so visitor immediately sees the alive character
    blinkTimer = setTimeout(runBlink, 1800);
    // First gentle smile after 3.8s
    smileTimer = setTimeout(runSmile, 3800);

    return () => {
      active = false;
      clearTimeout(blinkTimer);
      clearTimeout(smileTimer);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    };
  }, []);

  const handlePointerEnter = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") {
      setIsHovered(true);
      sfx.wink();
    }
  };

  const handlePointerLeave = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") {
      setIsHovered(false);
    }
  };

  const handleAvatarClick = () => {
    setIsHovered(true);
    sfx.wink();
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    tapTimerRef.current = setTimeout(() => setIsHovered(false), 1100);
  };

  // 3D Avatar tracks cursor across the entire hero section on desktop with silky smooth easing
  useEffect(() => {
    const heroEl = root.current;
    const cardEl = cardRef.current;
    if (!heroEl || !cardEl || typeof window === "undefined") return;

    const isDesktop = () => window.innerWidth >= 900;
    let raf = 0;

    const move = (e: PointerEvent) => {
      if (!isDesktop()) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = heroEl.getBoundingClientRect();
        const nx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        const ny = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        const rotY = Math.max(-14, Math.min(14, nx * 11));
        const rotX = Math.max(-10, Math.min(10, -ny * 8));
        cardEl.style.transition = "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)";
        cardEl.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      });
    };

    const leave = () => {
      cancelAnimationFrame(raf);
      cardEl.style.transition = "transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)";
      cardEl.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg)";
    };

    heroEl.addEventListener("pointermove", move);
    heroEl.addEventListener("pointerleave", leave);
    return () => {
      heroEl.removeEventListener("pointermove", move);
      heroEl.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, []);

  useScrollScope(root, ({ gsap }) => {
    gsap.from("[data-hero-fade]", {
      y: 28,
      opacity: 0,
      duration: 1.1,
      ease: "power3.out",
      stagger: 0.1,
      delay: 0.2,
    });
    gsap.from(cardRef.current, {
      scale: 0.95,
      opacity: 0,
      duration: 1.2,
      ease: "power3.out",
      delay: 0.3,
    });
  });

  return (
    <section
      ref={root}
      id="top"
      className="relative min-h-[88svh] pt-24 sm:pt-28 pb-12 sm:pb-16 px-4 sm:px-6 md:px-10 flex items-center overflow-hidden"
      aria-labelledby="hero-title"
    >
      <div className="mx-auto w-full max-w-[1200px] grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6 sm:gap-8 lg:gap-14 items-center">
        {/* Block 1: Headline */}
        <div className="order-1 lg:col-start-1">
          <div data-hero-fade className="flex items-center gap-2.5 font-mono text-xs text-ink-soft mb-4 sm:mb-5">
            <span className="inline-block w-2 h-2 bg-lav-deep" aria-hidden />
            <span>{PROFILE.name}</span>
            <span aria-hidden className="text-ink/25">/</span>
            <span>BCA (AI) · Kurukshetra University</span>
          </div>

          <h1
            id="hero-title"
            data-hero-fade
            className="font-display font-semibold leading-[0.98] sm:leading-[0.94] tracking-tight text-[clamp(2.35rem,6vw,4.9rem)] text-ink"
          >
            Software at one bench, <br />
            <span className="font-light italic text-lav-deep">3D worlds at the other.</span>
          </h1>
        </div>

        {/* Block 2: Seamless 3D Character Avatar matching background */}
        <div className="order-2 lg:col-start-2 lg:row-span-2 relative flex items-center justify-center lg:justify-end my-1 sm:my-3 lg:my-0">
          <div
            ref={cardRef}
            onPointerEnter={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
            onClick={handleAvatarClick}
            className="relative w-full max-w-[280px] sm:max-w-[360px] lg:max-w-[420px] aspect-square flex items-center justify-center cursor-pointer select-none"
            title="Sushant · 3D Art Illustration (Tap/Hover to transform pose)"
          >
            {/* Subtle matching background blend behind character */}
            <div
              aria-hidden
              className="absolute inset-4 rounded-full blur-[48px] sm:blur-[64px] pointer-events-none"
              style={{
                background: "radial-gradient(circle, rgba(236,216,150,0.22) 0%, rgba(189,182,217,0.18) 52%, transparent 76%)",
              }}
            />

            {/* Seamless 3D Character Sculpt Container with organic breathing float */}
            <div
              className="relative w-full h-full flex items-center justify-center avatar-breathe"
              style={{
                filter: "drop-shadow(0 16px 28px rgba(42, 40, 49, 0.11))",
              }}
            >
              {/* Variant 1: Calm, confident base pose (High-priority Preloaded LCP) */}
              <img
                data-avatar-layer
                src="/sushant.webp"
                alt="Sushant - 3D Art Illustration"
                width={420}
                height={420}
                fetchPriority="high"
                decoding="sync"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
              />

              {/* Variant 2: Warm smiling pose (Deferred until interaction) */}
              {enableSecondary && (
                <img
                  data-avatar-layer
                  src={sushantAvatarSmile}
                  alt="Sushant - Smiling 3D Illustration"
                  width={420}
                  height={420}
                  loading="lazy"
                  decoding="async"
                  className={`absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-300 ease-in-out select-none ${isSmiling && !isHovered && !isBlinking ? "opacity-100" : "opacity-0"
                    }`}
                />
              )}

              {/* Variant 3: Crisp, noticeable blinking pose (eyes closed) */}
              {enableSecondary && (
                <img
                  data-avatar-layer
                  src={sushantAvatarBlink}
                  alt="Sushant - Blinking 3D Illustration"
                  width={420}
                  height={420}
                  loading="lazy"
                  decoding="async"
                  className={`absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-50 ease-out select-none ${isBlinking && !isHovered ? "opacity-100" : "opacity-0"
                    }`}
                />
              )}

              {/* Variant 4: Playful sculpt with wink (hover / mobile tap) */}
              {enableSecondary && (
                <img
                  data-avatar-layer
                  src={sushantAvatar2}
                  alt="Sushant - Playful 3D Art Illustration"
                  width={420}
                  height={420}
                  loading="lazy"
                  decoding="async"
                  className={`absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-200 ease-in-out select-none ${isHovered ? "opacity-100" : "opacity-0"
                    }`}
                />
              )}
            </div>
          </div>
        </div>

        {/* Block 3: Bio, Disciplines, and Action Buttons */}
        <div className="order-3 lg:col-start-1">
          <p
            data-hero-fade
            className="text-[0.98rem] sm:text-[1.08rem] leading-relaxed text-ink-soft font-normal max-w-[34rem]"
          >
            Hi, I'm <strong className="text-ink font-semibold">{PROFILE.name}</strong>. Full-Stack MERN Developer and Game &amp; 3D Environment Designer pursuing BCA in Artificial Intelligence at Kurukshetra University. I build web applications at one bench and atmospheric 3D environments at the other.
          </p>

          {/* Editorial discipline ledger replacing emoji pill capsules */}
          <dl
            data-hero-fade
            className="mt-5 sm:mt-6 pt-4 border-t border-ink/12 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-xs text-ink"
          >
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-lav" aria-hidden />
              <dd className="font-medium">MERN Stack</dd>
            </div>
            <span aria-hidden className="text-ink/25">|</span>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-sage" aria-hidden />
              <dd className="font-medium">3D Environment Art</dd>
            </div>
            <span aria-hidden className="text-ink/25">|</span>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-butter" aria-hidden />
              <dd className="font-medium">Level Design</dd>
            </div>
          </dl>

          {/* Action Buttons */}
          <div data-hero-fade className="mt-6 sm:mt-8 flex flex-wrap items-center gap-3">
            <Magnetic>
              <button
                type="button"
                className="key key-ink !px-5 sm:!px-6 !py-2.5 sm:!py-3 text-sm sm:text-base"
                onClick={() => {
                  sfx.click("primary");
                  smoothScrollTo("#about");
                }}
              >
                <span>Explore Workshop</span>
                <span aria-hidden>↓</span>
              </button>
            </Magnetic>

            <Magnetic>
              <button
                type="button"
                className="key key-butter !px-5 sm:!px-6 !py-2.5 sm:!py-3 text-sm sm:text-base"
                onClick={() => {
                  sfx.click("primary");
                  downloadResume();
                }}
              >
                <span aria-hidden>↓</span>
                <span>Résumé</span>
              </button>
            </Magnetic>
          </div>
        </div>
      </div>
    </section>
  );
}
