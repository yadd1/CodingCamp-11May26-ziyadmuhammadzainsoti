// Expense & Budget Visualizer — application logic

// =============================================================================
// Data Model
// =============================================================================

/**
 * @typedef {Object} Transaction
 * @property {string} id          - UUID v4 generated at creation time
 * @property {string} itemName    - Trimmed item name (1–100 chars)
 * @property {number} amount      - Positive number, max 2 decimal places
 * @property {string} category    - "Food" | "Transport" | "Fun"
 * @property {number} timestamp   - Date.now() at creation time (ms since epoch)
 */

// =============================================================================
// State
// =============================================================================

/** @type {Transaction[]} Single source of truth for all transactions */
let transactions = [];

/** @type {import('chart.js').Chart|null} Active Chart.js instance, or null */
let chart = null;
let currentSort = 'newest';

// =============================================================================
// Constants
// =============================================================================

/** localStorage key used to persist the transactions array */
const STORAGE_KEY = 'expense_transactions';

/**
 * Visually distinct, accessible colours for each spending category.
 * Used as pie chart segment background colours.
 * @type {{ Food: string, Transport: string, Fun: string }}
 */
const CATEGORY_COLOURS = {
  Food:      '#2ecc71', // green
  Transport: '#3498db', // blue
  Fun:       '#9b59b6', // purple
};

// =============================================================================
// Storage
// =============================================================================

/**
 * Loads transactions from localStorage.
 * Returns [] on missing or corrupt data (logs warning on corrupt).
 * @returns {Transaction[]}
 */
function loadTransactions() {
  const raw = localStorage.getItem(STORAGE_KEY);

  // No data stored yet — clean empty state
  if (raw === null) {
    return [];
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    // Corrupt JSON — discard and start fresh
    localStorage.removeItem(STORAGE_KEY);
    console.warn('expense-budget-visualizer: corrupt localStorage data discarded.', err);
    return [];
  }

  // Parsed value must be an array; anything else is treated as corrupt
  if (!Array.isArray(parsed)) {
    localStorage.removeItem(STORAGE_KEY);
    console.warn('expense-budget-visualizer: localStorage data was not an array — discarded.');
    return [];
  }

  return parsed;
}

/**
 * Serialises the transactions array to localStorage.
 * Throws an Error if the write fails (e.g. quota exceeded / storage unavailable),
 * so that callers (handleSubmit, handleDelete) can abort and show the error banner.
 * @param {Transaction[]} txns
 * @throws {Error}
 */
function saveTransactions(txns) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(txns));
  } catch (err) {
    throw new Error('Could not save transactions: ' + err.message);
  }
}

// =============================================================================
// Validator
// =============================================================================

/**
 * Validates the three form fields before a transaction is created.
 *
 * @param {string} itemName   - Raw value from the item-name input (untrimmed)
 * @param {string} rawAmount  - Raw string value from the amount input
 * @param {string} category   - Selected value from the category dropdown
 * @returns {{ valid: boolean, errors: { itemName?: string, amount?: string, category?: string } }}
 */
