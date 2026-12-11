"use strict";
const byId = (id) => document.getElementById(id);
const labels = ["Main dish", "Side dish", "Drink"];
const periods = ["breakfast", "lunch", "dinner"];
const periodNames = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
};
const key = "mealcombo.foods.v2";
const budgetKey = "mealcombo.dailyBudget.v1";
function loadMenus() {
  const empty = () => [[], [], []];
  const result = Object.fromEntries(periods.map((period) => [period, empty()]));
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    if (stored) {
      for (const period of periods) {
        if (
          Array.isArray(stored[period]) &&
          stored[period].length === 3 &&
          stored[period].every(Array.isArray)
        ) {
          result[period] = stored[period];
        }
      }
    } else {
      const legacy = JSON.parse(localStorage.getItem("mealcombo.foods.v1"));
      if (
        Array.isArray(legacy) &&
        legacy.length === 3 &&
        legacy.every(Array.isArray)
      )
        result.lunch = legacy;
    }
  } catch {}
  return result;
}
let menus = loadMenus();
let period = "breakfast";
const selection = Object.fromEntries(periods.map((name) => [name, [0, 0, 0]]));
const history = [];
let dailyBudget = "";
try {
  dailyBudget = localStorage.getItem(budgetKey) || "";
} catch {}
let selected = selection[period];
let manualPickCount = false;
const money = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});
const priceText = (cents) =>
  Number.isInteger(cents) ? money.format(cents / 100) : "Price needed";
