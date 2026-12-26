"use strict";
const $ = (s) => document.querySelector(s),
  money = (n) => (n < 0 ? "-€" : "€") + Math.abs(n).toLocaleString("en-US"),
  num = (n) => +n.toFixed(3);
const zones = ["NORD", "CNOR", "CSUD", "SUD", "CALA", "SICI", "SARD"];
const points = [
  [248, 174],
  [338, 286],
  [422, 364],
  [530, 427],
  [545, 512],
  [452, 582],
  [218, 437],
];
const labels = [
  [83, 122],
  [420, 195],
  [544, 275],
  [664, 356],
  [653, 486],
  [279, 550],
  [67, 407],
];
const captions = [
  [236, 233],
  [323, 337],
  [459, 377],
  [474, 464],
  [598, 558],
  [307, 430],
];
const winners = auctions.map((auction) => auction.winner);
const storage = "clear-it-v2";
let records = {};
try {
  records = JSON.parse(localStorage.getItem(storage)) || {};
} catch {}
const score = (i) => records[i]?.points || 0;
const total = () => auctions.reduce((sum, _, i) => sum + score(i), 0);
const completed = () => auctions.every((_, i) => records[i]?.done);
const pad = (n) => String(n).padStart(2, "0");
let index = -1,
  a,
  key,
  result,
  shown,
  q = 0;
