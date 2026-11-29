import { createContext, useContext, useEffect, useMemo, useState, type ReactNode, type RefObject } from "react";
import type Lenis from "lenis";

let globalLenis: Lenis | null = null;

export function getLenis(): Lenis | null {
  return globalLenis;
}

export function smoothScrollTo(target: string | HTMLElement | number, offset = -40) {
  let targetEl: HTMLElement | null = null;
  if (typeof target === "string") {
    targetEl = document.querySelector(target);
  } else if (target instanceof HTMLElement) {
    targetEl = target;
  }

  // If Lenis is active (desktop with fine pointer)
  if (globalLenis) {
    try {
      if (typeof target === "number") {
        globalLenis.scrollTo(target, {
          offset,
          duration: 1.1,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        });
        return;
      }
      if (targetEl) {
        globalLenis.scrollTo(targetEl, {
          offset,
          duration: 1.1,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        });
        return;
      }
    } catch {
      // Fallback below
    }
  }

  // Native smooth scroll fallback for mobile, reduced-motion, or when Lenis is not active
  if (typeof target === "number") {
    window.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
  } else if (targetEl) {
    const targetTop = targetEl.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) + offset;
    window.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
  } else if (typeof target === "string" && target.startsWith("#")) {
    // Micro-retry in case target is currently mounting
    setTimeout(() => {
      const retryEl = document.querySelector(target) as HTMLElement | null;
      if (retryEl) {
        if (globalLenis) {
          try {
            globalLenis.scrollTo(retryEl, { offset, duration: 1.1 });
            return;
          } catch {
            // ignore
          }
        }
        const retryTop = retryEl.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) + offset;
        window.scrollTo({ top: Math.max(0, retryTop), behavior: "smooth" });
      }
    }, 100);
  }
}

export type PerformanceTier = "high" | "balanced" | "low";

function detectPerformanceTier(): PerformanceTier {
  if (typeof window === "undefined") return "high";

  // Respect reduced motion explicitly
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return "low";
  }

  // Check Save-Data / network hints
  const conn = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData || conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g") {
    return "low";
  }

  // Hardware heuristics
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 8;

  if (cores <= 2 || memory <= 2) {
    return "low";
  }

  if (cores <= 4 || memory <= 4) {
    return "balanced";
  }

  return "high";
}

type MotionState = {
  reduced: boolean;
  userOff: boolean;
  tier: PerformanceTier;
  toggle: () => void;
  lenis: Lenis | null;
};

const Ctx = createContext<MotionState>({
  reduced: false,
  userOff: false,
  tier: "high",
  toggle: () => {},
  lenis: null,
});

const isRealDesktop = () => {
  if (typeof window === "undefined") return false;
  return window.innerWidth >= 900 && window.matchMedia("(min-width: 900px) and (pointer: fine)").matches;
};

