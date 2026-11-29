import { useEffect, useState, lazy, Suspense } from "react";
import { MotionProvider } from "@/lib/motion";
import { Nav } from "@/components/ui/Nav";
import { Hero } from "@/components/sections/Hero";

// Route-level code-splitting: lazy-load all below-the-fold sections so critical path JS is ultralight
const About = lazy(() => import("@/components/sections/About").then((m) => ({ default: m.About })));
const Skills = lazy(() => import("@/components/sections/Skills").then((m) => ({ default: m.Skills })));
const Projects = lazy(() => import("@/components/sections/Projects").then((m) => ({ default: m.Projects })));
const Path = lazy(() => import("@/components/sections/Path").then((m) => ({ default: m.Path })));
const Awards = lazy(() => import("@/components/sections/Awards").then((m) => ({ default: m.Awards })));
const Games = lazy(() => import("@/components/sections/Games").then((m) => ({ default: m.Games })));
const Contact = lazy(() => import("@/components/sections/Contact").then((m) => ({ default: m.Contact })));
const AboutSushant = lazy(() => import("@/components/pages/AboutSushant").then((m) => ({ default: m.AboutSushant })));
const KonamiEasterEgg = lazy(() => import("@/components/ui/KonamiEasterEgg").then((m) => ({ default: m.KonamiEasterEgg })));

export default function App() {
  const [currentPath, setCurrentPath] = useState(() =>
    typeof window !== "undefined" ? window.location.pathname.replace(/\/$/, "") : ""
  );

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname.replace(/\/$/, ""));
    };

    window.addEventListener("popstate", handleLocationChange);
    return () => window.removeEventListener("popstate", handleLocationChange);
  }, []);

  const isAboutPage = currentPath === "/about-sushant";

  return (
    <MotionProvider>
      <div
        aria-hidden
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            "radial-gradient(60% 50% at 10% 8%, rgba(189,182,217,.35), transparent 70%), radial-gradient(50% 45% at 92% 30%, rgba(241,201,170,.32), transparent 70%), radial-gradient(55% 50% at 20% 85%, rgba(188,203,173,.35), transparent 70%)",
        }}
      />
      <Nav />
      {isAboutPage ? (
        <main id="main">
          <Suspense fallback={<div className="min-h-screen" />}>
            <AboutSushant />
          </Suspense>
        </main>
      ) : (
        <>
          <main id="main">
            <Hero />
            <Suspense fallback={<div className="min-h-[500px]" />}>
              <About />
            </Suspense>
            <Suspense fallback={<div className="min-h-[500px]" />}>
              <Skills />
            </Suspense>
            <Suspense fallback={<div className="min-h-[600px]" />}>
              <Projects />
            </Suspense>
            <Suspense fallback={<div className="min-h-[500px]" />}>
              <Path />
            </Suspense>
            <Suspense fallback={<div className="min-h-[500px]" />}>
              <Awards />
            </Suspense>
            <Suspense fallback={<div className="min-h-[500px]" />}>
              <Games />
            </Suspense>
          </main>
          <Suspense fallback={<div className="min-h-[400px]" />}>
            <Contact />
          </Suspense>
        </>
      )}
      <Suspense fallback={null}>
        <KonamiEasterEgg />
      </Suspense>
    </MotionProvider>
  );
}
