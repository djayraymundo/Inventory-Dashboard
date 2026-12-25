"use client";

import { createContext, useContext, useMemo, useRef, useState } from "react";
import { HISTORY_SELECT, ITEM_SELECT, HistoryRow, ItemRow, toHistoryEvent, toInventoryItem } from "./inventory-db";
import { createClient } from "./supabase/client";
import { InventoryItem } from "./types";

export type NewInventoryItem = Omit<
  InventoryItem,
  "id" | "itemNumber" | "status" | "lastUpdated" | "history"
>;

export interface Movement {
  entryId: string; // reuse it when retrying, so the entry is recorded once
  type: "Received" | "Stock Out";
  date: string;
  reason: string | null;
  note: string | null;
  lines: { itemId: string; units: number }[];
}

interface InventoryContextValue {
  items: InventoryItem[];
  addItem: (item: NewInventoryItem) => Promise<string>;
  recordMovement: (movement: Movement) => Promise<void>;
  updateQuantity: (id: string, quantity: number, expected: number) => Promise<void>;
  updateUnitCost: (id: string, unitCost: number) => Promise<void>;
  addNote: (id: string, note: string) => Promise<void>;
}

const InventoryContext = createContext<InventoryContextValue | null>(null);

// P0001 is how the database functions send a message written for the user.
export function saveErrorMessage(error: unknown, fallback: string) {
  const { code, message } = (error ?? {}) as { code?: string; message?: string };
  if (message && (code === "P0001" || message === "Please sign in again.")) return message;
  return fallback;
}

export function InventoryProvider({
  initialItems,
  children,
}: {
  initialItems: InventoryItem[];
  children: React.ReactNode;
}) {
  const [items, setItems] = useState<InventoryItem[]>(initialItems);
  const supabase = useMemo(() => createClient(), []);
  // Sending the same new item again (double click, lost connection) reuses its ID, so it is added once.
  const pendingAdd = useRef({ key: "", id: "" });

  // Every stock or cost change goes through a database function that saves it with its history entry.
  async function save(fn: string, args: Record<string, unknown>) {
    const { data, error } = await supabase.rpc(fn, args);
    if (error) throw error;
    const ids = (data as { item_id: string }[]).map((entry) => entry.item_id);
    if (!(await reload(ids))) {
      alert("Your change was saved, but this page couldn't refresh. Reload it to see current stock.");
    }
    return ids;
  }

  async function reload(ids: string[]) {
    const { data, error } = await supabase.from("inventory_items").select(ITEM_SELECT).in("id", ids);
    if (error) {
      console.error("Failed to reload items", error);
      return false;
    }
    const fresh = new Map((data as ItemRow[]).map((row) => [row.id, toInventoryItem(row)]));
    setItems((prev) => {
      const known = new Set(prev.map((item) => item.id));
      const added = Array.from(fresh.values()).filter((item) => !known.has(item.id));
      return [...added, ...prev.map((item) => fresh.get(item.id) ?? item)];
    });
    return true;
  }

  async function addItem(data: NewInventoryItem) {
    const key = JSON.stringify(data);
    if (pendingAdd.current.key !== key) pendingAdd.current = { key, id: crypto.randomUUID() };
    const [id] = await save("add_item", {
      p_entry_id: pendingAdd.current.id,
      p_name: data.name,
      p_sku: data.sku,
      p_batch_number: data.batchNumber,
      p_category: data.category,
      p_location: data.location,
      p_quantity: data.quantity,
      p_unit: data.unit,
      p_min_threshold: data.minThreshold,
      p_unit_cost: data.unitCost,
      p_supplier: data.supplier,
    });
    pendingAdd.current = { key: "", id: "" };
    return id;
  }

  async function recordMovement(movement: Movement) {
    try {
      await save("record_movement", {
        p_entry_id: movement.entryId,
        p_type: movement.type,
        p_date: movement.date,
        p_reason: movement.reason,
        p_note: movement.note,
        p_lines: movement.lines.map((line) => ({ item_id: line.itemId, units: line.units })),
      });
    } catch (error) {
      // Refused, perhaps because someone else changed the stock first: show the current numbers.
      if ((error as { code?: string }).code === "P0001") await reload(movement.lines.map((line) => line.itemId));
      throw error;
    }
  }

  async function updateQuantity(id: string, quantity: number, expected: number) {
    try {
      await save("set_item_quantity", { p_item_id: id, p_quantity: quantity, p_expected: expected });
    } catch (error) {
      console.error("Failed to update quantity", error);
      alert(saveErrorMessage(error, "Couldn't save the new quantity. Please try again."));
      await reload([id]);
    }
  }

  async function updateUnitCost(id: string, unitCost: number) {
    try {
      await save("set_item_unit_cost", { p_item_id: id, p_unit_cost: unitCost });
    } catch (error) {
      console.error("Failed to update unit cost", error);
      alert(saveErrorMessage(error, "Couldn't save the new unit cost. Please try again."));
    }
  }

  async function addNote(id: string, note: string) {
    try {
      const { data, error } = await supabase
        .from("item_history")
        .insert({ item_id: id, type: "Note", description: note })
        .select(HISTORY_SELECT)
        .single();
      if (error) throw error;
      const event = toHistoryEvent(data as HistoryRow);
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, history: [event, ...item.history] } : item))
      );
    } catch (error) {
      console.error("Failed to add note", error);
      alert("Couldn't save the note. Please try again.");
    }
  }

  return (
    <InventoryContext.Provider value={{ items, addItem, recordMovement, updateQuantity, updateUnitCost, addNote }}>
      {children}
    </InventoryContext.Provider>
  );
}

export function useInventory() {
  const context = useContext(InventoryContext);
  if (!context) throw new Error("useInventory must be used within an InventoryProvider");
  return context;
}
