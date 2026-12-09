import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BakeScene } from "@/components/bake/BakeScene";

/** Capture route is request-bound (secret query) — allow blocking render. */
export const instant = false;

type Props = {
  searchParams: Promise<{ secret?: string; col?: string; row?: string }>;
};

async function BakeGate({ searchParams }: Props) {
  const expected = process.env.BAKE_SECRET || "";
  const q = await searchParams;
  const isDev = process.env.NODE_ENV === "development";

  if (expected) {
    if (!q.secret || q.secret !== expected) notFound();
  } else if (!isDev) {
    notFound();
  }

  return <BakeScene />;
}

export default function BakePage(props: Props) {
  return (
    <Suspense
      fallback={
        <div style={{ padding: 24, fontFamily: "sans-serif" }}>Bake…</div>
      }
    >
      <BakeGate searchParams={props.searchParams} />
    </Suspense>
  );
}
