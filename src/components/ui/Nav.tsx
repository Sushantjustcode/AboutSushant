import { useEffect, useRef, useState } from "react";
import { NAV } from "@/data/profile";
import { smoothScrollTo } from "@/lib/motion";
import { downloadResume } from "@/lib/resume";
import { sfx } from "@/lib/sfx";

export function Nav() {
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [hasClickedDropdown, setHasClickedDropdown] = useState(() => {
    try {
      return sessionStorage.getItem("sushant_dropdown_clicked") === "true";
    } catch {
      return false;
    }
  });
  const bar = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const markDropdownClicked = () => {
    setHasClickedDropdown(true);
    try {
      sessionStorage.setItem("sushant_dropdown_clicked", "true");
    } catch {
      // ignore
    }
  };

  // Close dropdown on click outside or Escape
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [dropdownOpen]);

  useEffect(() => {
    const ids = NAV.map((n) => n.id);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    const heroIo = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setActive("");
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );

    const observeAll = () => {
      ids.forEach((id) => {
        const el = document.getElementById(id);
        if (el) io.observe(el);
      });
      const hero = document.getElementById("top");
      if (hero) heroIo.observe(hero);
    };

    observeAll();
    const timer = setTimeout(observeAll, 350);

    const updateProgress = () => {
      if (!bar.current) return;
      const scrollY = window.pageYOffset || window.scrollY || document.documentElement.scrollTop || 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
      bar.current.style.transform = `scaleX(${progress})`;
    };

    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(updateProgress);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("load", onScroll, { passive: true });
    const ro = new ResizeObserver(onScroll);
    ro.observe(document.body);
    updateProgress();

    return () => {
      clearTimeout(timer);
      io.disconnect();
      heroIo.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("load", onScroll);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const handleNavClick = (id: string) => {
    sfx.click();
    setOpen(false);

    // If currently on another page (e.g. /about-sushant), navigate back to home with the hash
    const isHome = window.location.pathname === "/" || window.location.pathname === "";
    if (!isHome) {
      window.history.pushState({}, "", `/#${id}`);
      window.dispatchEvent(new PopStateEvent("popstate"));
      setTimeout(() => {
        smoothScrollTo(`#${id}`, -40);
      }, 80);
      return;
    }

    smoothScrollTo(`#${id}`, -40);
  };

  return (
    <>
      <a href="#main" className="skip key key-butter">
        Skip to content
      </a>
      <nav aria-label="Primary" className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-[980px]">
        <div className="paper !rounded-2xl px-3 py-2 flex items-center gap-2 relative backdrop-blur-md shadow-lg border border-white/50" style={{ background: "rgba(251,247,238,.94)" }}>
          <a
            href="#top"
            className="key key-sm key-lav font-display !text-sm sm:!text-base group transition-all duration-300 hover:scale-105 active:scale-95 !px-3"
            aria-label="Sushant — back to top"
            onClick={(e) => {
              if (window.location.pathname !== "/") {
                window.location.href = "/#top";
                return;
              }
              e.preventDefault();
              sfx.click();
              smoothScrollTo(0);
            }}
          >
            <span className="font-semibold tracking-tight inline-block transition-transform duration-300 group-hover:scale-105">Sushant</span>
          </a>

          {/* Desktop navigation - centered */}
          <ul className="hidden md:flex items-center gap-1.5 mx-auto">
            {NAV.map((n) => {
              const isCurrent = active === n.id;
              return (
                <li key={n.id}>
                  <a
                    href={`#${n.id}`}
                    aria-current={isCurrent ? "true" : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(n.id);
                    }}
                    className={`cursor-pointer px-3.5 py-1.5 rounded-xl text-[0.84rem] font-semibold transition-all duration-300 hover:-translate-y-0.5 hover:scale-105 active:scale-95 inline-block select-none ${
                      isCurrent
                        ? "bg-ink text-ivory shadow-[inset_0_2px_4px_rgba(0,0,0,.4),0_2px_6px_rgba(42,40,49,.2)] scale-105"
                        : "text-ink-soft hover:bg-cream hover:text-ink hover:shadow-sm"
                    }`}
                  >
                    {n.label}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2 ml-auto md:ml-0">
            {/* Resume + Quick Peek About Me Dropdown Button */}
            <div ref={dropdownRef} className="relative hidden sm:inline-flex items-center gap-1.5">
              {/* Main Resume Download Key */}
              <button
                type="button"
                className="key key-sm key-butter hover:scale-100 transition-all duration-200"
                onClick={() => {
                  sfx.coin();
                  downloadResume();
                }}
                title="Download Sushant's Résumé"
              >
                <span className="inline-block transition-transform hover:-translate-y-0.5 duration-200">⇩</span> Resume
              </button>

              {/* Dropdown Arrow Button */}
              <button
                type="button"
                aria-label="Quick peek about me"
                aria-expanded={dropdownOpen}
                onClick={() => {
                  sfx.click();
                  markDropdownClicked();
                  setDropdownOpen((prev) => !prev);
                }}
                className={`key key-sm key-butter !px-2.5 transition-all ${
                  dropdownOpen ? "brightness-95 ring-2 ring-lav-deep/40" : ""
                } ${!hasClickedDropdown ? "subtle-jump-down" : ""}`}
                title="Quick peek about me"
              >
                <span className={`inline-block transition-transform duration-200 text-xs font-bold ${dropdownOpen ? "rotate-180" : "rotate-0"}`}>
                  ▾
                </span>
              </button>

              {/* Tactile Dropdown Popover (Positioned in front of navbar with z-[100]) */}
              {dropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-2.5 w-60 paper !rounded-2xl p-1.5 shadow-2xl border border-white/80 z-[100] animate-in fade-in zoom-in-95 duration-150 flex flex-col"
                  style={{
                    background: "rgba(251,247,238,0.98)",
                    boxShadow: "0 18px 38px -10px rgba(42, 40, 49, 0.35), 0 4px 12px rgba(42, 40, 49, 0.15)",
                  }}
                >
                  <a
                    href="/about-sushant/"
                    role="menuitem"
                    onClick={(e) => {
                      e.preventDefault();
                      sfx.click();
                      markDropdownClicked();
                      setDropdownOpen(false);
                      window.history.pushState({}, "", "/about-sushant/");
                      window.dispatchEvent(new PopStateEvent("popstate"));
                    }}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-ink hover:bg-cream hover:text-lav-deep transition-all group"
                  >
                    <span className="w-8 h-8 rounded-lg bg-lav/30 grid place-items-center text-sm shrink-0 border border-lav/40 group-hover:scale-105 transition-transform">
                      📖
                    </span>
                    <div className="text-left">
                      <span className="block leading-tight font-display text-sm font-bold text-ink group-hover:text-lav-deep">Quick Peek About Me</span>
                      <span className="block text-[0.68rem] text-ink-soft font-mono font-normal mt-0.5">Biography, Skills &amp; Journey</span>
                    </div>
                  </a>
                </div>
              )}
            </div>

            {/* Mobile menu button */}
            <button
              className="key key-sm block md:!hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => {
                sfx.click();
                setOpen((v) => !v);
              }}
            >
              {open ? "✕ Close" : "☰ Menu"}
            </button>
          </div>

          {/* Scroll progress bar - seamlessly clipped to exact navbar rounded contour with zero gap */}
          <div
            aria-hidden
            className="absolute -inset-px rounded-2xl overflow-hidden pointer-events-none"
            style={{ borderRadius: "inherit", transform: "translateZ(0)" }}
          >
            <div className="absolute left-0 right-0 bottom-0 h-[3px] bg-ink/10">
              <div
                ref={bar}
                className="h-full origin-left bg-lav-deep will-change-transform"
                style={{ transform: "scaleX(0)" }}
              />
            </div>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {open && (
          <div id="mobile-menu" className="md:!hidden paper !rounded-2xl mt-2 p-3 grid grid-cols-2 gap-2 shadow-2xl border border-white/50 animate-in fade-in slide-in-from-top-2 duration-300">
            {NAV.map((n) => (
              <a
                key={n.id}
                href={`#${n.id}`}
                className={`key w-full text-center transition-all duration-200 select-none ${active === n.id ? "key-lav font-bold" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(n.id);
                }}
              >
                {n.label}
              </a>
            ))}
            <a
              href="/about-sushant/"
              onClick={(e) => {
                e.preventDefault();
                sfx.click();
                setOpen(false);
                window.history.pushState({}, "", "/about-sushant/");
                window.dispatchEvent(new PopStateEvent("popstate"));
              }}
              className="key key-lav w-full text-center font-bold flex items-center justify-center gap-1 text-[0.7rem] sm:text-xs !px-1 py-2 whitespace-nowrap tracking-tight transition-all duration-200"
              title="Quick Peek About Me"
            >
              <span className="text-xs">📖</span>
              <span>Quick Peek About Me</span>
            </a>
            <div className="col-span-2 pt-1 border-t border-ink/10 flex gap-2">
              <button
                className="key key-butter w-full justify-center transition-all duration-200"
                onClick={() => {
                  sfx.coin();
                  downloadResume();
                }}
              >
                ⇩ Download Resume
              </button>
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
