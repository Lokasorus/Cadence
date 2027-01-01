"use strict";
const practiceBench = (() => {
  const rows = { B2: 1000, C2: 400, D2: 5, B3: 1000, C3: 440, D3: 9 };
  function evalRate(text) {
    const m = text
      .toUpperCase()
      .replace(/\s/g, "")
      .match(/^=([B-D][23])([*/+-])([B-D][23])(\*100)?$/);
    if (!m) return null;
    const a = rows[m[1]],
      b = rows[m[3]],
      n = { "+": a + b, "-": a - b, "*": a * b, "/": a / b }[m[2]];
    return Math.round(n * (m[4] ? 100 : 1) * 10000) / 10000;
  }
  function grid(t, readonly = false) {
    const values = t.sheet || ["", ""];
    return (
      '<div class="stack"><strong>Experiment worksheet</strong><small>B = eligible users · C = activations · D = support requests per 1,000. Calculate activation as a percentage in column E. Use two cell references, one operator and optional *100.</small>' +
      '<table class="pxData"><thead><tr><th>Group</th><th>B</th><th>C</th><th>D</th></tr></thead><tbody>' +
      [2, 3]
        .map(
          (i) =>
            "<tr><th>" +
            i +
            " · " +
            (i === 2 ? "Control" : "Test") +
            "</th><td>1000</td><td>" +
            rows["C" + i] +
            "</td><td>" +
            rows["D" + i] +
            "</td></tr>",
        )
        .join("") +
      "</tbody></table>" +
      values
        .map(
          (v, i) =>
            '<div class="pxPlan">' +
            (readonly
              ? "<span>" + E(v) + "</span>"
              : '<input aria-label="E' +
                (i + 2) +
                ' formula" id="pxCalc' +
                i +
                '" maxlength="32" placeholder="E' +
                (i + 2) +
                ' formula" value="' +
                E(v) +
                '">') +
            '<output id="pxCell' +
            i +
            '">' +
            (evalRate(v) ?? "—") +
            "</output></div>",
        )
        .join("") +
      '<small id="pxDelta">' +
      delta(values) +
      "</small></div>"
    );
  }
  function delta(values) {
    const [a, b] = values.map(evalRate);
    return a === null || b === null
      ? "Use a formula such as =D3-D2."
      : "Difference in computed rates · " +
          Number((b - a).toFixed(4)) +
          " points";
  }
  function schema(t) {
    const vertices = [],
      links = [];
    for (const row of (t.diagram || "Client -> API -> Storage")
      .split(/\n/)
      .slice(0, 18)) {
      let previous = null;
      for (const token of row.split(/->|→/)) {
        const [raw, label] = token.trim().split("|");
        const name = raw.trim().slice(0, 36);
        if (!name) continue;
        if (!vertices.includes(name) && vertices.length < 12)
          vertices.push(name);
        const i = vertices.indexOf(name);
        if (i < 0) continue;
        if (previous !== null && previous !== i)
          links.push({
            from: previous,
            to: i,
            label: (label || "").trim().slice(0, 20),
          });
        previous = i;
      }
    }
    return {
      nodes: vertices.map((name, i) => ({
        name,
        x: t.points?.[i]?.x ?? 76 + (i % 3) * 164,
        y: t.points?.[i]?.y ?? 60 + Math.floor(i / 3) * 96,
      })),
      links,
    };
  }
  function canvas(t) {
    const { nodes, links } = schema(t);
    const h = Math.max(200, Math.ceil(nodes.length / 3) * 96 + 22);
    const edge = ({ from, to, label }) => {
      const a = nodes[from],
        b = nodes[to],
        dx = b.x - a.x,
        dy = b.y - a.y,
        len = Math.hypot(dx, dy) || 1;
      const gap = Math.min(
        63 / Math.max(0.01, Math.abs(dx / len)),
        23 / Math.max(0.01, Math.abs(dy / len)),
        len * 0.44,
      );
      const x = b.x - (dx / len) * gap,
        y = b.y - (dy / len) * gap;
      return (
        '<path d="M' +
        a.x +
        " " +
        a.y +
        " L" +
        x +
        " " +
        y +
        '" stroke="currentColor" stroke-width="2"/><path fill="currentColor" transform="translate(' +
        x +
        " " +
        y +
        ") rotate(" +
        (Math.atan2(dy, dx) * 180) / Math.PI +
        ')" d="M0 0L-9 -5V0L-9 5Z"/><text x="' +
        (a.x + b.x) / 2 +
        '" y="' +
        ((a.y + b.y) / 2 - 7) +
        '" font-size="12" fill="currentColor">' +
        E(label) +
        "</text>"
      );
    };
    return (
      '<svg class="pxCanvas" viewBox="0 0 480 ' +
      h +
      '" role="img" aria-label="Architecture diagram" text-anchor="middle">' +
      links.map(edge).join("") +
      nodes
        .map(
          ({ name, x, y }, i) =>
            '<g data-position="' +
            i +
            '" transform="translate(' +
            x +
            " " +
            y +
            ')"><rect x="-60" y="-20" width="120" height="40" rx="10" fill="#5942bc"/><text fill="white" y="5" font-size="14">' +
            E(name.slice(0, 15)) +
            "</text></g>",
        )
        .join("") +
      "</svg>"
    );
  }
  function bindLab(t, save) {
    const holder = $("#pxFlow");
    if (holder) {
      let drag = null;
      holder.onpointerdown = (e) => {
        const node = e.target.closest("g[data-position]");
        if (!node) return;
        drag = Number(node.dataset.position);
        holder.setPointerCapture(e.pointerId);
      };
      holder.onpointermove = (e) => {
        if (drag === null) return;
        const svg = holder.querySelector("svg");
        const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
          svg.getScreenCTM().inverse(),
        );
        t.points ??= {};
        t.points[drag] = {
          x: Math.max(61, Math.min(419, Math.round(point.x))),
          y: Math.max(
            22,
            Math.min(svg.viewBox.baseVal.height - 22, Math.round(point.y)),
          ),
        };
        holder.innerHTML = canvas(t);
      };
      holder.onpointerup = holder.onpointercancel = () => {
        if (drag !== null) save();
        drag = null;
      };
    }
    for (const i of [0, 1]) {
      const f = $("#pxCalc" + i);
      if (!f) continue;
      f.oninput = () => {
        t.sheet ??= ["", ""];
        t.sheet[i] = f.value;
        const rate = evalRate(f.value);
        $("#pxCell" + i).textContent =
          rate ?? (f.value ? "Check formula" : "—");
        $("#pxDelta").textContent = delta(t.sheet);
        if (t.chart && rate !== null && rate >= 0 && rate <= 100) {
          t["rate" + i] = String(rate);
          $("#pxRate" + i).value = rate;
          $("#pxBar" + i).value = rate;
        }
        save();
      };
    }
  }
  return { grid, canvas, bindLab };
})();
