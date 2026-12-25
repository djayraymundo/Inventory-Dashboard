# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Staff of a single US-based small/medium business. Warehouse and store employees plus an owner/administrator use it mostly at a desk to look up, adjust and record stock. Admins also create and manage staff accounts; staff use the inventory but cannot manage users.

## Product Purpose

StockPilot is the business's own inventory record: what it holds, where (warehouses, aisles, store front), how much, and what it is worth. Success means traceability: every movement or adjustment is logged with who did it and when, so the stock record can be trusted and questioned.

## Positioning

A private, single-business inventory system with an auditable per-item history, not a multi-tenant SaaS.

## Operating Context

- Sign-in required for every page; public sign-up is disabled and only admins create accounts (first account becomes Administrator).
- Items live in named locations (e.g. "Warehouse A - Aisle 1", "Warehouse B - Cold Storage", "Store Front") across mixed categories (electronics, office supplies, furniture, packaging, raw materials, food & beverage).
- Currency is US dollar (USD, `en-US` formatting for money and dates).

## Capabilities and Constraints

- Stack: Next.js 14 (app router), Supabase (auth, Postgres, RLS), Tailwind v4, shadcn/Base UI, TanStack Table, Recharts.
- Item fields: item number (ITM-####, auto), name, SKU, batch number, category, location, quantity, unit, minimum threshold, unit cost, supplier, last updated.
- Stock status is derived in the app from quantity vs. minimum threshold: In Stock, Low Stock, Out of Stock.
- Item history event types: Received, Moved, Adjusted, Restocked, Note, each with description, date and user name.
- Roles: Administrator (is_admin) and Staff. Users edit their own name/phone/address and password from Settings.
- Live pages: Dashboard (KPIs: total SKUs, low stock, out of stock, total inventory value), Inventory, Low Stock, Users, Settings.
- Planned, currently a "Coming soon" placeholder: Incoming / Outgoing, where staff record stock received and stock leaving. Each entry updates the item's quantity and its history.
- Planned, currently a "Coming soon" placeholder: Reports, covering inventory value and stock movement.
- Data gap for both: history stores free-text descriptions with no quantity-moved field, and there is no event type for stock leaving.
- Undecided: the fields a movement entry captures, and how each report is grouped or filtered.

## Brand Commitments

- Name: StockPilot.
- Voice: plain, professional English. No Tagalog or Taglish anywhere in the UI, messages or errors.

## Evidence on Hand

- Sample inventory in `supabase/seed.sql` (16 items, fictional suppliers). No real customer data, testimonials or metrics; do not fabricate any.

## Product Principles

1. The record must be trustworthy: no change to stock goes unattributed or unlogged.
2. Status should be obvious at a glance: low and out-of-stock items must not hide.
3. Speak plainly and professionally: clear, direct English.
4. Least privilege: staff do the inventory work, admins control access.
