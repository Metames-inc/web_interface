import { ThreadView } from "@/features/assistant/thread-view";
import { staticThreadIds } from "@/lib/static-params";
import type { ThreadId } from "@/types";

export function generateStaticParams() {
  return staticThreadIds().map((threadId) => ({ threadId }));
}

export default async function Page({ params }: { params: Promise<{ threadId: string }> }) {
  const { threadId } = await params;
  return <ThreadView key={threadId} id={threadId as ThreadId} />;
}
