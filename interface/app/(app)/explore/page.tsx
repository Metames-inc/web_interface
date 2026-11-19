import type { Metadata } from "next";
import { ExploreView } from "@/features/explore/explore-view";

export const metadata: Metadata = { title: "Explore" };
export default function Page() {
  return <ExploreView />;
}
