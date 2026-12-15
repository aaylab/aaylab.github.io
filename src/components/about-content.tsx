"use client";

import { useSiteContent } from "@/lib/site-content";

export default function AboutContent() {
  const content = useSiteContent();

  return (
    <div className="mx-auto max-w-3xl px-6 py-16 md:py-24">
      {/* Header */}
      <div className="mb-10">
        <div className="mb-4 h-0.5 w-10 bg-[var(--accent)]" />
        <h1 className="font-[family-name:var(--font-headline)] text-3xl font-bold tracking-tight text-[var(--fg)] md:text-5xl">
          {content.aboutTitle}
        </h1>
      </div>

      {/* Editable Content */}
      <div
        className="prose"
        dangerouslySetInnerHTML={{ __html: content.aboutBodyHtml }}
      />

      <div className="prose mt-8">
        <hr />
        <p>
          Open to technical collaborations, research discussions, and interesting
          problems. Reach out on{" "}
          <a href={content.linkedinUrl} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          ,{" "}
          <a href={content.githubUrl} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          , or{" "}
          <a href={content.substackUrl} target="_blank" rel="noopener noreferrer">
            Substack
          </a>
          .
        </p>
      </div>
    </div>
  );
}
