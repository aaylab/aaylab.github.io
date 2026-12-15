import type { Metadata } from "next";
import NowContent from "@/components/now-content";

export const metadata: Metadata = {
  title: "Now",
  description: "What I'm currently working on, reading, and thinking about.",
};

export default function NowPage() {
  return <NowContent />;
}
