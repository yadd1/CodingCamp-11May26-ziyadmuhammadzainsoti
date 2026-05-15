# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side web application that allows users to track personal expenses by adding transactions with a name, amount, and category. It displays a running total balance, a scrollable transaction list with delete capability, and a live pie chart showing spending distribution by category. The app uses only HTML, CSS, and Vanilla JavaScript with browser Local Storage for persistence — no backend or build tooling required.

## Glossary

- **App**: The Expense & Budget Visualizer web application running in the browser.
- **Transaction**: A single expense record consisting of an Item Name, Amount, and Category.
- **Item_Name**: A text label describing what was spent (e.g., "Lunch", "Bus ticket").
- **Amount**: A positive numeric value representing the cost of a transaction in the user's local currency, stored and displayed to two decimal places.
- **Category**: One of three predefined spending groups: Food, Transport, or Fun.
- **Transaction_List**: The scrollable UI component that displays all stored transactions.
- **Balance_Display**: The UI element at the top of the page showing the current total of all transaction amounts.
- **Pie_Chart**: A visual chart component (powered by Chart.js) showing the proportional spending per Category.
- **Local_Storage**: The browser's built-in Local Storage API used to persist transaction data client-side.
- **Input_Form**: The HTML form containing fields for Item_Name, Amount, and Category, plus a submit button.
- **Validator**: The client-side logic that checks Input_Form fields before a transaction is accepted.

---

## Requirements

### Requirement 1: Add a Transaction via Input Form

**User Story:** As a user, I want to fill in a form with an item name, amount, and category and submit it, so that the transaction is recorded and visible in the app.

#### Acceptance Criteria

1. THE Input_Form SHALL contain a text field for Item_Name, a numeric field for Amount, and a dropdown selector for Category with options Food, Transport, and Fun.
2. THE Input_Form SHALL contain a submit button that triggers transaction creation.
3. WHEN the submit button is activated, THE Validator SHALL verify that Item_Name is non-empty and no longer than 100 characters, Amount is a positive number greater than zero, expressed to no more than two decimal places, and no greater than 999,999,999.99, and a Category is selected.
4. IF the Validator detects that any required field is empty, Item_Name exceeds 100 characters, Amount is not a positive number, Amount has more than two decimal places, or Amount exceeds 999,999,999.99, THEN THE App SHALL display an inline error message adjacent to the invalid field identifying the specific validation failure and SHALL NOT create a transaction.
5. WHEN all fields pass validation, THE App SHALL create a new Transaction, add it to the Transaction_List, and write the updated transaction collection to Local_Storage.
6. WHEN a Transaction is successfully added, THE Input_Form SHALL reset Item_Name and Amount fields to empty and the Category dropdown to its unselected placeholder state.
7. WHEN a previously displayed inline error message's corresponding field is corrected and the form is resubmitted successfully, THE App SHALL remove that inline error message from the display.

---

### Requirement 2: Persist Transactions with Local Storage

**User Story:** As a user, I want my transactions to be saved automatically, so that my data is still available after I close or refresh the browser tab.

#### Acceptance Criteria

1. WHEN a Transaction is created, THE App SHALL write the updated transaction collection to Local_Storage before the Transaction_List is updated in the DOM.
2. WHEN a Transaction is deleted, THE App SHALL write the updated transaction collection to Local_Storage before the Transaction_List is updated in the DOM.
3. WHEN the App initialises, THE App SHALL read all previously stored transactions from Local_Storage, restore them to the Transaction_List, and recalculate the Balance_Display from the restored data.
4. IF Local_Storage contains no data on initialisation, THEN THE App SHALL display an empty Transaction_List and show 0.00 in the Balance_Display.
5. IF Local_Storage data is corrupt or cannot be parsed on initialisation, THEN THE App SHALL discard the corrupt data, display an empty Transaction_List, and show a value of zero in the Balance_Display.
6. IF a Local_Storage write operation fails due to storage being unavailable or quota being exceeded, THEN THE App SHALL display a visible error notification informing the user that the transaction could not be saved, and SHALL NOT add the transaction to the Transaction_List.

---

### Requirement 3: Display and Manage the Transaction List

**User Story:** As a user, I want to see all my transactions in a scrollable list and be able to remove any of them, so that I can review and correct my expense history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display every stored Transaction showing its Item_Name, Amount formatted to two decimal places, and Category.
2. THE Transaction_List SHALL display Transactions in reverse-chronological order, with the most recently added Transaction appearing first.
3. WHILE the number of transactions exceeds the visible area of the Transaction_List, THE App SHALL make the Transaction_List scrollable without expanding the page layout.
4. WHEN a Transaction is added or deleted, THE Transaction_List SHALL update within 100 milliseconds to reflect the current state.
5. THE Transaction_List SHALL render a delete control for each Transaction entry, and each delete control SHALL have an accessible label that includes the Item_Name of the Transaction it removes (e.g., "Delete Lunch").
6. WHEN the delete control for a Transaction is activated, THE App SHALL immediately remove that Transaction from the Transaction_List and from Local_Storage without requiring a confirmation step.
7. WHEN the App initialises with stored transactions, THE Transaction_List SHALL display all restored transactions before any user interaction.
8. WHILE no Transactions exist, THE Transaction_List SHALL display an empty-state message stating that no transactions have been recorded yet.

