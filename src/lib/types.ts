import type { Reading } from "./ai/reading";

export type PriceLine = { label: string; detail: string; cents: number };
export type Price = { lines: PriceLine[]; totalCents: number };

export type StoneKind = "Granite" | "Quartzite" | "Marble" | "Soapstone" | "Quartz";
export type ColorFamily = "White" | "Grey" | "Black" | "Gold" | "Green" | "Blue";

/** One stone the yard carries. Slabs of the same stone come from one bundle and share its photograph. */
export type Stone = {
  id: string;
  name: string;
  kind: StoneKind;
  color: ColorFamily;
  finish: "Polished" | "Honed" | "Leathered";
  thicknessCm: 2 | 3;
  /** Veined stone keeps its direction: pieces may not be turned on the slab. */
  veined: boolean;
  /** Which column of the remnant price list applies. */
  remnantTier: "standard" | "premium";
  priceSqftCents: number;
  costSqftCents: number;
  photoId: string;
  photographer: string;
};

export type Slab = {
  lot: string;
  stoneId: string;
  widthIn: number;
  heightIn: number;
  rack: string;
  arrivedOn: string;
  /** The slab this remnant was cut from. A whole slab has none. */
  parentLot: string | null;
  isRemnant: boolean;
  /** Set when the saw has cut it: the lot stays in the books but not on the rack. */
  cutOn: string | null;
};

export type Hold = {
  id: string;
  lot: string;
  customer: string;
  email: string;
  placedOn: string;
  /** The last day of the hold; the slab is free again the next morning. */
  lastDay: string;
  releasedOn: string | null;
};

export type CutoutKind = "sink" | "cooktop";
/** `atIn` is the middle of the opening, measured from the left end of the piece. */
export type Cutout = { kind: CutoutKind; atIn: number };

/** Where a piece meets its neighbour once it is installed. */
export type Joint = { seam: number; side: "left" | "right" | "front"; fromIn: number; lengthIn: number };

/** One rectangle to cut. Width runs along the wall, depth from the wall to the front edge. */
export type Piece = {
  id: string;
  label: string;
  kind: "top" | "splash";
  widthIn: number;
  depthIn: number;
  /** A long run may be joined from two parts. An island or a vanity may not. */
  canSeam: boolean;
  /** Length of the finished front edge, for the edge profile price. */
  edgeIn: number;
  cutouts: Cutout[];
  joints: Joint[];
};

/** A piece put somewhere by hand: which slab, and its corner in inches from the slab's top left. */
export type Move = { pieceId: string; lot: string; x: number; y: number; turned: boolean };

export type QuoteStatus = "New" | "Accepted" | "Closed";

export type Quote = {
  number: string;
  customer: string;
  email: string;
  street: string;
  measureOn: string | null;
  pieces: Piece[];
  /** Usually one slab. A large kitchen takes two from the same bundle. */
  lots: string[];
  /** Kept from the day the quote was made, so a later price change does not rewrite it. */
  price: Price;
  status: QuoteStatus;
  createdOn: string;
};

export type Job = {
  id: string;
  quoteNumber: string | null;
  customer: string;
  title: string;
  cutOn: string;
  pieces: Piece[];
  lots: string[];
  /** Set when someone moved pieces by hand. Otherwise the best plan is worked out from the sizes. */
  moves: Move[] | null;
  doneOn: string | null;
};

/** A message from a contractor. Our code checks the reading again each time, so a price or a wrong length never gets through. */
export type Message = {
  id: string;
  /** The Message-ID of the email it came with. */
  sourceId: string | null;
  sender: { name: string; company: string | null; email: string | null };
  receivedOn: string;
  text: string;
  /** What Claude wrote down. Null when it has not read the message. */
  reading: Reading | null;
  status: "Waiting" | "Quoted" | "Closed";
};