function table(head, rows) {
  return (
    "<table><thead><tr>" +
    head.map((h) => "<th>" + h + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (row) =>
          "<tr>" + row.map((v) => "<td>" + v + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table>"
  );
}
function modal(title, text) {
  $("#content").innerHTML = '<h2 id="heading">' + title + "</h2>" + text;
  $("dialog").showModal();
  $("dialog").scrollTop = 0;
}
function action(id, label) {
  return '<button data-action="' + id + '">' + label + "</button>";
}
function priceRange(t, zoneIndex) {
  const level = index < 0 ? 5 : index;
  const selection = index < 0 ? winners[level] : key;
  const count = Object.keys(auctions[level].loads).length;
  return priceRanges[level][selection]?.[t * count + zoneIndex];
}
function rangeLabel(bounds) {
  return bounds.join(" to ").replaceAll("-", "−");
}
function draw() {
  const demo = index < 0,
    market = demo ? auctions[5] : a,
    r = demo ? market.results[winners[5]] : result;
  const active = Object.keys(market.loads),
    ready = r?.state === "ok";
  $(".legend").innerHTML = ready
    ? "<span>━</span> At capacity <span>━</span> Available capacity " +
      (active.length < zones.length ? "<span>●</span> Inactive zone " : "") +
      (active.some((_, j) => priceRange(q, j)) ? "<b>* Price range</b>" : "")
    : (r ? "<span>●</span> Conflict " : "") +
      '<span class="green">━</span> Line limit <span>●</span> Inactive zone';
  const minutes = ["12:00", "12:15", "12:30", "12:45", "13:00"];
  $("#time").textContent = minutes[q] + " – " + minutes[q + 1];
  $("#status").className = r && !ready ? "warn" : "green";
  $("#status").textContent =
    "●  " +
    (demo
      ? "SAMPLE DISPATCH"
      : shown
        ? "ENGINE SOLUTION"
        : ready
          ? "MARKET CLEARED"
          : r
            ? "DEMAND BY ZONE"
            : "DEMAND BY ZONE");
  const green = "#59f4ae",
    orange = "#ffb560";
  let svg = "",
    overlay = "",
    summary = [];
  function line(x, y, u, v, c, w, extra = "") {
    return (
      '<line x1="' +
      x +
      '" y1="' +
      y +
      '" x2="' +
      u +
      '" y2="' +
      v +
      '" stroke="' +
      c +
      '" stroke-width="' +
      w +
      '" ' +
      extra +
      "/>"
    );
  }
  function text(x, y, t, c = "#fff", size = 17) {
    return (
      '<text x="' +
      x +
      '" y="' +
      y +
      '" fill="' +
      c +
      '" font-size="' +
      size +
      '">' +
      t +
      "</text>"
    );
  }
  for (const z of zones) {
    const on = active.includes(z);
    const flagged =
      !demo &&
      (r?.conflict?.zones.includes(z) ||
        r?.conflicts?.some((c) => market.blocks[c.id][0] === z));
    svg +=
      '<path d="' +
      outlines[z] +
      '" fill-rule="evenodd" fill="' +
      (flagged ? "#73412b" : on ? "#126c60" : "#20364b") +
      '" stroke="' +
      (flagged ? orange : on ? "#4ef5bb" : "#47647d") +
      '" stroke-width=".95"/>';
  }
  auctions[5].links.forEach(([z, to], j) => {
    const k = market.links.findIndex(([f, t]) => f === z && t === to);
    const [x, y] = points[zones.indexOf(z)],
      [u, v] = points[zones.indexOf(to)];
    const cap = market.links[k]?.[2],
      flow = k >= 0 && ready ? num(r.flows[q][k]) : 0;

    const blocked =
      !demo &&
      r?.conflict?.exits.some(
        ([from, end]) =>
          (from === z && end === to) || (from === to && end === z),
      );
    const color = blocked
      ? orange
      : k < 0
        ? "#57738d"
        : Math.abs(flow) >= cap
          ? orange
          : green;
    svg +=
      line(x, y, u, v, "#091322", k < 0 ? 4 : 9) +
      line(x, y, u, v, color, k < 0 ? 2 : 4);
    if (k < 0) return;
    if (flow) {
      const angle =
        (Math.atan2(v - y, u - x) * 180) / Math.PI + (flow < 0 ? 180 : 0);
      svg += line(
        x,
        y,
        u,
        v,
        "#fff9",
        2,
        'class="flowing" stroke-dasharray="4 26" style="animation-direction:' +
          (flow < 0 ? "reverse" : "normal") +
          '"',
      );
      svg +=
        '<path transform="translate(' +
        (x + u) / 2 +
        " " +
        (y + v) / 2 +
        ") rotate(" +
        angle +
        ')" d="M10 0L-6 -9V9Z" fill="' +
        color +
        '"/>';
    }
    const [cx, cy] = captions[j],
      str = (ready ? Math.abs(flow) + " / " : "") + cap + " MW";
    overlay +=
      '<rect x="' +
      (cx - 57) +
      '" y="' +
      (cy - 16) +
      '" width="114" height="25" rx="4" fill="#091625"/><g text-anchor="middle">' +
      text(cx, cy + 3, str, color, 16) +
      "</g>";
    summary.push((flow < 0 ? to + " to " + z : z + " to " + to) + " " + str);
  });
  zones.forEach((z, i) => {
    const [x, y] = points[i],
      [lx, ly] = labels[i],
      j = active.indexOf(z);
    svg +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      (j < 0 ? 6 : 9) +
      '" stroke="' +
      (j < 0 ? "#7491ac" : green) +
      '" stroke-width="3" fill="#0a1a2a"/>';
    if (j < 0) {
      svg += text(x + (i === 6 ? -65 : 12), y - 13, z, "#91a7bc", 14);
      return;
    }
    const bounds = ready && priceRange(q, j);
    const value = bounds
      ? rangeLabel(bounds) + "*"
      : ready
      ? r.prices[q][j].toLocaleString("en-US")
      : num(market.loads[z] * market.factors[q]) + " MW";
    summary.push(z + " " + value + (ready ? " €/MWh" : ""));
    svg +=
      line(x, y, lx + (lx < x ? 125 : 0), ly + 30, "#a4ced3", 1) +
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="4" fill="white"/>';
    overlay +=
      '<rect x="' +
      lx +
      '" y="' +
      ly +
      '" width="125" height="61" rx="7" stroke="#486078" fill="#132639"/>' +
      text(lx + 11, ly + 21, z, green, 16) +
      (ready
        ? '<g text-anchor="end">' +
          text(lx + 115, ly + 21, "€/MWh", "#b5cbe1", 13) +
          "</g>"
        : "") +
      text(lx + 11, ly + 47, value, "white", bounds ? 15 : 21);
  });
  $("#map").innerHTML = svg + overlay;
  $("#map").setAttribute("aria-label", summary.join(", "));
  const best = demo ? null : a.results[winners[index]].welfare;
  $("#stats").innerHTML = (
    demo
      ? [
          ["LEVELS", "06"],
          ["MARKET ZONES", "07"],
          ["YOUR SCORE", total() + " / 600"],
        ]
      : [
          [shown ? "SOLUTION" : "YOUR WELFARE", ready ? money(r.welfare) : "—"],
          ["ENGINE BEST", money(best)],
          [
            "EFFICIENCY",
            ready ? ((100 * r.welfare) / best).toFixed(1) + "%" : "—",
          ],
        ]
  )
    .map(
      ([t, v], i) =>
        "<div><small>" +
        t +
        '</small><strong class="' +
        (i === 2 ? "green" : "") +
        '">' +
        v +
        "</strong></div>",
    )
    .join("");
}
// Keep the game playable without analytics, storage or a network connection.
const analyticsSite = "https://canyouclearit.goatcounter.com";
const analyticsEnabled =
  Boolean(analyticsSite) &&
  location.origin === "https://adisarno.github.io" &&
  location.pathname.startsWith("/can-you-clear-it/") &&
  navigator.doNotTrack !== "1" &&
  !navigator.globalPrivacyControl &&
  !navigator.webdriver;
let playerCount = "";
let played = false;
function track(path, title, event = true) {
  if (!analyticsEnabled) return;
  try {
    const query = new URLSearchParams({
      p: path,
      t: title,
      e: event ? "1" : "0",
      rnd: String(Math.random()),
    });
    if (!event && document.referrer) {
      const host = new URL(document.referrer).hostname;
      if (/(^|\.)(linkedin\.com|lnkd\.in)$/.test(host))
        query.set("r", "https://www.linkedin.com/");
    }
    const pixel = new Image();
    pixel.referrerPolicy = "no-referrer";
    pixel.src = analyticsSite + "/count?" + query;
  } catch {}
}
function trackLevel(prefix, title) {
  track(prefix + "-L" + (index + 1), title + " / L" + (index + 1));
}
function trackAttempt(optimal) {
  if (!analyticsEnabled) return;
  if (!played) {
    played = true;
    const marker = "clear-it-played-v1";
    let firstPlay = true;
    try {
      firstPlay = !localStorage.getItem(marker);
      if (firstPlay) localStorage.setItem(marker, "1");
    } catch {}
    if (firstPlay) track("player", "First clearing attempt");
  }
  track("auction-" + (index + 1), "Auction " + (index + 1) + " attempt");
  const level = "L" + (index + 1);
  const outcome = result.state === "ok"
    ? (optimal ? "optimal" : "feasible")
    : result.state + "-failure";
  track("combo-" + level + "-" + key, "Selection / " + level + " / " + key);
  trackLevel("result-" + outcome, "Result / " + outcome);
  if (optimal && score(index) < 100) trackLevel("solved", "First optimum");
}
async function loadPlayerCount() {
  if (!analyticsEnabled) return;
  try {
    const response = await fetch(analyticsSite + "/counter/player.json", {
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) return;
    const { count } = await response.json();
    const players = Number(String(count).replace(/[,\s]/g, ""));
    if (!Number.isSafeInteger(players) || players < 100) return;
    playerCount = players.toLocaleString("en-US") + " players so far";
    const label = $("#players");
    if (label) label.textContent = playerCount;
  } catch {}
}
function home() {
  index = -1;
  q = 0;
  $("#panel").innerHTML =
    '<div class="hero"><small class="green">ITALIAN ELECTRICITY MARKET &nbsp; / &nbsp; GAME</small><h1>Can you clear<br>the <span class="green">market?</span></h1><p>Choose which power plants run for an hour. Keep the grid balanced, cover their costs and see how close you get to the best dispatch.</p><div class="info flex"><small>6 AUCTIONS</small><small>7 ZONES</small><small>600 POINTS</small></div><div class="buttons">' +
    action(
      "start",
      completed()
        ? "Your results →"
        : Object.keys(records).length
          ? "Resume →"
          : "Start playing →",
    ) +
    action("learn", "How to play") +
    '</div><small id="players" class="green">' +
    playerCount +
    "</small></div>";
  draw();
}
let started = false;
function start(i) {
  if (!started) {
    started = true;
    track("start-game", "First auction opened");
  }
  index = i;
  a = auctions[i];
  key = "0".repeat(a.blocks.length);
  result = null;
  shown = false;
  q = 0;
  render();
  window.scrollTo(0, 0);
}
const blockName = (i) => String.fromCharCode(65 + i);
const isConflict = (i) =>
  result?.conflict?.ids.includes(i) ||
  result?.conflicts?.some((c) => c.id === i);

function explainFailure() {
  if (result.state === "price") {
    if (!result.conflicts.length)
      return "Energy balances, but no single set of prices supports this selection. Try another combination.";
    const lines = result.conflicts.map(({ id, ceiling, loss }) => {
      const [zone, , bid] = a.blocks[id];
      const mw = num(
        (a.profiles[id].reduce((x, y) => x + y, 0) * a.minimums[id]) / 4,
      );
      return (
        "<div><b>Block " +
        blockName(id) +
        " · " +
        zone +
        "</b> needs " +
        money(bid) +
        "/MWh. Even with block loss rules relaxed, its energy-weighted price cannot exceed " +
        money(ceiling) +
        "/MWh, so " +
        mw +
        ' MWh at minimum output would lose at least <b class="warn">' +
        money(loss) +
        "</b>.</div>"
      );
    });
    return (
      '<b class="warn">No supporting price</b>' +
      lines.join("") +
      (index === 3
        ? "The €40/MWh generator would supply 80 of its 90 MW, setting the price. Try rejecting A."
        : "Power balances, but the highlighted blocks cannot break even. Try changing the mix.")
    );
  }
  const c = result.conflict;
  const cap = c.exits.reduce((sum, e) => sum + e[2], 0);
  const t = c.excess[q] > 0 ? q : c.excess.indexOf(Math.max(...c.excess));
  const all =
    c.excess.every((x) => x === c.excess[0]) &&
    c.supply.every((x) => x === c.supply[0]);
  const timing = all ? "every quarter" : "in Q" + (t + 1);
  return (
    '<b class="warn">' +
    c.zones.join(" + ") +
    " · " +
    c.excess[t] +
    " MW too much " +
    timing +
    "</b><div>" +
    (c.ids.length === 1
      ? "Block " + blockName(c.ids[0]) + " supplies "
      : "Blocks " + c.ids.map(blockName).join(", ") + " supply ") +
    "at least " +
    c.supply[t] +
    " MW. Local demand is " +
    c.demand[t] +
    " MW" +
    (cap
      ? ", and at most " +
        cap +
        " MW can leave via " +
        c.exits
          .map(
            ([u, v, m]) =>
              u + " → " + v + (c.exits.length > 1 ? " (" + m + " MW)" : ""),
          )
          .join(", ") +
        "."
      : ". There is no way to export the surplus.") +
    "</div>Try removing " +
    (c.ids.length === 1
      ? "the highlighted block"
      : "one or more highlighted blocks") +
    "." +
    (!all
      ? '<div class="quarters">' +
        c.excess
          .map(
            (v, i) =>
              '<span class="' +
              (v > 0 ? "warn" : "") +
              '">Q' +
              (i + 1) +
              " · " +
              Math.max(v, 0) +
              " MW</span>",
          )
          .join("") +
        "</div>Unavoidable surplus in this area by quarter."
      : "")
  );
}

function render() {
  const ready = result?.state === "ok",
    best = a.results[winners[index]],
    won = ready && result.welfare === best.welfare;
  const demand = num(
    Object.values(a.loads).reduce((x, y) => x + y) * a.factors[q],
  );
  const progress = auctions
    .map((_, i) => '<i class="' + (i <= index ? "on" : "") + '"></i>')
    .join("");
  let hint =
    "Pick blocks to activate. MAR is the minimum share the engine must accept if selected. One share applies across the hour.";
  if (result && !ready) hint = explainFailure();
  if (ready) {
    const full = a.links
      .filter((l, j) => Math.abs(result.flows[q][j]) === l[2])
      .map((l) => l[0] + "–" + l[1]);
    hint =
      (shown
        ? "<b class=green>Best dispatch.</b> Revealing it earns no extra points. "
        : won
          ? "<b class=green>Perfect dispatch. +100 points for this level.</b> "
          : "<b class=green>Valid dispatch.</b> " +
            money(num(best.welfare - result.welfare)) +
            " of additional welfare is possible. ") +
      (full.length
        ? "At capacity this quarter: " + full.join(", ") + ". "
        : "") +
      (result.awards.some(
        (v) => v.fraction > 0 && v.fraction < 1 && v.margin > 0,
      )
        ? "A partially accepted block can earn a positive margin. Other prices may also support this dispatch. "
        : "") +
      (result.prices[q].some((_, j) => priceRange(q, j))
        ? "<br><b>* Price range</b> Several prices support the same dispatch. See Prices, flows & orders for the price used to calculate margins. "
        : "") +
      (index === 3
        ? "Accepting A would reduce total offered generation costs by €500 but leave the block with a €600 loss."
        : "");
  }
  const entries = a.blocks
    .map(
      ([z, , p], j) =>
        '<button class="row ' +
        (+key[j] ? "pick" : "") +
        (isConflict(j) ? " conflict" : "") +
        '" aria-pressed="' +
        !!+key[j] +
        '" data-block="' +
        j +
        '" ' +
        (result ? "disabled" : "") +
        "><b>" +
        String.fromCharCode(65 + j) +
        "</b><span>" +
        z +
        "</span><span>" +
        a.profiles[j][q] +
        "</span><span>€" +
        p +
        "</span><span>" +
        num(a.minimums[j] * 100) +
        '%</span><span class="box">' +
        (+key[j] ? "✓" : "") +
        "</span>" +
        (ready && +key[j]
          ? '<span class="award">' +
            num(result.awards[j].mw[q]) +
            " MW accepted (" +
            num(result.awards[j].fraction * 100) +
            "%) &middot; " +
            money(result.awards[j].margin) +
            " margin</span>"
          : "") +
        "</button>",
    )
    .join("");
  const simpleOffers = a.simple.map(([zone, mw, price]) => [
    zone,
    num(mw),
    num(price),
  ]);
  const buttons = !result
    ? action("clear", "Clear market →")
    : action("retry", "Try again ↻") +
      (shown || won
        ? action("advance", index === 5 ? "Results →" : "Next level →")
        : action("reveal", "Show solution →"));
  $("#panel").innerHTML =
    '<div class="flex"><small class="green">LEVEL ' +
    pad(index + 1) +
    " / 06</small><div>" +
    progress +
    "</div></div><h1>" +
    a.title +
    "</h1><p>" +
    a.prompt +
    '</p><div class="flex info"><small>' +
    (index === 5 ? "Q" + (q + 1) + " DEMAND" : "TOTAL DEMAND") +
    "</small><strong>" +
    demand +
    ' MW</strong><small>DELIVERY</small><strong>1 hour</strong></div><div class="flex"><h3>Block orders</h3><span class="green">' +
    [...key].filter((c) => c === "1").length +
    ' selected</span></div><div class="row head"><span>ID</span><span>ZONE</span><span>Q' +
    (q + 1) +
    " MW</span><span>€/MWh</span><span>MAR</span></div>" +
    entries +
    '<div class="simple-offers"><div class="flex"><h3>Simple offers</h3><span class="green">Divisible</span></div><p class="offer-note">Available in each quarter; the engine can accept any fraction.</p>' +
    table(["ZONE", "MW", "EUR/MWh"], simpleOffers) +
    "</div>" +
    '<div class="buttons">' +
    buttons +
    '</div><div class="hint" role="status">' +
    hint +
    '</div><div class="flex"><button class="link" data-action="book">' +
    (ready ? "Prices, flows & orders" : "Demand, offers & lines") +
    '</button><button class="link" data-action="levels">Score ' +
    total() +
    " / 600</button></div>";
  draw();
}
function save(points, done) {
  const wasComplete = completed();
  const wasPerfect = total() === 600;
  records[index] = {
    points: Math.max(score(index), points),
    done: done || !!records[index]?.done,
  };
  try {
    localStorage.setItem(storage, JSON.stringify(records));
  } catch {}
  if (!wasComplete && completed()) {
    track("completed", "All auctions completed");
    const lower = Math.floor(total() / 100) * 100;
    const padded = (n) => String(n).padStart(3, "0");
    const band = lower === 600 ? "600" : padded(lower) + "-" + padded(lower + 99);
    track("score-" + band, "First completion / " + band);
  }
  if (!wasPerfect && total() === 600) track("perfect", "First perfect score");
}
function levels() {
  modal(
    "Choose an auction",
    auctions
      .map(
        (a, i) =>
          '<button class="level flex' +
          (i === index ? ' current" aria-current="step' : '') +
          '" data-level="' +
          i +
          '">' +
          pad(i + 1) +
          " · " +
          a.title +
          "<span>" +
          score(i) +
          " / 100</span></button>",
      )
      .join("") +
      (completed()
        ? '<div class="buttons">' +
          action("finish", "See final score →") +
          "</div>"
        : ""),
  );
}
function finish() {
  if (!completed()) {
    levels();
    return;
  }
  const live =
    location.protocol === "https:" && location.hostname !== "localhost";
  const url = live ? location.href.split("#")[0] : "";
  modal(
    total() + " / 600 points",
    table(
      ["Auction", "Best score"],
      auctions.map((a, i) => [a.title, score(i) + " / 100"]),
    ) +
      '<textarea readonly aria-label="Share text"></textarea><div class="buttons">' +
      action("copy", "Copy result") +
      (live ? action("share", "LinkedIn ↗") : "") +
      '</div><p id="notice" role="status">' +
      (live
        ? "Copy your score, then paste it into your LinkedIn post."
        : "Copy your result for LinkedIn. Direct link sharing is available on the published site.") +
      '</p><button class="link" data-action="levels">Replay an auction</button>',
  );
  $("textarea").value =
    "Final score · " +
    total() +
    "/600 in Can You Clear It? Six electricity auctions across seven Italian market zones. Can you beat this score?" +
    (url ? "\n" + url : "");
}
function priceNotes() {
  if (!priceRanges[index][key]) return "";
  const note =
    "<p>* The map shows the range of possible prices for the same dispatch. The table shows the price used for margins, with its range below. Each range is calculated separately. Other prices may need to change with it.</p>" +
    "<p>A partially accepted simple offer pins the local price. Without one, line limits and the need for each block to cover its costs over the hour can leave room for several prices. A negative price can be offset by higher prices in other quarters.</p>";
  if (index !== 5 || key !== winners[5]) return note;
  return note +
    "<h3>Why −124 to 44 at 12:00?</h3>" +
    "<p>NORD and CNOR share a price because their line carries only 15 of 32 MW. CNOR exports the full 22 MW to CSUD, so its price cannot exceed the €44/MWh set by the partially accepted CSUD offer.</p>" +
    "<p>Block C supplies 57 MW in every quarter and needs an average of €42/MWh. The other three quarters pay €51, €51 and €190/MWh. That leaves a minimum first-quarter price of 4 × 42 − 51 − 51 − 190 = −124 €/MWh. Block A needs only €38/MWh on average.</p>" +
    "<p>No one offered −€40/MWh. That price lies halfway between the two limits. Zero would also work here with the same dispatch and welfare.</p>";
}
function book() {
  trackLevel("open-details", "Auction details");
  modal(
    "Auction details",
    (result?.state === "ok"
      ? "<h3>Prices &middot; &euro;/MWh</h3>" +
        table(
          ["Zone", "12:00", ":15", ":30", ":45"],
          Object.keys(a.loads).map((z, i) => [
            z,
            ...result.prices.map((row, t) => {
              const bounds = priceRange(t, i);
              return bounds
                ? row[i] + "*<br><small>" + rangeLabel(bounds) + "</small>"
                : row[i];
            }),
          ]),
        ) +
        priceNotes() +
        (a.links.length
          ? "<h3>Net flows &middot; MW</h3><p>Negative values mean flow in the reverse direction.</p>" +
            table(
              ["Line", "12:00", ":15", ":30", ":45"],
              a.links.map(([u, v], i) => [
                u + "&rarr;" + v,
                ...result.flows.map((row) => row[i]),
              ]),
            )
          : "")
      : "") +
      "<h3>Offered blocks · MW</h3>" +
      table(
        ["ID", "MAR", "Q1", "Q2", "Q3", "Q4"],
        a.profiles.map((row, j) => [
          blockName(j),
          num(100 * a.minimums[j]) + "%",
          ...row,
        ]),
      ) +
      (result?.state === "ok"
        ? "<h3>Accepted blocks · MW</h3>" +
          table(
            ["ID", "Share", "Q1", "Q2", "Q3", "Q4"],
            result.awards.map((v, j) => [
              blockName(j),
              num(v.fraction * 100) + "%",
              ...v.mw.map(num),
            ]),
          ) +
          "<h3>Block margins · full hour</h3>" +
          table(
            ["ID", "MWh", "Margin"],
            result.awards.map((v, j) => [
              blockName(j),
              num(v.mw.reduce((x, y) => x + y, 0) / 4),
              money(v.margin),
            ]),
          ) +
          "<p>Each quarter contributes accepted MWh times the difference between zonal price and offer price. Figures are rounded for display.</p>"
        : "") +
      "<h3>Demand · MW</h3>" +
      table(
        ["Zone", "12:00", ":15", ":30", ":45"],
        Object.entries(a.loads).map(([z, m]) => [
          z,
          ...a.factors.map((f) => num(f * m)),
        ]),
      ) +
      "<h3>Divisible supply</h3><p>Available in each quarter. The engine can use any fraction of each offer.</p>" +
      table(["Zone", "MW", "€/MWh"], a.simple) +
      (result?.state === "ok"
        ? "<h3>Accepted divisible supply · MW</h3>" +
          table(
            ["Zone", "€/MWh", "Q1", "Q2", "Q3", "Q4"],
            a.simple.map(([z, , bid], i) => [
              z,
              money(bid),
              ...result.simpleMW[i].map(num),
            ]),
          ) +
          "<p>A zero means that offer supplied no power in that quarter. A partially used quarter-hour offer sets the local price.</p>"
        : "") +
      (a.links.length
        ? "<h3>Lines · both directions</h3>" +
          table(["From", "To", "MW limit"], a.links)
        : "") +
      "<p>All demand bids are priced at €300/MWh. A selected block runs at one fraction of its offered profile, from its MAR to 100%. Multiply MW by 0.25 to get MWh per quarter.</p>",
  );
}
function learn() {
  track("open-learn", "Open learn");
  modal(
    "How to play",
    "<h3>01 · Pick your blocks</h3><p>Accept any combination, including none. The minimum acceptance ratio (MAR) belongs to the offer. If you select a block, the engine chooses a share between its MAR and 100%. A 50 MW block with a 50% MAR can deliver 25 to 50 MW. The same share applies to every quarter, even when the offered power changes. The Simple offers table lists the remaining supply. Cheaper divisible offers normally run first, subject to the grid.</p><h3>02 · Clear the market</h3><p>Supply and net imports must meet local demand every quarter. Arrows show power flows in MW. After a successful clearing, orange marks full lines. For invalid selections it highlights a conflict. Congestion can make prices differ between zones.</p><h3>03 · Check the price</h3><p>A partly accepted simple quarter-hour offer sets its local price in these auctions. For a selected block the simulator requires a nonnegative margin across the hour, weighted by accepted energy. A block can lose money in one quarter and recover it in another. A profitable block can still be rejected.</p><h3>04 · Beat your score</h3><p>Welfare equals the value of demand served minus the offered cost of accepted supply. The score is the percentage of the best achievable welfare, rounded down to a whole number out of 100. Only your highest score counts. Retry freely or reveal the best solution to advance without earning extra points.</p><h3>What about the PUN?</h3><p>Since January 2025, GME has calculated the PUN Index after market clearing for each market time unit. It averages Italian zonal prices, weighting each zone by the volume of accepted purchases from zonal withdrawal portfolios.</p><p>In this game, your goal is to maximize social welfare, not to minimize the PUN Index.</p><p><a href='https://www.mercatoelettrico.org/Portals/0/Documents/it-IT/20250101DTF25MPE.pdf#page=2' target='_blank' rel='noopener noreferrer'>GME calculation rules: DTF 25 MPE (PDF, in Italian)</a></p>",
  );
}
function engine() {
  track("open-engine", "Open engine");
  modal(
    "About the Engine",
    "<p><a href='https://github.com/adisarno'>adisarno</a> built the game using an independent simulator of Italy's day-ahead electricity market.</p><h3>What the engine checks</h3><p>The engine checks that supply and demand balance in each zone, flows stay within transmission limits and selected blocks meet their minimum acceptance ratios. It also checks that zonal prices are consistent with the accepted offers.</p><p>The best dispatch maximizes social welfare while meeting these rules. Different block selections can tie for the highest welfare.</p><h3>Game map and operational network</h3><p>The map is a synthetic teaching diagram; its links are illustrative. Corsica is not drawn, but it is represented in the operating simulator's zonal network. SAPEI is represented by SARD-CSUD. The commercial SACOI route is SARD-CORS-CNOR; there is no direct SARD-CNOR link. SARD-COAC is a separate zonal link. GME's limits connect market zones; this is not a physical model of every cable, converter or AC/DC flow. <a href='https://gme.mercatoelettrico.org/Portals/0/Documents/en-US/20240311MGPreportsettimanale10En.pdf#page=3' target='_blank' rel='noopener noreferrer'>GME source</a>.</p><h3>How the simulator handles cross-border flows</h3>" +
      "<p>In <strong>fixed mode</strong>, the simulator takes observed imports and exports as inputs and determines flows between Italian zones.</p>" +
      "<p>In <strong>endogenous mode</strong>, the simulator determines imports and exports within transmission limits. It uses fixed foreign day-ahead prices for the coupled part of trade with France, Austria, Slovenia and Greece. It also considers buy and sell orders that GME publishes for virtual zones representing cross-border trade.</p>" +
      "<h3>GME benchmark · Fixed cross-border flows</h3>" +
      "<p>The simulator replayed 696 market days in 2025–2026 using published GME bids and offers, with observed cross-border exchanges held fixed. The table compares simulated prices and internal flows with published GME results across 47,163 delivery intervals, seven Italian zones and six internal links.</p>" +
      table(
        ["Market outcome", "MAE", "RMSE"],
        [
          ["PUN Index (€/MWh)", "0.0280", "0.3152"],
          ["Zonal prices (€/MWh)", "0.0424", "1.3969"],
          ["Net internal flows (MW)", "5.370", "37.739"],
        ],
      ) +
      "<p>MAE measures the average absolute error. RMSE gives more weight to larger errors. Each matched observation counts equally.</p>" +
      "<h3>What the game shows</h3><p>The game illustrates selected market-clearing rules through synthetic auctions across Italy's seven bidding zones. It models domestic exchanges only and does not reproduce the full European market coupling algorithm.</p><h3>Privacy</h3><p>Scores and a first-play flag stay in this browser when local storage is available. The game uses <a href='https://www.goatcounter.com/help/privacy' target='_blank' rel='noopener noreferrer'>GoatCounter</a> to count visits, LinkedIn referrals, game actions, submitted block selections, outcome types, completions, score bands and perfect scores. GoatCounter receives connection data such as your IP address and browser type. The game sends no player ID or clipboard contents. Player counts are estimates. The game works with analytics blocked.</p>",
  );
}
const actions = {
  home,
  learn,
  engine,
  levels,
  book,
  finish,
  start: () =>
    completed()
      ? finish()
      : start(auctions.findIndex((_, i) => !records[i]?.done)),
  clear: () => {
    result = a.results[key];
    if (result.conflict && result.conflict.excess[q] <= 0)
      q = result.conflict.excess.indexOf(Math.max(...result.conflict.excess));
    const best = a.results[winners[index]].welfare;
    trackAttempt(result.state === "ok" && result.welfare === best);
    if (result.state === "ok")
      save(Math.floor((100 * result.welfare) / best), result.welfare === best);
    render();
  },
  retry: () => {
    trackLevel("retry", "Retry");
    if (shown) key = "0".repeat(a.blocks.length);
    result = null;
    shown = false;
    render();
  },
  reveal: () => {
    trackLevel("reveal", "Show solution");
    key = winners[index];
    result = a.results[key];
    shown = true;
    save(0, true);
    render();
  },
  advance: () => (index === 5 ? finish() : start(index + 1)),
  prev: () => quarter(-1),
  next: () => quarter(1),
  copy: async () => {
    const field = $("textarea");
    field.select();
    let ok = false;
    try {
      await navigator.clipboard.writeText(field.value);
      ok = true;
    } catch {
      try {
        ok = document.execCommand("copy");
      } catch {}
    }
    if (ok) track("copy-score", "Score copied");
    $("#notice").textContent = ok
      ? "Result copied. Paste it into your LinkedIn post."
      : "Select the text and copy it manually.";
  },
  share: () => {
    track("share-linkedin", "LinkedIn share clicked");
    window.open(
      "https://www.linkedin.com/sharing/share-offsite/?url=" +
        encodeURIComponent(location.href.split("#")[0]),
      "_blank",
      "noopener,noreferrer",
    );
  },
};
function quarter(step) {
  q = (q + step + 4) % 4;
  index < 0 ? draw() : render();
}
document.addEventListener("click", (event) => {
  const el = event.target.closest("button,a");
  if (!el) return;
  const { block, level, action } = el.dataset;
  if (block !== undefined && !result) {
    const j = Number(block);
    key = key.slice(0, j) + (key[j] === "1" ? "0" : "1") + key.slice(j + 1);
    render();
    $('[data-block="' + j + '"]').focus({ preventScroll: true });
    return;
  }
  const id = action || el.hash?.slice(1);
  if (level === undefined && !Object.hasOwn(actions, id)) return;
  event.preventDefault();
  if (!["copy", "share"].includes(id)) $("dialog").close();
  if (level !== undefined) start(Number(level));
  else actions[id]();
});
home();
track("/can-you-clear-it/", "Can You Clear It?", false);
loadPlayerCount();
