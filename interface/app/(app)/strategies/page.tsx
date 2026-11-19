import type { Metadata } from "next";
import { StrategiesList } from "@/features/strategies/strategies-list";

export const metadata: Metadata = { title: "Strategies" };
export default function Page() {
  return <StrategiesList />;
}
