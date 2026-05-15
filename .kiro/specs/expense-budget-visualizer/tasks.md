# Tasks — Expense & Budget Visualizer

## Overview

Implementation tasks for the Expense & Budget Visualizer — a client-side personal finance web app built with plain HTML, CSS, and Vanilla JavaScript. All work is contained in three files: `index.html`, `css/styles.css`, and `js/app.js`.

---

## Task List

### Phase 1: Project Scaffold

- [x] 1. Create the project file structure
  - Create `index.html` in the project root
  - Create `css/styles.css` in a `css/` directory
  - Create `js/app.js` in a `js/` directory
  - **Requirement:** 6.3

- [x] 2. Build the HTML skeleton in `index.html`
  - Add `<!DOCTYPE html>`, `<html lang="en">`, `<head>`, and `<body>` with correct `charset` and `viewport` meta tags
  - Add `<title>Expense & Budget Visualizer</title>`
  - Add `<link>` tag referencing `css/styles.css`
  - Add Chart.js CDN `<script>` tag (integrity + crossorigin attributes) **before** the closing `</body>`
  - Add `<script src="js/app.js" defer></script>` after the Chart.js script tag
  - **Requirement:** 6.1, 6.3, 6.4

- [x] 3. Add all semantic HTML sections inside `<main>`
  - `<section id="balance-section">` containing `<span id="balance-display">0.00</span>`
  - `<section id="form-section">` containing `<form id="transaction-form" novalidate>` with:
    - Text input `#item-name` with `maxlength="100"` and associated `<label>` and `<span class="error-msg" id="item-name-error" role="alert" aria-live="polite">`
    - Number input `#amount` with `min`, `max`, `step` attributes and associated `<label>` and `<span class="error-msg" id="amount-error" role="alert" aria-live="polite">`
    - `<select id="category">` with placeholder option and Food / Transport / Fun options, associated `<label>` and `<span class="error-msg" id="category-error" role="alert" aria-live="polite">`
    - `<button type="submit">Add Transaction</button>`
    - `<div id="storage-error" class="storage-error" role="alert" aria-live="assertive" hidden></div>`
  - `<section id="list-section">` containing `<ul id="transaction-list">` and `<p id="empty-state">No transactions recorded yet.</p>`
  - `<section id="chart-section">` containing `<canvas id="spending-chart" role="img" aria-label="Pie chart of spending by category">`, `<p id="chart-empty-state">No spending data available.</p>`, and `<p id="chart-fallback" hidden>Chart could not be loaded. Please check your internet connection.</p>`
  - **Requirement:** 3.8, 5.4, 7.3

---

### Phase 2: CSS Styling

- [x] 4. Write base and layout styles in `css/styles.css`
  - CSS reset: `box-sizing: border-box` on all elements
  - Body: minimum `font-size: 14px`, background colour, default font family
  - `<main>`: max-width (e.g. 720px), centred with `margin: auto`, padding
  - Section spacing: `margin-bottom` or `gap` of at least `16px` between each `<section>`
  - Visible separator between sections (border or gap)
  - **Requirement:** 7.3, 7.4

- [x] 5. Style the Balance Display section
  - Prominent font size for the total figure
  - Clear label text
  - **Requirement:** 4.1

- [x] 6. Style the Input Form
  - `.field-group` layout: label above input, full-width inputs
  - `.error-msg` styles: red colour, small font, visible when non-empty
  - Submit button: clear hover and focus states
  - `.storage-error` banner: distinct background (e.g. red/amber), visible when not `hidden`
  - **Requirement:** 1.4, 2.6

- [x] 7. Style the Transaction List
  - `#transaction-list`: `max-height` (e.g. 300px) with `overflow-y: auto` to enable scrolling without expanding the page
  - List item layout: item name, amount, category, and delete button on one row
  - Delete button: accessible focus ring, hover state
  - `#empty-state`: centred or muted text, visible only when list is empty
  - **Requirement:** 3.3, 3.8

- [x] 8. Style the Chart section
  - `#spending-chart` canvas: responsive width, fixed or percentage height
  - `#chart-empty-state` and `#chart-fallback`: centred text, visible only when active
  - **Requirement:** 5.4, 5.7

- [x] 9. Write responsive styles
  - Media queries ensuring no horizontal scrollbar and no clipped/overlapping content from 320px to 1920px viewport width
  - Verify section gaps remain ≥ 16px at all breakpoints
  - **Requirement:** 7.5

- [x] 10. Apply accessibility styles
  - Visible focus ring on all interactive elements (inputs, select, buttons)
  - Colour contrast ≥ 4.5:1 for normal text, ≥ 3:1 for large text against their backgrounds
  - **Requirement:** 7.4, 7.6