const itemPriceText = (cents) => (cents === 0 ? "Free" : priceText(cents));
const menu = () => menus[period];
const isPeriodComplete = (name) => menus[name].every((row) => row.length > 0);
const activePeriods = () => periods.filter(isPeriodComplete);
function periodCost(name, pick = selection[name]) {
  if (!isPeriodComplete(name)) return null;
  const prices = menus[name].map((row, i) => row[pick[i]]?.cents);
  return prices.every(Number.isInteger)
    ? prices.reduce((a, b) => a + b, 0)
    : null;
}
function dailyCost() {
  const active = activePeriods();
  if (!active.length) return null;
  const costs = active.map((name) => periodCost(name));
  return costs.every(Number.isInteger)
    ? costs.reduce((a, b) => a + b, 0)
    : null;
}
function snapshotSelection() {
  return Object.fromEntries(
    periods.map((name) => [name, [...selection[name]]]),
  );
}
function restoreSelection(snap) {
  for (const name of periods) selection[name].splice(0, 3, ...snap[name]);
}
function formatPeriodList(list) {
  const names = list.map((name) => periodNames[name]);
  if (names.length <= 1) return names[0] || "";
  return names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
}
function readCents(field) {
  return field.value !== "" && field.validity.valid
    ? Math.round(Number(field.value) * 100)
    : null;
}
byId("budget").value = dailyBudget;
document.querySelectorAll("[name=period]").forEach((control) => {
  control.onchange = () => {
    period = control.value;
    selected = selection[period];
    byId("budget-error").textContent = "";
    manualPickCount = false;
    draw();
  };
});
function drawShelf(rows) {
  const total = rows.reduce((sum, row) => sum + row.length, 0);
  byId("shelf").hidden = total === 0;
  byId("shelf-total").textContent = total + (total === 1 ? " food" : " foods");
  const filter = byId("shelf-category").value;
  const list = byId("shelf-list");
  list.replaceChildren();
  rows.forEach((row, category) => {
    if (filter !== "all" && Number(filter) !== category) return;
    row.forEach((item, index) => {
      const pick = document.createElement("button");
      const active = selected[category] === index;
      pick.type = "button";
      pick.dataset.food = category + "-" + index;
      pick.setAttribute("aria-pressed", String(active));
      pick.setAttribute(
        "aria-label",
        "Use " + item.name + " as " + labels[category].toLowerCase(),
      );
      const preview = document.createElement("span");
      preview.className = "shelf-thumb";
      preview.setAttribute("aria-hidden", "true");
      if (item.photo) {
        const image = new Image();
        image.alt = "";
        image.src = item.photo;
        preview.append(image);
      } else {
        preview.textContent = Array.from(item.name)[0].toUpperCase();
      }
      const caption = document.createElement("span");
      caption.textContent = item.name;
      const label = document.createElement("small");
      label.textContent = itemPriceText(item.cents) + " · " + labels[category];
      caption.append(label);
      const action = document.createElement("span");
      action.className = "pick-status";
      action.textContent = active ? "In meal" : "Use";
      pick.append(preview, caption, action);
      pick.onclick = () => {
        selected[category] = index;
        history.length = 0;
        draw();
        list
          .querySelector('[data-food="' + category + "-" + index + '"]')
          .focus({ preventScroll: true });
        byId("notice").textContent = item.name + " selected.";
      };
      const rowElement = document.createElement("div");
      rowElement.className = "shelf-row";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "edit-price";
      edit.textContent = Number.isInteger(item.cents) ? "Edit" : "Set price";
      edit.setAttribute("aria-label", "Edit " + item.name);
      edit.onclick = () => openFood(category, index);
      rowElement.append(pick, edit);
      list.append(rowElement);
    });
  });
  if (!list.childElementCount)
    list.textContent = "No foods in this category yet.";
}
byId("shelf-category").onchange = () => drawShelf(menu());
function draw() {
  const rows = menu();
  byId("suggestion").replaceChildren();
  rows.forEach((row, i) => {
    const item = row[selected[i]];
    const tile = document.createElement("div");
    tile.className = "food";
    const art = document.createElement("div");
    art.className = "art";
    if (!item) {
      tile.classList.add("empty");
      art.textContent = "—";
      art.setAttribute("aria-hidden", "true");
    } else if (item.photo) {
      const image = new Image();
      image.alt = "";
      image.src = item.photo;
      art.append(image);
    } else {
      art.classList.add("food-initial");
      art.textContent = item.name
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => Array.from(word)[0])
        .join("")
        .toUpperCase();
      art.setAttribute("aria-hidden", "true");
    }
    const name = document.createElement("b"),
      category = document.createElement("small");
    name.textContent = item ? item.name : labels[i];
    if (item) {
      name.title = item.name;
      const price = document.createElement("span");
      price.className = item.cents === 0 ? "food-price is-free" : "food-price";
      price.textContent = itemPriceText(item.cents);
      category.textContent = labels[i];
      tile.append(art, name, price, category);
    } else {
      category.textContent = "Awaiting food";
      tile.append(art, name, category);
    }
    byId("suggestion").append(tile);
    byId("count" + i).textContent = row.length + " on menu";
  });
  drawShelf(rows);
  updateSuggestionStatus();
  if (!manualPickCount)
    byId("take").value = Math.min(
      3,
      rows.reduce((sum, row) => sum + row.length, 0),
    );
  compute();
}
function showSteps(id, steps) {
  const list = byId(id);
  list.replaceChildren();
  for (const [title, example, explanation] of steps) {
    const card = document.createElement("li");
    for (const [tag, text] of [
      ["h4", title],
      ["strong", example],
      ["p", explanation],
    ]) {
      const element = document.createElement(tag);
      element.textContent = text;
      card.append(element);
    }
    list.append(card);
  }
}
function compute() {
  const rows = menu();
  const [mains, sides, drinks] = rows.map((row) => row.length);
  const n = mains + sides + drinks;
  const pairs = BigInt(mains) * BigInt(sides);
  const meals = pairs * BigInt(drinks);
  byId("hero-total").textContent = meals;
  byId("counts").textContent =
    mains +
    " mains + " +
    sides +
    " sides + " +
    drinks +
    " drinks = " +
    n +
    " menu items";
  showSteps("fcp-steps", [
    ["Count the main dishes", mains + " choices", "Pick any one main dish."],
    [
      "Multiply by the side dishes",
      mains + " × " + sides + " = " + pairs,
      "Each main can go with every side.",
    ],
    [
      "Multiply by the drinks",
      pairs + " × " + drinks + " = " + meals,
      "Each main and side pair can go with each drink.",
    ],
  ]);
  const field = byId("take"),
    r = Number(field.value);
  field.max = n;
  const valid = field.checkValidity() && Number.isInteger(r);
  field.setAttribute("aria-invalid", String(!valid));
  byId("math-error").textContent = valid
    ? ""
    : "Enter a whole number from 0 to " + n + ".";
  if (!valid) {
    showSteps("perm-steps", []);
    showSteps("comb-steps", []);
    return;
  }
  let orders = 1n,
    repeats = 1n;
  for (let i = 0; i < r; i++) {
    orders *= BigInt(n - i);
    repeats *= BigInt(i + 1);
  }
  function factors(start, length) {
    if (!length) return "1";
    if (length > 6)
      return start + " × " + (start - 1) + " × … × " + (start - length + 1);
    return Array.from({ length }, (_, i) => start - i).join(" × ");
  }
  showSteps("perm-steps", [
    [
      "Set the number of positions",
      r + " of " + n + " items",
      r
        ? "Choose different foods for " +
          r +
          " serving " +
          (r === 1 ? "position." : "positions.")
        : "Leave every food off the tray.",
    ],
    [
      "Count the choices per position",
      factors(n, r),
      r > 1
        ? "Use each food once. Each new position has one fewer choice."
        : r
          ? "Any one menu item can fill the position."
          : "There is exactly one empty serving order.",
    ],
    [
      "Multiply the choices",
      "P(" + n + ", " + r + ") = " + orders,
      r > 1
        ? "Switching two foods creates a different serving order."
        : "This is the number of possible serving orders.",
    ],
  ]);
  showSteps("comb-steps", [
    [
      "Use the permutation count",
      orders.toString(),
      "Use the ordered count from the permutation above.",
    ],
    [
      "Count the orders per selection",
      r + "! = " + repeats,
      r > 1
        ? "The same " +
          r +
          " foods appear in " +
          repeats +
          " different orders. They all form one group."
        : "Each group appears once in the ordered count.",
    ],
    [
      "Divide by the orders per selection",
      orders + " ÷ " + repeats + " = " + orders / repeats,
      "That gives " +
        orders / repeats +
        " distinct " +
        (orders === repeats ? "group" : "groups") +
        " of " +
        r +
        " foods.",
    ],
  ]);
}
document.querySelector(".jump").onclick = () => {
  byId("computation").open = true;
};
byId("take").oninput = () => {
  manualPickCount = true;
  compute();
};
const budgetModal = byId("budget-modal");
function showBudgetPopup(message) {
  byId("budget-modal-message").textContent = message;
  byId("suggest-help").textContent = "Insufficient budget.";
  byId("notice").textContent = "Insufficient budget. " + message;
  budgetModal.showModal();
  byId("budget-ok").focus();
}
byId("budget-close").onclick = () => budgetModal.close();
byId("budget-ok").onclick = () => budgetModal.close();
function updateSuggestionStatus() {
  const active = activePeriods();
  const complete = isPeriodComplete(period);
  const currentTotal = periodCost(period);
  const dayTotal = dailyCost();
  const budget = readCents(byId("budget"));
  const over = budget !== null && dayTotal !== null && dayTotal > budget;
  byId("previous").disabled = history.length === 0;
  byId("swap").disabled = !complete;
  const priceLine = byId("meal-price");
  priceLine.classList.toggle("over", over);
  if (!active.length) {
    priceLine.textContent = "";
  } else if (dayTotal === null) {
    priceLine.textContent = "Add prices to estimate the daily total.";
  } else if (active.length === 1 && complete) {
    priceLine.textContent =
      "Estimated total " +
      priceText(currentTotal) +
      (over ? " · Over daily budget" : "");
  } else if (complete && currentTotal !== null) {
    priceLine.textContent =
      periodNames[period] +
      " " +
      priceText(currentTotal) +
      " · Daily total " +
      priceText(dayTotal) +
      (over ? " · Over daily budget" : "");
  } else {
    priceLine.textContent =
      "Daily total " +
      priceText(dayTotal) +
      (over ? " · Over daily budget" : "");
  }
  byId("suggest-help").textContent = complete
    ? ""
    : "Add a main, a side and a drink to complete your first meal.";
}
byId("budget").oninput = (event) => {
  dailyBudget = event.target.value;
  try {
    localStorage.setItem(budgetKey, dailyBudget);
  } catch {}
  byId("budget-error").textContent = "";
  updateSuggestionStatus();
};
byId("previous").onclick = () => {
  if (!history.length) return;
  restoreSelection(history.pop());
  draw();
};
function shuffle(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function pickRandomPeriodCombo(rows, cap, avoid) {
  const [mains, sides, drinks] = rows.map(shuffle);
  const minSide =
    cap === null
      ? 0
      : sides.reduce((min, item) => Math.min(min, item.cents), Infinity);
  const minDrink =
    cap === null
      ? 0
      : drinks.reduce((min, item) => Math.min(min, item.cents), Infinity);
  const different = [];
  let same = null;
  const limit = 64;
  outer: for (const main of mains) {
    if (cap !== null && main.cents + minSide + minDrink > cap) continue;
    for (const side of sides) {
      if (cap !== null && main.cents + side.cents + minDrink > cap) continue;
      for (const drink of drinks) {
        const cost = cap === null ? 0 : main.cents + side.cents + drink.cents;
        if (cap !== null && cost > cap) continue;
        const combo = [main.index, side.index, drink.index];
        const entry = { combo, cost };
        if (avoid && combo.every((idx, cat) => idx === avoid[cat])) {
          same = entry;
        } else {
          different.push(entry);
          if (different.length >= limit) break outer;
        }
      }
    }
  }
  if (different.length)
    return different[Math.floor(Math.random() * different.length)];
  return same;
}
byId("swap").onclick = () => {
  const field = byId("budget");
  if (!field.validity.valid) {
    byId("budget-error").textContent =
      "Enter a valid budget with up to two decimal places.";
    field.focus();
    return;
  }
  const budget = readCents(field);
  const active = activePeriods();
  if (!active.length) return;
  const sameAsCurrent = (candidate) =>
    active.every((p) =>
      candidate[p].every((idx, cat) => idx === selection[p][cat]),
    );
  const currentPeriodChanged = (candidate) =>
    candidate[period].some((idx, cat) => idx !== selection[period][cat]);
  if (budget === null) {
    const candidate = {};
    for (const p of active) {
      const rows = menus[p].map((row) =>
        row.map((item, index) => ({ index, cents: item.cents })),
      );
      const picked = pickRandomPeriodCombo(rows, null, selection[p]);
      if (!picked) return;
      candidate[p] = picked.combo;
    }
    if (sameAsCurrent(candidate)) {
      byId("suggest-help").textContent =
        "This is the only combination that fits your choices.";
      return;
    }
    history.push(snapshotSelection());
    for (const p of active) selection[p].splice(0, 3, ...candidate[p]);
    draw();
    return;
  }
  const priced = {};
  const minCost = {};
  for (const p of active) {
    const rows = menus[p].map((row) =>
      row
        .map((item, index) => ({ index, cents: item.cents }))
        .filter((item) => Number.isInteger(item.cents)),
    );
    if (rows.some((row) => row.length === 0)) {
      showBudgetPopup(
        "Some foods in " +
          formatPeriodList(active) +
          " don't have prices yet. Add prices to all categories to swap within your daily budget.",
      );
      return;
    }
    priced[p] = rows;
    minCost[p] = rows.reduce(
      (sum, row) =>
        sum + row.reduce((min, item) => Math.min(min, item.cents), Infinity),
      0,
    );
  }
  const minDayCost = active.reduce((sum, p) => sum + minCost[p], 0);
  if (minDayCost > budget) {
    showBudgetPopup(
      "Your daily budget of " +
        priceText(budget) +
        " is too low. The cheapest combination for " +
        formatPeriodList(active) +
        " costs " +
        priceText(minDayCost) +
        ".",
    );
    return;
  }
  let best = null;
  let fallback = null;
  for (let attempt = 0; attempt < 12; attempt++) {
    const order = shuffle(active);
    const suffixMin = new Array(order.length).fill(0);
    for (let i = order.length - 2; i >= 0; i--)
      suffixMin[i] = suffixMin[i + 1] + minCost[order[i + 1]];
    let remaining = budget;
    const candidate = {};
    let ok = true;
    for (let i = 0; i < order.length; i++) {
      const p = order[i];
      const cap = remaining - suffixMin[i];
      const picked = pickRandomPeriodCombo(priced[p], cap, selection[p]);
      if (!picked) {
        ok = false;
        break;
      }
      candidate[p] = picked.combo;
      remaining -= picked.cost;
    }
    if (!ok) continue;
    fallback = candidate;
    if (!sameAsCurrent(candidate)) {
      best = candidate;
      if (currentPeriodChanged(candidate)) break;
    }
  }
  const chosen = best || fallback;
  if (!chosen || sameAsCurrent(chosen)) {
    byId("suggest-help").textContent =
      "This is the only daily combination that fits your budget.";
    return;
  }
  history.push(snapshotSelection());
  for (const p of active) selection[p].splice(0, 3, ...chosen[p]);
  draw();
  byId("notice").textContent = "Swapped daily meal combination within budget.";
};
const modal = byId("food-modal"),
  form = byId("insert");
let categoryIndex = 0,
  editingIndex = null,
  photo = "",
  revision = 0;
function openFood(category, index = null) {
  categoryIndex = category;
  editingIndex = index;
  const item = menu()[category][index];
  form.reset();
  photo = item?.photo || "";
  revision++;
  const preview = byId("preview");
  preview.hidden = !photo;
  if (photo) preview.src = photo;
  const isFree = item?.cents === 0;
  byId("food-name").value = item?.name || "";
  byId("food-free").checked = isFree;
  byId("food-price").disabled = isFree;
  byId("food-price").value = isFree
    ? "0"
    : Number.isInteger(item?.cents)
      ? item.cents / 100
      : "";
  byId("error").textContent = "";
  form.querySelector(".submit").disabled = false;
  form.querySelector(".submit").textContent = item
    ? "Save changes"
    : "Add to menu";
  byId("modal-title").textContent =
    (item ? "Edit " : "Add a ") + labels[category].toLowerCase();
  modal.showModal();
  byId(item && !isFree ? "food-price" : "food-name").focus();
}
byId("food-free").onchange = (event) => {
  const priceField = byId("food-price");
  if (event.target.checked) {
    priceField.value = "0";
    priceField.disabled = true;
  } else {
    priceField.disabled = false;
    if (priceField.value === "0") priceField.value = "";
    priceField.focus();
  }
};
labels.forEach((label, i) => {
  const button = document.createElement("button");
  button.className = "slot";
  button.setAttribute("aria-label", "Add " + label.toLowerCase());
  button.innerHTML =
    '<span class="plus" aria-hidden="true">+</span><strong>' +
    label +
    '</strong><small id="count' +
    i +
    '"></small>';
  button.onclick = () => openFood(i);
  byId("categories").append(button);
});
byId("cancel").onclick = () => modal.close();
modal.onclose = () => {
  revision++;
};
byId("picture").onchange = async (event) => {
  const version = ++revision,
    file = event.target.files[0];
  const save = form.querySelector(".submit");
  photo = "";
  byId("error").textContent = "";
  byId("preview").hidden = true;
  save.disabled = false;
  if (!file) return;
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 12 * 1024 * 1024
  ) {
    byId("error").textContent =
      "Choose a JPG, PNG or WebP picture under 12 MB.";
    event.target.value = "";
    return;
  }
  const url = URL.createObjectURL(file);
  save.disabled = true;
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (version !== revision) return;
    const scale = Math.min(1, 640 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fbf5e7";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    photo = canvas.toDataURL("image/jpeg", 0.8);
    byId("preview").src = photo;
    byId("preview").hidden = false;
  } catch {
    if (version === revision)
      byId("error").textContent =
        "This picture could not be opened. Try another image.";
  } finally {
    URL.revokeObjectURL(url);
    if (version === revision) save.disabled = false;
  }
};
form.onsubmit = (event) => {
  event.preventDefault();
  if (form.querySelector(".submit").disabled) return;
  const name = byId("food-name").value.trim();
  if (
    !name ||
    menu()[categoryIndex].some(
      (item, index) =>
        index !== editingIndex &&
        item.name.toLowerCase() === name.toLowerCase(),
    )
  ) {
    byId("error").textContent = name
      ? "This name is already in the category."
      : "Enter a food name.";
    byId("food-name").focus();
    return;
  }
  const cents = byId("food-free").checked ? 0 : readCents(byId("food-price"));
  if (cents === null) {
    byId("food-price").reportValidity();
    return;
  }
  const next = menu().map((row) => row.slice());
  const index = editingIndex ?? next[categoryIndex].length;
  next[categoryIndex][index] = { name, photo, cents };
  const updated = { ...menus, [period]: next };
  try {
    localStorage.setItem(key, JSON.stringify(updated));
  } catch {
    byId("error").textContent =
      "Browser storage is full or unavailable. Enable local storage or try a smaller picture.";
    return;
  }
  menus = updated;
  if (editingIndex === null) {
    selected[categoryIndex] = index;
    history.length = 0;
  }
  modal.close();
  draw();
  byId("notice").textContent =
    editingIndex !== null
      ? name + " updated."
      : name + " added to the menu and shown in the suggestion.";
};
draw();
byId("computation").ontoggle = () => {
  byId("disclosure-label").textContent = byId("computation").open
    ? "Hide computation"
    : "Show computation";
};
