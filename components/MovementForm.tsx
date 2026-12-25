"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Combobox } from "@base-ui/react/combobox";
import { Search, X } from "lucide-react";
import { Movement, saveErrorMessage, useInventory } from "@/lib/inventory-context";
import { InventoryItem } from "@/lib/types";
import { formatQuantity, quantityError, round3 } from "@/lib/units";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// The database accepts only these: record_movement in supabase/schema.sql.
const REASONS = ["Sold or shipped", "Used internally", "Damaged or lost", "Returned to supplier", "Other"];

interface Line {
  itemId: string;
  units: string;
}

// The business runs on California time, wherever the browser is.
function pacificToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
}

function lineError(line: Line, item: InventoryItem, out: boolean) {
  const error = quantityError(line.units, item.unit, "Units");
  if (error) return error;
  if (Number(line.units) === 0) return "Enter more than 0.";
  if (out && Number(line.units) > item.quantity) return `Only ${formatQuantity(item.quantity)} ${item.unit} on hand.`;
  return null;
}

function countItems(count: number) {
  return `${count} ${count === 1 ? "item" : "items"}`;
}

export default function MovementForm() {
  const { items, recordMovement } = useInventory();
  const [type, setType] = useState<Movement["type"]>("Received");
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [query, setQuery] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [status, setStatus] = useState<"editing" | "saving" | "unconfirmed">("editing");
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState("");
  const entryId = useRef("");
  const formRef = useRef<HTMLFormElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const out = type === "Stock Out";
  const today = pacificToday();
  const date = pickedDate ?? today;
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const available = items.filter((item) => !lines.some((line) => line.itemId === item.id));

  const errors = {
    date: !date
      ? "Enter a date."
      : date > today
        ? "The date can't be in the future."
        : date < "2000-01-01"
          ? "Check the year in the date."
          : null,
    reason: out && !reason ? "Choose a reason." : null,
    note: out && reason === "Other" && !note.trim() ? 'Add a note to explain the reason "Other".' : null,
    items: lines.length === 0 ? "Add at least one item." : null,
  };

  function addLine(item: InventoryItem) {
    flushSync(() => {
      setLines((prev) => [...prev, { itemId: item.id, units: "" }]);
      setQuery("");
      setSaved("");
    });
    document.getElementById(`${id}-${item.id}`)?.focus();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "saving") return;
    setSaved("");
    setSaveError("");
    const invalid =
      Object.values(errors).some(Boolean) ||
      lines.some((line) => lineError(line, itemsById.get(line.itemId)!, out));
    // A retry was valid when first sent, and its stock may already be taken: let the database decide.
    if (invalid && status !== "unconfirmed") {
      flushSync(() => setShowErrors(true));
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }

    setStatus("saving");
    entryId.current ||= crypto.randomUUID();
    try {
      await recordMovement({
        entryId: entryId.current,
        type,
        date,
        reason: out ? reason : null,
        note: note.trim() || null,
        lines: lines.map((line) => ({ itemId: line.itemId, units: Number(line.units) })),
      });
    } catch (error) {
      console.error("Failed to record movement", error);
      const { code } = error as { code?: string };
      // The database answered, so nothing was saved and the entry can be edited. After a lost answer, only P0001
      // proves that: record_movement looks for an earlier save before it refuses anything.
      if (code === "P0001" || (code && status !== "unconfirmed")) {
        entryId.current = "";
        setStatus("editing");
        setSaveError(saveErrorMessage(error, "Couldn't save this entry. Please try again."));
      } else {
        // No answer: it may have been saved. Keep the entry and its ID as they are so a retry can't record it twice.
        setStatus("unconfirmed");
        setSaveError("Couldn't confirm the save. Check your connection, then try again. It won't be recorded twice.");
      }
      return;
    }

    entryId.current = "";
    flushSync(() => {
      setSaved(out ? `${countItems(lines.length)} taken out of stock.` : `${countItems(lines.length)} received.`);
      setStatus("editing");
      setLines([]);
      setPickedDate(null);
      setReason("");
      setNote("");
      setShowErrors(false);
    });
    pickerRef.current?.focus();
  }

  const saveLabel = `${out ? "Stock out" : "Receive"} ${lines.length ? countItems(lines.length) : "items"}`;

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      aria-label="Record a stock movement"
      className="mb-8 rounded-lg border bg-card p-4 sm:p-5"
    >
      <fieldset disabled={status !== "editing"} className="min-w-0 space-y-5">
        <div role="radiogroup" aria-label="Direction" className="inline-flex rounded-lg bg-muted p-1">
          {(["Received", "Stock Out"] as const).map((value) => (
            <label
              key={value}
              className="cursor-pointer rounded-md px-4 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink has-checked:bg-surface has-checked:text-ink has-checked:shadow-xs has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name={`${id}-type`}
                checked={type === value}
                onChange={() => {
                  setType(value);
                  setSaved("");
                  setSaveError("");
                }}
                className="sr-only"
              />
              {value === "Received" ? "Receive stock" : "Stock out"}
            </label>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[10rem_14rem_minmax(0,1fr)]">
          <Field id={`${id}-date`} label="Date" required error={showErrors && errors.date}>
            <Input
              type="date"
              value={date}
              min="2000-01-01"
              max={today}
              onChange={(e) => setPickedDate(e.target.value)}
              {...describe(`${id}-date`, showErrors && errors.date)}
            />
          </Field>
          {out && (
            <Field id={`${id}-reason`} label="Reason" required error={showErrors && errors.reason}>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 aria-invalid:border-destructive md:text-sm"
                {...describe(`${id}-reason`, showErrors && errors.reason)}
              >
                <option value="">Choose a reason</option>
                {REASONS.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </Field>
          )}
          <Field
            id={`${id}-note`}
            label="Note"
            required={out && reason === "Other"}
            error={showErrors && errors.note}
            className={out ? "sm:col-span-2 lg:col-span-1" : "lg:col-span-2"}
          >
            <Input
              value={note}
              maxLength={200}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. PO number"
              {...describe(`${id}-note`, showErrors && errors.note)}
            />
          </Field>
        </div>

        <div>
          {lines.length > 0 && (
            <ul aria-label="Items in this entry" className="mb-4 divide-y divide-line border-y border-line">
              {lines.map((line) => {
                const item = itemsById.get(line.itemId)!;
                const inputId = `${id}-${item.id}`;
                const problem = lineError(line, item, out);
                const error = (line.units !== "" || showErrors) && problem;
                const units = out ? -Number(line.units) : Number(line.units);
                return (
                  <li
                    key={item.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[minmax(0,1fr)_11rem_13rem_auto]"
                  >
                    <label htmlFor={inputId} className="min-w-0">
                      <span className="block text-sm font-medium text-ink">{item.name}</span>
                      <span className="font-mono text-xs text-ink-subtle">{item.itemNumber}</span>
                      <span className="sr-only">, units</span>
                    </label>
                    <div className="col-start-1 flex items-center gap-2 sm:col-start-2">
                      <Input
                        type="number"
                        min={0}
                        step="any"
                        value={line.units}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l) => (l.itemId === item.id ? { ...l, units: e.target.value } : l))
                          )
                        }
                        className="w-28 text-right tabular-nums"
                        {...describe(inputId, error)}
                      />
                      <span className="truncate text-sm text-ink-muted">{item.unit}</span>
                    </div>
                    <p className="col-start-1 text-sm tabular-nums text-ink-muted sm:col-start-3 sm:text-right">
                      {problem ? (
                        `${formatQuantity(item.quantity)} ${item.unit} on hand`
                      ) : (
                        <>
                          {formatQuantity(item.quantity)} →{" "}
                          <span className="font-medium text-ink">{formatQuantity(round3(item.quantity + units))}</span>{" "}
                          {item.unit}
                        </>
                      )}
                    </p>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => {
                        flushSync(() => setLines((prev) => prev.filter((l) => l.itemId !== item.id)));
                        pickerRef.current?.focus();
                      }}
                      className="col-start-2 row-start-1 sm:col-start-4"
                    >
                      <X />
                    </Button>
                    {error && (
                      <p id={`${inputId}-error`} role="alert" className="col-span-full text-xs text-red-700">
                        {error}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <Field
            id={`${id}-picker`}
            label={lines.length ? "Add another item" : "Add an item"}
            required={lines.length === 0}
            error={showErrors && errors.items}
            className="sm:max-w-md"
          >
            <Combobox.Root
              items={available}
              value={null}
              onValueChange={(item: InventoryItem | null) => item && addLine(item)}
              inputValue={query}
              onInputValueChange={(value, { reason: cause }) => {
                if (cause !== "item-press") setQuery(value);
              }}
              itemToStringLabel={(item: InventoryItem) => item.name}
              filter={(item: InventoryItem, text) =>
                `${item.name} ${item.itemNumber} ${item.sku} ${item.batchNumber}`
                  .toLowerCase()
                  .includes(text.trim().toLowerCase())
              }
              autoHighlight
            >
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Combobox.Input
                  ref={pickerRef}
                  render={<Input className="pl-8" />}
                  placeholder="Search name, item #, SKU, batch…"
                  {...describe(`${id}-picker`, showErrors && errors.items)}
                />
              </div>
              <Combobox.Portal>
                <Combobox.Positioner sideOffset={4} className="z-50 outline-none">
                  <Combobox.Popup className="max-h-[min(20rem,var(--available-height))] w-(--anchor-width) overflow-y-auto rounded-lg bg-popover p-1 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10">
                    <Combobox.Empty className="px-2 py-3 text-muted-foreground empty:p-0">
                      No items match your search.
                    </Combobox.Empty>
                    <Combobox.List>
                      {(item: InventoryItem) => (
                        <Combobox.Item
                          key={item.id}
                          value={item}
                          className="flex cursor-default items-center justify-between gap-3 rounded-md px-2 py-1.5 outline-none data-highlighted:bg-accent"
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{item.name}</span>
                            <span className="block truncate font-mono text-xs text-ink-muted">
                              {item.itemNumber} · {item.sku}
                            </span>
                          </span>
                          <span className="shrink-0 tabular-nums text-ink-muted">
                            {formatQuantity(item.quantity)} {item.unit}
                          </span>
                        </Combobox.Item>
                      )}
                    </Combobox.List>
                  </Combobox.Popup>
                </Combobox.Positioner>
              </Combobox.Portal>
            </Combobox.Root>
          </Field>
        </div>
      </fieldset>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={status === "saving"}>
          {status === "saving" ? "Saving…" : status === "unconfirmed" ? "Try again" : saveLabel}
        </Button>
        <p role="status" className="text-sm font-medium text-ink empty:hidden">
          {saved}
        </p>
        <p role="alert" className="text-sm text-red-700 empty:hidden">
          {saveError}
        </p>
      </div>
    </form>
  );
}

function describe(id: string, error: string | false | null) {
  return { id, "aria-invalid": !!error, "aria-describedby": error ? `${id}-error` : undefined };
}

function Field({
  id,
  label,
  required,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error: string | false | null;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-ink-muted">
        {label}
        {required && <span className="text-red-700"> *</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
