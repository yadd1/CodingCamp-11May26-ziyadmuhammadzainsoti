# Design Document — Expense & Budget Visualizer

## Overview

The Expense & Budget Visualizer is a fully client-side single-page application (SPA) delivered as three static files: `index.html`, `css/styles.css`, and `js/app.js`. There is no build step, no server, and no external dependencies beyond Chart.js loaded from a CDN.

The app lets users record expense transactions (item name, amount, category), view a running total balance, browse and delete transactions in a scrollable list, and see a live pie chart of spending by category. All data is persisted in `localStorage`.

### Key Design Decisions

- **Single JS file (`app.js`)**: All logic lives in one file to satisfy the no-bundler constraint. The file is organised into clearly separated logical sections (state, storage, validation, DOM, chart) using comments and function grouping rather than ES modules.
- **Chart.js via CDN**: The chart library is loaded with a `<script>` tag. A `window.onerror` / `typeof Chart` guard detects CDN failure and renders a fallback message.
- **Synchronous localStorage writes before DOM updates**: Writes happen before DOM mutations so that a failed write (quota exceeded) can abort the operation cleanly without leaving the UI out of sync with storage.
- **In-memory transaction array as single source of truth**: All derived values (balance, chart data) are computed from this array on every update, keeping state consistent.

---

## Architecture

The app follows a simple **unidirectional data flow**:

```
User Action
    │
    ▼
Validator (validate input)
    │
    ▼
State Mutation (add/delete from transactions array)
    │
    ▼
Storage Write (localStorage.setItem)
    │  (abort + notify user on failure)
    ▼
DOM Render (balance, transaction list, chart)
```

All logic is contained in `app.js`. There are no modules, no classes, and no frameworks — only plain functions and a single shared state object.

```
index.html
  └── <script src="js/app.js">
        ├── State          — transactions[], in-memory array
        ├── Storage        — load(), save()
        ├── Validator      — validateForm()
        ├── DOM Updaters   — renderBalance(), renderList(), renderChart()
        ├── Event Handlers — handleSubmit(), handleDelete()
        └── Init           — init()
```

### Mermaid Diagram

```mermaid
flowchart TD
    A[Page Load / init] --> B[Load from localStorage]
    B --> C{Parse OK?}
    C -- Yes --> D[Populate transactions array]
    C -- No --> E[Clear corrupt data\nShow empty state]
    D --> F[Render Balance + List + Chart]
    E --> F

    G[User submits form] --> H[validateForm]
    H -- Invalid --> I[Show inline errors\nAbort]
    H -- Valid --> J[Build transaction object]
    J --> K[Save to localStorage]
    K -- Failure --> L[Show storage error\nAbort]
    K -- Success --> M[Push to transactions array]
    M --> N[Reset form]
    N --> F

    O[User clicks Delete] --> P[Remove from transactions array]
    P --> K
```

---

## Components and Interfaces

### 1. HTML Structure (`index.html`)

```
<body>
  <header>
    <h1>Expense & Budget Visualizer</h1>
  </header>

  <main>
    <!-- Section 1: Balance Display -->
    <section id="balance-section" aria-label="Total balance">
      <p>Total Spent: <span id="balance-display">0.00</span></p>
    </section>

    <!-- Section 2: Input Form -->
    <section id="form-section">
      <form id="transaction-form" novalidate>
        <div class="field-group">
          <label for="item-name">Item Name</label>
          <input type="text" id="item-name" name="item-name"
                 maxlength="100" autocomplete="off" required />
          <span class="error-msg" id="item-name-error" role="alert" aria-live="polite"></span>
        </div>
        <div class="field-group">
          <label for="amount">Amount</label>
          <input type="number" id="amount" name="amount"
                 min="0.01" max="999999999.99" step="0.01" required />
          <span class="error-msg" id="amount-error" role="alert" aria-live="polite"></span>
        </div>
        <div class="field-group">
          <label for="category">Category</label>
          <select id="category" name="category" required>
            <option value="">-- Select category --</option>
            <option value="Food">Food</option>
            <option value="Transport">Transport</option>
            <option value="Fun">Fun</option>
          </select>
          <span class="error-msg" id="category-error" role="alert" aria-live="polite"></span>
        </div>
        <button type="submit">Add Transaction</button>
        <div id="storage-error" class="storage-error" role="alert" aria-live="assertive" hidden></div>
      </form>
    </section>

    <!-- Section 3: Transaction List -->
    <section id="list-section" aria-label="Transaction list">
      <ul id="transaction-list" aria-label="Transactions"></ul>
      <p id="empty-state" aria-live="polite">No transactions recorded yet.</p>
    </section>

    <!-- Section 4: Pie Chart -->
    <section id="chart-section" aria-label="Spending by category">
      <canvas id="spending-chart" aria-label="Pie chart of spending by category" role="img"></canvas>
      <p id="chart-empty-state" aria-live="polite">No spending data available.</p>
      <p id="chart-fallback" hidden>Chart could not be loaded. Please check your internet connection.</p>
    </section>
  </main>
</body>
```

