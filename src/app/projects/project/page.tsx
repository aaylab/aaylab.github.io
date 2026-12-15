"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { PROJECTS, ProjectItem } from "@/data/projects";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { dbRowToProjectItem } from "@/lib/projects-client";

function DynamicProjectReader() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug") || "";

  const staticMatch = PROJECTS.find((p) => p.slug === slug) || null;
  const [project, setProject] = useState<ProjectItem | null>(staticMatch);
  const [loading, setLoading] = useState(!staticMatch);

  useEffect(() => {
    if (!slug || !isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const { data } = await supabase
          .from("projects")
          .select("*")
          .eq("slug", slug)
          .maybeSingle();

        if (data) {
          setProject(dbRowToProjectItem(data));
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="font-[family-name:var(--font-headline)] text-2xl font-bold text-[var(--fg)]">
          Project not found
        </h1>
        <Link
          href="/projects"
          className="mt-6 inline-block rounded-lg bg-[var(--accent)] px-4 py-2 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE]"
        >
          Back to Projects
        </Link>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-3xl px-6 py-16 md:py-24">
      <div className="mb-10">
        <Link
          href="/projects"
          className="group inline-flex items-center gap-1.5 font-[family-name:var(--font-body)] text-xs text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
        >
          <span className="transition-transform group-hover:-translate-x-1">←</span>
          <span>All projects</span>
        </Link>
      </div>

      <header className="mb-10">
        <div className="mb-3 flex items-center gap-2.5">
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--accent-bright)]">
            {project.status}
          </span>
          <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
            {project.year}
          </span>
        </div>

        <h1 className="font-[family-name:var(--font-headline)] text-3xl font-extrabold tracking-tight text-[var(--fg)] md:text-5xl">
          {project.title}
        </h1>

        <p className="mt-3 font-[family-name:var(--font-body)] text-base leading-relaxed text-[var(--fg-muted)]">
          {project.description}
        </p>

        {project.coverImage && (
          <div className="mt-8 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]">
            <img
              src={project.coverImage}
              alt={project.title}
              className="max-h-[460px] w-full object-cover"
            />
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-1.5">
          {project.tags.map((tag) => (
            <span
              key={tag}
              className="rounded border border-[var(--border)] bg-[var(--bg-raised)] px-2.5 py-1 font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-8 flex items-center gap-3">
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE] transition-colors hover:bg-[var(--accent-bright)]"
            >
              <span>Live Preview ↗</span>
            </a>
          )}
          {project.githubUrl && (
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-raised)] px-4 py-2 font-[family-name:var(--font-headline)] text-xs font-medium text-[var(--fg)] transition-colors hover:border-[var(--accent)]"
            >
              <span>Source Repository</span>
            </a>
          )}
        </div>
      </header>

      <div
        className="prose mx-auto border-t border-[var(--border)] pt-8"
        dangerouslySetInnerHTML={{ __html: project.fullStory }}
      />
    </article>
  );
}

export default function DynamicProjectPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[55vh] items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
        </div>
      }
    >
      <DynamicProjectReader />
    </Suspense>
  );
}