---

### Phase 3: JavaScript — State and Storage

- [x] 11. Set up the state and constants in `js/app.js`
  - Declare `let transactions = [];` as the single source of truth
  - Declare `let chart = null;` for the Chart.js instance
  - Define `STORAGE_KEY = 'expense_transactions'`
  - Define `CATEGORY_COLOURS` map: `{ Food: '#...', Transport: '#...', Fun: '#...' }` with three distinct colours
  - **Requirement:** 5.5

- [x] 12. Implement `loadTransactions()`
  - Read `localStorage.getItem(STORAGE_KEY)`
  - If absent, return `[]`
  - Wrap `JSON.parse` in `try/catch`; on failure call `localStorage.removeItem(STORAGE_KEY)`, log `console.warn`, and return `[]`
  - Validate that the parsed value is an array; if not, treat as corrupt and return `[]`
  - **Requirement:** 2.3, 2.4, 2.5

- [x] 13. Implement `saveTransactions(txns)`
  - Wrap `localStorage.setItem(STORAGE_KEY, JSON.stringify(txns))` in `try/catch`
  - On failure, throw an `Error` so callers can abort and notify the user
  - **Requirement:** 2.1, 2.2, 2.6

---

### Phase 4: JavaScript — Validation

- [x] 14. Implement `validateForm(itemName, rawAmount, category)`
  - Return `{ valid: boolean, errors: { itemName?, amount?, category? } }`
  - Item name rules: non-empty after `trim()`, length ≤ 100 — error messages per design table
  - Amount rules: non-empty, parseable as finite number, > 0, ≤ 999,999,999.99, ≤ 2 decimal places — error messages per design table
  - Category rules: must be one of `"Food"`, `"Transport"`, `"Fun"` — error message per design table
  - Return `valid: true` only when all three fields pass all rules
  - **Requirement:** 1.3, 1.4

---

### Phase 5: JavaScript — DOM Updaters

- [ ] 15. Implement `renderBalance()`
  - Compute `transactions.reduce((sum, tx) => sum + tx.amount, 0)`
  - Set `#balance-display` text content to `sum.toFixed(2)`
  - **Requirement:** 4.1, 4.4, 4.5

- [~] 16. Implement `createListItem(tx, index)`
  - Create an `<li>` element
  - Display `tx.itemName`, `tx.amount.toFixed(2)`, and `tx.category`
  - Create a `<button>` with `aria-label="Delete ${tx.itemName}"` that calls `handleDelete(index)` on click
  - Return the `<li>` element
  - **Requirement:** 3.1, 3.5, 7.7

- [~] 17. Implement `renderList()`
  - Clear `#transaction-list` inner HTML
  - Sort a copy of `transactions` by `timestamp` descending
  - For each transaction (in sorted order) call `createListItem` and append to `#transaction-list`
  - Toggle `#empty-state` visibility: show when `transactions.length === 0`, hide otherwise
  - **Requirement:** 3.1, 3.2, 3.7, 3.8

- [~] 18. Implement `showFieldError(fieldId, message)` and `clearFieldErrors()`
  - `showFieldError`: set the text content of `#${fieldId}-error` to `message`
  - `clearFieldErrors`: set all three error spans (`#item-name-error`, `#amount-error`, `#category-error`) to empty string
  - **Requirement:** 1.4, 1.7

- [~] 19. Implement `showStorageError(message)` and `hideStorageError()`
  - `showStorageError`: set text content of `#storage-error` and remove the `hidden` attribute
  - `hideStorageError`: add the `hidden` attribute back to `#storage-error`
  - **Requirement:** 2.6

---

### Phase 6: JavaScript — Chart

- [~] 20. Implement `renderChart()`
  - Guard at the top: `if (typeof Chart === 'undefined') return;`
  - If `transactions.length === 0`: destroy existing chart instance if any, show `#chart-empty-state`, hide `#spending-chart` canvas, and return
  - Otherwise: hide `#chart-empty-state`, show `#spending-chart` canvas
  - Compute category totals by reducing `transactions` grouped by `tx.category`
  - Build `labels`, `data`, and `backgroundColor` arrays from category totals using `CATEGORY_COLOURS`
  - If `chart` is `null`, create a new `Chart` instance on `#spending-chart` with type `'pie'`; otherwise call `chart.data.labels = labels`, update dataset, and call `chart.update()`
  - Configure the legend to show category label and percentage (rounded to 1 decimal place) using a custom `tooltip` or `plugin.legend` formatter
  - **Requirement:** 5.1, 5.2, 5.3, 5.4, 5.5, 5.6