### 2. JavaScript Functions (`js/app.js`)

#### State

```js
// Single source of truth
let transactions = [];   // Array<Transaction>
let chart = null;        // Chart.js instance or null
```

#### Storage Module

```js
/**
 * Loads transactions from localStorage.
 * Returns [] on missing or corrupt data (logs warning on corrupt).
 * @returns {Transaction[]}
 */
function loadTransactions() { ... }

/**
 * Serialises transactions array to localStorage.
 * Throws StorageError if write fails (quota exceeded / unavailable).
 * @param {Transaction[]} txns
 * @throws {Error}
 */
function saveTransactions(txns) { ... }
```

#### Validator Module

```js
/**
 * Validates the form fields.
 * Returns { valid: boolean, errors: { itemName?, amount?, category? } }
 * @param {string} itemName
 * @param {string} rawAmount
 * @param {string} category
 * @returns {{ valid: boolean, errors: object }}
 */
function validateForm(itemName, rawAmount, category) { ... }
```

Validation rules:
- `itemName`: non-empty after trim, length ≤ 100
- `amount`: parseable as a finite number, > 0, ≤ 999,999,999.99, no more than 2 decimal places
- `category`: one of `"Food"`, `"Transport"`, `"Fun"`

#### DOM Updaters

```js
/** Recalculates and renders the balance from the transactions array. */
function renderBalance() { ... }

/**
 * Re-renders the full transaction list.
 * Shows empty-state message when transactions is empty.
 */
function renderList() { ... }

/**
 * Creates a single <li> element for a transaction.
 * @param {Transaction} tx
 * @param {number} index  — position in transactions array (for delete)
 * @returns {HTMLLIElement}
 */
function createListItem(tx, index) { ... }

/**
 * Initialises or updates the Chart.js pie chart.
 * Shows chart-empty-state when no transactions exist.
 * No-ops gracefully if Chart is not defined (CDN failure).
 */
function renderChart() { ... }

/** Shows an inline error message for a specific field. */
function showFieldError(fieldId, message) { ... }

/** Clears all inline field error messages. */
function clearFieldErrors() { ... }

/** Shows the storage-error banner. */
function showStorageError(message) { ... }
```

#### Event Handlers

```js
/**
 * Handles form submission.
 * Validates → saves → mutates state → resets form → renders.
 * @param {Event} e
 */
function handleSubmit(e) { ... }

/**
 * Handles delete button click.
 * Removes transaction at given index → saves → renders.
 * @param {number} index
 */
function handleDelete(index) { ... }
```

#### Initialisation

```js
/**
 * Entry point. Loads data, detects Chart.js availability,
 * attaches event listeners, and performs initial render.
 */
function init() { ... }

document.addEventListener('DOMContentLoaded', init);
```

### 3. CSS (`css/styles.css`)

Organised into sections:
- **Reset / base** — box-sizing, font-size (≥ 14px), body background
- **Layout** — `main` max-width, section spacing (gap ≥ 16px between sections)
- **Balance Display** — prominent total figure
- **Form** — field groups, labels, inputs, error messages (red, `role="alert"`)
- **Transaction List** — `max-height` + `overflow-y: auto` for scroll, list item layout
- **Chart** — canvas sizing, empty/fallback states
- **Responsive** — media queries for 320px–1920px, no horizontal overflow
- **Accessibility** — focus rings, contrast-safe colour palette

