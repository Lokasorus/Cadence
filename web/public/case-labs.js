"use strict";
// Numeric evidence is graded independently of the candidate's written recommendation.
const caseLabs = (() => {
  const specs = {};
  function register(
    id,
    role,
    title,
    prompt,
    probe,
    answer,
    criteria,
    headers,
    rows,
    fields,
    guide,
  ) {
    specs[id] = { headers, rows, fields, guide };
    practiceBank.tasks[id] = {
      id,
      title,
      prompt,
      probe,
      answer,
      criteria,
      labCase: true,
    };
  }
  function analyst(id, variant) {
    const rows = variant
      ? [
          ["D", 120, 2, 20],
          ["E", 80, 1, 0],
          ["F", 120, 3, 40],
          ["G", 50, 1, 50],
        ]
      : [
          ["A", 100, 2, 0],
          ["B", 50, 1, 0],
          ["C", 100, 1, 0],
        ];
    const totals = rows.reduce(
      ([n, g, refund, fan], [, price, items, credit]) => [
        n + 1,
        g + price,
        refund + credit,
        fan + price * items,
      ],
      [0, 0, 0, 0],
    );
    const [n, g, refund, fan] = totals;
    const distinct = [...new Set(rows.map((r) => r[1]))].reduce(
      (a, b) => a + b,
      0,
    );
    register(
      id,
      "Data Analyst",
      variant ? "Refund reconciliation" : "Revenue at the right grain",
      "A reporting job joins orders to line items before summing the order total. Reconcile this dashboard. Each row below is one paid order. Gross and refunds are in dollars per order. Items is the number of matching item rows. Report the four amounts and explain how you would prevent double counting.",
      "What breaks when two different orders have the same total? Where would you aggregate refunds?",
      "There are " +
        n +
        " orders. Gross revenue is $" +
        g +
        " and refunds total $" +
        refund +
        ". The join repeats each order for each matching item and reports $" +
        fan +
        ". SUM(DISTINCT gross) collapses equally priced orders to $" +
        distinct +
        ". Aggregate each child table by order ID before joining, then subtract refunds once per order. Reconcile row counts and totals against the original ledger.",
      ["Order grain", "Equal-priced orders", "Refund handling"],
      ["Order", "Gross", "Items", "Refund"],
      rows,
      [
        ["Naive joined gross ($)", fan],
        ["Gross at order grain ($)", g],
        ["SUM(DISTINCT gross) ($)", distinct],
        ["Net after refunds ($)", g - refund],
      ],
      "Ask for the actual joined rows of the first order, then check how two equal totals are handled.",
    );
  }
  function product(id, variant) {
    const rows = variant
      ? [
          ["Current", 2000, 1000, 8],
          ["Pilot", 2000, 1100, 12],
        ]
      : [
          ["Current", 1000, 400, 5],
          ["Pilot", 1000, 440, 9],
        ];
    const [, n, base] = rows[0],
      [, m, test, requests] = rows[1];
    const delta = (test / m - base / n) * 100,
      relative = (test / m / (base / n) - 1) * 100,
      rate = (requests * 1000) / m;
    register(
      id,
      "Product Manager",
      variant
        ? "Pilot decision under a support cap"
        : "Activation rollout decision",
      "A new onboarding flow may ship only if support stays at or below 7 contacts per 1,000 exposed users. A customer says “I got started faster, but I could not find where to cancel.” One engineer has three days. A help link takes one day and a navigation redesign takes six. Compute the four metrics. Write a short stakeholder update with your decision, uncertainty, next experiment and rollback rule.",
      "What precise threshold would stop your rollout? What is the denominator, and who should monitor it?",
      "Activation rose by " +
        Math.round(delta) +
        " percentage points, or " +
        Math.round(relative) +
        "% relative. The pilot generated " +
        rate +
        " contacts per 1,000. " +
        (rate > 7
          ? "Pause expansion while the guardrail is breached. Test the help link in a small monitored cohort."
          : "A limited expansion is defensible. A hold for more evidence can also be justified.") +
        " Define the observation window and minimum sample before choosing a rollback threshold. Check repeat contacts and segment mix. An observed change alone does not establish causality.",
      [
        "Quantify the effect",
        "Apply the guardrail",
        "Explain a feasible decision",
      ],
      ["Cohort", "Exposed", "Activated", "Contacts"],
      rows,
      [
        ["Activation change (percentage points)", delta],
        ["Relative activation lift (%)", relative],
        ["Pilot contacts per 1,000", rate],
        ["Pilot minus guardrail (signed)", rate - 7],
      ],
      "Probe the candidate's own rollout choice, its rollback threshold and ownership. Accept a defensible alternative.",
    );
  }
  function engineering(id, variant) {
    const [n, r, s] = variant ? [80, 60, 42] : [100, 90, 63];
    const low = Math.max(0, r - s),
      high = Math.min(r, n - s);
    const rows = [
      ["Q3", "yes", "no", "Context trimmed before answer"],
      ["Q8", "no", "no", "No match in top five"],
      ["Q9", "yes", "yes", "Cited two matching spans"],
    ];
    register(
      id,
      "AI Engineer",
      variant ? "Grounding failure bounds" : "Trace a RAG failure",
      "Across " +
        n +
        " queries, " +
        r +
        " retrieve relevant material in the top five and " +
        s +
        " answers are supported. Only the totals are known. The trace sample below comes from a separate development set. What can you infer without assuming overlap? Design a paired evaluation using the same questions, a fixed generator and oracle context. Explain how to tell retrieval, truncation and generation failures apart.",
      "Which paired trace would falsify your diagnosis? Could a supported answer occur without a top-five hit?",
      "Let R mean a hit and S mean supported. At least max(0, |R| − |S|) = " +
        low +
        " hits lack support. At most min(|R|, n − |S|) = " +
        high +
        " do. A paired trace is needed to narrow this interval. Replay the same examples with retrieved context, preserved untrimmed context and oracle passages. Hold decoding and the support judge fixed. Inspect negative controls before attributing a change to the retriever.",
      [
        "Respect marginal bounds",
        "Separate context loss",
        "Control the replay",
      ],
      ["Trace", "Top-five hit", "Supported", "Observation"],
      rows,
      [
        ["Top-five hit rate (%)", (100 * r) / n],
        ["Supported answers (%)", (100 * s) / n],
        ["Minimum hits without support", low],
        ["Maximum hits without support", high],
      ],
      "Do not assume overlapping events. Challenge claims about retrieval by asking for a paired trace.",
    );
  }
  for (const v of [false, true]) {
    const suffix = v ? "B" : "A";
    analyst("ledger" + suffix, v);
    product("rollout" + suffix, v);
    engineering("ground" + suffix, v);
  }
  for (const [prefix, role, preset] of [
    ["ledger", "Data Analyst", "Analyst practical"],
    ["rollout", "Product Manager", "Product practical"],
    ["ground", "AI Engineer", "AI practical"],
  ]) {
    const a = prefix + "A",
      b = prefix + "B";
    practiceBank.roles[role].push(a);
    practiceBank.variants[a] = b;
    practiceBank.variants[b] = a;
    practiceBank.presets[preset] = [
      ["Investigation", 20, 50, a],
      ["Transfer case", 20, 50, b],
    ];
  }
  function has(t) {
    return !!t.labCase && Object.hasOwn(specs, t.id) && !t.company;
  }
  function values(t) {
    return specs[t.id].fields.map((_, i) =>
      String(t.metrics?.[i] ?? "").trim(),
    );
  }
  function evidence(t) {
    if (!has(t)) return;
    const v = values(t);
    if (!v.some(Boolean)) return;
    return specs[t.id].fields
      .flatMap(([label], i) => (v[i] ? [label + " = " + v[i]] : []))
      .join("\n");
  }
  function context(t) {
    if (!has(t)) return;
    const { headers, rows, fields, guide } = specs[t.id];
    return { headers, rows, requested: fields.map(([label]) => label), guide };
  }
  function results(t) {
    const v = values(t);
    return specs[t.id].fields.map(([name, expected], i) => ({
      name,
      expected: +expected.toFixed(4),
      actual: v[i],
      correct:
        /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(v[i]) &&
        Math.abs(Number(v[i]) - expected) < 0.005001,
    }));
  }
  function grade(t) {
    const all = results(t);
    return all.filter((v) => v.correct).length / all.length;
  }
  function csv(text) {
    if (Device.caseCsv) return Device.caseCsv(text);
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/csv;charset=utf-8" }),
    );
    const el = document.createElement("a");
    el.href = url;
    el.download = "Cadence-case.csv";
    el.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function panel(t, report = false, card) {
    if (!has(t)) return "";
    const { headers, rows, fields } = specs[t.id];
    const table = (head, body) =>
      '<div class="caseScroll" tabindex="0"><table><thead><tr>' +
      head.map((x) => '<th scope="col">' + E(x) + "</th>").join("") +
      "</tr></thead><tbody>" +
      body
        .map(
          (row) =>
            "<tr>" +
            row.map((x) => "<td>" + E(String(x)) + "</td>").join("") +
            "</tr>",
        )
        .join("") +
      "</tbody></table></div>";
    if (report)
      return table(
        ["Metric", "Yours", "Expected", "Check"],
        results(t).map((r) => [
          r.name,
          r.actual || "Blank",
          r.expected,
          r.correct ? "Correct" : "Review",
        ]),
      );
    const v = values(t);
    return card(
      "<h3>Case data</h3>" +
        table(headers, rows) +
        btn(
          "Export case CSV",
          () =>
            csv(
              [headers, ...rows]
                .map((r) =>
                  r
                    .map((x) => '"' + String(x).replaceAll('"', '""') + '"')
                    .join(","),
                )
                .join("\r\n"),
            ),
          "soft",
        ) +
        '<p>Each metric is worth 25% of this item. Use numbers only, rounded to two decimals if needed. Review the reasoning separately.</p><div class="pxGrid">' +
        fields
          .map(
            ([name], i) =>
              "<label>" +
              E(name) +
              '<input class="caseMetric" inputmode="text" autocomplete="off" maxlength="24" value="' +
              E(v[i]) +
              '"></label>',
          )
          .join("") +
        "</div>",
    );
  }
  function bind(t, save) {
    if (!has(t)) return;
    document.querySelectorAll(".caseMetric").forEach((e, i) => {
      e.oninput = () => {
        (t.metrics ??= [])[i] = e.value;
        save();
      };
    });
  }
  return { has, evidence, context, results, grade, panel, bind };
})();
