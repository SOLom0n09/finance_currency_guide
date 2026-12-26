import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { NAMES, TOP, DOMINANT, STORIES, CALM } from "./data.js";
import "./style.css";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TOP_COLORS = {
  kwd: "#b3213a", bhd: "#1b7f79", omr: "#c5801a", jod: "#4353a8", gbp: "#8b3d7a",
};
const DOMINANT_COLORS = {
  usd: "#b3213a", eur: "#1b7f79", jpy: "#c5801a", gbp: "#4353a8", cny: "#8b3d7a",
};
// A separate colour combo for the materials chart, not the same set as part 4.
const MATERIAL_COLORS = {
  gold: "#b27a00", silver: "#3f86a0", platinum: "#5e5a8f", diamond: "#d1437a",
};
// Diamonds have no exchange price. This is one public reference point, shown as a flat sample guide.
const DIAMOND_REFERENCE = {
  price: 3733,
  asOf: "Dec 25, 2026",
  monthChange: -2.02,
  source: "StoneAlgo",
};
const MATERIALS = [
  { key: "gold", name: "Gold", unit: "/oz", color: MATERIAL_COLORS.gold },
  { key: "silver", name: "Silver", unit: "/oz", color: MATERIAL_COLORS.silver },
  { key: "platinum", name: "Platinum", unit: "/oz", color: MATERIAL_COLORS.platinum },
  {
    key: "diamond", name: "Diamond", unit: "/stone", color: MATERIAL_COLORS.diamond,
    dashed: true, sample: true, legendName: "Diamond (sample guide)"
  },
];
const MATERIAL_DRIVERS = {
  gold: {
    up: "Gold often rises when the dollar weakens, interest rates are expected to fall, or nervous investors look for a safer place to keep money.",
    down: "Gold often falls when the dollar firms up, bond yields rise, or traders take profits after a strong run.",
    calm: "Gold mostly takes its cue from the dollar, interest rates and buying by central banks and investors.",
  },
  silver: {
    up: "Silver gets a lift from gold's mood and from factory demand, since it goes into solar panels and electronics. It also swings harder than gold.",
    down: "Silver drops faster than gold when traders get cautious. It is a smaller market and also tied to factory demand.",
    calm: "Silver usually follows gold but with bigger swings, plus extra demand from electronics and solar panels.",
  },
  platinum: {
    up: "Platinum is an industrial metal. It rises when car production and factory demand look better, or when supply from South Africa is disrupted.",
    down: "Platinum is used in car exhaust systems, so it falls when car sales or global growth look weaker. It trades in a small market, so moves can be sharp.",
    calm: "Platinum mostly follows the car industry and supply from South Africa, so it can be quiet and then jump.",
  },
};

// Plain-English guides to what usually moves each currency and the som.
// These are general reasons, not claims about the exact news behind a particular week.
const CURRENCY_DRIVERS = {
  usd: {
    up: "A stronger dollar often comes from higher US interest rates, a strong US economy, or nervous markets where investors rush into the dollar for safety.",
    down: "A weaker dollar often comes when US interest rates are expected to fall, when the US economy slows, or when investors feel brave enough to move money into other currencies.",
    calm: "The dollar usually reacts to US interest rates, inflation and how nervous or calm global markets feel.",
  },
  eur: {
    up: "The euro tends to rise when the European Central Bank is seen raising rates, when the eurozone economy looks better, or when the dollar is weakening.",
    down: "The euro tends to fall when eurozone growth worries grow, when energy or political worries hit Europe, or when the dollar is strong.",
    calm: "The euro mostly follows European Central Bank policy and how the eurozone economy is doing compared with the US.",
  },
  jpy: {
    up: "The yen tends to rise when Japanese interest rates go up, when global markets get nervous and money comes home to Japan, or when the dollar weakens.",
    down: "The yen tends to fall when Japanese rates stay very low, when investors borrow cheap yen to buy higher-yielding assets, or when the dollar is strong.",
    calm: "The yen is usually driven by Bank of Japan policy, the interest rate gap with the US, and safe-haven flows when markets get nervous.",
  },
  gbp: {
    up: "The pound tends to rise when the Bank of England is expected to keep rates high, when UK inflation stays sticky, or when the dollar weakens.",
    down: "The pound tends to fall when UK growth looks weak, when the Bank of England is expected to cut rates, or when the dollar is strong.",
    calm: "The pound mostly follows Bank of England rate expectations, UK inflation and how the British economy is holding up.",
  },
  cny: {
    up: "The yuan tends to rise when China's exports and growth look better, when the central bank guides it higher, or when the dollar weakens.",
    down: "The yuan tends to fall when Chinese growth worries grow, when the central bank loosens policy, or when money leaves China for higher returns elsewhere.",
    calm: "The yuan is managed by the People's Bank of China in a tight daily band, so it usually moves slowly against the dollar.",
  },
};
const SOM_DRIVERS = {
  up: "When the dollar buys fewer som, the som is strengthening. That can happen when exports, remittances or gold sales bring in more foreign currency, or when the central bank tightens the market.",
  down: "When the dollar buys more som, the som is weakening. That can happen when imports rise, when fewer dollars come in from exports and remittances, or when the central bank lets the currency drift.",
  calm: "The som is managed by Uzbekistan's central bank. It usually drifts slowly, shaped by exports, remittances from workers abroad, gold sales and central bank policy.",
};
const DIAMOND_DRIVER = "Diamonds have no single exchange price. Each stone is different, and lab-grown stones have added a lot of cheaper supply, which has been a drag on natural diamond prices in recent years.";

