"use client";

import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export interface SiteContent {
  heroKicker: string;
  heroName: string;
  heroSubtitle: string;
  heroBio: string;
  newsletterKicker: string;
  newsletterTitle: string;
  newsletterDescription: string;
  linkedinUrl: string;
  githubUrl: string;
  substackUrl: string;
  aboutTitle: string;
  aboutBodyHtml: string;
  nowUpdated: string;
  nowBodyHtml: string;
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  heroKicker: "Portfolio & Notebook",
  heroName: "Ayotomiwa Oyewumi",
  heroSubtitle: "Systems Engineer · Applied ML · Writer",
  heroBio:
    "I build at the intersection of machine learning, robotics, and distributed software, and write about the craft that connects them — essays, verse, short fiction, and technical notes.",
  newsletterKicker: "Dispatches & Notes",
  newsletterTitle: "Stay in the loop",
  newsletterDescription:
    "Reflections on software, verse, and systems engineering. No noise.",
  linkedinUrl: "https://linkedin.com",
  githubUrl: "https://github.com/PontentialProgrammer",
  substackUrl: "https://substack.com/@icarusdaeda",
  aboutTitle: "About",
  aboutBodyHtml: `<p>I'm <strong>Ayotomiwa Oyewumi</strong> — an engineer, builder, and writer based in Lagos, Nigeria. My technical focus centers on applied machine learning, embedded systems, and distributed web platforms.</p>
<p>I view software engineering and writing as twin disciplines of distillation: in both, the challenge is taking sprawling complexity and reducing it until only the clear, necessary truth remains.</p>
<h2>Engineering Focus</h2>
<p>My toolkit spans C++, Python, TypeScript, Node.js, Next.js, and ML frameworks (TensorFlow, PyTorch, Hugging Face transformers). I've engineered NLP summarizers, edge computer-vision models, and full-stack developer platforms.</p>
<h2>Writing Practice</h2>
<p>Writing gives shape to thought. On this site, you'll find longform essays analyzing software craft, poems reflecting the sensory texture of Lagos, and occasional short fiction.</p>`,
  nowUpdated: "Last revised: December 2026",
  nowBodyHtml: `<p>This is a <a href="https://nownownow.com/about" target="_blank" rel="noopener noreferrer">now page</a> — a public record of what has my focus right now.</p>
<h2>Engineering</h2>
<ul>
  <li>Building out this unified portfolio and in-house drafting platform with Next.js and TipTap.</li>
  <li>Experimenting with quantized vision-language-action models on edge compute boards.</li>
</ul>
<h2>Writing</h2>
<ul>
  <li>Publishing daily verse in my Poetry a Day series on Substack Notes.</li>
  <li>Drafting essays on craft, autonomy, and systems thinking.</li>
</ul>
<h2>Reading</h2>
<ul>
  <li><em>Designing Data-Intensive Applications</em> by Martin Kleppmann</li>
  <li><em>The Remains of the Day</em> by Kazuo Ishiguro</li>
</ul>`,
};

const STORAGE_KEY = "aylab_site_content";

export function loadLocalSiteContent(): SiteContent {
  if (typeof window === "undefined") return DEFAULT_SITE_CONTENT;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SITE_CONTENT;
    return { ...DEFAULT_SITE_CONTENT, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export async function saveSiteContent(content: SiteContent): Promise<void> {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
    window.dispatchEvent(new Event("aylab-site-content-updated"));
  } catch {
    // ignore
  }

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from("site_content")
        .upsert(
          { id: "main", data: content, updated_at: new Date().toISOString() },
          { onConflict: "id" }
        );
    } catch {
      // local copy saved
    }
  }
}

export function useSiteContent(): SiteContent {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);

  useEffect(() => {
    setContent(loadLocalSiteContent());

    const onUpdate = () => setContent(loadLocalSiteContent());
    window.addEventListener("aylab-site-content-updated", onUpdate);

    if (isSupabaseConfigured && supabase) {
      (async () => {
        try {
          const { data } = await supabase
            .from("site_content")
            .select("data")
            .eq("id", "main")
            .maybeSingle();
          if (data?.data) {
            const merged = { ...DEFAULT_SITE_CONTENT, ...data.data };
            setContent(merged);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          }
        } catch {
          // ignore
        }
      })();
    }

    return () => window.removeEventListener("aylab-site-content-updated", onUpdate);
  }, []);

  return content;
}
