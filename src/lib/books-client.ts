"use client";

import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export interface BookItem {
  id?: string;
  title: string;
  author: string;
  status: "reading" | "read" | "recommend";
  note: string;
  coverUrl?: string;
}

export const DEFAULT_BOOKS: BookItem[] = [
  {
    title: "Designing Data-Intensive Applications",
    author: "Martin Kleppmann",
    status: "reading",
    note: "Dense, rigorous, and indispensable for anyone building distributed systems.",
  },
  {
    title: "The Remains of the Day",
    author: "Kazuo Ishiguro",
    status: "reading",
    note: "Masterclass in unsaid words and subtle emotional restraint.",
  },
  {
    title: "Clean Code",
    author: "Robert C. Martin",
    status: "read",
    note: "Formative in instilling discipline around naming and single responsibility.",
  },
  {
    title: "Things Fall Apart",
    author: "Chinua Achebe",
    status: "read",
    note: "The foundational text of African literature. Beautifully spare sentences.",
  },
  {
    title: "Deep Learning",
    author: "Ian Goodfellow et al.",
    status: "read",
    note: "The definitive mathematical treatment of modern architectures.",
  },
  {
    title: "A Swim in a Pond in the Rain",
    author: "George Saunders",
    status: "recommend",
    note: "The finest treatise on the microscopic mechanics of fiction.",
  },
  {
    title: "The Pragmatic Programmer",
    author: "David Thomas & Andrew Hunt",
    status: "recommend",
    note: "Timeless mental models for sustainable software delivery.",
  },
];

export function useAllBooks(): BookItem[] {
  const [books, setBooks] = useState<BookItem[]>(DEFAULT_BOOKS);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("books")
          .select("*")
          .order("created_at", { ascending: false });

        if (error || !data || cancelled) return;

        if (data.length > 0) {
          setBooks(
            data.map((row) => ({
              id: row.id,
              title: row.title,
              author: row.author,
              status: row.status,
              note: row.note || "",
              coverUrl: row.cover_url || undefined,
            }))
          );
        }
      } catch {
        // keep defaults
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return books;
}