const fmt = n => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", {
  maximumFractionDigits: n >= 100 ? 0 : n >= 1 ? 3 : 6
});
const fmtFine = n => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", {
  minimumFractionDigits: 4, maximumFractionDigits: 4
});
const prettyDate = s => {
  const [y, m, d] = s.split("-");
  return `${MONTHS[+m - 1]} ${+d}, ${y}`;
};
const shortDate = s => {
  const [, m, d] = s.split("-");
  return `${MONTHS[+m - 1]} ${+d}`;
};
const signedPct = n => `${n > 0 ? "+" : ""}${n.toFixed(2)}%`;
const usdFmt = n => "$" + (Number.isFinite(n) ? n : 0).toLocaleString("en-US", {
  minimumFractionDigits: n >= 1000 ? 0 : 2,
  maximumFractionDigits: n >= 1000 ? 0 : 2
});

// How much one unit of `from` is worth in `to`
const price = (week, from, to) => week.rates[to] / week.rates[from];
const series = (weeks, from, to) => weeks.map(w => price(w, from, to));
const change = values => (values.at(-1) / values[0] - 1) * 100;
const swing = values => ((Math.max(...values) - Math.min(...values)) / values[0]) * 100;

function Change({ values }) {
  const c = change(values);
  return <span className={c >= 0 ? "up" : "down"}>{c >= 0 ? "up" : "down"} {Math.abs(c).toFixed(2)}%</span>;
}

// Small reusable line chart with a light area fill, grid and end dot
function Line({ values, label, color = "var(--crimson)" }) {
  const W = 240, H = 76, left = 8, right = 8, top = 10, bottom = 66;
  const min = Math.min(...values);
  const range = Math.max(...values) - min;
  const xy = values.map((v, i) => [
    values.length === 1 ? W / 2 : left + (i / (values.length - 1)) * (W - left - right),
    range ? bottom - ((v - min) / range) * (bottom - top) : (top + bottom) / 2
  ]);
  const pts = xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = xy.length > 1
    ? `${xy[0][0].toFixed(1)},${bottom} ${pts} ${xy.at(-1)[0].toFixed(1)},${bottom}`
    : "";
  const last = xy.at(-1);

  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {[top, (top + bottom) / 2, bottom].map(y => (
        <line key={y} x1={left} x2={W - right} y1={y} y2={y} className="spark-grid" />
      ))}
      {area && <polygon points={area} fill={color} opacity="0.1" />}
      {xy.length > 1 && <polyline points={pts} fill="none" stroke={color} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />}
      <circle cx={last[0]} cy={last[1]} r="3.4" fill={color} stroke="#fff" strokeWidth="1.5" />
    </svg>
  );
}

function Converter({ weeks }) {
  const [amount, setAmount] = useState("100");
  const [from, setFrom] = useState("usd");
  const [to, setTo] = useState("uzs");
  const [startWeek, setStartWeek] = useState(0);
  const [endWeek, setEndWeek] = useState(weeks.length - 1);

  const amountValue = Math.max(0, Number(amount) || 0);
  const range = weeks.slice(startWeek, endWeek + 1);
  const rates = series(range, from, to);
  const startRate = rates[0];
  const endRate = rates.at(-1);
  const startDay = range[0].date;
  const endDay = range.at(-1).date;
  const move = change(rates);
  const low = Math.min(...rates);
  const high = Math.max(...rates);
  const sw = swing(rates);

  const select = (value, set, label) => (
    <label>{label}
      <select value={value} onChange={e => set(e.target.value)}>
        {Object.keys(NAMES).map(c => <option key={c} value={c}>{NAMES[c]}</option>)}
      </select>
    </label>
  );

  function pickStart(value) {
    setStartWeek(value);
    if (value > endWeek) setEndWeek(value);
  }
  function pickEnd(value) {
    setEndWeek(value);
    if (value < startWeek) setStartWeek(value);
  }

  return (
    <section>
      <h2>1. Convert money</h2>
      <div className="row">
        <label>Amount
          <input type="number" min="0" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} />
        </label>
        {select(from, setFrom, "From")}
        {select(to, setTo, "To")}
      </div>
      <p className="result">{fmt(amountValue * endRate)} {NAMES[to]}</p>
      <p className="sub-result">
        At the start of the period ({prettyDate(startDay)}) it would be {fmt(amountValue * startRate)} {NAMES[to]}.
      </p>

      <div className="range-row">
        <label>
          <span>Start week: <b>{prettyDate(startDay)}</b></span>
          <input type="range" min="0" max={weeks.length - 1} value={startWeek} onChange={e => pickStart(+e.target.value)} />
        </label>
        <label>
          <span>End week: <b>{prettyDate(endDay)}</b></span>
          <input type="range" min="0" max={weeks.length - 1} value={endWeek} onChange={e => pickEnd(+e.target.value)} />
        </label>
      </div>
      <p className="hint">Drag the two sliders to choose the time you want to look at.</p>

      <div className="fluct">
        <div className="fluct-head">
          <div>
            <span className="hand-label">Price move for your chosen time</span>
            <h3>1 {NAMES[from]} in {NAMES[to]}</h3>
          </div>
          <span className={`move-pill ${move >= 0 ? "up" : "down"}`}>{signedPct(move)}</span>
        </div>
        <Line values={rates} label={`${NAMES[from]} in ${NAMES[to]} from ${startDay} to ${endDay}`} color="var(--crimson)" />
        <div className="stats">
          <div><small>Start</small><b>{fmt(startRate)}</b></div>
          <div><small>End</small><b>{fmt(endRate)}</b></div>
          <div><small>Lowest</small><b>{fmt(low)}</b></div>
          <div><small>Highest</small><b>{fmt(high)}</b></div>
          <div><small>Swing</small><b>{sw.toFixed(2)}%</b></div>
        </div>
      </div>

      <p className="note">Quick heads up: this won't match your bank exactly. Rates move during the day and banks add their own fees or markups. Check with your bank before you actually exchange money.</p>
    </section>
  );
}

