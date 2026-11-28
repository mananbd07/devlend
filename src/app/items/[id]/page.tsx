import { Suspense } from "react";
import { ItemDetailClient } from "@/components/ItemDetailClient";

async function ItemDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ItemDetailClient itemId={id} />;
}

export default function ItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-slate-500 sm:px-6">
          Loading hardware specifications and availability...
        </div>
      }
    >
      <ItemDetailLoader params={params} />
    </Suspense>
  );
}
