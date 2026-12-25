"use client";

import { useMemo, useState } from "react";
import { createColumnHelper, useTable, type SortingState } from "@tanstack/react-table";
import { ChevronDown, Search } from "lucide-react";
import { HistoryEvent, InventoryItem } from "@/lib/types";
import { formatQuantity } from "@/lib/units";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import EmptyState from "./EmptyState";
import { SortHeader, TablePager, features } from "./table-parts";

type MovementRow = HistoryEvent & { item: InventoryItem };

const PAGE_SIZE = 10;
const DIRECTIONS = { all: "All movements", in: "Stock in", out: "Stock out" };

const col = createColumnHelper<typeof features, MovementRow>();

const columns = col.columns([
  col.accessor("date", {
    header: ({ column }) => <SortHeader label="Date" column={column} />,
    cell: ({ getValue }) => <span className="tabular-nums text-muted-foreground">{getValue()}</span>,
    sortFn: "text",
  }),
  // All item codes in one accessor so the search matches them too.
  col.accessor(({ item }) => `${item.name} ${item.itemNumber} ${item.sku} ${item.batchNumber}`, {
    id: "item",
    header: ({ column }) => <SortHeader label="Item" column={column} />,
    cell: ({ row }) => (
      <>
        <div className="font-medium">{row.original.item.name}</div>
        <div className="font-mono text-xs text-muted-foreground">{row.original.item.itemNumber}</div>
      </>
    ),
    sortFn: "text",
  }),
  col.accessor("unitsMoved", {
    header: ({ column }) => <SortHeader label="Units" column={column} alignEnd />,
    cell: ({ row: { original } }) => (
      <div className="text-right tabular-nums">
        {original.unitsMoved === null ? (
          "—"
        ) : (
          <>
            {original.unitsMoved > 0 && "+"}
            {formatQuantity(original.unitsMoved)} <span className="text-muted-foreground">{original.item.unit}</span>
          </>
        )}
      </div>
    ),
    sortFn: "basic",
    enableGlobalFilter: false,
  }),
  col.accessor((row) => row.reason ?? row.type, {
    id: "reason",
    header: ({ column }) => <SortHeader label="Reason" column={column} />,
    sortFn: "text",
  }),
  col.accessor((row) => row.note ?? "", {
    id: "note",
    header: "Note",
    cell: ({ getValue }) => (
      <div className="min-w-32 max-w-72 whitespace-normal break-words text-muted-foreground">{getValue() || "—"}</div>
    ),
    enableSorting: false,
  }),
  col.accessor("user", {
    header: ({ column }) => <SortHeader label="Recorded by" column={column} />,
    sortFn: "text",
  }),
]);

export default function MovementsTable({ items }: { items: InventoryItem[] }) {
  const [direction, setDirection] = useState<keyof typeof DIRECTIONS>("all");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: PAGE_SIZE });

  const movements = useMemo(
    () =>
      items
        .flatMap((item) => item.history.map((event) => ({ ...event, item })))
        .filter(({ type }) =>
          type === "Stock Out" ? direction !== "in" : (type === "Received" || type === "Restocked") && direction !== "out"
        )
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [items, direction]
  );

  const table = useTable({
    features,
    data: movements,
    columns,
    getRowId: (row) => row.id,
    globalFilterFn: "includesString",
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    state: { sorting, globalFilter, pagination },
  });

  const rows = table.getRowModel().rows;
  const filtering = globalFilter !== "" || direction !== "all";

  return (
    <section aria-labelledby="movements-heading" className="flex flex-col gap-4">
      <h2 id="movements-heading" className="text-base font-semibold text-ink">
        Recent movements
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        <div role="search" className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={globalFilter}
            onChange={(e) => {
              setGlobalFilter(e.target.value);
              table.setPageIndex(0);
            }}
            placeholder="Search item, reason, note, person…"
            aria-label="Filter movements table"
            className="pl-8"
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger className={buttonVariants({ variant: "outline" })}>
            {DIRECTIONS[direction]}
            <ChevronDown />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuRadioGroup
              value={direction}
              onValueChange={(value) => {
                setDirection(value);
                table.setPageIndex(0);
              }}
            >
              {Object.entries(DIRECTIONS).map(([value, label]) => (
                <DropdownMenuRadioItem key={value} value={value}>
                  {label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="@container overflow-hidden rounded-lg border bg-card">
        <Table>
          <TableHeader className="bg-muted/60">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <TableHead
                      key={header.id}
                      aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined}
                    >
                      <table.FlexRender header={header} />
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id}>
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} className="p-0">
                  {/* As wide as the visible part of the table, so phones show it without sideways scrolling. */}
                  <div className="sticky left-0 w-[100cqw]">
                    {filtering ? (
                      <EmptyState
                        drawing="bin"
                        title="No movements match your filters"
                        note="Try showing all movements or changing your search."
                      />
                    ) : (
                      <EmptyState
                        drawing="pallet"
                        title="No movements yet"
                        note="Stock you receive or take out will be listed here."
                      />
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <TablePager
        pageIndex={pagination.pageIndex}
        pageSize={PAGE_SIZE}
        total={table.getFilteredRowModel().rows.length}
        onPageChange={(index) => table.setPageIndex(index)}
      />
    </section>
  );
}