---

### Requirement 4: Show Total Balance

**User Story:** As a user, I want to see the total of all my expenses at the top of the page, so that I always know how much I have spent in total.

#### Acceptance Criteria

1. THE Balance_Display SHALL show the numeric sum of the Amount values of all stored Transactions, formatted to two decimal places, with no currency symbol.
2. WHEN a Transaction is added, THE Balance_Display SHALL update to reflect the new total within 100 milliseconds and without requiring a page reload.
3. WHEN a Transaction is deleted, THE Balance_Display SHALL update to reflect the new total within 100 milliseconds and without requiring a page reload.
4. WHILE no Transactions exist, THE Balance_Display SHALL show a value of 0.00.
5. WHEN the App initialises with stored transactions, THE Balance_Display SHALL show the correct sum of all restored transaction amounts before any user interaction.

---

### Requirement 5: Visualise Spending by Category with a Pie Chart

**User Story:** As a user, I want to see a pie chart of my spending broken down by category, so that I can understand where my money is going at a glance.

#### Acceptance Criteria

1. THE Pie_Chart SHALL display one segment per Category that has at least one Transaction, sized proportionally to that Category's share of the sum of all transaction amounts.
2. WHEN a Transaction is added, THE Pie_Chart SHALL update within 1 second to reflect the new category distribution.
3. WHEN a Transaction is deleted, THE Pie_Chart SHALL update within 1 second to reflect the revised category distribution.
4. WHILE no Transactions exist, THE Pie_Chart SHALL display a placeholder state with no segments, no legend entries, and a visible message indicating that no spending data is available.
5. THE Pie_Chart SHALL render each Category segment in a unique colour such that no two segments share the same colour.
6. THE Pie_Chart SHALL display a legend identifying each Category label and its percentage share of total spending rounded to one decimal place, and the legend SHALL remain visible whenever at least one Transaction exists.
7. IF the Chart.js CDN is unreachable at page load, THEN THE App SHALL display a visible fallback text message in the chart area indicating the chart cannot be loaded, and all other app features SHALL remain functional.

---

### Requirement 6: Technology and File Structure Constraints

**User Story:** As a developer, I want the app to be built with plain HTML, CSS, and Vanilla JavaScript in a defined folder structure, so that it is easy to maintain and runs without any build tooling or server.

#### Acceptance Criteria

1. THE App SHALL be implemented using only HTML, CSS, and Vanilla JavaScript with no frontend frameworks or backend server.
2. THE App SHALL load and run correctly in Chrome 124+, Firefox 125+, Edge 124+, and Safari 17+ by opening the HTML entry point directly in the browser without a server, delivering all features defined in the requirements.
3. THE App SHALL place the HTML entry point file in the project root, exactly one CSS file inside a `css/` directory, and exactly one JavaScript file inside a `js/` directory.
4. WHERE Chart.js is used for the Pie_Chart, THE App SHALL load Chart.js from a CDN reference in the HTML file; IF the CDN is unreachable, THE App SHALL display a visible text fallback message rendered inside the chart area element indicating the chart cannot be loaded.
5. THE App SHALL meet the performance targets defined in Requirement 7: initial page render within 2 seconds on a 10 Mbps connection, Transaction_List and Balance_Display updates within 100 milliseconds of a user action, and Pie_Chart updates within 1 second of a user action.

---

### Requirement 7: Performance and Visual Design

**User Story:** As a user, I want the app to load quickly and look clean and readable, so that using it feels effortless.

#### Acceptance Criteria

1. THE App SHALL render the initial page — including restored transactions, the Balance_Display, and the Pie_Chart (when the Chart.js CDN is reachable) — within 2 seconds on a connection with a minimum download speed of 10 Mbps, measured from navigation start to all visible content being painted and interactive.
2. WHEN a Transaction is added or deleted, THE App SHALL update the Transaction_List and Balance_Display within 100 milliseconds of the user action, and SHALL update the Pie_Chart within 1 second of the user action.
3. THE App SHALL apply a layout where the Balance_Display appears first in the vertical document flow, followed by the Input_Form and Transaction_List, followed by the Pie_Chart section, with each section visually separated from the others by a visible gap of at least 16px or a visible border or divider line.
4. THE App SHALL use a minimum body font size of 14px and maintain a colour contrast ratio of at least 4.5:1 for normal text and at least 3:1 for large text against their respective backgrounds, conforming to WCAG AA.
5. THE App SHALL present a layout that produces no horizontal scrollbar, no truncated or clipped content, and no overlapping elements on viewport widths from 320px to 1920px.
6. THE App SHALL ensure all interactive controls — including the Input_Form fields, submit button, and Transaction_List delete controls — are operable via keyboard navigation using Tab to focus and Enter or Space to activate.
7. THE App SHALL provide ARIA labels or accessible names for all interactive controls that do not have visible text labels, including the delete control for each Transaction entry.
8. IF the Chart.js CDN is unreachable, THE App SHALL display a visible fallback text message in the chart area, and all non-chart features (Input_Form, Transaction_List, Balance_Display) SHALL remain fully functional.
