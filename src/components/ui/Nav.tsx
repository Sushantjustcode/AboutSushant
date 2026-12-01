import { useEffect, useRef, useState } from "react";
import { NAV } from "@/data/profile";
import { smoothScrollTo } from "@/lib/motion";
import { downloadResume } from "@/lib/resume";
import { sfx } from "@/lib/sfx";

export function Nav() {
  const [active, setActive] = useState("");
  const [isAboutPage, setIsAboutPage] = useState(() =>
    typeof window !== "undefined" ? window.location.pathname.replace(/\/$/, "") === "/about-sushant" : false
  );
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
    const syncPath = () => {
      const about = window.location.pathname.replace(/\/$/, "") === "/about-sushant";
      setIsAboutPage(about);
      if (about) setActive("");
    };
    window.addEventListener("popstate", syncPath);
    return () => window.removeEventListener("popstate", syncPath);
  }, []);

  useEffect(() => {
    if (isAboutPage) return;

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
      raf = requestAnimationFrame(() => {
        updateProgress();
        // Ensure Contact highlights reliably when scrolled to the bottom even on tall monitors
        const scrollY = window.pageYOffset || window.scrollY || document.documentElement.scrollTop || 0;
        const docH = document.documentElement.scrollHeight;
        if (scrollY + window.innerHeight >= docH - 60) {
          setActive("contact");
        }
      });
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
  }, [isAboutPage]);

  const handleNavClick = (id: string) => {
    sfx.navTap();
    setOpen(false);

    // If currently on another page (e.g. /about-sushant), return home and wait until desktop GSAP pins settle before scrolling
    const isHome = window.location.pathname === "/" || window.location.pathname === "";
    if (!isHome) {
      window.history.pushState({}, "", `/#${id}`);
      window.dispatchEvent(new PopStateEvent("popstate"));

      const isDesktop = window.innerWidth >= 900;
      const start = performance.now();
      const waitAndScroll = () => {
        const target = document.getElementById(id);
        const pinsReady = !isDesktop || (!!document.querySelector("#about")?.closest(".pin-spacer") && !!document.querySelector("#work .pin-spacer"));
        const layoutReady = !isDesktop || document.documentElement.scrollHeight > 5000;
        if ((target && pinsReady && layoutReady) || performance.now() - start > 1100) {
          setTimeout(() => smoothScrollTo(`#${id}`), 80);
        } else {
          requestAnimationFrame(waitAndScroll);
        }
      };
      requestAnimationFrame(waitAndScroll);
      return;
    }

    smoothScrollTo(`#${id}`);
  };

  return (
    <>
      <a href="#main" className="skip key key-butter">
        Skip to content
      </a>
      <nav aria-label="Primary" className="fixed top-3 inset-x-0 mx-auto z-50 w-[calc(100%-1.5rem)] max-w-[980px]">
        <div className="paper !rounded-[6px] px-3 py-2 flex md:grid md:grid-cols-[1fr_auto_1fr] items-center gap-2 relative border border-ink/20" style={{ background: "#fbf7ee" }}>
          <div className="flex items-center justify-start">
            <a
              href="#top"
              className="key key-sm key-lav font-display !text-sm sm:!text-base transition-colors !px-3"
              aria-label="Sushant — back to top"
              onClick={(e) => {
                if (window.location.pathname !== "/") {
                  window.location.href = "/#top";
                  return;
                }
                e.preventDefault();
                sfx.navTap();
                smoothScrollTo(0);
              }}
            >
              <span className="font-semibold tracking-tight">Sushant</span>
            </a>
          </div>

          {/* Desktop navigation - strictly centered via symmetric 1fr_auto_1fr grid */}
          <ul className="hidden md:flex items-center justify-center gap-1">
            {NAV.map((n) => {
              const isCurrent = !isAboutPage && active === n.id;
              return (
                <li key={n.id}>
                  <a
                    href={`#${n.id}`}
                    aria-current={isCurrent ? "true" : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(n.id);
                    }}
                    className={`cursor-pointer px-3 py-1.5 text-[0.83rem] font-semibold transition-all duration-200 inline-block select-none border-b-2 ${
                      isCurrent
                        ? "border-lav-deep text-ink"
                        : "border-transparent text-ink-soft hover:text-lav-deep hover:border-lav-deep/40"
                    }`}
                  >
                    {n.label}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center justify-end gap-1.5 sm:gap-2 ml-auto md:ml-0">
            {/* Resume + Quick Peek About Me Dropdown Button */}
            <div ref={dropdownRef} className="relative hidden sm:inline-flex items-center gap-1">
              {/* Main Resume Download Key */}
              <button
                type="button"
                className="key key-sm key-butter"
                onClick={() => {
                  sfx.click("primary");
                  downloadResume();
                }}
                title="Download Sushant's Résumé"
              >
                <span aria-hidden>↓</span> Resume
              </button>

              {/* Dropdown Arrow Button */}
              <button
                type="button"
                aria-label="Quick peek about me"
                aria-expanded={dropdownOpen}
                onClick={() => {
                  sfx.menu(!dropdownOpen);
                  markDropdownClicked();
                  setDropdownOpen((prev) => !prev);
                }}
                className={`key key-sm key-butter !px-2.5 ${dropdownOpen ? "brightness-95 ring-1 ring-ink/30" : ""
                  } ${!hasClickedDropdown ? "subtle-jump-down" : ""}`}
                title="Quick peek about me"
              >
                <span className={`inline-block transition-transform duration-200 text-xs font-bold ${dropdownOpen ? "rotate-180" : "rotate-0"}`}>
                  ▾
                </span>
              </button>

              {/* Dropdown Popover */}
              {dropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-2 w-60 paper !rounded-[6px] p-1.5 border border-ink/20 z-[100] animate-in fade-in zoom-in-95 duration-150 flex flex-col"
                  style={{
                    background: "#fbf7ee",
                    boxShadow: "0 10px 24px -8px rgba(42, 40, 49, 0.22)",
                  }}
                >
                  <a
                    href="/about-sushant/"
                    role="menuitem"
                    onClick={(e) => {
                      e.preventDefault();
                      sfx.paper();
                      markDropdownClicked();
                      setDropdownOpen(false);
                      window.history.pushState({}, "", "/about-sushant/");
                      window.dispatchEvent(new PopStateEvent("popstate"));
                    }}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-[4px] text-xs sm:text-sm font-semibold text-ink bg-butter/40 hover:bg-butter/65 border border-ink/10 transition-colors group"
                  >
                    <div className="text-left">
                      <span className="block leading-tight font-display text-sm font-bold text-ink">Quick Peek About Me</span>
                      <span className="block text-[0.68rem] text-ink-soft font-mono font-normal mt-0.5">Biography, Skills &amp; Journey</span>
                    </div>
                    <span aria-hidden className="font-mono text-xs text-ink-soft group-hover:text-ink transition-colors">→</span>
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
                sfx.menu(!open);
                setOpen((v) => !v);
              }}
            >
              {open ? "✕ Close" : "☰ Menu"}
            </button>
          </div>

          {/* Scroll progress bar - seamlessly clipped to exact navbar contour */}
          <div
            aria-hidden
            className="absolute -inset-px rounded-[6px] overflow-hidden pointer-events-none"
            style={{ borderRadius: "inherit", transform: "translateZ(0)" }}
          >
            <div className="absolute left-0 right-0 bottom-0 h-[2px] bg-ink/10">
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
          <div id="mobile-menu" className="md:!hidden paper !rounded-[6px] mt-2 p-3 grid grid-cols-2 gap-2 border border-ink/20 animate-in fade-in slide-in-from-top-2 duration-200">
            {NAV.map((n) => {
              const isCurrent = !isAboutPage && active === n.id;
              return (
                <a
                  key={n.id}
                  href={`#${n.id}`}
                  aria-current={isCurrent ? "true" : undefined}
                  className={`key w-full text-center select-none !flex-col !gap-0.5 !py-1.5 ${isCurrent ? "key-lav font-bold" : ""
                    }`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(n.id);
                  }}
                >
                  <span className="leading-tight">{n.label}</span>
                  {isCurrent && (
                    <span className="block font-mono text-[0.58rem] font-medium tracking-tight text-ink/75 leading-none">
                      you are here
                    </span>
                  )}
                </a>
              );
            })}
            <a
              href="/about-sushant/"
              aria-current={isAboutPage ? "page" : undefined}
              onClick={(e) => {
                e.preventDefault();
                sfx.paper();
                setOpen(false);
                window.history.pushState({}, "", "/about-sushant/");
                window.dispatchEvent(new PopStateEvent("popstate"));
              }}
              className="key key-butter w-full text-center font-bold !flex-col !gap-0.5 text-[0.7rem] sm:text-xs !px-1 !py-1.5 whitespace-nowrap tracking-tight"
              title="Quick Peek About Me"
            >
              <span className="leading-tight">Quick Peek About Me</span>
              {isAboutPage && (
                <span className="block font-mono text-[0.58rem] font-medium tracking-tight text-ink/75 leading-none">
                  you are here
                </span>
              )}
            </a>
            <div className="col-span-2 pt-1.5 border-t border-ink/12 flex gap-2">
              <button
                className="key key-butter w-full justify-center"
                onClick={() => {
                  sfx.click("primary");
                  downloadResume();
                }}
              >
                ↓ Download Resume
              </button>
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
