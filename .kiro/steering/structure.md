# Project Structure

```
project-root/
├── index.html          # Single HTML entry point — opened directly in browser
├── css/
│   └── styles.css      # All styles — exactly one CSS file
├── js/
│   └── app.js          # All JavaScript logic — exactly one JS file
└── .kiro/
    ├── specs/
    │   └── expense-budget-visualizer/
    │       ├── requirements.md
    │       └── .config.kiro
    └── steering/
        ├── product.md
        ├── tech.md
        └── structure.md
```

## Rules
- Exactly **one** CSS file inside `css/` — do not split styles across multiple files
- Exactly **one** JS file inside `js/` — do not split logic across modules
- Chart.js is loaded via a `<script>` CDN tag in `index.html` — not bundled locally
- No subdirectories beyond `css/` and `js/` in the app source

## Page Layout Order (top to bottom)
1. Balance Display
2. Input Form
3. Transaction List
4. Pie Chart

## Key JS Responsibilities (all in `app.js`)
- Form validation (item name ≤ 100 chars, amount > 0 and ≤ 999,999,999.99, category selected)
- CRUD operations on the transaction array
- localStorage read/write (with corrupt-data fallback)
- DOM updates for balance, transaction list, and chart
- Chart.js pie chart initialisation and updates

## Accessibility & Visual Standards
- Minimum body font size: 14px
- Colour contrast: ≥ 4.5:1 for normal text, ≥ 3:1 for large text (WCAG AA)
- Responsive from 320px to 1920px viewport width — no horizontal scrollbar
