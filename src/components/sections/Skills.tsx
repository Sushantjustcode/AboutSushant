import { useRef, useState } from "react";
import { SKILLS } from "@/data/profile";
import { revealAll, useScrollScope } from "@/lib/motion";
import { sfx } from "@/lib/sfx";
import { SectionHead } from "@/components/ui/Iso";

export function Skills() {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());

  useScrollScope(root, ({ desktop, root, gsap }) => {
    if (!desktop) return;
    revealAll(root, "[data-reveal]", gsap);
    gsap.from("[data-drawer]", {
      y: 40,
      opacity: 0,
      duration: 0.8,
      ease: "power2.out",
      stagger: 0.08,
      scrollTrigger: { trigger: "[data-cabinet]", start: "top 80%", once: true },
    });
  });

  const toggle = (id: string) => {
    setOpen((s) => {
      const n = new Set(s);
      const was = n.has(id);
      was ? n.delete(id) : n.add(id);
      sfx.drawer(!was);
      return n;
    });
  };

  const allOpen = open.size === SKILLS.length;

  const toggleAll = () => {
    const nextOpen = allOpen ? new Set<string>() : new Set(SKILLS.map((s) => s.id));
    setOpen(nextOpen);
    sfx.drawer(!allOpen);
  };

  return (
    <section ref={root} id="skills" aria-labelledby="skills-title" className="relative px-5 md:px-10 py-16 md:py-20">
      <div className="mx-auto max-w-[1040px]">
        {/* Section Header */}
        <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
          <SectionHead
            num="02"
            label="Skills & Tools"
            tone="var(--color-butter)"
            title={
              <span id="skills-title">
                Technical <em className="font-light text-lav-deep">Index.</em>
              </span>
            }
            kicker="Full-stack engineering, 3D modeling, and creative game development."
          />
          <button
            data-reveal
            type="button"
            className="key key-sm"
            onClick={toggleAll}
          >
            {allOpen ? "− Collapse All" : "+ Expand All"}
          </button>
        </div>

        {/* Archival Specification Ledger — typographic rows replacing generic card grid + pill spam */}
        <div data-cabinet className="paper !rounded-[6px] divide-y divide-ink/12 border border-ink/18 overflow-hidden">
          {SKILLS.map((g, i) => {
            const isOpen = open.has(g.id);

            return (
              <div key={g.id} data-drawer className="transition-colors duration-150">
                {/* Drawer Header Row */}
                <button
                  type="button"
                  onClick={() => toggle(g.id)}
                  aria-expanded={isOpen}
                  aria-controls={`drawer-${g.id}`}
                  className="w-full text-left px-4 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-4 cursor-pointer select-none hover:bg-cream/40 transition-colors"
                >
                  <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
                    <span className="font-mono text-xs font-bold text-ink-soft w-6 shrink-0">
                      {String(i + 1).padStart(2, "0")}
                    </span>

                    <span
                      className="w-2.5 h-2.5 shrink-0 border border-ink/25"
                      style={{ background: g.tone }}
                      aria-hidden
                    />

                    <div className="min-w-0 flex flex-col sm:flex-row sm:items-baseline sm:gap-3">
                      <h3 className="font-display text-lg sm:text-xl font-semibold text-ink leading-tight">
                        {g.label}
                      </h3>
                      <span className="font-mono text-[0.72rem] text-ink-soft">
                        {g.note} · {g.items.length} entries
                      </span>
                    </div>
                  </div>

                  {/* Clean square mechanical +/- toggle */}
                  <span
                    className={`w-7 h-7 shrink-0 rounded-[4px] border flex items-center justify-center font-mono text-sm font-bold transition-colors ${
                      isOpen
                        ? "bg-ink text-ivory border-ink"
                        : "bg-cream text-ink border-ink/25"
                    }`}
                    aria-hidden
                  >
                    {isOpen ? "−" : "+"}
                  </span>
                </button>

                {/* Drawer Contents — clean typographic index grid, zero capsule badges */}
                <div
                  id={`drawer-${g.id}`}
                  className="grid overflow-hidden"
                  style={{
                    gridTemplateRows: isOpen ? "1fr" : "0fr",
                    opacity: isOpen ? 1 : 0,
                    transition: "grid-template-rows 0.28s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease",
                  }}
                >
                  <div className="overflow-hidden min-h-0">
                    <div className="px-4 pb-5 pt-2 sm:pl-[4.75rem] sm:pr-6 border-t border-ink/10 bg-cream/30">
                      <ul className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2 pt-2" aria-hidden={!isOpen}>
                        {g.items.map((it) => (
                          <li key={it} className="flex items-baseline gap-2 text-sm text-ink">
                            <span className="font-mono text-xs text-ink-soft/60" aria-hidden>/</span>
                            <span className="font-medium">{it}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
