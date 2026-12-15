"use client";

import { useEffect } from "react";

interface CVModalProps {
  open: boolean;
  onClose: () => void;
}

export default function CVModal({ open, onClose }: CVModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Curriculum Vitae"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Panel */}
      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg)] shadow-2xl">
        {/* Sticky Modal Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg-raised)]/80 px-6 py-4 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
            <span className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-wider text-[var(--fg-muted)]">
              Curriculum Vitae
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="/Ayotomiwa-Oyewumi-CV.pdf"
              download="Ayotomiwa-Oyewumi-CV.pdf"
              className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-[family-name:var(--font-body)] text-xs font-medium text-[var(--fg)] transition-colors hover:border-[var(--accent)]"
            >
              Download PDF
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close CV"
              className="rounded-lg p-1.5 text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg)] hover:text-[var(--fg)]"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Scrollable CV Body */}
        <div className="overflow-y-auto px-6 py-8 sm:px-10 sm:py-10">
          {/* Header */}
          <header className="border-b border-[var(--border)] pb-6">
            <h2 className="font-[family-name:var(--font-headline)] text-2xl font-extrabold tracking-tight text-[var(--fg)] sm:text-3xl">
              Ayotomiwa David Oyewumi
            </h2>
            <p className="mt-1 font-[family-name:var(--font-body)] text-sm font-medium text-[var(--accent-bright)]">
              Robotics Engineer | Python, ROS, Motion Planning
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
              <span>Lagos, Nigeria</span>
              <span>·</span>
              <a
                href="mailto:ayot.oyewumi@gmail.com"
                className="underline decoration-[var(--border)] hover:text-[var(--fg)]"
              >
                ayot.oyewumi@gmail.com
              </a>
              <span>·</span>
              <span>+234 802 876 7067</span>
              <span>·</span>
              <a
                href="https://github.com/PontentialProgrammer"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[var(--border)] hover:text-[var(--fg)]"
              >
                GitHub
              </a>
              <span>·</span>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[var(--border)] hover:text-[var(--fg)]"
              >
                LinkedIn
              </a>
            </div>
          </header>

          <div className="mt-7 space-y-8 text-sm">
            {/* Summary */}
            <section>
              <h3 className="mb-2 font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Summary
              </h3>
              <p className="font-[family-name:var(--font-body)] leading-relaxed text-[var(--fg-muted)]">
                Electrical Engineering student building autonomous robotic systems
                using reinforcement learning, computer vision, and embedded
                control (Python, C, ROS, MuJoCo). Co-authored a NeurIPS 2026
                workshop paper on latent world-action models and developed
                vision-based manipulation policies.
              </p>
            </section>

            {/* Education */}
            <section>
              <h3 className="mb-3 font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Education
              </h3>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/40 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-[family-name:var(--font-headline)] font-bold text-[var(--fg)]">
                    Covenant University
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
                    Ogun State, Nigeria
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--fg)]">
                    B.Eng. Electrical Engineering · CGPA: 4.87 / 5.00
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-[var(--fg-muted)]">
                    Sep 2022 – Aug 2027 (Expected)
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">
                  <strong>Coursework:</strong> Control Systems, Software
                  Development Techniques, Engineering Mathematics (Linear
                  Algebra), Probability Theory &amp; Statistics
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
                  <strong>Research Interests:</strong> Reinforcement Learning,
                  AI Applications to Robots, Natural Language Processing
                </p>
              </div>
            </section>

            {/* Technical Skills */}
            <section>
              <h3 className="mb-3 font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Technical Skills
              </h3>
              <div className="grid gap-2.5 text-xs text-[var(--fg-muted)] sm:grid-cols-2">
                <div className="rounded-lg border border-[var(--border)] p-3">
                  <span className="font-semibold text-[var(--fg)]">Languages:</span>{" "}
                  Python, C (firmware), TypeScript, JavaScript, PHP, SQL
                </div>
                <div className="rounded-lg border border-[var(--border)] p-3">
                  <span className="font-semibold text-[var(--fg)]">ML &amp; Robotics:</span>{" "}
                  PyTorch, TensorFlow, JAX, Hugging Face, Scikit-learn, OpenCV,
                  MuJoCo, ROS, MATLAB/Simulink, Inverse Kinematics, Motion Planning
                </div>
                <div className="rounded-lg border border-[var(--border)] p-3">
                  <span className="font-semibold text-[var(--fg)]">Embedded &amp; CAD:</span>{" "}
                  STM32, Arduino, Microcontrollers, Sensor/Actuator Interfacing,
                  Fusion 360, AutoCAD
                </div>
                <div className="rounded-lg border border-[var(--border)] p-3">
                  <span className="font-semibold text-[var(--fg)]">Web &amp; Tools:</span>{" "}
                  Node.js, PHP, CodeIgniter, PostgreSQL, MySQL, Next.js, Tailwind, Git
                </div>
              </div>
            </section>

            {/* Professional Experience */}
            <section>
              <h3 className="mb-3 font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Professional Experience
              </h3>
              <div className="space-y-4">
                <div className="border-l-2 border-[var(--accent)] pl-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-[family-name:var(--font-headline)] font-bold text-[var(--fg)]">
                      Rekodi — AI Engineering Intern
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
                      Remote · Apr 2026 – Present
                    </span>
                  </div>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[var(--fg-muted)]">
                    <li>
                      Built audio upload architecture in Node.js/TypeScript Express
                      with controller, service, and route layers.
                    </li>
                    <li>
                      Implemented streaming uploads up to 200MB via Busboy directly
                      to S3-compatible storage within a 256MB RAM limit.
                    </li>
                    <li>
                      Validated metadata with Zod and stored records in PostgreSQL
                      via Drizzle ORM; received a full-time AI engineer offer.
                    </li>
                  </ul>
                </div>

                <div className="border-l-2 border-[var(--border)] pl-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-[family-name:var(--font-headline)] font-bold text-[var(--fg)]">
                      Techno Oil &amp; Gas Limited — Electrical Maintenance Intern
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
                      Lagos · Apr 2026 – Sep 2026
                    </span>
                  </div>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[var(--fg-muted)]">
                    <li>
                      Conducted electrical maintenance, troubleshooting, and hardware
                      support for industrial power &amp; high-voltage distribution.
                    </li>
                    <li>
                      Compiled technical summary reports on power distribution,
                      safety systems, and hardware performance metrics.
                    </li>
                  </ul>
                </div>

                <div className="border-l-2 border-[var(--border)] pl-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-[family-name:var(--font-headline)] font-bold text-[var(--fg)]">
                      VAS2NETS Technologies — Web Development Intern
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
                      Lagos · Aug 2025 – Sep 2025
                    </span>
                  </div>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[var(--fg-muted)]">
                    <li>
                      Developed full-stack e-commerce platform (BYIT) with PHP,
                      CodeIgniter, MySQL, and RESTful APIs.
                    </li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Research & Publications */}
            <section>
              <h3 className="mb-3 font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Research &amp; Publications
              </h3>
              <div className="space-y-4">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/40 p-4">
                  <p className="text-xs font-semibold text-[var(--fg)]">
                    NeurIPS 2026 Workshop on Robot Learning with World Models
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
                    T. Owolabi, H. Olawore, F. Adelakun, and{" "}
                    <strong className="text-[var(--fg)]">A. Oyewumi</strong>,
                    &ldquo;SmolWAM: A Latent World-Action Model for Robotic
                    Manipulation on Edge Devices&rdquo;, 2026 (arXiv preprint).
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-[var(--border)] p-3.5">
                    <p className="font-semibold text-[var(--fg)]">
                      ML Collective — Embodied AI Researcher
                    </p>
                    <p className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
                      Jun 2026 – Present
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">
                      Co-developed SmolWAM (95.5% LIBERO success rate, 11× faster
                      with 18.5× fewer operations) and INT8 quantisation/pruning on
                      2B-param Cosmos Policy.
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--border)] p-3.5">
                    <p className="font-semibold text-[var(--fg)]">
                      Control Systems Research Group
                    </p>
                    <p className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
                      2026 – Present
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">
                      Kinematic/dynamic modeling &amp; comparing PID, LQR, Sliding
                      Mode, MPC, and RL controllers for differential-drive mobile
                      robots in MATLAB/Simulink.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Leadership & Community */}
            <section>
              <h3 className="mb-3 font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Leadership &amp; Community
              </h3>
              <ul className="space-y-2 text-xs leading-relaxed text-[var(--fg-muted)]">
                <li>
                  <strong className="text-[var(--fg)]">Avenir Foundation</strong> — Founder &amp; Programme Lead (Jun 2026): Taught AI &amp; digital literacy to 30 secondary students in Lagos with 10 volunteers.
                </li>
                <li>
                  <strong className="text-[var(--fg)]">AXIS Robotics</strong> — Co-Founder &amp; Team Lead (2024–2025): Built 10-member student robotics group covering kinematics, control, and 3D simulation.
                </li>
                <li>
                  <strong className="text-[var(--fg)]">GDG Tech Fest &amp; Campus</strong> — Speaker (Jul 2025) &amp; Robotics Track Member: Live demoed 6-DOF robotic manipulator to 50+ attendees.
                </li>
                <li>
                  <strong className="text-[var(--fg)]">Peer Tutorial Representative</strong> — Covenant University EIE (2024): Taught tutorials for ~100 undergraduates.
                </li>
              </ul>
            </section>

            {/* Additional */}
            <section className="border-t border-[var(--border)] pt-4 text-xs text-[var(--fg-muted)]">
              <p>
                <strong className="text-[var(--fg)]">Languages:</strong> English
                (Native), Yoruba (Conversational), French (Basic)
              </p>
              <p className="mt-1">
                <strong className="text-[var(--fg)]">Interests:</strong> Music
                (Piano, Saxophone, Steel Drum), Callisthenics, Track &amp; Field,
                Poetry
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
