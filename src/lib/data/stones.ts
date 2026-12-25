import type { Stone } from "../types";

/** Photographs are hot-linked from Unsplash, one per stone. Two sizes only, so the browser can reuse them. */
export const photo = (photoId: string, width: 640 | 1800 = 640) =>
  `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&q=75&w=${width}`;

export const STONES: Stone[] = [
  { id: "carrara", name: "Carrara White", kind: "Marble", color: "White", finish: "Honed", thicknessCm: 2, veined: true, remnantTier: "premium", priceSqftCents: 8_900, costSqftCents: 3_600, photoId: "1558346648-9757f2fa4474", photographer: "H&CO" },
  { id: "taj", name: "Taj Mahal", kind: "Quartzite", color: "Gold", finish: "Polished", thicknessCm: 3, veined: true, remnantTier: "premium", priceSqftCents: 13_800, costSqftCents: 6_100, photoId: "1786673211682-3653b8a424e5", photographer: "Kier in Sight Archives" },
  { id: "fusion", name: "Fusion Blue", kind: "Quartzite", color: "Blue", finish: "Polished", thicknessCm: 3, veined: true, remnantTier: "premium", priceSqftCents: 15_600, costSqftCents: 7_200, photoId: "1786673208615-8847e4547cd4", photographer: "Kier in Sight Archives" },
  { id: "river", name: "Black River", kind: "Soapstone", color: "Black", finish: "Honed", thicknessCm: 3, veined: true, remnantTier: "premium", priceSqftCents: 9_800, costSqftCents: 4_300, photoId: "1786673211400-90f79d15b1ff", photographer: "Kier in Sight Archives" },
  { id: "alpine", name: "Alpine Green", kind: "Marble", color: "Green", finish: "Polished", thicknessCm: 2, veined: true, remnantTier: "premium", priceSqftCents: 11_200, costSqftCents: 4_900, photoId: "1532644440111-bc94f97955c1", photographer: "Olga Thelavart" },
  { id: "bardiglio", name: "Bardiglio Grey", kind: "Marble", color: "Grey", finish: "Honed", thicknessCm: 2, veined: true, remnantTier: "premium", priceSqftCents: 9_400, costSqftCents: 4_000, photoId: "1777976559740-4b7dc6ef3cdb", photographer: "Heng Chiu" },
  { id: "wave", name: "Silver Wave", kind: "Granite", color: "Grey", finish: "Leathered", thicknessCm: 3, veined: true, remnantTier: "standard", priceSqftCents: 7_600, costSqftCents: 3_100, photoId: "1554296048-b59c9fca4857", photographer: "Scott Webb" },
  { id: "luna", name: "Luna Pearl", kind: "Granite", color: "Grey", finish: "Polished", thicknessCm: 3, veined: false, remnantTier: "standard", priceSqftCents: 4_800, costSqftCents: 1_700, photoId: "1733085097221-e0f80d73c9d9", photographer: "Akbar Nemati" },
  { id: "sahara", name: "Sahara Gold", kind: "Granite", color: "Gold", finish: "Polished", thicknessCm: 3, veined: false, remnantTier: "standard", priceSqftCents: 5_400, costSqftCents: 2_000, photoId: "1632198761400-00497310f848", photographer: "Ryan Schram" },
  { id: "galaxy", name: "Black Galaxy", kind: "Granite", color: "Black", finish: "Polished", thicknessCm: 3, veined: false, remnantTier: "standard", priceSqftCents: 7_200, costSqftCents: 2_900, photoId: "1776278515692-87e1ba3f4d34", photographer: "Compagnons" },
  { id: "snowfield", name: "Snowfield", kind: "Quartz", color: "White", finish: "Polished", thicknessCm: 3, veined: false, remnantTier: "standard", priceSqftCents: 6_900, costSqftCents: 2_700, photoId: "1566041510394-cf7c8fe21800", photographer: "Augustine Wong" },
  { id: "harbor", name: "Harbor Grey", kind: "Quartz", color: "Grey", finish: "Honed", thicknessCm: 2, veined: false, remnantTier: "standard", priceSqftCents: 6_200, costSqftCents: 2_400, photoId: "1515895309288-a3815ab7cf81", photographer: "Mitch Harris" },
];