---

## Data Models

### Transaction Object

```js
/**
 * @typedef {Object} Transaction
 * @property {string} id          — UUID v4 generated at creation time
 * @property {string} itemName    — Trimmed item name (1–100 chars)
 * @property {number} amount      — Positive number, max 2 decimal places
 * @property {string} category    — "Food" | "Transport" | "Fun"
 * @property {number} timestamp   — Date.now() at creation time (ms since epoch)
 */
```

### localStorage Schema

Key: `"expense_transactions"`  
Value: JSON-serialised `Transaction[]`

```json
[
  {
    "id": "a1b2c3d4-...",
    "itemName": "Lunch",
    "amount": 12.50,
    "category": "Food",
    "timestamp": 1716000000000
  }
]
```

On parse failure, the key is deleted and the app starts with an empty array.

### Derived / Computed Values

These are never stored — always computed from `transactions[]`:

| Derived Value | Computation |
|---|---|
| Balance | `transactions.reduce((sum, tx) => sum + tx.amount, 0)` |
| Category totals | `transactions.reduce(...)` grouped by `tx.category` |
| Chart labels/data | Extracted from category totals for Chart.js dataset |

### Validation Rules Summary

| Field | Rule | Error Message |
|---|---|---|
| Item Name | Non-empty after trim | "Item name is required." |
| Item Name | Length ≤ 100 chars | "Item name must be 100 characters or fewer." |
| Amount | Non-empty | "Amount is required." |
| Amount | Parseable finite number | "Amount must be a valid number." |
| Amount | > 0 | "Amount must be greater than zero." |
| Amount | ≤ 999,999,999.99 | "Amount must not exceed 999,999,999.99." |
| Amount | ≤ 2 decimal places | "Amount must have no more than two decimal places." |
| Category | One of Food/Transport/Fun | "Please select a category." |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Validation correctly classifies all inputs

*For any* combination of `(itemName, rawAmount, category)` values, `validateForm()` SHALL return `valid: true` if and only if `itemName` is non-empty after trimming and ≤ 100 characters, `rawAmount` parses to a finite number > 0 with ≤ 2 decimal places and ≤ 999,999,999.99, and `category` is one of `"Food"`, `"Transport"`, or `"Fun"`. For any input that fails any of these rules, `validateForm()` SHALL return `valid: false` with an error message identifying the specific failing field.

**Validates: Requirements 1.3, 1.4**

---

### Property 2: Valid transaction add is a round-trip through localStorage

*For any* valid `(itemName, amount, category)` tuple, after adding the transaction: (a) the transaction list SHALL contain an entry with that exact `itemName`, `amount` (formatted to 2 dp), and `category`; (b) reading and parsing the localStorage entry SHALL produce an array containing an object with identical `itemName`, `amount`, and `category` values; and (c) the form fields SHALL be reset to empty/unselected.

**Validates: Requirements 1.5, 1.6, 2.1, 2.3**

---

### Property 3: Invalid input never mutates state

*For any* form submission where at least one field fails validation, the `transactions` array length SHALL remain unchanged, the balance display SHALL remain unchanged, and no write to localStorage SHALL occur.

**Validates: Requirements 1.3, 1.4**

---

### Property 4: Error messages are cleared on successful submission

*For any* prior validation error state, a subsequent successful form submission SHALL result in all inline error message spans being empty and no longer visible.

**Validates: Requirements 1.7**

---

### Property 5: Balance always equals the sum of stored amounts

*For any* `transactions` array (including the empty array), the value rendered in `#balance-display` SHALL equal `transactions.reduce((s, tx) => s + tx.amount, 0).toFixed(2)`.

**Validates: Requirements 4.1, 4.4, 4.5**

---

### Property 6: Transaction list renders all fields in reverse-chronological order

*For any* `transactions` array, the rendered list SHALL contain exactly `transactions.length` items, each displaying its `itemName`, `amount` formatted to 2 decimal places, and `category`; and for every adjacent pair of rendered items, the upper item's `timestamp` SHALL be greater than or equal to the lower item's `timestamp`.

