"use strict";

// Menu state, theme switching, and the food editor.
// Loaded before board.js, which renders the board and shares these helpers.

const byId = (id) => document.getElementById(id);
const labels = ["Main dish", "Side dish", "Drink"];
const periods = ["breakfast", "lunch", "dinner"];
const periodNames = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
};
const menusKey = "mealcombo.foods.v2";
const legacyMenusKey = "mealcombo.foods.v1";
const budgetKey = "mealcombo.dailyBudget.v1";
const MAX_BUDGET = 5000;
const MAX_BUDGET_CENTS = MAX_BUDGET * 100;
const MAX_BUDGET_DIGITS = 4;
const MAX_PHOTO_BYTES = 12 * 1024 * 1024;
const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"];
const themeKey = "mealcombo.theme.v1";
const brightnessKey = "mealcombo.brightness.v1";
const themeMedia = window.matchMedia("(prefers-color-scheme: dark)");
let themeTimer = null;

// Theme
function getStoredTheme() {
  try {
    const saved = localStorage.getItem(themeKey);
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    return null;
  }
}

function getCurrentTheme() {
  const attr = document.documentElement.dataset.theme;
  if (attr === "dark" || attr === "light") return attr;
  return getStoredTheme() || (themeMedia.matches ? "dark" : "light");
}

function syncThemeUI(theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", theme === "dark" ? "#18171b" : "#ffffff");
  }
  const toggle = byId("theme-toggle");
  if (toggle) {
    const isDark = theme === "dark";
    toggle.title = isDark ? "Switch to light mode" : "Switch to dark mode";
    toggle.setAttribute("aria-pressed", String(isDark));
    toggle.setAttribute(
      "aria-label",
      isDark ? "Switch to light mode" : "Switch to dark mode",
    );
    const label = toggle.querySelector(".theme-label");
    if (label) label.textContent = isDark ? "Light" : "Dark";
  }
}

let requestedTheme = getCurrentTheme();
let themeTransition = null;

function setTheme(
  nextTheme,
  triggerEl = null,
  persist = true,
  announce = false,
) {
  requestedTheme = nextTheme;
  if (persist) {
    try {
      localStorage.setItem(themeKey, nextTheme);
    } catch {}
  }
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const apply = () => {
    // A second tap may arrive before the first snapshot finishes.
    if (requestedTheme !== nextTheme) return;
    syncThemeUI(nextTheme);
    if (announce) {
      byId("notice").textContent =
        nextTheme === "dark" ? "Dark mode enabled." : "Light mode enabled.";
    }
  };

  themeTransition?.skipTransition();
  themeTransition = null;
  clearTimeout(themeTimer);
  root.classList.remove("theme-transitioning", "theme-vt");
  if (reduced || document.visibilityState === "hidden") {
    apply();
    return;
  }
  if (!document.startViewTransition) {
    root.classList.add("theme-transitioning");
    apply();
    themeTimer = setTimeout(
      () => root.classList.remove("theme-transitioning"),
      400,
    );
    return;
  }

  const rect = triggerEl?.getBoundingClientRect();
  const x = rect ? rect.left + rect.width / 2 : innerWidth / 2;
  const y = rect ? rect.top + rect.height / 2 : 0;
  const radius = Math.hypot(
    Math.max(x, innerWidth - x),
    Math.max(y, innerHeight - y),
  );
  // The outer tenth of the radial mask fades out. Extend it past every corner.
  const edge = Math.ceil(radius / 0.9) + 2;
  const mask = (r) => ({
    maskSize: `${2 * r}px ${2 * r}px`,
    maskPosition: `${x - r}px ${y - r}px`,
  });
  root.classList.add("theme-vt");
  const transition = document.startViewTransition(apply);
  themeTransition = transition;
  transition.ready
    .then(() => {
      if (themeTransition !== transition) return;
      root.animate([mask(12), mask(edge)], {
        duration: Math.min(650, 370 + radius * 0.16),
        easing: "cubic-bezier(.36, .03, .16, 1)",
        fill: "both",
        pseudoElement: "::view-transition-new(root)",
      });
    })
    .catch(() => {
      // Skipping a transition still runs its update callback.
    });
  transition.finished.finally(() => {
    if (themeTransition !== transition) return;
    themeTransition = null;
    root.classList.remove("theme-vt");
  });
}