export function MotionProvider({ children }: { children: ReactNode }) {
  const [tier, setTier] = useState<PerformanceTier>(detectPerformanceTier);
  const [isDesktop, setIsDesktop] = useState(isRealDesktop);
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false
  );
  const [lenisInstance, setLenisInstance] = useState<Lenis | null>(null);

  // Monitor screen size & pointer changes dynamically
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 900px) and (pointer: fine)");
    const onChange = () => setIsDesktop(isRealDesktop());
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Monitor prefers-reduced-motion changes dynamically
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      const isReduced = mq.matches;
      setReduced(isReduced);
      if (isReduced) setTier("low");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Dedicated Desktop-Only Lenis Smooth Scrolling Engine (Native touch scrolling on mobile)
  useEffect(() => {
    if (typeof window === "undefined" || !isDesktop || reduced) {
      setLenisInstance(null);
      globalLenis = null;
      return;
    }

    let active = true;
    let cleanupFn: (() => void) | null = null;

    Promise.all([
      import("lenis"),
      import("gsap"),
      import("gsap/ScrollTrigger"),
    ]).then(([{ default: Lenis }, { default: gsap }, { ScrollTrigger }]) => {
      if (!active) return;
      gsap.registerPlugin(ScrollTrigger);

      const isLow = tier === "low";
      const isBalanced = tier === "balanced";

      const lenis = new Lenis({
        duration: isLow ? 0.85 : isBalanced ? 1.05 : 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: "vertical",
        gestureOrientation: "vertical",
        smoothWheel: true,
        wheelMultiplier: 1.0,
        infinite: false,
      });

      globalLenis = lenis;
      setLenisInstance(lenis);

      lenis.on("scroll", ScrollTrigger.update);

      const updateLenis = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(updateLenis);
      gsap.ticker.lagSmoothing(0);

      // Intercept in-page anchor clicks for smooth scroll on desktop
      const handleAnchorClick = (e: MouseEvent) => {
        const target = (e.target as HTMLElement).closest("a");
        if (!target) return;
        const href = target.getAttribute("href");
        if (href && href.startsWith("#") && href.length > 1) {
          const el = document.querySelector(href);
          if (el) {
            e.preventDefault();
            lenis.scrollTo(el as HTMLElement, {
              offset: -60,
              duration: 1.2,
              easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            });
          }
        }
      };
      document.addEventListener("click", handleAnchorClick);

      cleanupFn = () => {
        document.removeEventListener("click", handleAnchorClick);
        gsap.ticker.remove(updateLenis);
        lenis.destroy();
        globalLenis = null;
        setLenisInstance(null);
      };
    });

    return () => {
      active = false;
      if (cleanupFn) cleanupFn();
    };
  }, [isDesktop, tier, reduced]);

  useEffect(() => {
    document.documentElement.classList.remove("no-motion");
  }, []);

  const value = useMemo(
    () => ({ reduced, userOff: false, tier, toggle: () => {}, lenis: lenisInstance }),
    [reduced, tier, lenisInstance]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useMotion = () => useContext(Ctx);
export const usePerformance = () => useContext(Ctx).tier;

export function useScrollScope(
  scope: RefObject<HTMLElement | null>,
  setup: (info: { desktop: boolean; root: HTMLElement; gsap: any }) => void | (() => void),
  deps: unknown[] = []
) {
  const { reduced, tier } = useMotion();

  useEffect(() => {
    const root = scope.current;
    if (!root || reduced) return;

    // Mobile / touch devices or low-performance tier: native 60fps layout with zero JS scroll overhead
    const isFineDesktop = isRealDesktop();
    if (!isFineDesktop || tier === "low") return;

    let active = true;
    let mm: any = null;
    let cleanupFn: void | (() => void);

    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => {
        if (!active) return;
        gsap.registerPlugin(ScrollTrigger);
        mm = gsap.matchMedia(root);
        mm.add({ desktop: "(min-width: 900px)" }, (ctx: any) => {
          const { desktop } = ctx.conditions as { desktop: boolean };
          cleanupFn = setup({ desktop, root, gsap });
        });
      }
    );

    return () => {
      active = false;
      if (mm) mm.revert();
      if (cleanupFn) cleanupFn();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, tier, ...deps]);
}

export function revealAll(root: HTMLElement, selector = "[data-reveal]", customGsap?: any) {
  const els = Array.from(root.querySelectorAll<HTMLElement>(selector));
  if (!els.length) return;

  const isFineDesktop = isRealDesktop();
  if (!isFineDesktop) return;

  const runWithGsap = (gsap: any, ScrollTrigger: any) => {
    gsap.registerPlugin(ScrollTrigger);
    gsap.set(els, { opacity: 0, y: 24 });
    ScrollTrigger.batch(els, {
      start: "top 92%",
      once: true,
      onEnter: (batch: any[]) =>
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 0.8,
          stagger: 0.06,
          ease: "power2.out",
          overwrite: true,
        }),
    });
  };

  if (customGsap) {
    import("gsap/ScrollTrigger").then(({ ScrollTrigger }) => runWithGsap(customGsap, ScrollTrigger));
  } else {
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => runWithGsap(gsap, ScrollTrigger)
    );
  }
}
