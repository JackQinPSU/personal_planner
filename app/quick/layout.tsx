import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quick Log",
};

export default function QuickLayout({ children }: { children: React.ReactNode }) {
  return children;
}
