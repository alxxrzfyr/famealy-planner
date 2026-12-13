# faMealy Planner

Plan breakfast, lunch, and dinner with one daily budget. Save your foods,
compare meal costs, and see how many meals you can make.

## Start the app

Open [index.html](index.html) in a browser. The app includes its fonts, icons,
and math library. You can use it offline without a build step.

For local development, start an HTTP server in the project folder.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

If you use Node.js, you can also run `npx serve .`.

Open [the local app](http://127.0.0.1:8000) for the Python server. For
`serve`, use the address in the terminal. Use the same browser and address
each time to access your saved menu.

## Plan your first meal

1. Select **Add main dish** under **Breakfast**.
2. Enter a name and a price in pesos. Select **Free** if the price is zero.
3. Add a photo if you want one. Use a JPG, PNG, or WebP file up to 12 MB.
4. Select **Add to menu**.
5. Add a side dish and a drink to complete the meal.
6. Repeat these steps for lunch and dinner.

Select a food on a card to change your choice. Open **My menu** to edit or
delete a saved food. Each meal has its own menu.

### Set the budget

Select **Edit split**. Enter a daily limit of up to ₱5,000.
Use the default split, select **Split evenly**, or enter each amount.
The three amounts must add up to the daily limit. Select **Save budget**.

The initial daily limit is ₱500.

| Meal      | Share | Amount |
| --------- | ----: | -----: |
| Breakfast |   30% |   ₱150 |
| Lunch     |   40% |   ₱200 |
| Dinner    |   30% |   ₱150 |

Clear the daily limit and save to remove the spending limit.

### Change the plan

| Control         | Result                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------- |
| **Shuffle**     | Changes one meal within its share of the budget.                                                |
| **Shuffle day** | Changes complete meals and can move money between them. The total stays within the daily limit. |
| **Previous**    | Restores the previous selection after a shuffle.                                                |

### Change the display

Use the theme button in the header to switch between light and dark mode.
In dark mode, move **Brightness** to adjust the text, colors, and photos.
This control only changes the app.

## Check the calculations

Open **Computations** and select a meal. The panel shows the steps for each
calculation. It counts the foods in that menu, regardless of the budget.

For example, a menu has two main dishes, two side dishes, and two drinks.
Select three foods to compare the results.

| Calculation    | Rule                                                 | Example   | Result |
| -------------- | ---------------------------------------------------- | --------- | -----: |
| Possible meals | Choose one food from each category.                  | 2 × 2 × 2 |      8 |
| Permutations   | Choose three different foods. Order matters.         | 6 × 5 × 4 |    120 |
| Combinations   | Choose three different foods. Count each group once. | 120 ÷ 3!  |     20 |

For a menu with `n` foods and a selection of `r` foods, the app uses these
formulas.

```text
P(n, r) = n! / (n - r)!
C(n, r) = P(n, r) / r!
```

The app uses `BigInt` for exact counts and KaTeX to display the equations.

## Saved data

The app uses the browser's `localStorage`. A new menu is empty.
Reloading the page selects the first food in each category and clears the
shuffle history. It keeps the saved foods and settings.

| Storage key                | Data                                                |
| -------------------------- | --------------------------------------------------- |
| `mealcombo.foods.v2`       | Menus, food names, prices in centavos, and photos   |
| `mealcombo.dailyBudget.v1` | Daily limit in pesos or an empty value for no limit |
| `mealcombo.split.v1`       | Three weights for the budget split                  |
| `mealcombo.theme.v1`       | Light or dark mode                                  |
| `mealcombo.brightness.v1`  | Dark mode brightness from 0 to 100                  |

If the browser blocks storage or runs out of space, food changes can fail.
Allow site storage or use a smaller photo. Clearing site data removes the
saved menu.

## Project files

| File                               | Purpose                                                     |
| ---------------------------------- | ----------------------------------------------------------- |
| [index.html](index.html)           | Page structure, accessible labels, and dialogs              |
| [style.css](style.css)             | Layout, forms, responsive rules, and motion                 |
| [scrapbook.css](scrapbook.css)     | Paper texture, recipe cards, typography, and theme colors   |
| [app.js](app.js)                   | Menu data, photos, theme settings, and daily shuffle        |
| [computations.js](computations.js) | Meal counts, permutations, combinations, and equations      |
| [board.js](board.js)               | Meal cards, budget split, and single-meal shuffle           |
| [assets/](assets/)                 | Local fonts, paper texture, logo, Phosphor icons, and KaTeX |

### Maintain the app

- Keep the deferred scripts in the order shown in [index.html](index.html).
  The board uses the icon helper, the menu state, and the math functions.
- Keep the three arrays for each meal in this order — main dishes, side
  dishes, drinks. Store food prices as whole centavos. One peso is 100 centavos.
- Keep the old menu reader when you change the data format. It loads
  `mealcombo.foods.v1` into lunch if the browser has no version 2 menu.
- Keep the license files with the local assets. The project includes
  [Phosphor icons](assets/phosphor/LICENSE) and [Caveat](assets/caveat-LICENSE.txt).
- Keep design studies in `/prototypes/`. Git ignores this folder.
  The app runs without it.

### Test a change

Run the syntax checks from the project folder.

```sh
node --check assets/phosphor/icons.js
node --check app.js
node --check computations.js
node --check board.js
```

Use a separate browser profile for test data.

1. Check the empty board. Add a paid food, a free food, and a photo.
2. Edit a food, delete another food, and reload the page. Check the menu.
3. Try the default, even, and custom budget splits. Check an invalid total.
4. Shuffle one meal and the full day. Select **Previous** after each shuffle.
5. Check the three results in the example above.
6. Test both themes on a phone, a tablet, and a desktop. Check the brightness slider.
7. Use the keyboard to open and close each dialog. Check focus and reduced motion.
8. Block browser storage and check that the app reports a failed save.
