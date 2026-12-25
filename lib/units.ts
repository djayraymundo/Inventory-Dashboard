// Units measured by weight, volume or length. Everything else is counted in whole numbers.
// The database enforces the same list: public.allows_decimals in supabase/schema.sql.
export const DECIMAL_UNITS = [
  "mg", "g", "gram", "grams", "kg", "kgs", "kilogram", "kilograms", "oz", "ounce", "ounces",
  "lb", "lbs", "pound", "pounds", "ton", "tons", "tonne", "tonnes",
  "ml", "milliliter", "milliliters", "l", "liter", "liters", "litre", "litres", "fl oz",
  "pt", "pint", "pints", "qt", "quart", "quarts", "gal", "gallon", "gallons",
  "mm", "cm", "m", "meter", "meters", "metre", "metres",
  "in", "inch", "inches", "ft", "foot", "feet", "yd", "yard", "yards",
];

export function allowsDecimals(unit: string) {
  return DECIMAL_UNITS.includes(unit.trim().toLowerCase());
}

// Quantities have at most 3 decimals; rounding hides float noise such as 0.1 + 0.2.
export function round3(value: number) {
  return Math.round(value * 1000) / 1000;
}

// For display only, such as 12,345.678. Input fields keep the plain number.
export function formatQuantity(value: number) {
  return value.toLocaleString("en-US", { maximumFractionDigits: 3 });
}

// Returns what is wrong with a typed quantity, or null if it can be saved.
export function quantityError(text: string, unit: string, label: string): string | null {
  const value = Number(text);
  if (text.trim() === "" || !Number.isFinite(value) || value < 0 || value > 999999999.999) {
    return `${label} must be a number of 0 or more.`;
  }
  if (!Number.isInteger(value) && !allowsDecimals(unit)) {
    return `${label} must be a whole number of ${unit.trim() || "units"}.`;
  }
  if (Math.abs(round3(value) - value) > 1e-9) return `${label} can have up to 3 decimal places.`;
  return null;
}
