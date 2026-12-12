"use strict";

// Combinatorics panel. Uses the shared menu state from app.js.

// Every selection is drawn without replacement. Keep integers exact throughout.
function pickCounts(n, r) {
  let permutations = 1n;
  let factorial = 1n;
  for (let i = 0; i < r; i++) {
    permutations *= BigInt(n - i);
    factorial *= BigInt(i + 1);
  }
  return { permutations, combinations: permutations / factorial };
}

function factors(start, length) {
  if (!length) return "1";
  if (length > 4)
    return String.raw`${start}\times ${start - 1}\times\cdots\times ${start - length + 1}`;
  return Array.from({ length }, (_, i) => start - i).join(String.raw`\times `);
}

function compute() {
  const [m, s, d] = menu().map((items) => items.length);
  const n = m + s + d;
  const meals = BigInt(m) * BigInt(s) * BigInt(d);
  const label = meals === 1n ? "possible meal" : "possible meals";
  const formatted = meals.toLocaleString("en-US");
  byId("summary-count").textContent =
    `${periodNames[period]} · ${formatted} ${label}`;
  byId("hero-total").textContent = formatted;
  byId("meal-label").textContent = label;
  const foodCount = (number, name) =>
    `${number} ${name}${number === 1 ? "" : "s"}`;
  byId("counts").textContent = [
    foodCount(m, "main"),
    foodCount(s, "side"),
    foodCount(d, "drink"),
  ].join("  ·  ");

  const field = byId("take");
  field.disabled = n === 0;
  field.max = n;
  if (!manualPickCount || n === 0) field.value = Math.min(3, n);
  const r = field.valueAsNumber;
  const valid = Number.isInteger(r) && r >= 0 && r <= n;
  field.setAttribute("aria-invalid", String(!valid));
  byId("math-error").textContent = valid
    ? ""
    : `Enter a whole number from 0 to ${n}.`;
  byId("fewer").disabled = valid && r === 0;
  byId("more").disabled = valid && r === n;

  // The full derivations are only needed when the disclosure is visible.
  if (!byId("computation").open) return;
  const tex = String.raw;
  const typeset = (id, source, displayMode = true) => {
    katex.render(source, byId(id), {
      displayMode,
      throwOnError: true,
      trust: false,
    });
  };
  typeset(
    "fcp-steps",
    tex`\begin{aligned}
    N &= \text{Mains}\times\text{Sides}\times\text{Drinks} \\
      &= ${m}\times ${s}\times ${d}
    \end{aligned}`,
  );
  typeset("pool", tex`n = ${m} + ${s} + ${d} = ${n}`);
  typeset("meal-symbol", "N =", false);
  typeset("r-label", tex`(r)`, false);
  typeset("factorial", tex`k! = k\times(k-1)\times\cdots\times1`, false);
  typeset("factorial-rule", tex`0!=1`, false);

  const difference = n - r;
  const result = valid ? pickCounts(n, r) : null;
  function method({
    id,
    symbol,
    denominator,
    substituted,
    simplified,
    expansion,
    answer,
    noun,
  }) {
    const formula = tex`${symbol}(n,r)&=\frac{n!}{${denominator}}`;
    const substitution = tex`${symbol}(${n},${r})&=\frac{${n}!}{${substituted}}`;
    const cancel = tex`&=\frac{${n}!}{${simplified}}`;
    const expand = tex`&=${expansion}`;
    const lines = valid ? [formula, substitution, cancel, expand] : [formula];
    typeset(
      `${id}-steps`,
      tex`\begin{aligned}${lines.join(tex`\\[.9em]`)}\end{aligned}`,
    );
    typeset(`${id}-symbol`, valid ? tex`${symbol}(${n},${r}) =` : "", false);
    byId(`${id}-label`).textContent = noun + (answer === 1n ? "" : "s");
    byId(`${id}-answer`).textContent = valid
      ? answer.toLocaleString("en-US")
      : "—";
  }
  const numerator = valid ? factors(n, r) : "";
  method({
    id: "perm",
    symbol: "P",
    denominator: "(n-r)!",
    substituted: `(${n}-${r})!`,
    simplified: `${difference}!`,
    expansion: numerator,
    answer: result?.permutations,
    noun: "Arrangement",
  });
  method({
    id: "comb",
    symbol: "C",
    denominator: tex`r!\,(n-r)!`,
    substituted: tex`${r}!\,(${n}-${r})!`,
    simplified: tex`${r}!\,${difference}!`,
    expansion: valid ? tex`\frac{${numerator}}{${factors(r, r)}}` : "",
    answer: result?.combinations,
    noun: "Group",
  });
}

byId("take").addEventListener("input", () => {
  manualPickCount = true;
  compute();
});
function stepPick(delta) {
  const field = byId("take");
  const value = Number.isInteger(field.valueAsNumber) ? field.valueAsNumber : 0;
  field.value = Math.max(0, Math.min(Number(field.max), value + delta));
  field.dispatchEvent(new Event("input"));
}

byId("fewer").addEventListener("click", () => stepPick(-1));
byId("more").addEventListener("click", () => stepPick(1));

const computation = byId("computation");
computation.addEventListener("toggle", () => {
  if (computation.open) {
    compute();
    computation.scrollIntoView({ block: "start" });
  } else if (location.hash === "#computation") {
    // A reload after closing the panel should keep it closed.
    window.history.replaceState(
      window.history.state,
      "",
      location.href.split("#")[0],
    );
  }
});

document.querySelector(".jump").addEventListener("click", () => {
  computation.open = true;
});
if (location.hash === "#computation") computation.open = true;