**Validates: Requirements 3.1, 3.2**

---

### Property 7: Every list item has an accessible delete control

*For any* `transactions` array, every rendered list item SHALL contain a delete button whose accessible name includes the `itemName` of the corresponding transaction (e.g. `"Delete Lunch"`).

**Validates: Requirements 3.5, 7.7**

---

### Property 8: Delete removes exactly the targeted transaction and persists

*For any* `transactions` array of length ≥ 1 and any valid index `i` into it, after deleting the transaction at index `i`: the list SHALL contain all original transactions except the one at index `i` (all others unchanged), and the localStorage entry SHALL no longer contain a transaction with that `id`.

**Validates: Requirements 3.6, 2.2**

---

### Property 9: Corrupt or missing localStorage data always produces empty state

*For any* value stored under the localStorage key that is absent, not valid JSON, or not an array of valid Transaction objects, `init()` SHALL produce an empty `transactions` array, a balance display of `"0.00"`, no rendered list items, and no chart segments.

**Validates: Requirements 2.4, 2.5**

---

### Property 10: Pie chart dataset matches category totals of the transactions array

*For any* non-empty `transactions` array, the Chart.js dataset passed to `renderChart()` SHALL contain exactly one entry per distinct `category` present in the array, with each entry's value equal to the sum of `amount` for all transactions in that category, and all segment background colours SHALL be distinct from one another.

**Validates: Requirements 5.1, 5.5, 5.6**

---

## Error Handling

### Validation Errors (inline)

- Triggered on form submit.
- Each invalid field gets an adjacent `<span role="alert" aria-live="polite">` populated with a specific message.
- On successful resubmission, all error spans are cleared before processing.
- The form is never reset on validation failure — user input is preserved.

### localStorage Write Failure

- `saveTransactions()` wraps `localStorage.setItem` in a `try/catch`.
- On failure, it throws an error that `handleSubmit` / `handleDelete` catches.
- A visible banner (`#storage-error`, `role="alert"`) is shown.
- The in-memory `transactions` array is **not** mutated and the DOM is **not** updated.
- The banner is hidden on the next successful operation.

### localStorage Read / Parse Failure

- `loadTransactions()` wraps `JSON.parse` in a `try/catch`.
- On failure, it calls `localStorage.removeItem` to discard corrupt data, logs a `console.warn`, and returns `[]`.
- The app starts with an empty state — no error banner is shown to the user (silent recovery).

### Chart.js CDN Failure

- `init()` checks `typeof Chart === 'undefined'` after the DOM is ready.
- If Chart.js is unavailable, `#chart-fallback` is shown and `#spending-chart` canvas is hidden.
- All other features (form, list, balance) remain fully functional.
- `renderChart()` guards with `if (typeof Chart === 'undefined') return;` to prevent runtime errors.

### Edge Cases

| Scenario | Behaviour |
|---|---|
| All transactions deleted | Balance shows 0.00; list shows empty-state message; chart shows no-data message |
| Single transaction | Chart shows one full-circle segment (100%) |
| Two categories with equal amounts | Chart shows two equal 50% segments |
| Amount with trailing zeros (e.g. `1.10`) | Stored as number `1.1`; displayed as `"1.10"` via `toFixed(2)` |
| Item name with leading/trailing spaces | Trimmed before storage and display |

---

## Testing Strategy

### Approach

Because this app runs entirely in the browser with no build tooling or test runner configured, the primary testing strategy is **manual browser testing** supplemented by **in-browser console-driven unit tests** for pure logic functions.

The 10 correctness properties defined above serve as the specification for what must be verified. Each property maps to one or more concrete test scenarios below.

Property-based testing (generating many random inputs) is appropriate for the pure logic functions (`validateForm`, balance computation, list ordering, chart dataset construction). These can be exercised by calling them directly in the browser console with generated inputs, or by adding a lightweight inline test harness at the bottom of `app.js` that is stripped before production.

### Pure-Function Property Tests