---

### Phase 7: JavaScript — Event Handlers and Init

- [~] 21. Implement `handleSubmit(e)`
  - Call `e.preventDefault()`
  - Read `#item-name`, `#amount`, and `#category` values from the DOM
  - Call `clearFieldErrors()` and `hideStorageError()`
  - Call `validateForm(itemName, rawAmount, category)`
  - If invalid: call `showFieldError` for each failing field and return (do not mutate state)
  - If valid: build a `Transaction` object with `id` (UUID via `crypto.randomUUID()`), trimmed `itemName`, parsed `amount`, `category`, and `Date.now()` timestamp
  - Call `saveTransactions([...transactions, newTx])` inside a `try/catch`; on catch call `showStorageError` and return
  - On success: push `newTx` to `transactions`, reset the form (`#item-name` and `#amount` to `""`, `#category` to `""`), call `renderBalance()`, `renderList()`, `renderChart()`
  - **Requirement:** 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.6

- [~] 22. Implement `handleDelete(index)`
  - Identify the transaction to remove: `const removed = transactions[index]`
  - Build the updated array: `const updated = transactions.filter((_, i) => i !== index)`
  - Call `saveTransactions(updated)` inside a `try/catch`; on catch call `showStorageError` and return
  - On success: set `transactions = updated`, call `renderBalance()`, `renderList()`, `renderChart()`
  - **Requirement:** 2.2, 3.6

- [~] 23. Implement `init()`
  - Call `loadTransactions()` and assign result to `transactions`
  - Check `typeof Chart === 'undefined'`; if true show `#chart-fallback` and hide `#spending-chart` canvas
  - Attach `handleSubmit` to `#transaction-form` `'submit'` event
  - Call `renderBalance()`, `renderList()`, `renderChart()`
  - **Requirement:** 2.3, 2.4, 2.5, 3.7, 4.5, 5.7, 6.4

- [~] 24. Wire up the `DOMContentLoaded` listener
  - Add `document.addEventListener('DOMContentLoaded', init);` at the bottom of `app.js`
  - **Requirement:** 6.1

---

### Phase 8: Integration and Verification

- [~] 25. Manual browser smoke test — happy path
  - Open `index.html` directly in Chrome, Firefox, Edge, and Safari
  - Add three transactions across all three categories; verify list order (newest first), balance sum, and chart segments
  - Delete the middle transaction; verify list, balance, and chart all update correctly
  - Refresh the page; verify all remaining transactions are restored from localStorage
  - **Requirement:** 1.5, 2.3, 3.2, 4.2, 4.3, 5.2, 5.3

- [~] 26. Manual browser smoke test — validation and error states
  - Submit with empty item name → inline error shown, no transaction added
  - Submit with item name > 100 characters → inline error shown
  - Submit with amount = 0 → inline error shown
  - Submit with amount = 1.123 (3 decimal places) → inline error shown
  - Submit with amount = 1,000,000,000 → inline error shown
  - Submit with amount = 999,999,999.99 → accepted
  - Submit with no category selected → inline error shown
  - Fix a previously errored field and resubmit successfully → error span cleared
  - **Requirement:** 1.3, 1.4, 1.7

- [~] 27. Manual browser smoke test — edge and error cases
  - Set `localStorage['expense_transactions']` to `"not json"` via DevTools → refresh → empty state, balance = 0.00, no crash
  - Set `localStorage['expense_transactions']` to `[{"bad":true}]` → refresh → empty state
  - Delete all transactions → balance = 0.00, empty-state message shown, chart shows no-data message
  - Block Chart.js in DevTools Network → refresh → fallback message visible, form/list/balance fully functional
  - **Requirement:** 2.4, 2.5, 3.8, 4.4, 5.4, 5.7, 6.4

- [~] 28. Accessibility and responsive verification
  - Run Lighthouse accessibility audit; target zero critical violations
  - Tab through all interactive controls; verify visible focus ring on each; Enter/Space activates buttons
  - Inspect delete buttons in DevTools; verify each has `aria-label="Delete <itemName>"`
  - Resize viewport from 320px to 1920px; verify no horizontal scrollbar, no clipped or overlapping content
  - Verify section gaps are ≥ 16px at all viewport widths
  - **Requirement:** 7.4, 7.5, 7.6, 7.7

- [~] 29. Performance verification
  - Open DevTools → Network → throttle to Fast 3G (≈ 10 Mbps) → hard reload → verify LCP ≤ 2 s
  - Add a transaction → verify list and balance update is visually instant (< 100 ms)
  - Add a transaction → verify chart animation completes within 1 s
  - **Requirement:** 7.1, 7.2