function validateForm(itemName, rawAmount, category) {
  const errors = {};

  // --- Item Name ---
  const trimmedName = itemName.trim();
  if (trimmedName.length === 0) {
    errors.itemName = 'Item name is required.';
  } else if (trimmedName.length > 100) {
    errors.itemName = 'Item name must be 100 characters or fewer.';
  }

  // --- Amount ---
  if (rawAmount.trim() === '') {
    errors.amount = 'Amount is required.';
  } else {
    const parsedAmount = Number(rawAmount);
    if (!isFinite(parsedAmount) || isNaN(parsedAmount)) {
      errors.amount = 'Amount must be a valid number.';
    } else if (parsedAmount <= 0) {
      errors.amount = 'Amount must be greater than zero.';
    } else if (parsedAmount > 999999999.99) {
      errors.amount = 'Amount must not exceed 999,999,999.99.';
    } else if (/\.\d{3,}$/.test(rawAmount.trim())) {
      errors.amount = 'Amount must have no more than two decimal places.';
    }
  }

  // --- Category ---
  const validCategories = ['Food', 'Transport', 'Fun'];
  if (!validCategories.includes(category)) {
    errors.category = 'Please select a category.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

// =============================================================================
// DOM Updaters
// =============================================================================

/**
 * Recalculates the total balance from the transactions array and updates
 * the #balance-display element with the result formatted to 2 decimal places.
 * Requirements: 4.1, 4.4, 4.5
 */
function renderBalance() {
  const sum = transactions.reduce((acc, tx) => acc + tx.amount, 0);
  document.getElementById('balance-display').textContent = formatCurrency(sum);
}

/**
 * Creates a single <li> element representing one transaction.
 * Displays item name, formatted amount, category, and a delete button.
 * Requirements: 3.1, 3.5, 7.7
 *
 * @param {Transaction} tx    - The transaction to render
 * @param {number}      index - Index in the *sorted* display array (used for delete)
 * @returns {HTMLLIElement}
 */
function createListItem(tx, index) {
  const li = document.createElement('li');

  if (tx.amount >= 100) {
  li.classList.add('high-spending-red');
} else if (tx.amount >= 50) {
  li.classList.add('high-spending-yellow');
}

  // Item name
  const nameSpan = document.createElement('span');
  nameSpan.className = 'tx-name';
  nameSpan.textContent = tx.itemName;

  // Amount — always 2 decimal places
  const amountSpan = document.createElement('span');
  amountSpan.className = 'tx-amount';
  amountSpan.textContent = formatCurrency(tx.amount);

  // Category badge
  const categorySpan = document.createElement('span');
  categorySpan.className = 'tx-category';
  categorySpan.textContent = tx.category;

  // Delete button — accessible label includes item name (Req 3.5, 7.7)
  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'tx-delete';
  deleteBtn.textContent = 'Delete';
  deleteBtn.setAttribute('aria-label', 'Delete ' + tx.itemName);
  deleteBtn.addEventListener('click', function () {
    handleDelete(index);
  });

  li.appendChild(nameSpan);
  li.appendChild(amountSpan);
  li.appendChild(categorySpan);
  if (tx.amount >= 100) {
  const warning = document.createElement('span');
  warning.className = 'warning-badge red';
  warning.textContent = 'Very High';

  li.appendChild(warning);
} else if (tx.amount >= 50) {
  const warning = document.createElement('span');
  warning.className = 'warning-badge yellow';
  warning.textContent = 'Moderate';

  li.appendChild(warning);
}
  li.appendChild(deleteBtn);

  return li;
}

/**
 * Re-renders the full transaction list in reverse-chronological order.
 * Toggles the empty-state message based on whether any transactions exist.
 * Requirements: 3.1, 3.2, 3.7, 3.8
 */
function renderList() {
  const list = document.getElementById('transaction-list');
  const emptyState = document.getElementById('empty-state');

  // Clear existing items
  list.innerHTML = '';

  if (transactions.length === 0) {
    emptyState.removeAttribute('hidden');
    return;
  }

  // Hide empty-state when there are transactions
  emptyState.setAttribute('hidden', '');

  // Sort a copy by timestamp descending (newest first — Req 3.2)
  const sorted = transactions.slice();

if (currentSort === 'newest') {
  sorted.sort((a, b) => b.timestamp - a.timestamp);
}

if (currentSort === 'highest') {
  sorted.sort((a, b) => b.amount - a.amount);
}

if (currentSort === 'category') {
  sorted.sort((a, b) => a.category.localeCompare(b.category));
}

  sorted.forEach(function (tx, index) {
    // Pass the index in the *sorted* array; handleDelete will look up by id
    list.appendChild(createListItem(tx, index));
  });
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(value);
}

/**
 * Shows an inline validation error message for a specific field.
 * Requirements: 1.4, 1.7
 *
 * @param {string} fieldId  - One of "item-name", "amount", "category"
 * @param {string} message  - The error text to display
 */
function showFieldError(fieldId, message) {
  const errorSpan = document.getElementById(fieldId + '-error');
  if (errorSpan) {
    errorSpan.textContent = message;
  }
}

/**
 * Clears all three inline field error messages.
 * Requirements: 1.4, 1.7
 */
function clearFieldErrors() {
  ['item-name-error', 'amount-error', 'category-error'].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
}

/**
 * Shows the storage-error banner with the given message.
 * Requirements: 2.6
 *
 * @param {string} message - The error text to display in the banner
 */
function showStorageError(message) {
  const banner = document.getElementById('storage-error');
  if (banner) {
    banner.textContent = message;
    banner.removeAttribute('hidden');
  }
}

/**
 * Hides the storage-error banner.
 * Requirements: 2.6
 */
function hideStorageError() {
  const banner = document.getElementById('storage-error');
  if (banner) {
    banner.setAttribute('hidden', '');
  }
}

/**
 * Initialises or updates the Chart.js pie chart from the current transactions.
 * - Guards against Chart.js being unavailable (CDN failure).
 * - Shows/hides the canvas and empty-state message as appropriate.
 * - Creates the chart on first call; updates data on subsequent calls.
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6
 */
function renderChart() {
  // Guard: Chart.js not loaded (CDN failure)
  if (typeof Chart === 'undefined') return;

  const canvas = document.getElementById('spending-chart');
  const emptyState = document.getElementById('chart-empty-state');

  if (transactions.length === 0) {
    // Destroy existing chart instance so it doesn't linger in memory
    if (chart !== null) {
      chart.destroy();
      chart = null;
    }
    // Show empty-state, hide canvas
    emptyState.removeAttribute('hidden');
    canvas.setAttribute('hidden', '');
    return;
  }

  // There are transactions — show canvas, hide empty-state
  emptyState.setAttribute('hidden', '');
  canvas.removeAttribute('hidden');

  // Compute per-category totals
  const totals = {};
  transactions.forEach(function (tx) {
    totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
  });

  const labels = Object.keys(totals);
  const data = labels.map(function (cat) { return totals[cat]; });
  const backgroundColors = labels.map(function (cat) { return CATEGORY_COLOURS[cat]; });

  // Total for percentage calculation in the legend
  const total = data.reduce(function (s, v) { return s + v; }, 0);

  if (chart === null) {
    // First render — create a new Chart instance
    chart = new Chart(canvas, {
      type: 'pie',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: backgroundColors,
          borderWidth: 2,
          borderColor: '#ffffff',
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
    position: 'bottom',
    labels: {
      color: document.body.classList.contains('dark-mode')
    ? '#ffffff'
    : '#1a1a2e',
      generateLabels(chart) {
        const data = chart.data;
        const dataset = data.datasets[0];

        const total = dataset.data.reduce((sum, value) => {
          return sum + Number(value);
        }, 0);

        return data.labels.map((label, i) => {
          const value = Number(dataset.data[i]);
          const percentage = ((value / total) * 100).toFixed(1);

          return {
            text: `${label} — ${percentage}%`,
            fillStyle: dataset.backgroundColor[i],
            strokeStyle: dataset.backgroundColor[i],
            fontColor: document.body.classList.contains('dark-mode')
  ? '#000000'
  : '#ffffff',
            index: i,
          };
        });
      },
    },
  },
  tooltip: {
    callbacks: {
      label: function (context) {
        const value = Number(context.parsed);

        const total = context.dataset.data.reduce((sum, current) => {
          return sum + Number(current);
        }, 0);

        const percentage = ((value / total) * 100).toFixed(1);

        return context.label + ': ' + formatCurrency(value) + ' (' + percentage + '%)';
      },
    },
  },
},

    },
    });
  } else {
    // Subsequent renders — update existing chart data in place
    chart.data.labels = labels;
    chart.data.datasets[0].data = data;
    chart.data.datasets[0].backgroundColor = backgroundColors;
    chart.update();
  }
}

