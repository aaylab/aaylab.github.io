import type { Metadata } from "next";
import AboutContent from "@/components/about-content";

export const metadata: Metadata = {
  title: "About",
  description: "Who I am, what I do, and what I care about.",
};

export default function AboutPage() {
  return <AboutContent />;
}
