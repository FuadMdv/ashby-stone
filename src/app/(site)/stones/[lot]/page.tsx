import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoneView } from "@/components/site/StoneView";
import { counterFromQuery } from "@/lib/draft-counter";
import { layoutPieces } from "@/lib/layout";
import { offerOnLot } from "@/lib/match";
import { loadYard } from "@/lib/yard";

type Props = { params: Promise<{ lot: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Lot ${(await params).lot}` };
}

export default async function StonePage({ params, searchParams }: Props) {
  const [{ lot }, query, yard] = await Promise.all([params, searchParams, loadYard()]);
  const counter = counterFromQuery(query);
  const offer = offerOnLot(yard, lot, layoutPieces([counter]));
  if (!offer) notFound();
  return <StoneView offer={offer} counter={counter} />;
}
