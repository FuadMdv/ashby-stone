import type { Metadata } from "next";
import { Finder } from "@/components/site/Finder";
import { counterFromQuery } from "@/lib/draft-counter";
import { layoutPieces } from "@/lib/layout";
import { matchStones } from "@/lib/match";
import { loadYard } from "@/lib/yard";

export const metadata: Metadata = { title: "Stones that fit" };

export default async function FindPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const yard = await loadYard();
  const counter = counterFromQuery(query);
  return <Finder initialCounter={counter} initialResult={matchStones(yard, layoutPieces([counter]))} />;
}