function Stories({ weeks }) {
  const now = weeks.at(-1);
  const ranked = TOP
    .map(c => ({ c, usd: price(now, c, "usd") }))
    .sort((a, b) => b.usd - a.usd);

  return (
    <section>
      <h2>2. The most valuable currencies</h2>
      <p>These five are some of the currencies worth the most per unit, ranked by how many US dollars one of them buys right now. It is only about the price of one unit, not about which country is richer or stronger.</p>

      <h3 className="subhead">First, the ranking</h3>
      <ol className="top-list">
        {ranked.map(({ c, usd }, i) => (
          <li key={c} style={{ "--c": TOP_COLORS[c] }}>
            <span className="top-num">{i + 1}</span>
            <span className="top-name">{NAMES[c]}</span>
            <span className="top-val">1 = ${fmt(usd)}</span>
          </li>
        ))}
      </ol>

      <h3 className="subhead">Now one by one</h3>
      <div className="story-grid">
        {ranked.map(({ c, usd }, i) => (
          <article className="story-card" key={c} style={{ "--c": TOP_COLORS[c] }}>
            <div className="story-head">
              <span className="badge">{i + 1}</span>
              <h3>{NAMES[c]}</h3>
              <span className="story-val">${fmt(usd)}</span>
            </div>
            <dl>
              <div><dt>Where and when</dt><dd>{STORIES[c].made}</dd></div>
              <div><dt>How it got strong</dt><dd>{STORIES[c].rose}</dd></div>
              <div><dt>Why it stays high</dt><dd>{STORIES[c].why}</dd></div>
              <div><dt>Worth knowing</dt><dd>{STORIES[c].more}</dd></div>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}

function Steady({ weeks }) {
  // worth more than a dollar and moved less than 1% over these weeks
  const all = TOP.map(c => ({ c, values: series(weeks, c, "usd") }));
  const list = all
    .filter(x => x.values.at(-1) > 1 && swing(x.values) < 1)
    .sort((a, b) => b.values.at(-1) - a.values.at(-1));
  const leftOut = all.filter(x => !list.includes(x));

  return (
    <section>
      <h2>3. High value, barely moves</h2>
      <p>Some currencies are <b>pegged</b>. That means the country's central bank promises to keep its currency at a fixed price in another currency, usually the US dollar. To keep that promise it buys and sells its own money when needed. That is why these lines look almost flat.</p>
      <div className="explain">
        <p><b>The rule for this list:</b> the currency has to be worth more than $1 and its value against the dollar had to move less than 1% over these weeks.</p>
        <p><b>How to read the graph:</b> the line shows what one unit is worth in dollars each week. Higher line means more dollars. A flat line means it barely changed.</p>
        <p><b>About the shape:</b> each mini graph is stretched to fit its own high and low, so a tiny wobble can look like a big jump. Check the swing number to see how small the whole range really is.</p>
      </div>

      {list.length === 0 && <p>Nothing fits that rule in this batch of data.</p>}
      {list.map(({ c, values }, i) => {
        const lo = Math.min(...values);
        const hi = Math.max(...values);
        return (
          <article className="steady-card" key={c} style={{ "--c": TOP_COLORS[c] }}>
            <div className="steady-info">
              <span className="rank-tag">#{i + 1} steadiest</span>
              <h3>{NAMES[c]}</h3>
              <p className="big">1 {c.toUpperCase()} = {fmt(values.at(-1))} USD</p>
              <div className="chips">
                <span className="chip">Change <Change values={values} /></span>
                <span className="chip">Swing {swing(values).toFixed(2)}%</span>
              </div>
              <p className="range-text">Lowest {fmtFine(lo)} / Highest {fmtFine(hi)} dollars</p>
              <p className="calm">{CALM[c]}</p>
            </div>
            <Line values={values} label={`${NAMES[c]} in dollars, week by week`} color={TOP_COLORS[c]} />
          </article>
        );
      })}

      {leftOut.length > 0 && (
        <p className="muted">
          Not on this list because they moved more than 1%: {leftOut.map(x => `${NAMES[x.c]} (${swing(x.values).toFixed(2)}% swing)`).join(", ")}.
        </p>
      )}

      <p className="note">Steady against the dollar doesn't mean safe for you. If you think in som, these move whenever the dollar moves, pegs can break, and fees or interest on som deposits can matter more. Not financial advice.</p>
    </section>
  );
}

function describeMove(pct) {
  const size = Math.abs(pct);
  const up = pct >= 0;
  if (size < 0.15) return `It barely moved this week (${signedPct(pct)}).`;
  if (size < 0.75) return `It edged ${up ? "up" : "down"} ${size.toFixed(2)}% from last week.`;
  if (size < 3) return `It ${up ? "rose" : "fell"} ${size.toFixed(2)}% from last week.`;
  return `It ${up ? "jumped" : "dropped"} ${size.toFixed(2)}% in a week, which is a big move.`;
}

function moveStreak(values, i) {
  const up = values[i] >= values[i - 1];
  let count = 1;
  for (let j = i - 1; j > 0; j--) {
    if ((values[j] >= values[j - 1]) === up) count++;
    else break;
  }
  return { count, up };
}

function biggestWeeklyIndex(values) {
  const moves = values.slice(1).map((v, k) => v / values[k] - 1);
  return moves.reduce((best, v, k) => (Math.abs(v) > Math.abs(moves[best]) ? k : best), 0);
}

function somSideText(somPct) {
  return somPct >= 0
    ? `the dollar rose ${somPct.toFixed(2)}% against the som, which means the som weakened`
    : `the dollar fell ${Math.abs(somPct).toFixed(2)}% against the som, which means the som strengthened`;
}

// Explain one week of the currencies chart using only what the numbers can show.
function currencyWeekStory(d, somMove, allMoves, i) {
  const name = NAMES[d.c];
  if (i === 0) {
    return {
      story: "This is the first week in the chart, so it is the starting point for every line.",
      why: d.c === "usd" ? `${CURRENCY_DRIVERS.usd.calm} ${SOM_DRIVERS.calm}` : CURRENCY_DRIVERS[d.c].calm,
    };
  }

  const inSom = (d.values[i] / d.values[i - 1] - 1) * 100;
  const own = d.c === "usd" ? null : (d.usdValues[i] / d.usdValues[i - 1] - 1) * 100;
  const parts = [describeMove(inSom)];

  if (Math.abs(inSom) >= 0.15) {
    const sorted = [...allMoves].sort((a, b) => b.move - a.move);
    const rank = sorted.findIndex(m => m.c === d.c);
    const best = sorted[0].move;
    const worst = sorted.at(-1).move;
    if (rank === 0) {
      parts.push(best < 0 ? "All five fell this week, and this was the smallest fall." : "That was the biggest weekly gain of the five.");
    } else if (rank === sorted.length - 1) {
      parts.push(worst >= 0 ? "All five rose this week, and this was the smallest gain." : "That was the biggest weekly fall of the five.");
    }
  }

  let why;
  if (d.c === "usd") {
    if (Math.abs(somMove) < 0.15) {
      parts.push("The dollar and the som barely moved against each other.");
      why = `${CURRENCY_DRIVERS.usd.calm} ${SOM_DRIVERS.calm}`;
    } else {
      parts.push(`All of this line comes from the dollar-som rate: ${somSideText(somMove)}.`);
      why = somMove >= 0 ? SOM_DRIVERS.down : SOM_DRIVERS.up;
    }
    return { story: parts.join(" "), why };
  }

  const ownBig = Math.abs(own) >= 0.15;
  const somBig = Math.abs(somMove) >= 0.15;
  const theName = name === "Euro" ? "the euro" : "the " + name;

  if (ownBig && !somBig) {
    parts.push(`Almost all of this came from ${theName} itself: it ${own >= 0 ? "rose" : "fell"} ${Math.abs(own).toFixed(2)}% against the dollar, while the dollar-som rate barely changed.`);
    why = own >= 0 ? CURRENCY_DRIVERS[d.c].up : CURRENCY_DRIVERS[d.c].down;
  } else if (!ownBig && somBig) {
    parts.push(`${name} barely moved against the dollar. Almost all of this came from the som side: ${somSideText(somMove)}.`);
    why = "The som is the main driver here. The US dollar card explains what usually moves the som.";
  } else if (ownBig && somBig) {
    const sameWay = (own >= 0) === (somMove >= 0);
    if (sameWay) {
      parts.push(`Both sides pushed the same way: ${theName} ${own >= 0 ? "rose" : "fell"} ${Math.abs(own).toFixed(2)}% against the dollar, and ${somSideText(somMove)}.`);
    } else {
      parts.push(`The two sides pulled against each other: ${theName} ${own >= 0 ? "rose" : "fell"} ${Math.abs(own).toFixed(2)}% against the dollar, while ${somSideText(somMove)}. They partly cancelled out.`);
    }
    why = Math.abs(own) >= Math.abs(somMove)
      ? (own >= 0 ? CURRENCY_DRIVERS[d.c].up : CURRENCY_DRIVERS[d.c].down)
      : "The som is the bigger part of this move. The US dollar card explains what usually moves the som.";
  } else {
    parts.push("Neither the currency nor the dollar-som rate moved much this week.");
    why = CURRENCY_DRIVERS[d.c].calm;
  }

  return { story: parts.join(" "), why };
}

function CombinedChart({ weeks }) {
  const [hoverIndex, setHoverIndex] = useState(null);
  const W = 640, H = 310, L = 50, R = 628, T = 20, B = 262;

  const data = DOMINANT.map(c => {
    const values = series(weeks, c, "uzs");
    const usdValues = series(weeks, c, "usd");
    const first = values[0];
    const pct = values.map(v => (v / first - 1) * 100);
    return { c, values, usdValues, pct, color: DOMINANT_COLORS[c] };
  });

  const maxAbsRaw = Math.max(...data.flatMap(d => d.pct.map(Math.abs)), 0.5);
  const maxAbs = Math.max(1, Math.ceil(maxAbsRaw * 1.15));
  const y = v => T + (B - T) * ((maxAbs - v) / (maxAbs * 2));
  const x = i => (weeks.length === 1 ? (L + R) / 2 : L + (i / (weeks.length - 1)) * (R - L));
  const ticks = [maxAbs, maxAbs / 2, 0, -maxAbs / 2, -maxAbs];
  const labelIdx = weeks.length <= 2 ? [0, weeks.length - 1] : [0, Math.floor((weeks.length - 1) / 2), weeks.length - 1];
  const active = hoverIndex ?? weeks.length - 1;

  const usdSom = series(weeks, "usd", "uzs");
  const somMove = active === 0 ? 0 : (usdSom[active] / usdSom[active - 1] - 1) * 100;
  const allMoves = active === 0
    ? []
    : data.map(d => ({ c: d.c, move: (d.values[active] / d.values[active - 1] - 1) * 100 }));

  function handleMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const idx = Math.round(((px - L) / (R - L)) * (weeks.length - 1));
    setHoverIndex(Math.min(weeks.length - 1, Math.max(0, idx)));
  }

  return (
    <div className="combo-card">
      <div className="readout">
        <span className="readout-date">Week of {prettyDate(weeks[active].date)}</span>
        <span className="readout-hint">Hover or tap the chart to check another week</span>
      </div>
      <div className="chart-wrap">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="How five currencies changed against the Uzbek som, in percent"
          onPointerMove={handleMove}
          onPointerDown={handleMove}
          onPointerLeave={e => { if (e.pointerType === "mouse") setHoverIndex(null); }}
        >
          {ticks.map(t => (
            <g key={t}>
              <line x1={L} x2={R} y1={y(t)} y2={y(t)} className={t === 0 ? "axis-zero" : "grid-line"} />
              <text x={L - 8} y={y(t) + 4} textAnchor="end" className="axis-text">
                {t > 0 ? "+" : ""}{t.toFixed(1)}%
              </text>
            </g>
          ))}
          {labelIdx.map((i, k) => (
            <text
              key={i}
              x={x(i)}
              y={H - 12}
              textAnchor={k === 0 ? "start" : k === labelIdx.length - 1 ? "end" : "middle"}
              className="axis-text"
            >
              {shortDate(weeks[i].date)}
            </text>
          ))}

          {hoverIndex !== null && (
            <line x1={x(active)} x2={x(active)} y1={T} y2={B} className="hover-line" />
          )}

          {data.map(d => (
            <g key={d.c}>
              <polyline
                points={d.pct.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
                fill="none"
                stroke={d.color}
                strokeWidth="2.8"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <circle
                cx={x(active)}
                cy={y(d.pct[active])}
                r="4.6"
                fill={d.color}
                stroke="#fff"
                strokeWidth="2"
              />
            </g>
          ))}
        </svg>
      </div>

      <div className="legend">
        {data.map(d => (
          <div className="legend-item" key={d.c} style={{ "--c": d.color }}>
            <span className="swatch" />
            <div>
              <b>{NAMES[d.c]}</b>
              <small>
                {fmt(d.values[active])} som{" "}
                <span className={d.pct[active] >= 0 ? "up" : "down"}>{signedPct(d.pct[active])}</span>
              </small>
            </div>
          </div>
        ))}
      </div>

      <div className="happen">
        <div className="happen-head">
          <span className="hand-label">What this week shows</span>
          <span className="readout-hint">Each card compares with the week before</span>
        </div>
        <div className="happen-grid">
          {data.map(d => {
            const { story, why } = currencyWeekStory(d, somMove, allMoves, active);
            const weekMove = active === 0 ? null : (d.values[active] / d.values[active - 1] - 1) * 100;
            return (
              <article className="happen-card" key={d.c} style={{ "--c": d.color }}>
                <div className="happen-top">
                  <span className="swatch" />
                  <b>{NAMES[d.c]}</b>
                  <span className="happen-price">{fmt(d.values[active])} som</span>
                </div>
                {weekMove !== null && (
                  <p className="happen-move">
                    From last week: <span className={weekMove >= 0 ? "up" : "down"}>{signedPct(weekMove)}</span>
                  </p>
                )}
                <p className="happen-note">{story}</p>
                <p className="happen-why"><b>Why moves like this happen:</b> {why}</p>
              </article>
            );
          })}
        </div>
        <p className="muted">The legend percentages compare with the first week. These cards compare with the week before and give general reasons a currency moves. The numbers alone cannot tell us the exact news behind a particular week.</p>
      </div>
    </div>
  );
}

function Compare({ weeks }) {
  const now = weeks.at(-1);
  return (
    <section>
      <h2>4. The big five on one chart</h2>
      <p>Here are five widely used currencies, all priced in Uzbek som, drawn on the same graph. Each line starts at 0% in the first week, so you are comparing how much they moved, not their actual price. Different colours make them easy to tell apart. Hover over or tap a week to see how much each one moved and whether the push came from the currency itself or from the som.</p>

      <CombinedChart weeks={weeks} />

      <h3 className="subhead">And in numbers</h3>
      <div className="scroll">
        <table>
          <thead>
            <tr><th>1 unit of</th><th>USD</th><th>UZS</th><th>Gold, grams</th><th>Change vs USD</th><th>Swing</th></tr>
          </thead>
          <tbody>
            {TOP.map(c => {
              const values = series(weeks, c, "usd");
              return (
                <tr key={c}>
                  <th><span className="dot" style={{ background: TOP_COLORS[c] }} />{NAMES[c]}</th>
                  <td>{fmt(values.at(-1))}</td>
                  <td>{fmt(price(now, c, "uzs"))}</td>
                  <td>{fmt(price(now, c, "xau") * 31.1035)}</td>
                  <td><Change values={values} /></td>
                  <td>{swing(values).toFixed(2)}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="note">The gold column shows how many grams of gold one unit of each currency buys right now (1 troy ounce = 31.1035 grams). Change and swing in this table look at the five currencies from part 2 against the US dollar.</p>
    </section>
  );
}

function materialStory(d, values, i) {
  if (d.sample) {
    return {
      story: i === 0
        ? "This is the first week, so it is where the chart starts. The flat dashed line is a sample guide, not a weekly market price."
        : "There is no weekly diamond price to report, so this line stays flat on purpose. It is a sample guide, not a real quote.",
      why: `For reference, ${DIAMOND_REFERENCE.source} put the average listed price for a 1-carat natural diamond at ${usdFmt(DIAMOND_REFERENCE.price)} on ${DIAMOND_REFERENCE.asOf}, about ${Math.abs(DIAMOND_REFERENCE.monthChange).toFixed(2)}% lower over the month. ${DIAMOND_DRIVER}`,
    };
  }

  const driver = MATERIAL_DRIVERS[d.key];
  if (i === 0) {
    return {
      story: "This is the first week in the data, so it is where the chart starts.",
      why: driver.calm,
    };
  }

  const pct = (values[i] / values[i - 1] - 1) * 100;
  const size = Math.abs(pct);
  const up = pct >= 0;
  const parts = [describeMove(pct)];
  const streak = moveStreak(values, i);
  const biggest = biggestWeeklyIndex(values);

  if (streak.count >= 2 && size >= 0.2) parts.push(`That makes ${streak.count} weeks in a row moving ${up ? "up" : "down"}.`);
  else if (i - 1 === biggest && size >= 1) parts.push(`That was the biggest one-week ${up ? "rise" : "fall"} in this period.`);

  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const range = hi - lo;
  if (range > 0 && values[i] <= lo + range * 0.08) parts.push(`It is now near its lowest level in this period (${usdFmt(lo)}).`);
  else if (range > 0 && values[i] >= hi - range * 0.08) parts.push(`It is now near its highest level in this period (${usdFmt(hi)}).`);

  return {
    story: parts.join(" "),
    why: size >= 0.75 ? (up ? driver.up : driver.down) : driver.calm,
  };
}

function MaterialsChart({ weeks }) {
  const [hoverIndex, setHoverIndex] = useState(null);
  const W = 640, H = 310, L = 54, R = 628, T = 20, B = 262;

  const lines = MATERIALS.map(m => {
    const values = m.sample ? weeks.map(() => DIAMOND_REFERENCE.price) : weeks.map(w => w[m.key]);
    if (!values.every(v => Number.isFinite(v))) return null;
    const first = values[0];
    return { ...m, values, pct: values.map(v => (v / first - 1) * 100) };
  }).filter(Boolean);

  const maxAbsRaw = Math.max(...lines.flatMap(d => d.pct.map(Math.abs)), 0.5);
  const step = maxAbsRaw > 40 ? 20 : maxAbsRaw > 15 ? 5 : maxAbsRaw > 4 ? 2 : 1;
  const maxAbs = Math.max(step, Math.ceil(maxAbsRaw * 1.08 / step) * step);
  const y = v => T + (B - T) * ((maxAbs - v) / (maxAbs * 2));
  const x = i => (weeks.length === 1 ? (L + R) / 2 : L + (i / (weeks.length - 1)) * (R - L));
  const ticks = [maxAbs, maxAbs / 2, 0, -maxAbs / 2, -maxAbs];
  const labelIdx = weeks.length <= 2 ? [0, weeks.length - 1] : [0, Math.floor((weeks.length - 1) / 2), weeks.length - 1];
  const active = hoverIndex ?? weeks.length - 1;

  function handleMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const idx = Math.round(((px - L) / (R - L)) * (weeks.length - 1));
    setHoverIndex(Math.min(weeks.length - 1, Math.max(0, idx)));
  }

  return (
    <div className="combo-card">
      <div className="readout">
        <span className="readout-date">Week of {prettyDate(weeks[active].date)}</span>
        <span className="readout-hint">Hover or tap the chart to check another week</span>
      </div>
      <div className="chart-wrap">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="How gold, silver, platinum and diamond changed in percent"
          onPointerMove={handleMove}
          onPointerDown={handleMove}
          onPointerLeave={e => { if (e.pointerType === "mouse") setHoverIndex(null); }}
        >
          {ticks.map(t => (
            <g key={t}>
              <line x1={L} x2={R} y1={y(t)} y2={y(t)} className={t === 0 ? "axis-zero" : "grid-line"} />
              <text x={L - 8} y={y(t) + 4} textAnchor="end" className="axis-text">
                {t > 0 ? "+" : ""}{t.toFixed(1)}%
              </text>
            </g>
          ))}
          {labelIdx.map((i, k) => (
            <text
              key={i}
              x={x(i)}
              y={H - 12}
              textAnchor={k === 0 ? "start" : k === labelIdx.length - 1 ? "end" : "middle"}
              className="axis-text"
            >
              {shortDate(weeks[i].date)}
            </text>
          ))}

          {hoverIndex !== null && (
            <line x1={x(active)} x2={x(active)} y1={T} y2={B} className="hover-line" />
          )}

          {lines.map(d => (
            <g key={d.key}>
              <polyline
                points={d.pct.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
                fill="none"
                stroke={d.color}
                strokeWidth="2.8"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={d.dashed ? "7 5" : undefined}
              />
              <circle
                cx={x(active)}
                cy={y(d.pct[active])}
                r="4.6"
                fill={d.color}
                stroke="#fff"
                strokeWidth="2"
              />
            </g>
          ))}
        </svg>
      </div>

      <div className="legend legend-materials">
        {lines.map(d => (
          <div className={`legend-item${d.sample ? " is-sample" : ""}`} key={d.key} style={{ "--c": d.color }}>
            <span className="swatch" />
            <div>
              <b>{d.legendName || d.name}</b>
              <small>
                {d.sample ? (
                  <>{usdFmt(d.values[active])} reference</>
                ) : (
                  <>
                    {usdFmt(d.values[active])}{d.unit}{" "}
                    <span className={d.pct[active] >= 0 ? "up" : "down"}>{signedPct(d.pct[active])}</span>
                  </>
                )}
              </small>
            </div>
          </div>
        ))}
      </div>

      <div className="happen">
        <div className="happen-head">
          <span className="hand-label">What this week shows</span>
          <span className="readout-hint">Each card compares with the week before</span>
        </div>
        <div className="happen-grid">
          {lines.map(d => {
            const { story, why } = materialStory(d, d.values, active);
            const weekMove = d.sample || active === 0 ? null : (d.values[active] / d.values[active - 1] - 1) * 100;
            return (
              <article className={`happen-card${d.sample ? " is-sample" : ""}`} key={d.key} style={{ "--c": d.color }}>
                <div className="happen-top">
                  <span className="swatch" />
                  <b>{d.name}</b>
                  <span className="happen-price">{usdFmt(d.values[active])}{d.sample ? " guide" : d.unit}</span>
                </div>
                {weekMove !== null ? (
                  <p className="happen-move">
                    From last week: <span className={weekMove >= 0 ? "up" : "down"}>{signedPct(weekMove)}</span>
                  </p>
                ) : d.sample ? (
                  <p className="happen-move">Flat dashed line by design</p>
                ) : null}
                <p className="happen-note">{story}</p>
                <p className="happen-why">
                  <b>{d.sample ? "Why there is no weekly line:" : "Why moves like this happen:"}</b> {why}
                </p>
              </article>
            );
          })}
        </div>
        <p className="muted">The legend percentages compare with the first week. These cards compare with the week before and give general reasons prices move. They are not live news reports about that exact week.</p>
      </div>
    </div>
  );
}

function Metals() {
  const [weeks, setWeeks] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    fetch("/api/metals")
      .then(res => {
        if (!res.ok) throw new Error("bad response");
        return res.json();
      })
      .then(list => {
        if (!Array.isArray(list) || list.length < 2) throw new Error("bad data");
        if (alive) setWeeks(list);
      })
      .catch(() => {
        if (alive) setError("Couldn't load the metals data right now. Reload in a minute to try again.");
      });
    return () => { alive = false; };
  }, []);

  const lines = weeks ? MATERIALS.map(m => {
    const values = m.sample ? weeks.map(() => DIAMOND_REFERENCE.price) : weeks.map(w => w[m.key]);
    return values.every(v => Number.isFinite(v)) ? { ...m, values } : null;
  }).filter(Boolean) : [];
  const missing = weeks
    ? MATERIALS.filter(m => !m.sample && !weeks.every(w => Number.isFinite(w[m.key]))).map(m => m.name)
    : [];

  return (
    <section>
      <h2>5. Gold, silver, platinum and diamonds</h2>
      <p>This is the same idea as part 4, now with metals and a gem. Gold and silver come from the weekly currency snapshots. Platinum is the COMEX futures price. All three are in US dollars per troy ounce.</p>
      <p>Diamonds are the odd one out. They are not traded on an exchange, so there is no honest weekly price line to draw. The dashed line is a flat sample guide at {usdFmt(DIAMOND_REFERENCE.price)}, the average listed price {DIAMOND_REFERENCE.source} showed for a 1-carat natural diamond on {DIAMOND_REFERENCE.asOf}. It stays at 0% on purpose.</p>
      <p>Hover over or tap the chart to see how each week compares with the one before it, plus a plain-English note on what usually drives each asset.</p>

      {error && <p className="status-inline">{error}</p>}
      {!weeks && !error && <p className="status-inline">Loading metals and diamonds...</p>}

      {weeks && <>
        {missing.length > 0 && (
          <p className="status-inline">
            {missing.join(" and ")} did not load this time, so {missing.length > 1 ? "they are" : "it is"} left off the chart.
          </p>
        )}
        <MaterialsChart weeks={weeks} />

        <h3 className="subhead">And in numbers</h3>
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Asset</th><th>Now</th><th>First week</th><th>Change</th><th>Lowest</th><th>Highest</th><th>Swing</th></tr>
            </thead>
            <tbody>
              {lines.map(d => {
                if (d.sample) {
                  return (
                    <tr key={d.key}>
                      <th><span className="dot" style={{ background: d.color }} />{d.name}</th>
                      <td>{usdFmt(DIAMOND_REFERENCE.price)}</td>
                      <td>n/a</td>
                      <td><span className="sample-tag">Guide only</span></td>
                      <td>n/a</td>
                      <td>n/a</td>
                      <td>n/a</td>
                    </tr>
                  );
                }
                const nowVal = d.values.at(-1);
                const firstVal = d.values[0];
                const c = (nowVal / firstVal - 1) * 100;
                return (
                  <tr key={d.key}>
                    <th><span className="dot" style={{ background: d.color }} />{d.name}</th>
                    <td>{usdFmt(nowVal)}</td>
                    <td>{usdFmt(firstVal)}</td>
                    <td><span className={c >= 0 ? "up" : "down"}>{c >= 0 ? "up" : "down"} {Math.abs(c).toFixed(2)}%</span></td>
                    <td>{usdFmt(Math.min(...d.values))}</td>
                    <td>{usdFmt(Math.max(...d.values))}</td>
                    <td>{swing(d.values).toFixed(2)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="note">Gold, silver and platinum are in US dollars per troy ounce. Platinum comes from front-month COMEX futures, so it can differ a little from a spot quote. Diamond is only a sample reference: the average listed price for a 1-carat natural stone across all shapes, from StoneAlgo on Dec 25, 2026. The notes above give general reasons prices move, not live news reports.</p>
      </>}
    </section>
  );
}

function App() {
  const [weeks, setWeeks] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    fetch("/api/rates")
      .then(res => {
        if (!res.ok) throw new Error("bad response");
        return res.json();
      })
      .then(list => {
        if (!Array.isArray(list) || list.length < 2) throw new Error("bad data");
        if (alive) setWeeks(list);
      })
      .catch(() => {
        if (alive) setError("Couldn't get the rates. Check your internet and make sure the Node server is running, then reload.");
      });
    return () => { alive = false; };
  }, []);

  return (
    <main>
      <header className="masthead">
        <h1>Money notebook</h1>
        <p className="tagline">What your money is worth in other currencies, week by week.</p>
      </header>
      {!weeks ? <p className="status">{error || "Loading rates..."}</p> : <>
        <Converter weeks={weeks} />
        <Stories weeks={weeks} />
        <Steady weeks={weeks} />
        <Compare weeks={weeks} />
        <Metals />
        <p className="footer-note">Newest rates are from {weeks.at(-1).date}. Made for learning, not for trading.</p>
      </>}
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
