import type { Metadata } from "next";
import { ListingNew } from "@/features/listings/listing-new";

export const metadata: Metadata = { title: "List an asset" };
export default function Page() {
  return <ListingNew />;
}
