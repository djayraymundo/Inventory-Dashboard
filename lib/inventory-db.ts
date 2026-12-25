import type { SupabaseClient } from "@supabase/supabase-js";
import { HistoryEvent, InventoryItem, StockStatus } from "./types";

export function computeStatus(quantity: number, minThreshold: number): StockStatus {
  if (quantity <= 0) return "Out of Stock";
  if (quantity <= minThreshold) return "Low Stock";
  return "In Stock";
}

// Column names as stored in Supabase (see supabase/schema.sql).
export interface HistoryRow {
  id: string;
  type: HistoryEvent["type"];
  description: string;
  date: string;
  user_name: string;
  created_at: string;
  units_moved: number | null;
  reason: string | null;
  note: string | null;
}

export interface ItemRow {
  id: string;
  item_number: string;
  name: string;
  sku: string;
  batch_number: string;
  category: string;
  location: string;
  quantity: number;
  unit: string;
  min_threshold: number;
  unit_cost: number;
  supplier: string;
  last_updated: string;
  item_history?: HistoryRow[];
}

export const HISTORY_SELECT = "id, type, description, date, user_name, created_at, units_moved, reason, note";
export const ITEM_SELECT = `*, item_history(${HISTORY_SELECT})`;

export function toHistoryEvent(row: HistoryRow): HistoryEvent {
  return {
    id: row.id,
    type: row.type,
    description: row.description,
    date: row.date,
    user: row.user_name,
    createdAt: row.created_at,
    unitsMoved: row.units_moved === null ? null : Number(row.units_moved),
    reason: row.reason,
    note: row.note,
  };
}

export function toInventoryItem(row: ItemRow): InventoryItem {
  const history = [...(row.item_history ?? [])]
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
    .map(toHistoryEvent);

  return {
    id: row.id,
    itemNumber: row.item_number,
    name: row.name,
    sku: row.sku,
    batchNumber: row.batch_number,
    category: row.category,
    location: row.location,
    quantity: Number(row.quantity),
    unit: row.unit,
    minThreshold: Number(row.min_threshold),
    unitCost: Number(row.unit_cost ?? 0), // 0 until migration 004 is applied
    status: computeStatus(Number(row.quantity), Number(row.min_threshold)),
    supplier: row.supplier,
    lastUpdated: row.last_updated,
    history,
  };
}

export async function fetchInventory(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("inventory_items")
    .select(ITEM_SELECT)
    // Newest first; seeded rows share created_at, so item_number breaks the tie.
    .order("created_at", { ascending: false })
    .order("item_number", { ascending: false });
  if (error) throw error;
  return (data as ItemRow[]).map(toInventoryItem);
}
