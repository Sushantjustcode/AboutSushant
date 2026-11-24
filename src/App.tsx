import { useEffect, useState } from "react";
import { MotionProvider } from "@/lib/motion";
import {
  Nav,
  Hero,
  About,
  Skills,
  Projects,
  Path,
  Awards,
  Games,
  Contact,
} from "@/components";
import { AboutSushant } from "@/components/pages/AboutSushant";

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
          <AboutSushant />
        </main>
      ) : (
        <>
          <main id="main">
            <Hero />
            <About />
            <Skills />
            <Projects />
            <Path />
            <Awards />
            <Games />
          </main>
          <Contact />
        </>
      )}
    </MotionProvider>
  );
}
