---
name: StockPilot
description: A calm control desk for one business's stock record
colors:
  signal-blue: "#2563eb"
  signal-blue-deep: "#1d4ed8"
  signal-blue-wash: "#eff6ff"
  desk-frame: "#1e3a8a"
  card-rule: "#a9bdf3"
  canvas: "#f8fafc"
  surface: "#ffffff"
  surface-muted: "#f1f5f9"
  line: "#e2e8f0"
  ink: "#0f172a"
  ink-muted: "#475569"
  ink-subtle: "#64748b"
  stock-ok: "#00bc7d"
  stock-ok-wash: "#ecfdf5"
  stock-ok-ink: "#007a55"
  stock-low: "#fe9a00"
  stock-low-wash: "#fffbeb"
  stock-low-ink: "#973c00"
  stock-out: "#fb2c36"
  stock-out-wash: "#fef2f2"
  stock-out-ink: "#c10007"
typography:
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: "36px"
    letterSpacing: "-0.01em"
  figure:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: "36px"
    fontFeature: "tnum"
  balance:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "60px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: "24px"
  body:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  action:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: "20px"
  label:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
  code:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "14px"
  2xl: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.signal-blue}"
    textColor: "{colors.surface}"
    typography: "{typography.action}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.signal-blue-deep}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.action}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-muted}"
  button-table:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.lg}"
    height: "32px"
    padding: "0 10px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
  badge-in-stock:
    backgroundColor: "{colors.stock-ok-wash}"
    textColor: "{colors.stock-ok-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    height: "20px"
    padding: "2px 8px"
  badge-low:
    backgroundColor: "{colors.stock-low-wash}"
    textColor: "{colors.stock-low-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    height: "20px"
    padding: "2px 8px"
  badge-out:
    backgroundColor: "{colors.stock-out-wash}"
    textColor: "{colors.stock-out-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    height: "20px"
    padding: "2px 8px"
  kpi-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "16px"
  sidebar:
    backgroundColor: "{colors.desk-frame}"
    width: "256px"
  sidebar-collapsed:
    width: "64px"
---

# Design System: StockPilot

## Overview

**Creative North Star: "The Control Desk"**

StockPilot looks like a calm operator's console. A deep blue navigation frame holds the edge of the screen and stays put, while the work happens on a light, open desk beside it. The frame says where you are; the desk shows what you have.

The desk is quiet so signals can be seen. Most of the screen is white, pale slate and thin lines. Blue marks what you can act on or have selected, and green, amber and red report the state of stock. A low item should catch the eye without anyone hunting for it.

It rejects two things. It is not a cluttered old ERP, with tiny text, crowded toolbars and heavy grids. It is not a rainbow dashboard, where color is decoration and stops meaning anything.

**Key Characteristics:**
- Deep blue fixed frame, light work area.
- Color reserved for action, selection and state.
- Compact 14px text with room around it.
- Numbers aligned for comparison; item codes set apart in monospace.
- Details open beside the list, so the list stays in view.
- Light theme only.

This describes the signed-in app. The public page (`/welcome`) and the sign-in page (`/login`) share a bolder look, described in **Front Door** below. The app borrows a few quiet pieces of it, listed under **What the app borrows**, and nothing else.

## Colors

Cool slate neutrals, one working blue, and three stock signals.

