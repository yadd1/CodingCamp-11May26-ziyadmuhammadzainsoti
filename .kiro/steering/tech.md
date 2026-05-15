# Tech Stack

## Core Technologies
- **HTML5** — single entry point file in the project root
- **CSS3** — one file in `css/`
- **Vanilla JavaScript (ES6+)** — one file in `js/`
- **Chart.js** — loaded via CDN for the pie chart; no npm, no bundler

## Constraints
- No frontend frameworks (no React, Vue, Angular, etc.)
- No backend or server — app runs by opening the HTML file directly in a browser
- No build tooling (no Webpack, Vite, Babel, etc.)
- No external CSS libraries

## Browser Support
Chrome 124+, Firefox 125+, Edge 124+, Safari 17+

## Persistence
Browser `localStorage` API only. No cookies, no IndexedDB, no remote storage.

## CDN Dependency
Chart.js is loaded from CDN. If unreachable, the chart area must show a fallback message.

## Common Commands
No build step required.

| Task | Command |
|------|---------|
| Run the app | Open `index.html` directly in a browser |
| Run tests | *(no test runner configured — manual browser testing)* |

## Performance Targets
- Initial page load (including restored data + chart): ≤ 2 seconds on 10 Mbps
- UI updates after add/delete: ≤ 100 ms
- Pie chart update after add/delete: ≤ 1 second
