"use strict";

// Board and budget UI. Uses the shared state and helpers from app.js.
const el = (selector) => document.querySelector(selector);

const pesos = (cents) =>
  `₱${(cents / 100).toLocaleString("en-PH", {
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;

const escapeText = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const readCents = (field) =>
  field.value === "" ? null : Math.round(Number(field.value) * 100);

const sum = (list) => list.reduce((a, b) => a + b, 0);
const defaults = [30, 40, 30];
const splitKey = "mealcombo.split.v1";
let weights = defaults;
try {
  const saved = JSON.parse(localStorage.getItem(splitKey));
  if (
    Array.isArray(saved) &&
    saved.length === 3 &&
    saved.every(
      (n) => Number.isSafeInteger(n) && n >= 0 && n <= MAX_BUDGET_CENTS,
    ) &&
    sum(saved) > 0
  ) {
    weights = saved;
  }
} catch {}

function divide(total, ratio) {
  if (total === null) return [null, null, null];
  const exact = ratio.map((n) => (total * n) / sum(ratio));
  const rounded = exact.map(Math.floor);
  // Assign spare centavos by fractional remainder, with meal order breaking ties.
  const order = [0, 1, 2].sort(
    (a, b) => exact[b] - rounded[b] - (exact[a] - rounded[a]),
  );
  const remainder = total - sum(rounded);
  for (let i = 0; i < remainder; i++) rounded[order[i]]++;
  return rounded;
}

function balance(cost, limit) {
  if (cost === null) return "Price needed";
  if (limit === null) return "No limit";
  return `${pesos(Math.abs(limit - cost))}${cost > limit ? " over" : " left"}`;
}

function splitBar(values) {
  const total = sum(values);
  const segments = values.map((amount, index) => {
    const width = total ? (amount * 100) / total : 0;
    return `<i class="p${index}" style="width: ${width}%"></i>`;
  });

  return `<div class="splitBar" aria-hidden="true">${segments.join("")}</div>`;
}

function showSplit() {
  const field = byId("budget");
  field.value = dailyBudget === null ? "" : dailyBudget / 100;

  byId("shareFields").innerHTML = periods
    .map(
      (name, index) => `
      <label class="p${index}">
        ${icon(name)}${periodNames[name]}
        <input
          aria-label="${periodNames[name]} allocation in pesos"
          type="number" step=".01" min="0" max="${MAX_BUDGET}"
          inputmode="decimal" required
        >
      </label>
    `,
    )
    .join("");

  fillFields(weights);
  byId("allocation").showModal();
}

const fields = () =>
  Array.from(document.querySelectorAll("#shareFields input"));

function fillFields(ratio) {
  const cents = readCents(byId("budget"));
  if (!byId("budget").validity.valid) return validateSplit();
  const values = divide(cents, ratio);
  fields().forEach((input, i) => {
    input.disabled = cents === null;
    input.value = cents === null ? "" : values[i] / 100;
  });
  validateSplit();
}

function splitMessage(valid, target, mismatch) {
  if (!valid)
    return "Enter amounts from ₱0 to ₱5,000 with up to two decimal places.";
  if (target === null) return "No daily limit. Meal targets will be off.";
  if (mismatch > 0) return `${pesos(mismatch)} still to allocate.`;
  if (mismatch < 0) return `Reduce the split by ${pesos(-mismatch)}.`;
  return `Allocated ${pesos(target)} of ${pesos(target)}.`;
}

function validateSplit() {
  const target = readCents(byId("budget"));
  const amounts = fields().map(readCents);
  const mismatch = (target ?? 0) - sum(amounts);
  const valid = byId("shares").checkValidity();
  const error = !valid || mismatch !== 0;

  byId("previewBar").innerHTML = splitBar(amounts);
  byId("validation").textContent = splitMessage(valid, target, mismatch);
  byId("validation").classList.toggle("over", error);
  el("#shares .submit").disabled = error;
  return !error;
}

byId("budget").addEventListener("input", () => fillFields(weights));
byId("shareFields").addEventListener("input", validateSplit);
byId("shares").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!validateSplit()) return;
  const values = fields().map(readCents);
  if (sum(values)) weights = values;
  const value = readCents(byId("budget"));
  dailyBudget = value;
  try {
    localStorage.setItem(budgetKey, value === null ? "" : String(value / 100));
    localStorage.setItem(splitKey, JSON.stringify(weights));
  } catch {
    byId("notice").textContent = "Budget updated for this session only.";
  }
  byId("allocation").close();
  paintBoard();
});

function choosePeriod(i) {
  const radio = el(`input[value="${periods[i]}"]`);
  if (!radio.checked) radio.click();
}

function browse(i = periods.indexOf(period), category = -1, add = false) {
  choosePeriod(i);
  const dialog = byId("library");
  byId("shelf-category").value = category < 0 ? "all" : String(category);
  drawShelf(menu());
  byId("shelf").open = !add;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  drawMenuHeader();
}

function drawMenuHeader() {
  byId("periodTabs").innerHTML = periods
    .map(
      (p, i) =>
        `<button class="p${i}" data-action="browse" data-i="${i}" aria-pressed="${p === period}">${periodNames[p]}</button>`,
    )
    .join("");
  byId("menuTitle").textContent = `${periodNames[period]} menu`;
}

function swapOne(i) {
  const p = periods[i];
  if (!isPeriodComplete(p)) return browse(i, -1, true);
  const budget = dailyBudget;
  const target = divide(budget, weights)[i];
  let available = target;
  if (budget !== null) {
    const other = activePeriods()
      .filter((k) => k !== p)
      .map((k) => periodCost(k));
    if (other.includes(null))
      return showBudgetPopup(
        "Set prices for the other meals before shuffling within the daily budget.",
      );
    available = Math.min(target, budget - sum(other));
  }
  const rows = menus[p].map((row) =>
    row
      .map((food, index) => ({ index, cents: food.cents }))
      .filter((item) => budget === null || Number.isInteger(item.cents)),
  );
  if (rows.some((row) => !row.length))
    return showBudgetPopup("Add a price for each category first.");
  const picked = pickRandomPeriodCombo(rows, available, selection[p]);
  if (!picked || picked.combo.every((v, c) => selection[p][c] === v)) {
    const message = byId("feedback");
    el(`.meal.p${i}`).append(message);
    message.textContent =
      budget === null
        ? `No other ${p} fits this menu. Add another food.`
        : `No other ${p} fits within ${pesos(Math.max(0, available))}. Edit the split or shuffle the day.`;
    message.scrollIntoView({ block: "nearest" });
    return;
  }
  selectionHistory.push(snapshotSelection());
  selection[p].splice(0, 3, ...picked.combo);
  draw();
  byId("notice").textContent = `${periodNames[p]} shuffled.`;
  el(`[data-action="one"][data-i="${i}"]`).focus({ preventScroll: true });
}

function foodPrice(food) {
  if (!food) return "";
  if (food.cents === 0) return "Free";
  return Number.isInteger(food.cents) ? pesos(food.cents) : "Set price";
}

function foodThumbnail(food) {
  if (food?.photo) return `<img alt="" src="${escapeText(food.photo)}">`;

  const initial = food
    ? escapeText(Array.from(food.name)[0].toUpperCase())
    : icon("plus");
  return `<span class="initial" aria-hidden="true">${initial}</span>`;
}

function foodTile(meal, index, category) {
  const food = menus[meal][category][selection[meal][category]];
  const label = labels[category];
  const name = food ? escapeText(food.name) : `Add ${label.toLowerCase()}`;
  const action = food ? "pick" : "new";

  return `
    <button class="foodTile" data-action="${action}" data-i="${index}" data-c="${category}">
      ${foodThumbnail(food)}
      <span class="foodName">
        <small>${label}</small>
        <b title="${name}">${name}</b>
      </span>
      <strong>${foodPrice(food)}</strong>
    </button>
  `;
}

function mealCard(meal, index, limit) {
  const title = periodNames[meal];
  const cost = periodCost(meal);
  const complete = isPeriodComplete(meal);
  const progress =
    limit === null || cost === null
      ? 0
      : Math.min(100, (cost * 100) / (limit || 1));
  const over = cost !== null && limit !== null && cost > limit;
  const remaining = complete ? balance(cost, limit) : "Incomplete";
  const spent = cost === null ? "—" : pesos(cost);
  const count = menus[meal].reduce((total, row) => total + row.length, 0);
  const tiles = labels.map((_, category) => foodTile(meal, index, category));

  return `
    <article class="meal p${index}" style="--progress: ${progress}%">
      <div class="mealHead">
        <h2>${icon(meal)}${title}</h2>
        <button
          class="newFood" data-action="add" data-i="${index}"
          aria-label="Add to ${title}" title="Add to ${title}"
        >
          ${icon("plus")}
        </button>
      </div>

      <div class="tiles">${tiles.join("")}</div>

      <button
        class="mealMoney${over ? " over" : ""}" data-action="split"
        aria-label="${title} total ${spent}, ${remaining}. Edit split"
      >
        <span class="cost">
          <strong>${spent}</strong>${limit === null ? "" : ` / ${pesos(limit)}`}
        </span>
        <span class="left">${remaining}</span>
        <span class="track"><i></i></span>
      </button>

      <div class="mealFoot">
        <button data-action="browse" data-i="${index}">
          ${icon("book")}${count} ${count === 1 ? "food" : "foods"}<span> in menu</span>
        </button>
        <button
          class="random" data-action="one" data-i="${index}"
          ${complete ? "" : "disabled"}
        >
          ${icon("shuffle")}Shuffle
        </button>
      </div>
    </article>
  `;
}

function budgetSummary(limit, values, cost) {
  const over = limit !== null && cost !== null && cost > limit;
  const legend = periods.map((meal, index) => {
    const share = limit === null ? "—" : pesos(values[index]);
    return `<span class="p${index}"><i></i>${periodNames[meal]} <b>${share}</b></span>`;
  });

  return `
    <button data-action="split" class="breakdown">
      <span class="amount">
        <small>Daily spend</small>
        <strong>${cost === null ? "—" : pesos(cost)}</strong>${limit === null ? "" : ` / ${pesos(limit)}`}
      </span>
      <span class="distribution">
        ${splitBar(values)}
        <span class="legend">${legend.join("")}</span>
      </span>
      <span class="remaining${over ? " over" : ""}">${balance(cost, limit)}</span>
      <span class="edit">${icon("edit")}Edit split</span>
    </button>
  `;
}

function paintBoard() {
  const values = divide(dailyBudget, weights);
  const cost = activePeriods().length ? dailyCost() : 0;
  const text = dailyBudget === null ? "Set budget" : pesos(dailyBudget);

  el(".limitButton").innerHTML = `${icon("wallet")}${text}${icon("edit")}`;
  el(".overview").innerHTML = budgetSummary(dailyBudget, values, cost);

  const message = byId("feedback");
  message.textContent = "";
  byId("board").after(message);
  byId("board").innerHTML = periods
    .map((p, i) => mealCard(p, i, values[i]))
    .join("");

  drawMenuHeader();
}

document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-action]");
  if (!button) return;
  const i = Number(button.dataset.i ?? periods.indexOf(period));
  const c = Number(button.dataset.c);
  switch (button.dataset.action) {
    case "split":
      return showSplit();
    case "default":
      return fillFields(defaults);
    case "even":
      return fillFields([1, 1, 1]);
    case "one":
      return swapOne(i);
    case "add":
      return browse(i, -1, true);
    case "browse":
      return browse(i);
    case "pick":
      return browse(i, c);
    case "new":
      choosePeriod(i);
      return openFood(c);
    case "close":
      return button.closest("dialog").close();
  }
});

byId("date").innerHTML = `${icon("calendar")}${new Date().toLocaleDateString(
  "en-US",
  {
    weekday: "long",
    month: "long",
    day: "numeric",
  },
)}`;

el(".jump").title = "View computations for the selected meal time";
draw();
