# FaMEALy Planner

A browser-based meal planner for breakfast, lunch, and dinner. Each meal is
built from a main dish, a side, and a drink. The planner keeps a personal menu,
splits a daily budget across the three meals, and shows the counting,
permutation, and combination computations behind the current selection.

Everything runs in the browser. Menus, prices, budget settings, and the chosen
theme are saved in `localStorage`; no account or server is required.

## Features

- Separate menus for breakfast, lunch, and dinner
- Custom food entries with an optional picture and price
- Daily budget with fixed or custom meal shares
- Budget-aware shuffling for one meal or the whole day
- Fundamental Counting Principle, permutation, and combination panels
- KaTeX-rendered equations
- Light and dark themes with a reduced-motion fallback
- Responsive layout from phone to desktop

## Running the project

Open `index.html` directly in a modern browser. The site has no build step and
no package dependencies.

To serve it locally instead:

```sh
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Project structure

```text
index.html          page markup and dialogs
style.css           layout, themes, and responsive rules
app.js              menu state, food library, prices, and theme
board.js            meal board, budget split, and shuffle logic
computations.js     combinatorics and KaTeX rendering
assets/             fonts, logo, and KaTeX distribution
```

## The mathematics

For a menu with `m` mains, `s` sides, and `d` drinks, the Fundamental Counting
Principle gives the number of possible meals:

```text
N = m × s × d
```

Selecting `r` foods from the full menu of `n = m + s + d` foods gives:

```text
P(n, r) = n! / (n - r)!        permutations (order matters)
C(n, r) = n! / (r! (n - r)!)   combinations (order does not matter)
```

Both counts are computed with `BigInt`, so the factorials stay exact even when
the menu grows. Nothing is placed back after it is picked.

## Browser support

The app targets current versions of Chrome, Edge, Firefox, and Safari. It uses
`<dialog>`, `color-mix()`, `light-dark()`, and view transitions where available,
with graceful fallbacks for older engines.