const brightness = byId("brightness");
if (brightness) {
  const applyBrightness = () => {
    document.documentElement.style.setProperty(
      "--level",
      brightness.value + "%",
    );
  };
  try {
    const saved = localStorage.getItem(brightnessKey);
    if (saved !== null) brightness.value = saved;
  } catch {}
  applyBrightness();
  brightness.addEventListener("input", applyBrightness);
  brightness.addEventListener("change", () => {
    try {
      localStorage.setItem(brightnessKey, brightness.value);
    } catch {}
  });
}

const themeToggle = byId("theme-toggle");
if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const next = requestedTheme === "dark" ? "light" : "dark";
    setTheme(next, themeToggle, true, true);
  });
}

const onSystemThemeChange = (event) => {
  if (!getStoredTheme()) {
    setTheme(event.matches ? "dark" : "light", null, false, false);
  }
};
if (typeof themeMedia.addEventListener === "function") {
  themeMedia.addEventListener("change", onSystemThemeChange);
} else if (typeof themeMedia.addListener === "function") {
  themeMedia.addListener(onSystemThemeChange);
}

syncThemeUI(getCurrentTheme());

// Menu state
function loadMenus() {
  const empty = () => [[], [], []];
  const result = Object.fromEntries(periods.map((period) => [period, empty()]));
  try {
    const stored = JSON.parse(localStorage.getItem(menusKey));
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
      const legacy = JSON.parse(localStorage.getItem(legacyMenusKey));
      if (legacy === null) return result;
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
const selectionHistory = [];
let dailyBudget = 50000;
try {
  const saved = localStorage.getItem(budgetKey);
  if (saved === "") dailyBudget = null;
  else if (
    saved !== null &&
    Number.isFinite(Number(saved)) &&
    Number(saved) >= 0 &&
    Number(saved) <= MAX_BUDGET
  )
    dailyBudget = Math.round(Number(saved) * 100);
} catch {}

let selected = selection[period];
let manualPickCount = false;

// Prices and selections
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
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function sanitizeMoneyInput(field) {
  let cleaned = field.value.replace(/[^0-9.]/g, "");
  const dot = cleaned.indexOf(".");
  if (dot !== -1) {
    const whole = cleaned.slice(0, dot).slice(0, MAX_BUDGET_DIGITS);
    const dec = cleaned
      .slice(dot + 1)
      .replace(/\./g, "")
      .slice(0, 2);
    cleaned = `${whole || "0"}.${dec}`;
  } else {
    cleaned = cleaned.slice(0, MAX_BUDGET_DIGITS);
  }
  if (field.value !== cleaned) field.value = cleaned;
  return cleaned;
}

function validateMoneyField(field, label, allowEmpty = false) {
  const raw = sanitizeMoneyInput(field).trim();
  if (raw === "") {
    field.setAttribute("aria-invalid", String(!allowEmpty));
    return allowEmpty
      ? { valid: true, cents: null, message: "" }
      : {
          valid: false,
          cents: null,
          message: `Enter ${label.toLowerCase()}.`,
        };
  }
  if (!/^\d{1,4}(\.\d{0,2})?$/.test(raw)) {
    field.setAttribute("aria-invalid", "true");
    return {
      valid: false,
      cents: null,
      message: `Enter a valid ${label.toLowerCase()} (up to 4 digits, max ₱5,000).`,
    };
  }
  const cents = Math.round(Number(raw) * 100);
  if (!Number.isFinite(cents) || cents < 0 || cents > MAX_BUDGET_CENTS) {
    field.setAttribute("aria-invalid", "true");
    return {
      valid: false,
      cents: null,
      message: `${label} cannot exceed ₱5,000.`,
    };
  }
  field.setAttribute("aria-invalid", "false");
  return { valid: true, cents, message: "" };
}

// Menu library
document.querySelectorAll("[name=period]").forEach((control) => {
  control.addEventListener("change", () => {
    period = control.value;
    selected = selection[period];
    manualPickCount = false;
    draw();
  });
});

function deleteFood(category, index) {
  const rows = menu();
  const item = rows[category]?.[index];
  if (!item) return;
  const next = rows.map((row) => row.slice());
  next[category].splice(index, 1);
  const updated = { ...menus, [period]: next };
  try {
    localStorage.setItem(menusKey, JSON.stringify(updated));
  } catch {}
  menus = updated;
  if (selected[category] > index) {
    selected[category] -= 1;
  } else if (selected[category] >= next[category].length) {
    selected[category] = Math.max(0, next[category].length - 1);
  }
  selectionHistory.length = 0;
  const remaining = next.reduce((sum, row) => sum + row.length, 0);
  if (manualPickCount && Number(byId("take").value) > remaining) {
    byId("take").value = String(remaining);
  }
  draw();
  byId("notice").textContent = `${item.name} removed from menu.`;
}

function drawShelf(rows) {
  const total = rows.reduce((sum, row) => sum + row.length, 0);
  byId("shelf").hidden = total === 0;
  byId("shelf-total").textContent =
    `${total} ${total === 1 ? "food" : "foods"}`;
  const filter = byId("shelf-category").value;
  const list = byId("shelf-list");
  list.replaceChildren();
  rows.forEach((row, category) => {
    if (filter !== "all" && Number(filter) !== category) return;
    row.forEach((item, index) => {
      const pick = document.createElement("button");
      const active = selected[category] === index;
      pick.type = "button";
      pick.dataset.food = `${category}-${index}`;
      pick.setAttribute("aria-pressed", String(active));
      pick.setAttribute(
        "aria-label",
        `Use ${item.name} as ${labels[category].toLowerCase()}`,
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
      label.textContent = `${itemPriceText(item.cents)} · ${labels[category]}`;
      caption.append(label);
      const action = document.createElement("span");
      action.className = "pick-status";
      action.textContent = active ? "In meal" : "Use";
      pick.append(preview, caption, action);
      pick.addEventListener("click", () => {
        selected[category] = index;
        selectionHistory.length = 0;
        draw();
        list
          .querySelector(`[data-food="${category}-${index}"]`)
          .focus({ preventScroll: true });
        byId("notice").textContent = `${item.name} selected.`;
      });
      const rowElement = document.createElement("div");
      rowElement.className = "shelf-row";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "edit-price";
      edit.textContent = Number.isInteger(item.cents) ? "Edit" : "Set price";
      edit.setAttribute("aria-label", `Edit ${item.name}`);
      edit.addEventListener("click", () => openFood(category, index));
      const del = document.createElement("button");
      del.type = "button";
      del.className = "delete-food";
      del.textContent = "Delete";
      del.setAttribute("aria-label", `Delete ${item.name}`);
      del.addEventListener("click", () => deleteFood(category, index));
      const rowActions = document.createElement("div");
      rowActions.className = "shelf-actions";
      rowActions.append(edit, del);
      rowElement.append(pick, rowActions);
      list.append(rowElement);
    });
  });
  if (!list.childElementCount)
    list.textContent = "No foods in this category yet.";
}

byId("shelf-category").addEventListener("change", () => drawShelf(menu()));

// Rendering
function draw() {
  const rows = menu();
  rows.forEach((row, i) => {
    byId(`count${i}`).textContent = `${row.length} on menu`;
  });
  drawShelf(rows);
  byId("previous").disabled = selectionHistory.length === 0;
  byId("swap").disabled = activePeriods().length === 0;
  byId("suggest-help").textContent = "";
  paintBoard();
  compute();
}

const budgetModal = byId("budget-modal");
function showBudgetPopup(message) {
  byId("budget-modal-message").textContent = message;
  byId("notice").textContent = `Insufficient budget. ${message}`;
  budgetModal.showModal();
  byId("budget-ok").focus();
}

byId("budget-close").addEventListener("click", () => budgetModal.close());
byId("budget-ok").addEventListener("click", () => budgetModal.close());
byId("previous").addEventListener("click", () => {
  if (!selectionHistory.length) return;
  restoreSelection(selectionHistory.pop());
  draw();
});
// Shuffling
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
  const sampleLimit = 64;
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
          if (different.length >= sampleLimit) break outer;
        }
      }
    }
  }
  if (different.length)
    return different[Math.floor(Math.random() * different.length)];
  return same;
}