### Primary
- **Signal Blue** (#2563eb): primary buttons, the logo tile, the user's avatar, text links, and focused field borders.
- **Signal Blue Deep** (#1d4ed8): hover on primary buttons; initials on a blue wash.
- **Signal Blue Wash** (#eff6ff): the pressed state of item-panel actions, avatars in the Users table, and hover on blue icon buttons.

### Stock signals
Each state has a strong color for dots and bars, a wash for badge backgrounds, and a dark ink for badge text.
- **Stock OK** (#00bc7d, wash #ecfdf5, ink #007a55): in stock, and success messages (which use a darker ink, #006045).
- **Stock Low** (#fe9a00, wash #fffbeb, ink #973c00): low stock.
- **Stock Out** (#fb2c36, wash #fef2f2, ink #c10007): out of stock, errors, delete and sign-out actions, and count badges in the sidebar and top bar.

### Neutral
- **Desk Frame** (#1e3a8a): the sidebar, the 80px band on the Settings profile card, and the lines of the small rack drawings. A deeper, calmer step of the login page blue. There are no gradients in the app.
- **Card Rule** (#a9bdf3): thin ruled lines in the item panel.
- **Canvas** (#f8fafc): the page behind everything.
- **Surface** (#ffffff): cards, tables, the top bar, panels and dialogs.
- **Surface Muted** (#f1f5f9): table headers, row hover, and secondary button hover.
- **Line** (#e2e8f0): borders and dividers.
- **Ink** (#0f172a): main text.
- **Ink Muted** (#475569): supporting text.
- **Ink Subtle** (#64748b): meta text, placeholders and quiet icons.

### Named Rules
**The Signal Rule.** Color reports something: an action, a selection, or a state. If removing a color loses no information, the color should not be there.

**The Spoken Status Rule.** Stock status always carries its word (In stock, Low, Out) next to its color. In the collapsed sidebar, where there is no room, the red dot keeps the count in text for screen readers.

History dots are the one place with a wider set, because each color names an event type: Received green (#00bc7d), Moved blue (#2b7fff), Adjusted amber (#fe9a00), Restocked purple (#ad46ff), Note slate (#90a1b9), Stock Out ink (#0f172a), because stock leaving is normal and not a warning. The event name always sits beside the dot.

## Typography

**Sign Font:** Barlow Condensed Bold (with Arial Narrow)
**Body Font:** Geist (with ui-sans-serif, system-ui)
**Label/Mono Font:** Geist Mono (with ui-monospace, SFMono-Regular, Menlo)

One plain, even sans does the work, and hierarchy comes from size and weight. The sign font marks where you are and the numbers that matter most. The mono is only for codes.

### Hierarchy
- **Headline** (sign font, 700, 36px/36px, -0.01em; 28px/32px below 640px): one page title per screen.
- **Figure** (sign font, 700, 36px/36px; 28px/32px below 640px): the Dashboard KPI values.
- **Balance** (sign font, 700, 60px/60px, -0.01em): the current quantity in the item panel, with its unit beside it in Body.
- **Title** (600, 16px/24px): dialog and item panel headings. The item's own name in the panel steps up to 18px.
- **Body** (400, 14px/20px): table cells, descriptions and field text.
- **Action** (500, 14px/20px): buttons, navigation items, and item names in tables.
- **Label** (500, 12px/16px): field labels in dialogs, badges, and KPI notes (at 400).
- **Code** (400, 12px/16px, mono): item numbers, SKUs and batch numbers.

Sidebar group names use 11px, 600, uppercase, with 0.05em tracking. Headers in the Low Stock and Users tables use 12px, 500, uppercase, with 0.025em tracking.

### Named Rules
**The Sign Rule.** Inside the app, Barlow Condensed is allowed in three places only: page titles, the Dashboard KPI values, and the item panel's current balance. Everything else is Geist, including every other number.

**The Code Rule.** Item numbers, SKUs and batch numbers are set in mono at 12px. Names, places and quantities never are.

**The Lined-Up Numbers Rule.** Quantities and money use tabular figures, and quantity columns align right.

## Layout

A fixed sidebar on the left, a sticky top bar, and one scrolling work area.

- **Sidebar:** 256px wide, or 64px when collapsed to icons. Below 1024px it becomes a 256px drawer opened from the top bar.
- **Work area:** fills the remaining width with no maximum. Padding is 16px, and 24px from 640px up.
- **Page order:** page header, then 24px, then content. The header holds a title, a one-line description, and optional actions on the right.
- **KPI row:** one column, two from 640px, four from 1280px, with 16px gaps.
- **Item panel:** opens on the right, full width on phones and up to 448px from 640px. Below 1024px a dim layer covers the page; above it, the list stays usable.
- **Dialogs:** 448px or 512px wide, at most 90% of the screen height, and the body scrolls between a fixed header and footer.

Spacing follows a 4px step, mostly 8, 12, 16 and 24px.

The Low Stock and Users tables turn into stacked, labeled cards when their own container is under 640px. The main inventory table scrolls sideways instead.

## Elevation & Depth

Page content is mostly flat, separated by thin lines and a small shift in tone between canvas and surface. Shadows grow with how far a layer floats above the page. This describes the current app and is not a rule for new work.

### Shadow Vocabulary
- **Hairline** (`0 1px 2px 0 rgb(0 0 0 / 0.05)`): fields, primary buttons, and the Low Stock and Users table frames.
- **Menu** (`0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)`): the category filter menu.
- **Popover** (`0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`): the account menu.
- **Overlay** (`0 25px 50px -12px rgb(0 0 0 / 0.25)`): item panel, dialogs, and the mobile navigation drawer.

The page dims behind overlays: 45% near-black with a 2px blur behind dialogs, 50% behind the mobile drawer, and 30% behind the item panel below 1024px. The sticky top bar is 80% white with a light blur.

## Shapes

Gently rounded and consistent. Corners grow with the size of the thing.

- **Small icon buttons:** 6px.
- **Menu items:** 8px.
- **Buttons, fields, navigation items, and the main inventory table:** 10px.
- **Cards, the other table frames, and the account menu:** 14px.
- **Dialogs:** 16px.
- **Badges, avatars, dots and stock bars:** fully round.

Borders are 1px in Line. A dashed border marks a place that is not built yet. Icons are Lucide outlines, 16px beside text and 20px on their own.

## Components

### Buttons
Compact and direct: a clear label, often with one 16px icon in front.
- **Primary:** Signal Blue with white text, 10px corners, 8px by 16px padding, hairline shadow. Hover deepens to Signal Blue Deep. While saving it shows a spinner, a verb such as "Saving...", and 70% opacity.
- **Secondary:** white with a Line border and Ink Muted text, same size. Hover fills with Surface Muted. Used for Cancel and Close.
- **Table controls:** the shared `Button` component at 32px, or 28px for paging and sort headers. Outline for filters and paging, ghost for sort headers. Focus shows a 3px blue ring at half strength, pressing moves it down 1px, and disabled is 50% opacity.
- **Row actions:** 16px icons in Ink Subtle with 6px corners. Hover tints blue for safe actions and red for delete. Each has a spoken label.

### Status badges
Small, steady pills: 20px high, fully round, 12px text at 500, with a 6px dot, the status word, a pale wash and a thin border in the same color at 20%.

### Cards
- **KPI card:** white, 14px corners, a 1px outline of Ink at 10%, and 16px padding. Name on top, large figure, short note, and a quiet 20px icon in the corner.
- **Panel frame:** white, 14px corners, Line border and hairline shadow. Holds the Low Stock and Users tables and Settings sections.
- **Empty or unbuilt area:** the shared `EmptyState` component: one small rack drawing, a short title, and one line of explanation. An empty bin means nothing matched, a loaded pallet means nothing to list yet or nothing to restock, and an empty rack means not built yet. In a table it is as wide as the visible area, so phones show it without sideways scrolling.

### Fields
- **Form field:** white, Line border, 10px corners, 8px by 12px padding, hairline shadow. Focus turns the border Signal Blue with a 2px ring at 20%.
- **Table filter:** the shared `Input` component at 32px high, with a search icon inside. Its focus ring is 3px at half strength.
- **Labels:** always visible above the field, with a red asterisk where required. Errors appear as a red wash box with dark red text, announced to screen readers.

### Tables
The main tool on the desk. Rows are split by single lines with no vertical rules.
- **Inventory table (Dashboard and Inventory):** 40px header in normal case, 8px cell padding, sortable headers, a search field and category filter above, and paging below. Rows open the item panel by click, Enter or Space. The selected row stays filled with Surface Muted.
- **New list pages:** use the inventory table style (`InventoryDataTable`, `MovementsTable`), with the sort header and pager from `table-parts`. Low Stock and Users keep the simple table for now.
- **Simple table (Low Stock and Users):** uppercase 12px header that stays in view, and 12px by 16px cell padding.

### Navigation
- **Sidebar item:** 14px at 500, 8px by 12px padding, 10px corners, pale blue text (#dbeafe). Hover adds 14% white and turns the text white. The current page is a white block with Signal Blue Deep text and icon. Keyboard focus is a 2px white outline.
- **Low stock count:** red ink (#c10007) on a white circle, or white on red when Low Stock is the current page.
- **Collapsed:** icons only, with the name on hover and a red dot with a white ring in place of the low stock count.

### Item panel (signature)
Opens beside the list so staff can move from item to item without losing their place. The facts are ruled like the paper stock card: 2px Signal Blue Deep above and below, 1px Card Rule between, with the current balance first and largest. Long names, codes and suppliers wrap instead of overflowing. Below them are a stock bar with a marker at the minimum threshold, edit forms that open in place, and a history timeline with colored dots. Three equal actions sit at the bottom: Update Qty, Add Note and View History.

It slides and fades in from the right over 300ms with a quick start and soft landing (`cubic-bezier(0.32, 0.72, 0, 1)`) and leaves the same way. The sidebar moves over 200ms. Both stop moving when the user asks for reduced motion.

## Front Door

**Applies to `/welcome` and `/login`.** The signed-in app takes only what is listed under **What the app borrows**.

The idea is a warehouse and its stock cards. Everything looks drawn or printed: flat blue, white lines, ruled paper, stamped marks.

### Color
- **Field:** flat Signal Blue Deep (#1d4ed8). No gradient, no glow, no shadow.
- **Paper:** white cards on the field, or on **Card Desk** (#e6edfd), a pale blue ground.
- **Ink:** white on the field; Ink (#0f172a) and Signal Blue Deep on paper.
- **Rules:** 2px Signal Blue Deep for main lines, 1px **Card Rule** (#a9bdf3) for the rest.
- **Low** keeps the app's amber ink (#973c00), and always shows the word.

### Type
- **Sign:** Barlow Condensed Bold, self-hosted in `app/fonts` and loaded by `app/fonts/sign.ts`. Sentence case, line height 0.86 to 1, tracking -0.015em.
  - Landing headline: 9.8vw, from 64px to 176px (60px to 104px on phones).
  - Section headings: 48px to 96px.
  - Stock card balances: 80px to 152px.
  - `/login`: the heading only, 44px to 72px.
- **Geist** for all reading text, 16px to 18px, and never under 14px. **Geist Mono** for codes, as in the app.

### The rack drawing
`app/welcome/RackDrawing.tsx` is one isometric line drawing in code, used by both pages. `RackSketch` in the same file draws single parts of it for the app. Lines are 1.7 for edges and 0.95 for detail, and shapes are filled with the field color so near parts hide far ones.
- On `/welcome` it carries seven shelf tags that match the feature list. Pointing at a tag or its feature turns both white and dims the rest.
- On `/login` it is cropped, has no tags, does not move, and is hidden from screen readers.
- On phones the pallet and drums move in front of the rack, and tags stay at least 8px from the screen edge.

### Components
- **Stock card:** white, 2px blue outline, punched hole, two older cards showing behind it. Columns are date, in, out, balance, reason and name, with the balance as the largest thing on the line. Below 768px each line stacks into its own entry. Always labeled "Sample data".
- **Receiving slip:** the demo form. Perforated top edge, ruled cells with the label inside each one. Focus fills the cell pale blue with a 3px blue outline; errors turn it red with a message.
- **Buttons:** 4px corners, 2px outline, at least 44px high. Hover swaps the fill and the text color.
- **Login fields:** 4px corners, Card Rule border, 16px text.

### Motion
Two moments: the rack assembles once on load, and each stock card line writes itself in once, in under a second, when it enters the screen. Never tie either one to scroll position, so nothing can stop half drawn. Both are off when the user asks for reduced motion. With JavaScript off, the card is simply there, filled in.

### What the app borrows
Staff use the app all day, so speed and readability come first.
- **Blue:** the sidebar and the Settings profile band, in the deeper Desk Frame blue.
- **Barlow Condensed:** only where the Sign Rule allows it.
- **Ruled lines:** the item panel's facts.
- **The rack drawing:** small parts in blue on white, and only in empty states and the Reports placeholder. Never behind a table or form.

Not borrowed: page-load animation, number tags, stamps, perforated edges, and full blue backgrounds behind work areas.

## Do's and Don'ts

### Do:
- **Do** keep Signal Blue (#2563eb) for actions, selection and focus.
- **Do** pair every stock color with its word: In stock, Low, or Out.
- **Do** set item numbers, SKUs and batch numbers in 12px mono.
- **Do** use tabular figures for quantities and money, and right-align quantity columns.
- **Do** open item details beside the list, using the item panel.
- **Do** keep page padding at 16px, and 24px from 640px up.

### Don't:
- **Don't** build a cluttered old ERP: no crowded toolbars, no heavy grid lines, and no table cell text below 12px.
- **Don't** build a rainbow dashboard: no color used for decoration instead of status or action.
- **Don't** use green, amber or red outside stock state, success and error messages, destructive actions, counts that need attention, and the history dots.
- **Don't** bring more of the Front Door look into the signed-in app than **What the app borrows** lists.
- **Don't** make text smaller or show fewer rows for the sake of style.
