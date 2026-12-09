import { notFound } from "next/navigation";
import { BakeScene } from "@/components/bake/BakeScene";

type Props = {
  searchParams: Promise<{ secret?: string; col?: string; row?: string }>;
};

/**
 * Headless capture page (not linked in UI).
 * Production / Public: requires BAKE_SECRET query match (disabled if unset).
 * Local development: open without secret so agent bake can run with MAP only.
 */
export default async function BakePage({ searchParams }: Props) {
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
