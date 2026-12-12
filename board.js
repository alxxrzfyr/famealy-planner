"use strict";
const paths = {
  rise: "M2 20h20M4 16h16M7 16a5 5 0 0 1 10 0M12 8V2m-3 3 3-3 3 3M2 10l2 2m18-2-2 2",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  moon: "M21 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z",
  plus: "M5 12h14M12 5v14",
  close: "M6 6l12 12M6 18 18 6",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  calendar: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18",
  edit: "M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4",
  undo: "M4 5v6h6M4 11a8 8 0 1 1 2 9",
  shuffle:
    "M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q3 0 5-4m4-5q2-3 4-3h3m-3-3 3 3-3 3",
  wallet: "M19 8V3L5 5Q3 5 3 8v11q0 2 2 2h16V8H3m18 5h-6v4h6",
};
const icon = (id, n = 18) =>
  `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="${paths[id]}"/></svg>`;

const el = (s) => document.querySelector(s);

const symbols = ["rise", "sun", "moon"];
const pesos = (cents) =>
  "₱" +
  (cents / 100).toLocaleString("en-PH", {
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
const escapeText = (t) =>
  String(t)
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
    saved.every((n) => Number.isSafeInteger(n) && n >= 0 && n <= 500000) &&
    sum(saved) > 0
  )
    weights = saved;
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
  return pesos(Math.abs(limit - cost)) + (cost > limit ? " over" : " left");
}
function splitBar(values) {
  const all = sum(values);
  return `<div class="splitBar" aria-hidden="true">${values.map((v, i) => `<i class="p${i}" style="width:${all ? (v * 100) / all : 0}%"></i>`).join("")}</div>`;
}
function showSplit() {
  const field = byId("budget");
  field.value = dailyBudget === null ? "" : dailyBudget / 100;
  byId("shareFields").innerHTML = periods
    .map(
      (p, i) =>
        `<label class="p${i}">${icon(symbols[i])}${periodNames[p]}<input aria-label="${periodNames[p]} allocation in pesos" type="number" step=".01" min="0" max="5000" inputmode="decimal" required></label>`,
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
function validateSplit() {
  const target = readCents(byId("budget")),
    amounts = fields().map(readCents);
  const mismatch = (target || 0) - sum(amounts);
  const valid = byId("shares").checkValidity();
  byId("previewBar").innerHTML = splitBar(amounts);
  const error = !valid || mismatch !== 0;
  byId("validation").textContent = !valid
    ? "Enter amounts from ₱0 to ₱5,000 with up to two decimal places."
    : target === null
      ? "No daily limit. Meal targets will be off."
      : mismatch > 0
        ? pesos(mismatch) + " still to allocate."
        : mismatch < 0
          ? "Reduce the split by " + pesos(-mismatch) + "."
          : "Allocated " + pesos(target) + " of " + pesos(target) + ".";
  byId("validation").classList.toggle("over", error);
  el("#shares .submit").disabled = error;
  return !error;
}
byId("budget").oninput = () => fillFields(weights);
byId("shareFields").oninput = validateSplit;
byId("shares").onsubmit = (e) => {
  e.preventDefault();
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
};
function choosePeriod(i) {
  const radio = el('input[value="' + periods[i] + '"]');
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
  byId("menuTitle").textContent = periodNames[period] + " menu";
}
function swapOne(i) {
  const p = periods[i];
  if (!isPeriodComplete(p)) return browse(i, -1, true);
  const budget = dailyBudget,
    target = divide(budget, weights)[i];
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
    el(".meal.p" + i).append(message);
    message.textContent =
      "No other " +
      p +
      " fits" +
      (budget === null
        ? " this menu. Add another food."
        : " within " +
          pesos(Math.max(0, available)) +
          ". Edit the split or shuffle the day.");
    message.scrollIntoView({ block: "nearest" });
    return;
  }
  history.push(snapshotSelection());
  selection[p].splice(0, 3, ...picked.combo);
  draw();
  byId("notice").textContent = periodNames[p] + " shuffled.";
  el('[data-action="one"][data-i="' + i + '"]').focus({ preventScroll: true });
}
function foodTile(p, i, c) {
  const food = menus[p][c][selection[p][c]];
  const name = food ? escapeText(food.name) : "Add " + labels[c].toLowerCase();
  const price = food
    ? food.cents === 0
      ? "Free"
      : Number.isInteger(food.cents)
        ? pesos(food.cents)
        : "Set price"
    : "";
  const image = food?.photo
    ? `<img alt="" src="${escapeText(food.photo)}" class="${food.photo.startsWith("assets/foods/") ? "illustrated" : ""}">`
    : `<span class="initial">${food ? escapeText(Array.from(food.name)[0].toUpperCase()) : icon("plus")}</span>`;
  return `<button class="foodTile" data-action="${food ? "pick" : "new"}" data-i="${i}" data-c="${c}">
  ${image}<span class="foodName"><small>${labels[c]}</small><b title="${name}">${name}</b></span><strong>${price}</strong>
 </button>`;
}
function column(p, i, limit) {
  const cost = periodCost(p),
    complete = isPeriodComplete(p);
  const ratio =
    limit === null || cost === null
      ? 0
      : Math.min(100, (cost * 100) / (limit || 1));
  const over = cost !== null && limit !== null && cost > limit;
  const number = menus[p].reduce((n, row) => n + row.length, 0);
  const under = complete ? balance(cost, limit) : "Incomplete";
  const spent = cost === null ? "—" : pesos(cost);
  return `<article class="meal p${i}" style="--progress:${ratio}%">
   <div class="mealHead">
    <h2>${icon(symbols[i])}${periodNames[p]}</h2>
    <button class="newFood" data-action="add" data-i="${i}" aria-label="Add to ${p}" title="Add to ${p}">${icon("plus")}</button>
   </div>
   <button class="mealMoney ${over ? "over" : ""}" data-action="split" aria-label="${periodNames[p]} total ${spent}, ${under}. Edit split">
    <span class="cost"><strong>${spent}</strong>${limit === null ? "" : " / " + pesos(limit)}</span><span class="left">${under}</span>
    <span class="track"><i></i></span>
   </button>
   <div class="tiles">${[0, 1, 2].map((c) => foodTile(p, i, c)).join("")}</div>
   <div class="mealFoot">
    <button data-action="browse" data-i="${i}">${icon("book")}${number} ${number === 1 ? "food" : "foods"}<span> in menu</span></button>
    <button data-action="one" data-i="${i}" class="random" ${complete ? "" : "disabled"}>${icon("shuffle")}Shuffle</button>
   </div>
 </article>`;
}
function paintBoard() {
  const limit = dailyBudget,
    values = divide(limit, weights);
  const cost = activePeriods().length ? dailyCost() : 0;
  const text = limit === null ? "Set budget" : pesos(limit);
  el(".limitButton").innerHTML = icon("wallet") + text + icon("edit");
  const legend = periods
    .map(
      (p, i) =>
        `<span class="p${i}"><i></i>${periodNames[p]} <b>${limit === null ? "—" : pesos(values[i])}</b></span>`,
    )
    .join("");
  el(".overview").innerHTML = `<button data-action="split" class="breakdown">
   <span class="amount"><small>Daily spend</small><strong>${cost === null ? "—" : pesos(cost)}</strong>${limit === null ? "" : " / " + text}</span>
   <span class="distribution">${splitBar(values)}<span class="legend">${legend}</span></span>
   <span class="remaining ${limit !== null && cost !== null && cost > limit ? "over" : ""}">${balance(cost, limit)}</span>
   <span class="edit">${icon("edit")}Edit split</span>
  </button>`;
  const message = byId("feedback");
  message.textContent = "";
  byId("board").after(message);
  byId("board").innerHTML = periods
    .map((p, i) => column(p, i, values[i]))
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
byId("date").innerHTML =
  icon("calendar") +
  new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

byId("browse").insertAdjacentHTML("afterbegin", icon("book"));
byId("previous").innerHTML = icon("undo");
el(".jump").title = "View computations for the selected meal time";
draw();
