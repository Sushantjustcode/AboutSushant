import { useEffect, useRef, useState } from "react";
import { CONTACT } from "@/data/profile";
import { revealAll, useScrollScope, smoothScrollTo } from "@/lib/motion";
import { downloadResume } from "@/lib/resume";
import { sfx } from "@/lib/sfx";
import { Magnetic } from "@/components/ui/Magnetic";
import { ContactForm } from "@/components/ui/ContactForm";

export function Contact() {
  const root = useRef<HTMLElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);

  // Football game states
  const [kicks, setKicks] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(() => {
    try {
      return parseInt(localStorage.getItem("sushant_football_best") || "0", 10) || 0;
    } catch {
      return 0;
    }
  });
  const [droppedAlert, setDroppedAlert] = useState(false);

  // Pure arcade physics state for 60fps rAF loop (NO CSS transition interference)
  const physics = useRef({
    y: 0,
    x: 0,
    vy: 0,
    vx: 0,
    rotation: 0,
    vRot: 0,
    inAir: false,
    animating: false,
  });

  useScrollScope(root, ({ root }) => {
    revealAll(root);
  });

  // Performant physics simulation: Only runs RAF loop while ball is in motion
  const rafId = useRef(0);

  const startLoop = () => {
    if (rafId.current) return;

    const gravity = 0.36;
    const bounce = 0.3;

    const step = () => {
      const p = physics.current;
      const el = ballRef.current;

      if (p.animating && el) {
        p.vy += gravity;
        p.y += p.vy;
        p.x += p.vx;
        p.rotation += p.vRot;
        p.vx *= 0.985;

        // Ground collision baseline
        if (p.y >= 0) {
          p.y = 0;
          if (p.inAir) {
            p.inAir = false;
            sfx.thud();
            setStreak((curr) => {
              if (curr > 0) {
                setDroppedAlert(true);
                setTimeout(() => setDroppedAlert(false), 1800);
              }
              return 0;
            });
          }

          // Gentle ground bounce
          if (Math.abs(p.vy) > 1.8) {
            p.vy = -p.vy * bounce;
            p.vRot *= 0.4;
          } else {
            p.vy = 0;
            p.vx = 0;
            p.vRot = 0;
            p.animating = false;
          }
        }

        // Sidewall bouncing within court width (+/- 36px)
        if (Math.abs(p.x) > 36) {
          p.vx = -p.vx * 0.7;
          p.x = Math.max(-36, Math.min(36, p.x));
        }

        el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.rotation}deg)`;
      }

      if (p.animating) {
        rafId.current = requestAnimationFrame(step);
      } else {
        rafId.current = 0;
      }
    };

    rafId.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => {
      if (rafId.current) cancelAnimationFrame(rafId.current);
    };
  }, []);

  const handleKick = () => {
    const p = physics.current;
    p.animating = true;
    p.inAir = true;

    sfx.kick();

    p.vy = -7.6 - Math.random() * 0.8;
    p.vx = (Math.random() - 0.5) * 1.8;
    p.vRot = (Math.random() - 0.5) * 16;

    startLoop();

    setKicks((k) => k + 1);
    setStreak((s) => {
      const next = s + 1;
      setBestStreak((b) => {
        const nextBest = Math.max(b, next);
        try {
          localStorage.setItem("sushant_football_best", String(nextBest));
        } catch { }
        return nextBest;
      });

      if (next > 0 && next % 5 === 0) {
        setTimeout(() => sfx.win(), 150);
      }
      return next;
    });

    setDroppedAlert(false);
  };

  return (
    <footer
      ref={root}
      id="contact"
      aria-labelledby="contact-title"
      className="relative mt-12 text-ivory px-4 sm:px-6 md:px-10 pt-16 sm:pt-20 pb-10 sm:pb-12 overflow-hidden border-t-2 border-ink"
      style={{
        background: "radial-gradient(120% 80% at 80% 0%, #3d3a55 0%, #2a2831 55%, #18221c 100%)",
      }}
    >
      <div className="mx-auto max-w-[1100px]">
        {/* Two-column layout: Left details & Right form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
          {/* Left Column: Status, Title, Resume & Direct Socials */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <div data-reveal className="mb-4 flex items-center gap-2.5 font-mono text-xs text-ivory/70">
              <span className="w-2 h-2 bg-lav inline-block" aria-hidden />
              <span>STATUS — OPEN TO ROLES &amp; COLLABORATION</span>
            </div>

            <h2 id="contact-title" data-reveal className="font-display text-[clamp(2.3rem,5.5vw,4.4rem)] leading-[0.98] tracking-tight font-semibold">
              Start a <br />
              <em className="font-light text-lav">conversation.</em>
            </h2>

            <p data-reveal className="mt-4 sm:mt-5 text-ivory/75 text-base sm:text-lg leading-relaxed">
              Open to opportunities in full-stack MERN development, internships, and game / 3D environment art. Collaborations and conversations are always welcome.
            </p>

            {/* Download Résumé Button */}
            <div data-reveal className="mt-6 flex items-center gap-4">
              <Magnetic>
                <button
                  type="button"
                  className="key key-butter !text-sm sm:!text-base !px-6 !py-3 font-semibold"
                  onClick={() => {
                    sfx.click("primary");
                    downloadResume();
                  }}
                >
                  <span aria-hidden>↓</span> Download Résumé
                </button>
              </Magnetic>
            </div>

            {/* Social Links */}
            <div data-reveal className="mt-8 pt-6 border-t border-ivory/15">
              <span className="eyebrow !text-ivory/50 block mb-3">Direct Channels</span>
              <div className="flex flex-wrap gap-2.5">
                <a
                  href={`mailto:${CONTACT.email}`}
                  onClick={() => sfx.click()}
                  className="key key-sm !px-3.5 !py-2 !text-xs sm:!text-sm flex items-center gap-2"
                  title="Send direct email"
                >
                  <span>{CONTACT.email}</span>
                </a>

                <a
                  href={CONTACT.github || "https://github.com/Sushantjustcode"}
                  target="_blank"
                  rel="noreferrer noopener"
                  onClick={() => sfx.click()}
                  className="key key-sm !px-3.5 !py-2 !text-xs sm:!text-sm flex items-center gap-2"
                >
                  <span className="font-mono font-bold text-sage-deep">&lt;/&gt;</span>
                  <span>GitHub</span>
                  <span aria-hidden className="text-ink-soft text-xs">↗</span>
                </a>

                <a
                  href={CONTACT.linkedin || "https://linkedin.com"}
                  target="_blank"
                  rel="noreferrer noopener"
                  onClick={() => sfx.click()}
                  className="key key-sm !px-3.5 !py-2 !text-xs sm:!text-sm flex items-center gap-2"
                >
                  <span className="font-mono font-bold text-lav-deep">in</span>
                  <span>LinkedIn</span>
                  <span aria-hidden className="text-ink-soft text-xs">↗</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Form */}
          <div className="lg:col-span-7" data-reveal>
            <ContactForm />
          </div>
        </div>

        {/* Clean Footer Bar */}
        <div className="mt-12 sm:mt-16 pt-6 sm:pt-8 border-t border-ivory/15 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-6 text-sm text-ivory/70">
          {/* Signature */}
          <div className="flex items-center gap-4">
            <span
              onClick={() => {
                window.dispatchEvent(new CustomEvent("trigger-konami"));
              }}
              className="font-display text-lg sm:text-xl tracking-tight text-ivory/85 font-medium cursor-pointer hover:text-butter transition-colors"
              title="Tap for a secret retro surprise"
            >
              sushant
            </span>
          </div>

          {/* Seamless Football Illustration Mini-Game */}
          <div className="flex flex-col items-center select-none py-1">
            <div
              onClick={handleKick}
              className="relative w-32 h-20 sm:h-24 flex items-end justify-center cursor-pointer select-none touch-manipulation group"
              title="Tap to juggle the football"
              role="button"
              tabIndex={0}
              aria-label={`Juggling football: ${kicks} kicks, ${streak} streak, ${bestStreak} best`}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  handleKick();
                  e.preventDefault();
                }
              }}
            >
              <div className="absolute bottom-0 w-16 h-[2px] bg-sage/60 pointer-events-none" />

              <div
                ref={ballRef}
                className="w-8 h-8 sm:w-9 sm:h-9 select-none inline-block will-change-transform pb-1 pointer-events-none"
                style={{ transformOrigin: "center center" }}
              >
                <svg viewBox="0 0 36 36" className="w-full h-full" aria-hidden="true">
                  <circle cx="18" cy="18" r="16" fill="#fbf7ee" stroke="#2a2831" strokeWidth="2" />
                  <polygon points="18,10 24,14.5 21.5,21.5 14.5,21.5 12,14.5" fill="#2a2831" />
                  <path d="M18 10V2M24 14.5L32 12M21.5 21.5L27 29M14.5 21.5L9 29M12 14.5L4 12" stroke="#2a2831" strokeWidth="1.6" />
                </svg>
              </div>
            </div>

            <div className="font-mono text-xs text-center select-none mt-1 sm:mt-2 h-5 flex items-center justify-center min-w-[140px]">
              {droppedAlert ? (
                <span className="text-peach font-medium">turf! streak reset</span>
              ) : streak > 0 ? (
                <span className="text-butter font-semibold">
                  streak: {streak} {bestStreak > 1 ? `· best: ${bestStreak}` : ""}
                </span>
              ) : (
                <span className="text-ivory/50">
                  tap to kick {bestStreak > 0 ? `· best: ${bestStreak}` : ""}
                </span>
              )}
            </div>
          </div>

          {/* Single Back to top button */}
          <button
            type="button"
            className="key key-sm"
            onClick={() => {
              sfx.navTap();
              smoothScrollTo(0);
            }}
          >
            ↑ Top
          </button>
        </div>
      </div>
    </footer>
  );
}