| Property | Function under test | What varies | What is asserted |
|---|---|---|---|
| Property 1 | `validateForm(itemName, rawAmount, category)` | All combinations of valid/invalid field values | `valid` flag and error messages match expected classification |
| Property 3 | Balance computation | Random arrays of transactions with known amounts | `renderBalance()` output equals `sum.toFixed(2)` |
| Property 6 | `renderList()` | Random transaction arrays with varying timestamps | DOM order matches descending timestamp; all fields present |
| Property 7 | `createListItem(tx, index)` | Random transaction objects | Delete button accessible name contains `tx.itemName` |
| Property 9 | `loadTransactions()` with mocked localStorage | Random non-JSON strings, malformed arrays | Returns `[]` without throwing |
| Property 10 | Chart dataset builder | Random transaction arrays across 1–3 categories | Dataset entries match category sums; colours are distinct |

### Manual Browser Test Scenarios

#### Property 1 & 3 — Validation and State Immutability
- Submit with all fields valid → transaction appears at top of list, balance updates, chart updates.
- Submit with empty item name → inline error shown, no transaction added, balance unchanged.
- Submit with item name > 100 chars → inline error shown.
- Submit with amount = 0 → inline error shown.
- Submit with amount = 999,999,999.99 → accepted.
- Submit with amount = 1,000,000,000 → inline error shown.
- Submit with amount = 1.123 (3 decimal places) → inline error shown.
- Submit with no category selected → inline error shown.

#### Property 2 — Round-Trip Add
- Add a transaction → verify it appears in list with correct name, formatted amount, and category.
- Verify form fields are empty/reset after successful add.
- Open DevTools → Application → localStorage → verify entry contains the new transaction.

#### Property 4 — Error Clearing
- Trigger a validation error, then fix the field and resubmit successfully → error span is empty.

#### Property 5 — Balance Invariant
- Add multiple transactions → verify balance equals manual sum.
- Delete a transaction → verify balance decreases by that transaction's amount.
- Delete all transactions → balance shows 0.00.

#### Property 6 — List Order and Display
- Add three transactions in sequence → newest appears first.
- Verify each item shows item name, amount to 2 dp, and category.

#### Property 7 — Accessible Delete Controls
- Inspect delete buttons in DevTools → each has `aria-label="Delete <itemName>"`.
- Tab to a delete button and press Enter → transaction is removed.

#### Property 8 — Delete Removes Exactly One
- Add three transactions, delete the middle one → the other two remain unchanged.
- Verify localStorage no longer contains the deleted transaction's `id`.

#### Property 9 — Corrupt Data Recovery
- Open DevTools → Application → localStorage → set `expense_transactions` to `"not json"` → refresh → empty state, no crash, balance = 0.00.
- Set to `[{"bad": true}]` → refresh → empty state.

#### Property 10 — Chart Dataset
- Add Food: 10, Transport: 20, Fun: 30 → chart shows three segments at ~16.7%, ~33.3%, ~50%.
- Delete all Food transactions → chart updates to two segments.
- Delete all transactions → chart shows no-data message.

#### CDN Failure (Requirement 5.7, 6.4)
- Block Chart.js in DevTools Network → refresh → fallback message visible in chart area; form, list, and balance fully functional.

### Performance Verification

- Open DevTools → Network → throttle to "Fast 3G" (≈ 10 Mbps) → hard reload → verify LCP ≤ 2 s.
- Add a transaction → verify list and balance update is visually instant (< 100 ms, measured with `performance.now()`).
- Add a transaction → verify chart animation completes within 1 s.

### Accessibility Verification

- Run Lighthouse accessibility audit → target zero critical violations.
- Run axe DevTools → target zero violations.
- Verify all delete buttons have accessible names including the item name (e.g. "Delete Lunch").
- Verify error messages are announced by screen reader (VoiceOver / NVDA) via `aria-live="polite"`.
- Verify colour contrast with browser DevTools or Colour Contrast Analyser (≥ 4.5:1 normal text, ≥ 3:1 large text).
- Tab through all interactive controls → focus ring visible on each; Enter/Space activates buttons and submit.

### Responsive Layout Verification

- Resize viewport from 320px to 1920px → no horizontal scrollbar, no clipped or overlapping content.
- Verify section gaps are ≥ 16px at all viewport widths.