byId("swap").addEventListener("click", () => {
  const budget = dailyBudget;
  const active = activePeriods();
  if (!active.length) return;
  const sameAsCurrent = (candidate) =>
    active.every((p) =>
      candidate[p].every((idx, cat) => idx === selection[p][cat]),
    );
  const currentPeriodChanged = (candidate) =>
    candidate[period]?.some((idx, cat) => idx !== selection[period][cat]);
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
    selectionHistory.push(snapshotSelection());
    for (const p of active) selection[p].splice(0, 3, ...candidate[p]);
    draw();
    byId("notice").textContent = "Shuffled daily meals.";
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
        `Some foods in ${formatPeriodList(active)} don't have prices yet. Add prices to all categories to swap within your daily budget.`,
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
      `Your daily budget of ${priceText(budget)} is too low. The cheapest combination for ${formatPeriodList(active)} costs ${priceText(minDayCost)}.`,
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
  selectionHistory.push(snapshotSelection());
  for (const p of active) selection[p].splice(0, 3, ...chosen[p]);
  draw();
  byId("notice").textContent = "Swapped daily meal combination within budget.";
});
// Food editor
const modal = byId("food-modal");
const form = byId("insert");
let categoryIndex = 0;
let editingIndex = null;
let photo = "";
let revision = 0;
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
  byId("food-price").setAttribute("aria-invalid", "false");
  byId("error").textContent = "";
  const save = form.querySelector(".submit");
  save.disabled = false;
  save.textContent = item ? "Save changes" : "Add to menu";
  const foodLabel = labels[category].toLowerCase();
  byId("modal-title").textContent = `${item ? "Edit" : "Add a"} ${foodLabel}`;
  modal.showModal();
  byId(item && !isFree ? "food-price" : "food-name").focus();
}

