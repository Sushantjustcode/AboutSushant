import { useEffect, useRef, useState } from "react";
import { PROJECTS, type Project } from "@/data/profile";
import { useMotion, useScrollScope } from "@/lib/motion";
import { sfx } from "@/lib/sfx";
import { SectionHead } from "@/components/ui/Iso";

function LinkSlot({ label, href }: { label: string; href: string }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className="key key-sm" onClick={() => sfx.click()}>
      {label} <span aria-hidden>↗</span>
    </a>
  );
}

function ProjectDossier({ p }: { p: Project }) {
  const isGame = p.kind === "game";
  return (
    <div className="w-full paper hover-card !rounded-[4px] p-5 sm:p-7 border border-ink/20 relative overflow-hidden">
      {/* Top accent line */}
      <span
        aria-hidden
        className="absolute top-0 left-0 right-0 h-1"
        style={{ background: p.tone }}
      />

      {/* Dossier header */}
      <div className="flex items-center justify-between pb-3.5 border-b border-ink/15 mb-5 font-mono text-xs">
        <span className="font-semibold text-ink">
          SPEC // {p.id.toUpperCase()}
        </span>
        <span className="text-ink-soft uppercase tracking-wider">
          {isGame ? "3D & Level Art" : "Full-Stack System"}
        </span>
      </div>

      {/* Focus Tagline */}
      <p className="font-display text-lg sm:text-xl font-medium leading-snug text-ink mb-5">
        "{p.tagline}"
      </p>

      {/* Hairline Specification Table (replaces rounded .well boxes) */}
      <dl className="grid grid-cols-2 border-y border-ink/15 mb-5 text-[0.82rem] sm:text-[0.86rem]">
        <div className="py-3 pr-3 border-r border-ink/15">
          <dt className="eyebrow !text-[0.65rem] mb-1">Architecture</dt>
          <dd className="font-semibold text-ink">
            {isGame ? "Unreal & Blender PBR" : "MERN Architecture"}
          </dd>
        </div>
        <div className="py-3 pl-4">
          <dt className="eyebrow block !text-[0.65rem] mb-1">Focus</dt>
          <dd className="font-semibold text-ink">
            {isGame ? "Atmosphere & Tension" : "Realtime Community"}
          </dd>
        </div>
      </dl>

      {/* Tech Stack Ledger */}
      <div>
        <span className="eyebrow block !text-[0.68rem] mb-2">Technologies</span>
        <p className="font-mono text-xs text-ink leading-relaxed">
          {p.stack.map((tech, idx) => (
            <span key={tech}>
              <span className="font-medium">{tech}</span>
              {idx < p.stack.length - 1 && <span className="text-ink/30 mx-2">/</span>}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}

function ProjectPanel({ p, horizontal }: { p: Project; horizontal: boolean }) {
  return (
    <article
      data-panel
      aria-labelledby={`p-${p.id}`}
      className={`relative px-4 sm:px-6 md:px-10 ${horizontal ? "w-screen h-[100svh] shrink-0 flex items-center pt-20" : "py-12 sm:py-16"}`}
    >
      <div className="mx-auto w-full max-w-[1200px] grid lg:grid-cols-[0.88fr_1.12fr] gap-6 sm:gap-8 lg:gap-14 items-center">
        <div>
          <div className="flex items-baseline gap-4 mb-3 sm:mb-4 border-b border-ink/12 pb-3">
            <span className="font-display text-5xl sm:text-6xl font-light leading-none text-ink/35" aria-hidden>
              {p.index}
            </span>
            <span className="font-mono text-xs uppercase tracking-wider text-ink-soft font-semibold">
              {p.kind === "game" ? "Game & 3D Modeling" : "Full-Stack Software"}
            </span>
          </div>
          <h3 id={`p-${p.id}`} className="font-display text-[clamp(1.75rem,3.4vw,3rem)] leading-[1.06] font-semibold tracking-tight">
            {p.title}
          </h3>
          <p className="mt-3 text-ink-soft leading-relaxed max-w-md text-[0.95rem] sm:text-[1.02rem]">{p.summary}</p>
          <ul className="mt-4 grid gap-2 text-[0.88rem] sm:text-[0.93rem]">
            {p.points.map((pt) => (
              <li key={pt} className="flex gap-2.5 items-start">
                <span aria-hidden className="font-mono text-xs text-ink-soft shrink-0 mt-0.5">—</span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
          {(p.links.github || p.links.live || p.links.video) ? (
            <div className="mt-5 sm:mt-6 flex flex-wrap gap-2.5">
              <LinkSlot label="GitHub" href={p.links.github} />
              <LinkSlot label="Live App" href={p.links.live} />
              <LinkSlot label="Walkthrough" href={p.links.video} />
            </div>
          ) : null}
        </div>

        <div data-pvis className="min-w-0">
          {p.image ? (
            <figure>
              <img src={p.image} alt={`${p.title} screenshot`} loading="lazy" className="w-full rounded-[4px] paper" />
            </figure>
          ) : (
            <ProjectDossier p={p} />
          )}
        </div>
      </div>
    </article>
  );
}

export function Projects() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const { reduced } = useMotion();
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 900px)").matches);
  const horizontal = wide && !reduced;

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useScrollScope(
    root,
    ({ desktop, root, gsap }) => {
      if (desktop) {
        const t = track.current;
        if (!t) return;
        const dist = () => t.scrollWidth - window.innerWidth;
        const tween = gsap.to(t, {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: {
            trigger: root.querySelector("[data-pin]"),
            pin: true,
            scrub: 0.6,
            start: "top top",
            end: () => "+=" + dist(),
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onUpdate: (self: { progress: number }) => {
              if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`;
              if (counter.current) counter.current.textContent = String(Math.min(PROJECTS.length, Math.round(self.progress * PROJECTS.length + 0.49))).padStart(2, "0");
            },
          },
        });
        (gsap.utils.toArray("[data-panel]", root) as HTMLElement[]).forEach((panel: HTMLElement) => {
          const v = panel.querySelector("[data-pvis]");
          if (!v) return;
          gsap.fromTo(
            v,
            { y: 50, rotation: 2, opacity: 0.35 },
            { y: 0, rotation: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: panel, containerAnimation: tween, start: "left 95%", end: "left 45%", scrub: true } }
          );
        });
      } else {
        // Mobile view: Content is cleanly accessible with zero layout measurement overhead
        return;
      }
    },
    [horizontal]
  );

  return (
    <section ref={root} id="work" aria-label="Projects" className="relative">
      <div data-pin className={horizontal ? "h-[100svh] overflow-hidden relative" : ""}>
        <div ref={track} className={horizontal ? "flex h-full w-max" : ""}>
          {/* Intro panel */}
          <div className={`px-5 md:px-10 ${horizontal ? "w-screen h-[100svh] shrink-0 flex items-center" : "pt-24 pb-6"}`}>
            <div className="mx-auto w-full max-w-[1240px]">
              <SectionHead
                num="03"
                label="Selected Work"
                tone="var(--color-peach)"
                title={
                  <>
                    Selected Projects, <br />
                    <em className="font-light text-lav-deep">crafted with care.</em>
                  </>
                }
                kicker="Full-stack web applications, interactive systems, and atmospheric 3D game environments."
              />
            </div>
          </div>

          {PROJECTS.map((p) => (
            <ProjectPanel key={p.id} p={p} horizontal={horizontal} />
          ))}
        </div>

        {horizontal && (
          <div className="absolute left-0 right-0 bottom-5 px-10 pointer-events-none" aria-hidden>
            <div className="mx-auto max-w-[1200px] flex items-center gap-4">
              <span className="font-mono text-xs w-14">
                <span ref={counter}>00</span> / {String(PROJECTS.length).padStart(2, "0")}
              </span>
              <div className="flex-1 h-[2px] bg-ink/15 overflow-hidden">
                <div ref={bar} className="h-full origin-left bg-lav-deep transition-transform duration-75" style={{ transform: "scaleX(0)" }} />
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
