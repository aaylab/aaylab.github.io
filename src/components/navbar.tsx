"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useTheme } from "@/components/theme-provider";
import CVModal from "@/components/cv-modal";
import Logo from "@/components/logo";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/projects", label: "Projects" },
  { href: "/writing", label: "Writing" },
  { href: "/feed", label: "Poem Feed" },
  { href: "/about", label: "About" },
  { href: "/now", label: "Now" },
  { href: "/bookshelf", label: "Bookshelf" },
];

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cvOpen, setCvOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 4);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? "border-b border-[var(--border)] backdrop-blur-xl"
            : "border-b border-transparent bg-transparent"
        }`}
        style={{
          backgroundColor: scrolled
            ? "color-mix(in srgb, var(--bg) 68%, transparent)"
            : "transparent",
          backdropFilter: scrolled ? "blur(16px) saturate(160%)" : "none",
          WebkitBackdropFilter: scrolled ? "blur(16px) saturate(160%)" : "none",
        }}
      >
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          {/* Brand */}
          <Link
            href="/"
            className="group flex items-center gap-2 font-[family-name:var(--font-headline)] text-lg font-bold tracking-tight text-[var(--fg)]"
          >
            <Logo className="h-7 w-7 text-[var(--fg)] transition-transform duration-200 group-hover:scale-105" />
            <span>
              <span className="text-[var(--accent)] transition-colors group-hover:text-[var(--accent-bright)]">
                AY
              </span>
              <span className="text-[var(--fg-muted)]">.</span>
              <span>LAB</span>
            </span>
          </Link>

          {/* Desktop nav links */}
          <ul className="hidden items-center gap-6 md:flex">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="font-[family-name:var(--font-body)] text-xs font-medium tracking-wide text-[var(--fg-muted)] transition-colors duration-150 hover:text-[var(--fg)]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => setCvOpen(true)}
                className="rounded-md border border-[var(--border)] bg-[var(--bg-raised)]/60 px-2.5 py-1 font-[family-name:var(--font-mono)] text-[11px] font-medium text-[var(--accent)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-bright)]"
              >
                CV
              </button>
            </li>
          </ul>

          {/* Right side: theme toggle + mobile hamburger */}
          <div className="flex items-center gap-2">
            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title={theme === "dark" ? "Switch to warm cream mode" : "Switch to dark mode"}
              className="rounded-lg p-2 text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-raised)] hover:text-[var(--fg)]"
            >
              {theme === "dark" ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            {/* Mobile hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
              className="rounded-lg p-2 text-[var(--fg-muted)] hover:text-[var(--fg)] md:hidden"
            >
              {mobileOpen ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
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
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              )}
            </button>
          </div>
        </nav>

        {/* Mobile menu overlay */}
        <div
          className={`fixed inset-0 top-0 z-40 backdrop-blur-xl transition-opacity duration-200 md:hidden ${
            mobileOpen
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0"
          }`}
          style={{
            backgroundColor: "color-mix(in srgb, var(--bg) 96%, transparent)",
          }}
        >
          <div className="flex h-full flex-col items-center justify-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="font-[family-name:var(--font-headline)] text-xl font-medium tracking-tight text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
              >
                {link.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setCvOpen(true);
              }}
              className="mt-2 rounded-lg border border-[var(--accent)] px-5 py-2 font-[family-name:var(--font-mono)] text-sm font-medium text-[var(--accent)]"
            >
              View CV
            </button>
          </div>
        </div>
      </header>

      <CVModal open={cvOpen} onClose={() => setCvOpen(false)} />
    </>
  );
}
