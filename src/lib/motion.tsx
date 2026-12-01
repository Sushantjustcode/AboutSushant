import { createContext, useContext, useEffect, useMemo, useState, type ReactNode, type RefObject } from "react";
import type Lenis from "lenis";

let globalLenis: Lenis | null = null;

export function getLenis(): Lenis | null {
  return globalLenis;
}

function computeSectionScrollY(targetEl: HTMLElement, explicitOffset?: number): number {
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;

  // If element is inside a GSAP ScrollTrigger pin-spacer, measure the spacer's true document position
  const pinSpacer = targetEl.closest(".pin-spacer") as HTMLElement | null;
  const isPinnedSection = !!pinSpacer || !!targetEl.querySelector(".pin-spacer");

  if (isPinnedSection) {
    const anchor = pinSpacer ?? (targetEl.querySelector(".pin-spacer") as HTMLElement);
    const spacerTop = anchor.getBoundingClientRect().top + scrollTop;

    // For Notes (#about), scrub into the open-book frame (~82% of pin travel) so content is open and readable immediately
    if (targetEl.id === "about") {
      const extraPinTravel = Math.max(0, anchor.offsetHeight - targetEl.offsetHeight);
      return Math.max(0, Math.round(spacerTop + extraPinTravel * 0.82));
    }

    // Other pinned 100svh sections (#work) align flush at top: 0
    return Math.max(0, Math.round(spacerTop));
  }

  const rect = targetEl.getBoundingClientRect();
  const elTop = rect.top + scrollTop;

  if (typeof explicitOffset === "number") {
    return Math.max(0, Math.round(elTop + explicitOffset));
  }

  // Native section alignment: place the section's visual content start cleanly below the floating navbar (~92px from top)
  const style = window.getComputedStyle(targetEl);
  const padTop = parseFloat(style.paddingTop) || 0;
  const contentTop = elTop + padTop;
  const targetY = Math.round(contentTop - 92);
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  return Math.max(0, Math.min(maxScroll, targetY));
}

export function smoothScrollTo(target: string | HTMLElement | number, offset?: number) {
  let targetEl: HTMLElement | null = null;
  if (typeof target === "string") {
    targetEl = document.querySelector(target);
  } else if (target instanceof HTMLElement) {
    targetEl = target;
  }

  const scrollTargetY =
    typeof target === "number"
      ? Math.max(0, target)
      : targetEl
        ? computeSectionScrollY(targetEl, offset)
        : null;

  if (globalLenis && scrollTargetY !== null) {
    try {
      globalLenis.resize();
      globalLenis.scrollTo(scrollTargetY, {
        duration: 0.95,
        lock: true,
        force: true,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        onComplete: () => {
          if (!targetEl) return;
          const settledY = computeSectionScrollY(targetEl, offset);
          if (Math.abs(settledY - scrollTargetY) > 12) {
            globalLenis?.resize();
            globalLenis?.scrollTo(settledY, { duration: 0.3, lock: true, force: true });
          }
        },
      });
      return;
    } catch {
      // Fallback below
    }
  }

  if (scrollTargetY !== null) {
    window.scrollTo({ top: scrollTargetY, behavior: "smooth" });
  } else if (typeof target === "string" && target.startsWith("#")) {
    setTimeout(() => {
      const retryEl = document.querySelector(target) as HTMLElement | null;
      if (!retryEl) return;
      const retryY = computeSectionScrollY(retryEl, offset);
      if (globalLenis) {
        try {
          globalLenis.resize();
          globalLenis.scrollTo(retryY, {
            duration: 0.95,
            lock: true,
            force: true,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          });
          return;
        } catch {
          // ignore
        }
      }
      window.scrollTo({ top: retryY, behavior: "smooth" });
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
  isDesktop: boolean;
  userOff: boolean;
  tier: PerformanceTier;
  toggle: () => void;
  lenis: Lenis | null;
};

const Ctx = createContext<MotionState>({
  reduced: false,
  isDesktop: false,
  userOff: false,
  tier: "high",
  toggle: () => { },
  lenis: null,
});

const isRealDesktop = () => {
  if (typeof window === "undefined") return false;
  return window.innerWidth >= 900 && window.matchMedia("(min-width: 900px)").matches;
};

export function MotionProvider({ children }: { children: ReactNode }) {
  const [tier] = useState<PerformanceTier>(detectPerformanceTier);
  const [isDesktop, setIsDesktop] = useState(isRealDesktop);
  const [lenisInstance, setLenisInstance] = useState<Lenis | null>(null);

  // Monitor screen size changes dynamically (GSAP scrollscrub + Lenis strictly at >= 900px desktop)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 900px)");
    const onChange = () => setIsDesktop(isRealDesktop());
    mq.addEventListener("change", onChange);
    window.addEventListener("resize", onChange, { passive: true });
    return () => {
      mq.removeEventListener("change", onChange);
      window.removeEventListener("resize", onChange);
    };
  }, []);

  // Dedicated Desktop-Only Lenis Smooth Scrolling Engine (Native touch scrolling on mobile/tablet < 900px)
  useEffect(() => {
    if (typeof window === "undefined" || !isDesktop) {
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
        duration: isLow ? 0.85 : isBalanced ? 1.05 : 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: "vertical",
        gestureOrientation: "vertical",
        smoothWheel: true,
        wheelMultiplier: 1.0,
        infinite: false,
        stopInertiaOnNavigate: true,
        respectReducedMotion: false,
      });

      globalLenis = lenis;
      setLenisInstance(lenis);

      lenis.on("scroll", ScrollTrigger.update);

      const updateLenis = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(updateLenis);
      gsap.ticker.lagSmoothing(0);

      // Keep ScrollTrigger trigger/pin coordinates synced as lazy sections mount or resize
      let refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 300);
      const ro = new ResizeObserver(() => {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 180);
      });
      ro.observe(document.body);

      // Intercept unhandled in-page anchor clicks for unified centered smooth scroll on desktop
      const handleAnchorClick = (e: MouseEvent) => {
        if (e.defaultPrevented) return;
        const target = (e.target as HTMLElement).closest("a");
        if (!target) return;
        const href = target.getAttribute("href");
        if (href && href.startsWith("#") && href.length > 1) {
          const el = document.querySelector(href);
          if (el) {
            e.preventDefault();
            smoothScrollTo(el as HTMLElement);
          }
        }
      };
      document.addEventListener("click", handleAnchorClick);

      cleanupFn = () => {
        clearTimeout(refreshTimer);
        ro.disconnect();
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
  }, [isDesktop, tier]);

  useEffect(() => {
    document.documentElement.classList.remove("no-motion");
  }, []);

  const value = useMemo(
    () => ({ reduced: false, isDesktop, userOff: false, tier, toggle: () => { }, lenis: lenisInstance }),
    [isDesktop, tier, lenisInstance]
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
  const { isDesktop } = useMotion();

  useEffect(() => {
    const root = scope.current;
    if (!root || !isDesktop) return;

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
          if (!desktop) return;
          cleanupFn = setup({ desktop, root, gsap });
          ScrollTrigger.refresh();
        });
      }
    );

    return () => {
      active = false;
      if (mm) mm.revert();
      if (cleanupFn) cleanupFn();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDesktop, ...deps]);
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
