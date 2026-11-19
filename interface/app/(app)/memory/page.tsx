import type { Metadata } from "next";
import { MemoryView } from "@/features/memory/memory-view";

export const metadata: Metadata = { title: "Capital Memory" };
export default function Page() {
  return <MemoryView />;
}
