import { useEffect } from "react";
import { CONTACT, SKILLS, PROJECTS, EXPERIENCE, ACHIEVEMENTS, EDUCATION, STRENGTHS } from "@/data/profile";
import { downloadResume } from "@/lib/resume";
import { sfx } from "@/lib/sfx";
import { Magnetic } from "@/components/ui/Magnetic";
import sushantAvatar from "@/assets/sushant_1.webp";

export function AboutSushant() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document.title = "About Sushant | Full-Stack Developer & 3D Environment Designer";
  }, []);

  const navigateHome = (e: React.MouseEvent, hash = "") => {
    e.preventDefault();
    sfx.click();
    window.history.pushState({}, "", `/${hash}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };

  return (
    <article className="min-h-screen text-ink pb-20 px-4 sm:px-6 md:px-10 pt-24 sm:pt-28 max-w-[960px] mx-auto">
      {/* Breadcrumb Navigation (Semantic & SEO-Friendly) */}
      <nav aria-label="Breadcrumb" className="mb-6 sm:mb-8">
        <ol className="flex items-center gap-2 font-mono text-xs sm:text-sm text-ink-soft">
          <li>
            <a
              href="/"
              onClick={(e) => navigateHome(e)}
              className="hover:text-ink underline underline-offset-4 decoration-lav-deep/40 transition-colors"
            >
              Home
            </a>
          </li>
          <li aria-hidden="true" className="text-ink/30">/</li>
          <li className="text-ink font-semibold" aria-current="page">About Sushant</li>
        </ol>
      </nav>

      {/* Header Banner */}
      <header className="paper p-6 sm:p-10 !rounded-3xl mb-8 sm:mb-12 shadow-sm border border-white/60 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-8">
          {/* Avatar Thumbnail */}
          <div className="relative w-32 h-32 sm:w-40 sm:h-40 shrink-0 rounded-2xl overflow-hidden shadow-md border-2 border-white/80 bg-cream">
            <img
              src={sushantAvatar}
              alt="Sushant - Official Profile Illustration"
              width={160}
              height={160}
              className="w-full h-full object-contain"
              fetchPriority="high"
            />
          </div>

          <div className="flex-1 text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono bg-lav/30 text-ink border border-lav/50 mb-3">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Official Biography · Personal Entity Overview
            </div>

            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-ink leading-[1.05]">
              About Sushant
            </h1>

            <p className="font-sans text-base sm:text-lg text-ink-soft mt-2 leading-relaxed">
              Full-Stack MERN Developer and level designer &amp; 3D Environment artist pursuing BCA in Artificial Intelligence at Kurukshetra University.
            </p>

            {/* Quick Actions */}
            <div className="mt-5 flex flex-wrap items-center justify-center md:justify-start gap-3">
              <Magnetic>
                <a
                  href="/"
                  onClick={(e) => navigateHome(e)}
                  className="key key-ink !px-4 sm:!px-5 !py-2 !text-xs sm:!text-sm"
                >
                  <span>← Back to Workshop</span>
                </a>
              </Magnetic>

              <Magnetic>
                <button
                  type="button"
                  onClick={() => {
                    sfx.coin();
                    downloadResume();
                  }}
                  className="key key-butter !px-4 sm:!px-5 !py-2 !text-xs sm:!text-sm"
                >
                  <span>⇩ Download Résumé</span>
                </button>
              </Magnetic>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Sections answering core Google Entity Queries */}
      <div className="space-y-8 sm:space-y-12">
        {/* Section 1: Who is Sushant? */}
        <section aria-labelledby="who-is-sushant" className="paper p-6 sm:p-8 !rounded-2xl shadow-xs">
          <span className="eyebrow block text-lav-deep mb-1">Entity Background</span>
          <h2 id="who-is-sushant" className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight mb-4">
            Who is Sushant?
          </h2>
          <div className="prose prose-neutral max-w-none text-ink-soft leading-relaxed space-y-3.5 text-[0.95rem] sm:text-base">
            <p>
              <strong className="text-ink font-semibold">Sushant</strong> is an Indian software engineer, full-stack web developer, and 3D environment artist. He is currently pursuing his Bachelor of Computer Applications with a specialization in Artificial Intelligence (BCA - AI) from <strong className="text-ink font-semibold">Kurukshetra University (KUK)</strong>.
            </p>
            <p>
              Operating at the intersection of technical engineering and visual craft, Sushant approaches digital development as a two-bench workshop: on one bench, he architected scalable full-stack web applications with the MERN stack (MongoDB, Express.js, React.js, Node.js); on the other, he crafts atmospheric, game-ready 3D worlds, procedural props, and level designs using Blender, Unity, and Unreal Engine 5.
            </p>
            <p>
              His work is characterized by thoughtful tactile design, performant application architecture, responsive interfaces, and disciplined problem-solving rooted in core computer science principles.
            </p>
          </div>
        </section>

        {/* Section 2: What Does Sushant Do? */}
        <section aria-labelledby="what-sushant-does" className="paper p-6 sm:p-8 !rounded-2xl shadow-xs">
          <span className="eyebrow block text-sage-deep mb-1">Core Discipline</span>
          <h2 id="what-sushant-does" className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight mb-4">
            What Does Sushant Do?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mt-4">
            <div className="p-4 sm:p-5 rounded-xl bg-cream/40 border border-ink/10">
              <span className="text-2xl mb-2 block" aria-hidden="true">💻</span>
              <h3 className="font-display text-lg font-semibold text-ink mb-2">
                Full-Stack Web Engineering
              </h3>
              <p className="text-sm text-ink-soft leading-relaxed">
                Sushant engineers end-to-end modern web applications utilizing MongoDB, Express.js, React.js, and Node.js. He specializes in designing clean RESTful APIs, modular frontend component systems, authentication workflows, and responsive, kinetic interfaces animated with GSAP and Lenis.
              </p>
            </div>

            <div className="p-4 sm:p-5 rounded-xl bg-cream/40 border border-ink/10">
              <span className="text-2xl mb-2 block" aria-hidden="true">🌲</span>
              <h3 className="font-display text-lg font-semibold text-ink mb-2">
                Game &amp; 3D Environment Art
              </h3>
              <p className="text-sm text-ink-soft leading-relaxed">
                Sushant designs immersive 3D scenes, level layouts, and game-ready assets. Utilizing Blender, Unity Engine, and Unreal Engine 5, he works with PBR materials, volumetric fog, moonlight lighting schemes, and environmental storytelling that balances aesthetic immersion with game performance.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: What Are Sushant's Skills? */}
        <section aria-labelledby="sushant-skills" className="paper p-6 sm:p-8 !rounded-2xl shadow-xs">
          <span className="eyebrow block text-lav-deep mb-1">Technical Stack</span>
          <h2 id="sushant-skills" className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight mb-4">
            What Are Sushant's Skills?
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {SKILLS.map((group) => (
              <div key={group.id} className="p-4 rounded-xl border border-ink/10 bg-ivory/60 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-base font-semibold text-ink mb-1">{group.label}</h3>
                  <p className="text-xs text-ink-soft mb-3">{group.note}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((skill) => (
                    <span
                      key={skill}
                      className="chip !text-[0.72rem] !py-0.5 !px-2 font-mono"
                      style={{ ["--chip" as string]: group.tone }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-ink/10">
            <span className="eyebrow block mb-2">Engineering Competencies</span>
            <div className="flex flex-wrap gap-2">
              {STRENGTHS.map((strength) => (
                <span key={strength} className="chip !text-[0.74rem] !py-1 !px-2.5 font-sans font-medium">
                  ✓ {strength}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Section 4: What Projects Has Sushant Created? */}
        <section aria-labelledby="sushant-projects" className="paper p-6 sm:p-8 !rounded-2xl shadow-xs">
          <span className="eyebrow block text-butter mb-1">Selected Works</span>
          <h2 id="sushant-projects" className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight mb-4">
            What Projects Has Sushant Created?
          </h2>
          <div className="space-y-5">
            {PROJECTS.map((project) => (
              <article key={project.id} className="p-4 sm:p-5 rounded-xl border border-ink/10 bg-cream/30">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="font-display text-lg sm:text-xl font-semibold text-ink">
                    {project.title}
                  </h3>
                  <span className="chip !text-[0.7rem] uppercase font-mono font-bold">
                    {project.kind === "software" ? "MERN Application" : "3D Environment"}
                  </span>
                </div>
                <p className="font-serif italic text-sm text-lav-deep mb-2">{project.tagline}</p>
                <p className="text-sm text-ink-soft leading-relaxed mb-3">{project.summary}</p>

                <ul className="list-disc list-inside text-xs sm:text-sm text-ink-soft space-y-1 mb-3">
                  {project.points.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>

                <div className="flex flex-wrap gap-1.5">
                  {project.stack.map((tech) => (
                    <span key={tech} className="chip !text-[0.7rem] !py-0.5 !px-2 font-mono">
                      {tech}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 5: What is Sushant's Professional Journey? */}
        <section aria-labelledby="sushant-journey" className="paper p-6 sm:p-8 !rounded-2xl shadow-xs">
          <span className="eyebrow block text-blue-deep mb-1">Timeline &amp; Milestones</span>
          <h2 id="sushant-journey" className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight mb-4">
            What is Sushant's Professional Journey?
          </h2>

          <div className="space-y-6">
            <h3 className="eyebrow !text-ink-soft/80">Experience &amp; Internships</h3>
            <div className="space-y-4">
              {EXPERIENCE.map((exp) => (
                <div key={exp.id} className="p-4 sm:p-5 rounded-xl border border-ink/10 bg-ivory/50">
                  <div className="flex flex-wrap items-baseline justify-between gap-1 mb-1">
                    <h4 className="font-display text-base sm:text-lg font-bold text-ink">{exp.role}</h4>
                    <span className="font-mono text-xs text-ink-soft font-semibold">{exp.period}</span>
                  </div>
                  <p className="text-xs font-mono text-lav-deep mb-2">{exp.org}</p>
                  <p className="text-sm text-ink-soft leading-relaxed mb-2">{exp.detail}</p>
                  <ul className="list-disc list-inside text-xs text-ink-soft/90 space-y-1">
                    {exp.points.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <h3 className="eyebrow !text-ink-soft/80 pt-4 border-t border-ink/10">Academic Degree</h3>
            <div className="p-4 rounded-xl border border-ink/10 bg-ivory/50">
              {EDUCATION.map((edu) => (
                <div key={edu.id}>
                  <h4 className="font-display text-base font-bold text-ink">{edu.title}</h4>
                  <p className="text-xs font-mono text-ink-soft">{edu.place} · In Progress</p>
                </div>
              ))}
            </div>

            <h3 className="eyebrow !text-ink-soft/80 pt-4 border-t border-ink/10">Recognitions &amp; Awards</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ACHIEVEMENTS.map((ach) => (
                <div key={ach.id} className="p-3.5 rounded-xl border border-ink/10 bg-cream/40">
                  <span className="text-xs font-mono font-bold text-lav-deep block">{ach.result}</span>
                  <h4 className="font-display text-sm font-semibold text-ink mt-0.5">{ach.title}</h4>
                  <span className="text-xs text-ink-soft/80 block mt-1">{ach.where}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 6: How Can People Connect with Sushant? */}
        <section aria-labelledby="connect-with-sushant" className="paper p-6 sm:p-8 !rounded-2xl shadow-xs">
          <span className="eyebrow block text-lav-deep mb-1">Get in Touch</span>
          <h2 id="connect-with-sushant" className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight mb-4">
            How Can People Connect with Sushant?
          </h2>
          <p className="text-sm sm:text-base text-ink-soft leading-relaxed mb-5">
            Sushant is open to full-stack engineering roles, software development internships, and collaborative 3D/game projects. You can connect with him through his verified profiles or send a direct note:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <a
              href={CONTACT.github}
              target="_blank"
              rel="noreferrer noopener"
              onClick={() => sfx.click()}
              className="key key-sm flex items-center justify-between p-3"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sage-deep">&lt;/&gt;</span>
                <span className="font-semibold text-sm">GitHub</span>
              </div>
              <span aria-hidden="true">↗</span>
            </a>

            <a
              href={CONTACT.linkedin}
              target="_blank"
              rel="noreferrer noopener"
              onClick={() => sfx.click()}
              className="key key-sm flex items-center justify-between p-3"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-lav-deep">in</span>
                <span className="font-semibold text-sm">LinkedIn</span>
              </div>
              <span aria-hidden="true">↗</span>
            </a>

            <a
              href={`mailto:${CONTACT.email}`}
              onClick={() => sfx.click()}
              className="key key-sm flex items-center justify-between p-3"
            >
              <div className="flex items-center gap-2">
                <span>✉</span>
                <span className="font-semibold text-sm">Email Sushant</span>
              </div>
              <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className="mt-6 pt-4 border-t border-ink/10 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-soft">
            <span>📍 Location: Karnal, Haryana, India</span>
            <span>⚡ Typical response window: Within 24 hours</span>
            <a
              href="/#contact"
              onClick={(e) => navigateHome(e, "#contact")}
              className="font-semibold text-lav-deep hover:underline"
            >
              Or use interactive contact form →
            </a>
          </div>
        </section>
      </div>

      {/* Footer Navigation */}
      <footer className="mt-12 text-center border-t border-ink/10 pt-6">
        <a
          href="/"
          onClick={(e) => navigateHome(e)}
          className="key key-sm key-lav inline-flex items-center gap-2"
        >
          <span>← Back to Sushant's Homepage &amp; Workshop</span>
        </a>
      </footer>
    </article>
  );
}