// =============================================================================
// Event Handlers
// =============================================================================

/**
 * Handles form submission: validates input, saves to localStorage,
 * updates state, resets the form, and re-renders all UI components.
 * Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.6
 *
 * @param {Event} e - The submit event
 */
function handleSubmit(e) {
  e.preventDefault();

  // Read raw field values
  const itemNameRaw = document.getElementById('item-name').value;
  const rawAmount   = document.getElementById('amount').value;
  const category    = document.getElementById('category').value;

  // Clear previous errors
  clearFieldErrors();
  hideStorageError();

  // Validate
  const result = validateForm(itemNameRaw, rawAmount, category);

  if (!result.valid) {
    // Show inline errors for each failing field — do NOT mutate state
    if (result.errors.itemName) showFieldError('item-name', result.errors.itemName);
    if (result.errors.amount)   showFieldError('amount',    result.errors.amount);
    if (result.errors.category) showFieldError('category',  result.errors.category);
    return;
  }

  // Build the new transaction object
  const newTx = {
    id:        crypto.randomUUID(),
    itemName:  itemNameRaw.trim(),
    amount:    parseFloat(parseFloat(rawAmount).toFixed(2)),
    category:  category,
    timestamp: Date.now(),
  };

  // Attempt to persist BEFORE mutating in-memory state (Req 2.1)
  const updated = transactions.concat([newTx]);
  try {
    saveTransactions(updated);
  } catch (err) {
    showStorageError('Your transaction could not be saved. Storage may be full or unavailable.');
    return; // Abort — do not update DOM or state
  }

  // Persist succeeded — update in-memory state
  transactions = updated;

  // Reset form fields (Req 1.6)
  document.getElementById('item-name').value = '';
  document.getElementById('amount').value    = '';
  document.getElementById('category').value  = '';

  // Re-render all UI components
  renderBalance();
  renderList();
  renderChart();
}

