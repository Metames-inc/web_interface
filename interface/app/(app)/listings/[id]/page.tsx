import { ListingDetail } from "@/features/listings/listing-detail";

export function generateStaticParams() {
  return ["ls_1", ...Array.from({ length: 20 }, (_, i) => `ls_${i + 2}`)].map((id) => ({ id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ListingDetail key={id} id={id} />;
}
