// Typed reads of the Imprest realm through vm/qeval. No wallet needed.

import { realmPath, type NetKey } from "@/lib/config";
import { qevalJSON } from "@/lib/chain/rpc";

export type Supplier = { addr: string; name: string; cap: number; paid: number; count: number };
export type Card = { addr: string; label: string; retired: boolean; paid: number; count: number; issued: number };
export type Payment = {
  seq: number;
  day: string;
  card: string;
  supplier: string;
  amount: number;
  purpose: string;
  receipt: string;
  height: number;
  via_owner: boolean;
  request: number;
};
export type Request = {
  id: number;
  card: string;
  supplier: string;
  name: string;
  amount: number;
  purpose: string;
  status: "open" | "approved" | "declined" | string;
  height: number;
  closed: number;
};
export type Book = {
  owner: string;
  name: string;
  opened: number;
  paid: number;
  payments: number;
  open_requests: number;
  suppliers: Supplier[];
  cards: Card[];
};
export type CardView = { book: string; owner: string; card: Card; recent: Payment[]; requests: Request[] };
export type Totals = { books: number; cards: number; payments: number; paid: number };

const q = <T,>(net: NetKey, expr: string) => qevalJSON<T>(net, realmPath(), expr);
const s = (v: string) => JSON.stringify(v);

export const readBook = (net: NetKey, owner: string) => q<Book | null>(net, `BookJSON(${s(owner)})`);
export const readCard = (net: NetKey, owner: string, card: string) =>
  q<CardView | null>(net, `CardJSON(${s(owner)},${s(card)})`);
export const readDay = (net: NetKey, owner: string, day: string) =>
  q<Payment[]>(net, `DaySheetJSON(${s(owner)},${s(day)})`);
export const readRequests = (net: NetKey, owner: string) => q<Request[]>(net, `RequestsJSON(${s(owner)})`);
export const readSuppliers = (net: NetKey, owner: string) => q<Supplier[]>(net, `SupplierListJSON(${s(owner)})`);
export const readTotals = (net: NetKey) => q<Totals>(net, "TotalsJSON()");

export function todayUTC(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}
