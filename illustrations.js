// Small, local food studies in the four inks of the workbook.
function illustrate(canvas, food, number) {
  const g = canvas.getContext("2d");
  canvas.width = 400;
  canvas.height = 250;
  g.scale(2, 2);
  g.lineCap = g.lineJoin = "round";
  const ink = "#39362e",
    cream = "#f6eac8",
    red = "#cd6549",
    green = "#85955e",
    gold = "#dda857";
  let seed = 804 + number;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function path(d, fill, width = 1.5, stroke = ink) {
    const p = new Path2D(d);
    if (fill) {
      g.fillStyle = fill;
      g.fill(p);
    }
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.stroke(p);
  }
  function oval(x, y, rx, ry, fill, angle = 0, width = 1.2) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (width) {
      g.strokeStyle = ink;
      g.lineWidth = width;
      g.stroke();
    }
  }
  function plate() {
    oval(98, 86, 76, 24, "#e8e4d3", -0.05);
    oval(98, 83, 76, 23, "#fdfbf1", -0.05);
    oval(98, 83, 65, 17, null, -0.05, 0.7);
  }
  function rice() {
    path(
      "M37 81 Q42 57 54 58 Q66 39 77 48 Q91 30 101 43 Q113 39 119 58 Q129 67 128 81 Q85 100 37 81Z",
      cream,
    );
    for (let i = 0; i < 85; i++) {
      let a = random() * 6.28,
        r = Math.sqrt(random());
      let x = 83 + 39 * r * Math.cos(a),
        y = 68 + 16 * r * Math.sin(a);
      path("M" + x + " " + y + "q2 -3 4 -2", null, 0.75);
    }
  }
  function leaf(x, y) {
    g.save();
    g.translate(x, y);
    g.rotate(random() * 2);
    path("M0 0 Q-12 -16 -24 -8 Q-18 4 0 0Z", green);
    path("M-2 -1l-16 -6", null, 0.8);
    g.restore();
  }
  if (["Fruit punch", "Apple juice", "Milk tea"].includes(food)) {
    oval(100, 105, 32, 5, "#dfdccf", 0, 0);
    path("M68 32 Q99 23 132 32 L124 96 Q101 109 77 98Z", "#fbf8e9");
    path(
      "M71 44 Q96 51 129 42 L122 95 Q101 103 79 96Z",
      food === "Milk tea" ? "#c49973" : food === "Apple juice" ? gold : red,
    );
    oval(100, 32, 32, 7, null);
    path("M80 50l4 32m37 -36l-5 43", null, 2, "#f9dfb2");
    path("M103 47l11 -34 18 -6 1 4 -16 6 -9 31Z", green);
    if (food === "Fruit punch") {
      oval(72, 33, 13, 14, gold, -0.4);
      oval(72, 33, 10, 11, cream, -0.4);
      for (let i = 0; i < 7; i++) {
        let a = i * 0.9;
        path("M72 33l" + Math.cos(a) * 9 + " " + Math.sin(a) * 10, null, 0.8);
      }
    }
    if (food === "Milk tea")
      for (let i = 0; i < 14; i++)
        oval(86 + random() * 30, 80 + random() * 14, 2.3, 2, ink);
    return;
  }
  plate();
  switch (food) {
    case "Curry rice":
      rice();
      path(
        "M79 82 Q74 74 86 67 Q82 56 103 56 Q105 45 124 53 Q145 50 147 65 Q166 71 150 81 Q121 95 79 82Z",
        "#bd7944",
      );
      for (let i = 0; i < 10; i++) {
        g.save();
        g.translate(97 + random() * 42, 61 + random() * 17);
        g.rotate(random() * 0.8);
        path("M-5 -4l9 -2 4 7 -11 3Z", i % 3 ? gold : red, 0.9);
        g.restore();
      }
      leaf(119, 60);
      break;
    case "Cake":
    case "Sandwich":
      path("M49 57 L113 27 L150 59 L57 92Z", cream);
      path(
        "M49 57 L57 92 L150 70 L150 59 L60 78Z",
        food === "Cake" ? "#ebc89b" : gold,
      );
      path(
        "M54 72 L60 84 L149 64 L149 69 L59 91Z",
        food === "Cake" ? red : green,
      );
      path(
        "M48 55 L113 24 L152 56 L59 78Z",
        food === "Cake" ? "#fff5db" : "#e5bf82",
      );
      for (let i = 0; i < 16; i++) {
        let x = 80 + random() * 46,
          y = 49 + random() * 11;
        oval(x, y, 1.1, 0.7, ink, 0, 0);
      }
      if (food === "Cake") {
        path("M99 44Q86 32 99 25Q110 20 116 30Q118 38 99 44Z", red);
        leaf(103, 29);
        for (let i = 0; i < 6; i++)
          oval(98 + random() * 10, 30 + random() * 8, 0.7, 1, cream, 0, 0);
      }
      break;
    case "Ice cream":
    case "Cupcake":
    case "Popcorn":
      path("M69 61l60 0 -11 34q-17 8 -37 0Z", food === "Popcorn" ? red : gold);
      for (let x = 78; x < 122; x += 8)
        path("M" + x + " 65l" + (100 - x) * 0.25 + " 28", null, 0.9);
      if (food === "Popcorn") {
        for (let i = 0; i < 28; i++)
          oval(77 + random() * 45, 37 + random() * 25, 7, 6, cream);
      } else {
        oval(89, 55, 19, 16, cream);
        oval(111, 53, 18, 17, "#d89683");
        oval(99, 36, 18, 16, "#eecfa8");
        oval(103, 19, 5, 5, red);
        path("M104 16q3 -11 10 -12", null);
      }
      break;
    case "Pasta":
    case "Noodles":
      for (let i = 0; i < 38; i++) {
        let x = 62 + random() * 70,
          y = 54 + random() * 29;
        path("M" + x + " " + y + "q-18 -18 -21 1t39 0", null, 3, gold);
      }
      leaf(100, 58);
      leaf(101, 59);
      break;
    case "Roast chicken":
    case "Croissant":
    case "Dumpling":
      for (let i = 0; i < 3; i++) {
        g.save();
        g.translate(60 + i * 32, 74 - (i % 2) * 12);
        g.rotate((i - 1) * 0.3);
        path(
          "M-20 4Q-17 -19 -6 -21Q7 -27 17 -6L22 2Q5 12 -20 4Z",
          food === "Dumpling" ? cream : gold,
        );
        path("M-12 0q2 -9 8 -16m2 14q4 -7 5 -16m1 16q5 -5 5 -11", null, 0.9);
        g.restore();
      }
      break;
    case "Pretzel":
      path(
        "M74 78C120 28 151 43 137 63C126 81 72 92 57 65C46 45 77 30 113 78",
        null,
        14,
        ink,
      );
      path(
        "M74 78C120 28 151 43 137 63C126 81 72 92 57 65C46 45 77 30 113 78",
        null,
        11,
        gold,
      );
      break;
    case "Cookie":
    case "Donut":
      oval(99, 66, 42, 24, gold, -0.13);
      oval(99, 61, 42, 24, food === "Donut" ? "#d28c7b" : "#dbb17a", -0.13);
      if (food === "Donut") oval(99, 61, 12, 7, cream, -0.13);
      for (let i = 0; i < 18; i++) {
        let a = random() * 6.28,
          r =
            food === "Donut"
              ? 0.48 + random() * 0.43
              : Math.sqrt(random()) * 0.9;
        oval(
          99 + 38 * Math.cos(a) * r,
          61 + 21 * Math.sin(a) * r,
          2.7,
          1.5,
          food === "Donut" ? cream : ink,
          random() * 3,
          0,
        );
      }
      break;
    case "Apple":
      path(
        "M98 44Q71 25 64 52Q57 76 81 90Q91 97 100 91Q118 99 132 74Q146 40 125 37Q112 32 98 44Z",
        red,
      );
      path("M99 43q0 -13 9 -21", null, 3);
      leaf(101, 34);
      break;
    case "Chocolate":
      g.save();
      g.transform(1, -0.27, 0.42, 0.8, 52, 56);
      path("M0 0h81v48H0Z", "#a17455");
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 4; i++) {
          g.save();
          g.translate(3 + i * 20, 3 + j * 23);
          path("M0 0h15v17H0Z", "#956447");
          g.restore();
        }
      g.restore();
      break;
    case "Sushi":
      for (let i = 0; i < 3; i++) {
        let x = 69 + i * 29,
          y = 66 - (i % 2) * 11;
        path("M" + (x - 15) + " " + y + "v14q13 11 30 -1v-13Z", green);
        oval(x, y, 15, 9, cream);
        oval(x, y, 7, 4, red);
      }
      break;
    case "Taco":
    case "Salad":
      for (let i = 0; i < 22; i++) leaf(71 + random() * 65, 56 + random() * 24);
      for (let i = 0; i < 8; i++)
        oval(71 + random() * 61, 57 + random() * 14, 5, 4, red);
      path(
        food === "Taco"
          ? "M48 78Q48 30 83 42Q107 44 148 79Q102 98 48 78Z"
          : "M46 67Q101 84 151 64Q141 104 86 93Q56 87 46 67Z",
        food === "Taco" ? gold : cream,
      );
      break;
    default:
      g.fillStyle = ink;
      g.font = "26px Georgia";
      g.textAlign = "center";
      g.fillText(String(number + 1), 100, 89);
  }
}
