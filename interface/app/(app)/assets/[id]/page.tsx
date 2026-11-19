import { AssetView } from "@/features/asset/asset-view";
import { staticAssetIds } from "@/lib/static-params";
import type { AssetId } from "@/types";

export function generateStaticParams() {
  return staticAssetIds().map((id) => ({ id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AssetView key={id} id={id as AssetId} />;
}
