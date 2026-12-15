"use client";

import Link from "next/link";
import NewsletterForm from "@/components/newsletter-form";
import { useSiteContent } from "@/lib/site-content";
import { useAllWritings, getWritingHref } from "@/lib/writings-client";
import { useAllProjects, getProjectHref } from "@/lib/projects-client";

const typeBadgeColors: Record<string, string> = {
  Essay: "bg-[var(--accent-soft)] text-[var(--accent)]",
  Poem: "bg-[var(--accent-soft)] text-[var(--accent-bright)]",
  Story: "bg-[var(--border)] text-[var(--fg)]",
  Technical: "bg-[var(--bg-raised)] text-[var(--fg-muted)]",
  Note: "bg-[var(--bg-raised)] text-[var(--fg-muted)]",
};

export default function HomeClient() {
  const content = useSiteContent();
  const allWritings = useAllWritings();
  const allProjects = useAllProjects();
  const latestWriting = allWritings.slice(0, 4);
  const latestProjects = allProjects.slice(0, 3);

  return (
    <div className="mx-auto max-w-5xl px-6">
      {/* ── Hero ── */}
      <section className="pb-16 pt-20 md:pb-24 md:pt-28">
        {/* Accent marker */}
        <div className="mb-6 flex items-center gap-3">
          <div className="h-0.5 w-10 bg-[var(--accent)]" />
          <span className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-wider text-[var(--accent)]">
            {content.heroKicker}
          </span>
        </div>

        <h1 className="font-[family-name:var(--font-headline)] text-4xl font-extrabold tracking-tight text-[var(--fg)] md:text-6xl lg:text-7xl">
          {content.heroName}
        </h1>

        <p className="mt-4 font-[family-name:var(--font-headline)] text-lg font-medium text-[var(--fg-muted)] md:text-xl">
          {content.heroSubtitle}
        </p>

        <p className="mt-4 max-w-xl font-[family-name:var(--font-body)] text-base leading-relaxed text-[var(--fg-muted)] md:text-lg">
          {content.heroBio}
        </p>

        {/* Social row */}
        <div className="mt-8 flex items-center gap-5 font-[family-name:var(--font-body)] text-xs">
          <a
            href={content.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--fg-muted)] transition-colors hover:text-[var(--accent)]"
          >
            LinkedIn
          </a>
          <span className="text-[var(--border)]">/</span>
          <a
            href={content.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--fg-muted)] transition-colors hover:text-[var(--accent)]"
          >
            GitHub
          </a>
          <span className="text-[var(--border)]">/</span>
          <a
            href={content.substackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--fg-muted)] transition-colors hover:text-[var(--accent)]"
          >
            Substack
          </a>
        </div>
      </section>

      {/* ── Latest Work Grid ── */}
      <section className="grid gap-14 pb-24 md:grid-cols-2 md:gap-12">
        {/* Projects column */}
        <div>
          <div className="mb-6 flex items-center justify-between border-b border-[var(--border)] pb-3">
            <h2 className="font-[family-name:var(--font-headline)] text-sm font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Featured Projects
            </h2>
            <Link
              href="/projects"
              className="font-[family-name:var(--font-body)] text-xs text-[var(--accent)] transition-colors hover:text-[var(--accent-bright)]"
            >
              All projects →
            </Link>
          </div>

          <div className="flex flex-col gap-3.5">
            {latestProjects.map((project) => (
              <Link
                key={project.slug}
                href={getProjectHref(project)}
                className="group rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/40 p-5 transition-all duration-200 hover:border-[var(--accent)]/40 hover:bg-[var(--bg-raised)]"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-[family-name:var(--font-headline)] text-base font-bold text-[var(--fg)] transition-colors group-hover:text-[var(--accent-bright)]">
                    {project.title}
                  </h3>
                  <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
                    {project.year}
                  </span>
                </div>
                <p className="mt-1.5 font-[family-name:var(--font-body)] text-xs leading-relaxed text-[var(--fg-muted)]">
                  {project.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--fg-muted)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Writing column */}
        <div>
          <div className="mb-6 flex items-center justify-between border-b border-[var(--border)] pb-3">
            <h2 className="font-[family-name:var(--font-headline)] text-sm font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Latest Writing
            </h2>
            <Link
              href="/writing"
              className="font-[family-name:var(--font-body)] text-xs text-[var(--accent)] transition-colors hover:text-[var(--accent-bright)]"
            >
              All writing →
            </Link>
          </div>

          <div className="flex flex-col divide-y divide-[var(--border)]">
            {latestWriting.map((piece) => (
              <Link
                key={piece.slug}
                href={getWritingHref(piece)}
                className="group flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`rounded-full px-2 py-0.5 font-[family-name:var(--font-body)] text-[10px] font-medium ${
                      typeBadgeColors[piece.type] || ""
                    }`}
                  >
                    {piece.type}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
                    {piece.date}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
                    · {piece.readTime}
                  </span>
                </div>
                <h3 className="font-[family-name:var(--font-headline)] text-base font-semibold text-[var(--fg)] transition-colors group-hover:text-[var(--accent-bright)]">
                  {piece.title}
                </h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Newsletter Section ── */}
      <section className="border-t border-[var(--border)] py-16 md:py-20">
        <div className="mx-auto max-w-md text-center">
          <span className="font-[family-name:var(--font-mono)] text-xs font-medium uppercase tracking-wider text-[var(--accent)]">
            {content.newsletterKicker}
          </span>
          <h2 className="mt-2 font-[family-name:var(--font-headline)] text-2xl font-bold text-[var(--fg)] md:text-3xl">
            {content.newsletterTitle}
          </h2>
          <p className="mt-2 font-[family-name:var(--font-body)] text-sm text-[var(--fg-muted)]">
            {content.newsletterDescription}
          </p>

          <NewsletterForm />

          <p className="mt-4 font-[family-name:var(--font-body)] text-xs text-[var(--fg-muted)]">
            Also syndicated on{" "}
            <a
              href={content.substackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent)] underline transition-colors hover:text-[var(--accent-bright)]"
            >
              Substack
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}
