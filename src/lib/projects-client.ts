"use client";

import { useEffect, useState } from "react";
import { PROJECTS, ProjectItem } from "@/data/projects";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export interface MergedProjectItem extends ProjectItem {
  fromDb?: boolean;
}

const STATIC_SLUGS = new Set(PROJECTS.map((p) => p.slug));

export function getProjectHref(project: MergedProjectItem): string {
  if (project.fromDb || !STATIC_SLUGS.has(project.slug)) {
    return `/projects/project?slug=${encodeURIComponent(project.slug)}`;
  }
  return `/projects/${project.slug}`;
}

export interface DbProject {
  id?: string;
  slug: string;
  title: string;
  description: string;
  full_story: string;
  tags: string[];
  cover_image?: string;
  live_url?: string;
  github_url?: string;
  year: string;
  status: "Active" | "Completed" | "Research";
  sort_order?: number;
  created_at?: string;
}

export function dbRowToProjectItem(row: DbProject): MergedProjectItem {
  return {
    slug: row.slug,
    title: row.title,
    description: row.description || "",
    fullStory: row.full_story || "",
    tags: Array.isArray(row.tags) ? row.tags : [],
    coverImage: row.cover_image || undefined,
    liveUrl: row.live_url || undefined,
    githubUrl: row.github_url || undefined,
    year: row.year || "2026",
    status: row.status || "Active",
    fromDb: true,
  };
}

export function useAllProjects(): MergedProjectItem[] {
  const [items, setItems] = useState<MergedProjectItem[]>(PROJECTS);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("projects")
          .select("*")
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false });

        if (error || !data || cancelled) return;

        if (data.length > 0) {
          setItems(data.map((row) => dbRowToProjectItem(row)));
        }
      } catch {
        // keep static projects
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return items;
}