/**
 * Handles a delete button click for the transaction at the given sorted index.
 * Removes the transaction, persists the change, and re-renders.
 * Requirements: 2.2, 3.6
 *
 * @param {number} sortedIndex - Index in the sorted display array
 */
function handleDelete(sortedIndex) {
  // Resolve the sorted index back to the transaction's id
  const sorted = transactions.slice().sort(function (a, b) { return b.timestamp - a.timestamp; });
  const target = sorted[sortedIndex];
  if (!target) return;

  // Build updated array excluding the target transaction
  const updated = transactions.filter(function (tx) { return tx.id !== target.id; });

  // Persist BEFORE mutating in-memory state (Req 2.2)
  try {
    saveTransactions(updated);
  } catch (err) {
    showStorageError('Could not delete the transaction. Storage may be unavailable.');
    return;
  }

  // Persist succeeded — update state and re-render
  transactions = updated;
  renderBalance();
  renderList();
  renderChart();
}

// =============================================================================
// Init
// =============================================================================

/**
 * Application entry point.
 * Loads persisted data, detects Chart.js availability, attaches event
 * listeners, and performs the initial render.
 * Requirements: 2.3, 2.4, 2.5, 3.7, 4.5, 5.7, 6.4
 */

function setupThemeToggle() {
  const toggleBtn = document.getElementById('theme-toggle');

  // Load saved theme
  const savedTheme = localStorage.getItem('theme');

  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    toggleBtn.textContent = '☀️ Light Mode';
  }

  toggleBtn.addEventListener('click', function () {
    renderChart();
    document.body.classList.toggle('dark-mode');

    const isDark = document.body.classList.contains('dark-mode');

    if (isDark) {
      localStorage.setItem('theme', 'dark');
      toggleBtn.textContent = '☀️ Light Mode';
    } else {
      localStorage.setItem('theme', 'light');
      toggleBtn.textContent = '🌙 Dark Mode';
    }
  });
}

function init() {
  // Load persisted transactions (handles missing / corrupt data gracefully)
  transactions = loadTransactions();

  setupThemeToggle();
  const sortSelect = document.getElementById('sort-transactions');

if (sortSelect) {
  sortSelect.addEventListener('change', function (e) {
    currentSort = e.target.value;
    renderList();
  });
}

  // Detect Chart.js CDN failure (Req 5.7, 6.4)
  if (typeof Chart === 'undefined') {
    const fallback = document.getElementById('chart-fallback');
    const canvas   = document.getElementById('spending-chart');
    if (fallback) fallback.removeAttribute('hidden');
    if (canvas)   canvas.setAttribute('hidden', '');
  }

  // Attach form submit handler
  const form = document.getElementById('transaction-form');
  if (form) {
    form.addEventListener('submit', handleSubmit);
  }

  // Initial render of all UI components
  renderBalance();
  renderList();
  renderChart();
}

// =============================================================================
// Bootstrap
// =============================================================================

/**
 * Defer init until the DOM is fully parsed.
 * Requirements: 6.1
 */
document.addEventListener('DOMContentLoaded', init);
