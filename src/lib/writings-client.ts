"use client";

import { useEffect, useState } from "react";
import { WRITINGS, WritingItem } from "@/data/writings";
import { isSupabaseConfigured, supabase, DbWriting } from "@/lib/supabase";

export interface MergedWritingItem extends WritingItem {
  fromDb?: boolean;
}

export function extractImagesFromHtml(html: string): string[] {
  const urls: string[] = [];
  const regex = /<img[^>]+src=["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    if (match[1] && match[1].trim()) {
      urls.push(match[1].trim());
    }
  }
  return urls;
}

export function getWritingHref(item: MergedWritingItem): string {
  return item.fromDb ? `/writing/post?slug=${encodeURIComponent(item.slug)}` : `/writing/${item.slug}`;
}

export function dbRowToWritingItem(row: DbWriting & { published_date?: string; images?: string[] }): MergedWritingItem {
  const extracted = extractImagesFromHtml(row.content || "");
  return {
    slug: row.slug,
    title: row.title,
    type: row.type,
    date:
      row.published_date ||
      (row.created_at
        ? new Date(row.created_at).toLocaleDateString("en-US", {
            month: "short",
            year: "numeric",
          })
        : "Recent"),
    readTime: row.read_time || "1 min",
    excerpt: row.excerpt || "",
    content: row.content || "",
    tags: row.tags || [],
    images: row.images && row.images.length > 0 ? row.images : extracted,
    fromDb: true,
  };
}

export function useAllWritings(): MergedWritingItem[] {
  const [items, setItems] = useState<MergedWritingItem[]>(WRITINGS);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("writings")
          .select("*")
          .eq("is_published", true)
          .order("created_at", { ascending: false });

        if (error || !data || cancelled) return;

        const dbItems = data.map((row) => dbRowToWritingItem(row));
        const dbSlugs = new Set(dbItems.map((d) => d.slug));
        const merged = [
          ...dbItems,
          ...WRITINGS.filter((w) => !dbSlugs.has(w.slug)),
        ];
        setItems(merged);
      } catch {
        // keep static writings
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return items;
}
