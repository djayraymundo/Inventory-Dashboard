export type StockStatus = "In Stock" | "Low Stock" | "Out of Stock";

export type HistoryEventType = "Received" | "Moved" | "Adjusted" | "Restocked" | "Note" | "Stock Out";

export interface HistoryEvent {
  id: string;
  type: HistoryEventType;
  description: string;
  date: string;
  user: string;
  createdAt: string;
  unitsMoved: number | null; // null on notes, cost changes and entries from before this was recorded
  reason: string | null;
  note: string | null;
}

export interface InventoryItem {
  id: string;
  itemNumber: string;
  name: string;
  sku: string;
  batchNumber: string;
  category: string;
  location: string;
  quantity: number;
  unit: string;
  minThreshold: number;
  unitCost: number;
  status: StockStatus;
  supplier: string;
  lastUpdated: string;
  history: HistoryEvent[];
}