byId("food-free").addEventListener("change", (event) => {
  const priceField = byId("food-price");
  if (event.target.checked) {
    priceField.value = "0";
    priceField.disabled = true;
    priceField.setAttribute("aria-invalid", "false");
    byId("error").textContent = "";
  } else {
    priceField.disabled = false;
    if (priceField.value === "0") priceField.value = "";
    priceField.focus();
  }
});

byId("food-price").addEventListener("input", (event) => {
  const check = validateMoneyField(event.target, "Estimated price", true);
  byId("error").textContent = check.message;
});
labels.forEach((label, i) => {
  const button = document.createElement("button");
  button.className = "slot";
  button.setAttribute("aria-label", `Add ${label.toLowerCase()}`);
  button.innerHTML = `
    <span class="plus" aria-hidden="true">+</span>
    <strong>${label}</strong>
    <small id="count${i}"></small>
  `;
  button.addEventListener("click", () => openFood(i));
  byId("categories").append(button);
});

byId("cancel").addEventListener("click", () => modal.close());
modal.addEventListener("close", () => {
  revision++;
});
byId("picture").addEventListener("change", async (event) => {
  const version = ++revision;
  const file = event.target.files[0];
  const save = form.querySelector(".submit");
  photo = "";
  byId("food-price").setAttribute("aria-invalid", "false");
  byId("error").textContent = "";
  byId("preview").hidden = true;
  save.disabled = false;
  if (!file) return;
  if (!PHOTO_TYPES.includes(file.type) || file.size > MAX_PHOTO_BYTES) {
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
});

form.addEventListener("submit", (event) => {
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
  let cents = 0;
  if (!byId("food-free").checked) {
    const priceField = byId("food-price");
    const priceCheck = validateMoneyField(priceField, "Estimated price", false);
    if (!priceCheck.valid) {
      byId("error").textContent = priceCheck.message;
      priceField.focus();
      return;
    }
    cents = priceCheck.cents;
  }
  const next = menu().map((row) => row.slice());
  const index = editingIndex ?? next[categoryIndex].length;
  next[categoryIndex][index] = { name, photo, cents };
  const updated = { ...menus, [period]: next };
  try {
    localStorage.setItem(menusKey, JSON.stringify(updated));
  } catch {
    byId("error").textContent =
      "Browser storage is full or unavailable. Enable local storage or try a smaller picture.";
    return;
  }
  menus = updated;
  if (editingIndex === null) {
    selected[categoryIndex] = index;
    selectionHistory.length = 0;
  }
  modal.close();
  draw();
  byId("notice").textContent =
    editingIndex !== null ? `${name} updated.` : `${name} added to the menu.`;
});
