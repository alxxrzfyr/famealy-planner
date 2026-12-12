# FaMEALy Planner

FaMEALy Planner is a responsive meal-planning and combinatorics application for
breakfast, lunch, and dinner. It lets a user build a personal food menu, choose
one main dish, side dish, and drink for each meal time, split a daily peso
budget, shuffle selections, and inspect the counting formulas behind the
available choices.

The application has no build step and no runtime package dependencies. It runs
as static HTML, CSS, and JavaScript in a modern browser.

## Features

- Separate food menus for breakfast, lunch, and dinner
- Custom main dishes, sides, and drinks
- Optional food photos and estimated peso prices
- Free (₱0.00) food entries
- Daily budget with default or custom meal allocations
- Whole-day and one-meal budget-aware shuffling
- Previous-selection history
- Fundamental Counting Principle
- Exact permutation and combination calculations using `BigInt`
- KaTeX-rendered equations
- Light and dark themes
- Responsive layouts for phones, tablets, and desktop screens
- Browser storage with graceful handling when storage is unavailable

## Run Locally

Because the project is static, it can be opened directly through `index.html`.
For consistent browser behavior and the least trouble with local storage,
ES modules, or future asset paths, serve the directory with a local HTTP server.

### Python

```sh
python -m http.server 8000
```

Open <http://localhost:8000>.

### Node.js

If a static server tool is already installed:

```sh
npx serve .
```

Open the local address printed in the terminal.

No dependency installation is required for the application itself.

## Project Structure

```text
index.html          Semantic page markup and native dialog elements
style.css           Design system, themes, layouts, and responsive rules
app.js              Shared state, menu storage, food editor, and theme logic
board.js            Meal-board rendering, budgets, allocation, and shuffling
computations.js     Counting, permutation, combination, and KaTeX rendering
assets/             Local fonts, logo assets, and the KaTeX distribution
README.md           Project documentation
.gitignore          Local OS and editor exclusions
```

The scripts are intentionally classic scripts loaded with `defer`. Their load
order is significant:

1. `app.js` creates shared state and helper functions.
2. `computations.js` renders the combinatorics panel.
3. `board.js` renders the interactive meal board and uses the shared state.

## How It Works

### Menus and selections

Each meal time stores exactly three arrays:

```text
[main dishes, side dishes, drinks]
```

A food entry contains a display name, optional image data, and a price stored in
centavo units (`₱1.00 = 100`). Food entries and the selected meal state are kept
in browser storage. New browser sessions start with empty menus unless a menu
has already been saved.

### Budgeting

The default daily split is 30% breakfast, 40% lunch, and 30% dinner. The budget
dialog can replace that split with fixed peso allocations or an even split.
Allocated amounts are validated in centavo units and must equal the daily limit.

The shuffle controls support both of these modes:

- **Shuffle one meal:** stays within that meal's allocated share.
- **Shuffle day:** can change multiple meals while keeping the daily total within the configured limit.

When no daily limit is set, shuffling no longer imposes a peso cap.

### Combinatorics

For `m` main dishes, `s` side dishes, and `d` drinks, the Fundamental Counting
Principle gives:

```text
N = m × s × d
```

For a full menu containing `n = m + s + d` foods, picking `r` foods gives:

```text
P(n, r) = n! / (n - r)!           permutations
C(n, r) = n! / (r! (n - r)!)      combinations
```

Permutations treat `AB` and `BA` as different arrangements. Combinations count
that pair once. Calculations use `BigInt` so intermediate factorial values remain
exact rather than being affected by floating-point rounding.

## Browser Storage

The application uses `localStorage` with the following key groups:

| Key                        | Purpose                                  |
| -------------------------- | ---------------------------------------- |
| `mealcombo.foods.v2`       | Saved breakfast, lunch, and dinner menus |
| `mealcombo.dailyBudget.v1` | Saved daily peso limit                   |
| `mealcombo.split.v1`       | Saved meal allocation weights            |
| `mealcombo.theme.v1`       | Saved light or dark theme choice         |

The app also recognizes the earlier `mealcombo.foods.v1` menu shape and migrates
that data into the lunch menu when no version 2 data exists.

Storage access is guarded with `try/catch` blocks. If browser storage is blocked,
available menu operations continue for the current session where possible.

## Browser and Accessibility Notes

The interface targets current versions of Chrome, Edge, Firefox, and Safari.
Native `<dialog>` elements, radio controls, visible focus states, live status
regions, and labeled form controls provide the main interaction and
accessibility structure.

CSS features such as `light-dark()`, `color-mix()`, `:has()`, container-relative
units, details content transitions, and view transitions are used when supported.
A reduced-motion media query and JavaScript fallbacks preserve usability in
browsers or environments where animations are disabled.

## Maintenance Guide

- Update category labels in the `labels` array in `app.js`.
- Update meal names and radio values in the `periods` and `periodNames` structures
  in `app.js`.
- Keep storage data in peso cents rather than floating-point pesos.
- Preserve the three-array menu shape when changing menu serialization.
- Keep the app.js, computations.js, and board.js defer-script order in
  `index.html` unless the load architecture is redesigned.
- Keep markup and JavaScript identifiers aligned when changing dialog or button
  element IDs.
- Test both the empty state and populated state after menu or budget changes.

## Verification Checklist

Before submission or deployment, verify the following:

1. JavaScript syntax:

   ```sh
   node --check app.js
   node --check board.js
   node --check computations.js
   ```

2. Open the app through an HTTP server.
3. Add, edit, and delete foods in all three categories.
4. Mark a food as free and verify that the price becomes ₱0.00.
5. Set a daily budget and try default, even, and custom splits.
6. Shuffle one meal and the full day.
7. Verify the permutation, combination, and possible-meal counts.
8. Test both themes and system-theme changes.
9. Test narrow phone, tablet, and desktop widths for overflow.
10. Test with browser storage and local image uploads disabled or restricted.
