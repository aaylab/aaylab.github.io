"use client";

import Link from "next/link";
import { useAllProjects, getProjectHref } from "@/lib/projects-client";

export default function ProjectsPage() {
  const projects = useAllProjects();

  return (
    <div className="mx-auto max-w-5xl px-6 py-16 md:py-24">
      {/* Header */}
      <div className="mb-12">
        <div className="mb-4 h-0.5 w-10 bg-[var(--accent)]" />
        <h1 className="font-[family-name:var(--font-headline)] text-3xl font-bold tracking-tight text-[var(--fg)] md:text-5xl">
          Projects
        </h1>
        <p className="mt-3 max-w-xl font-[family-name:var(--font-body)] text-base text-[var(--fg-muted)]">
          Applied machine learning, distributed platforms, and embedded hardware.
        </p>
      </div>

      {/* Project grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {projects.map((project) => (
          <Link
            key={project.slug}
            href={getProjectHref(project)}
            className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/30 transition-all duration-200 hover:border-[var(--accent)]/40 hover:bg-[var(--bg-raised)]"
          >
            <div>
              {project.coverImage && (
                <div className="aspect-[16/9] w-full overflow-hidden border-b border-[var(--border)] bg-[var(--bg)]">
                  <img
                    src={project.coverImage}
                    alt={project.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
              )}
              <div className="p-6 pb-0">
                <div className="flex items-center justify-between">
                  <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
                    {project.year}
                  </span>
                  <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--accent-bright)]">
                    {project.status}
                  </span>
                </div>
                <h2 className="mt-3 font-[family-name:var(--font-headline)] text-xl font-bold text-[var(--fg)] transition-colors group-hover:text-[var(--accent-bright)]">
                  {project.title}
                </h2>
                <p className="mt-2 font-[family-name:var(--font-body)] text-xs leading-relaxed text-[var(--fg-muted)]">
                  {project.description}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 p-6 pt-5">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
