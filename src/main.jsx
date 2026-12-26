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

function CombinedChart({ weeks }) {
  const [hoverIndex, setHoverIndex] = useState(null);
  const W = 640, H = 310, L = 50, R = 628, T = 20, B = 262;

  const data = DOMINANT.map(c => {
    const values = series(weeks, c, "uzs");
    const first = values[0];
    const pct = values.map(v => (v / first - 1) * 100);
    return { c, values, pct, color: DOMINANT_COLORS[c] };
  });

  const maxAbsRaw = Math.max(...data.flatMap(d => d.pct.map(Math.abs)), 0.5);
  const maxAbs = Math.max(1, Math.ceil(maxAbsRaw * 1.15));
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
        <span className="readout-date">{prettyDate(weeks[active].date)}</span>
        <span className="readout-hint">Move your mouse over the chart to check other weeks</span>
      </div>
      <div className="chart-wrap">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="How five currencies changed against the Uzbek som, in percent"
          onMouseMove={handleMove}
          onMouseLeave={() => setHoverIndex(null)}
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
    </div>
  );
}

function Compare({ weeks }) {
  const now = weeks.at(-1);
  return (
    <section>
      <h2>4. The big five on one chart</h2>
      <p>Here are five widely used currencies, all priced in Uzbek som, drawn on the same graph. Each line starts at 0% in the first week, so you are comparing how much they moved, not their actual price. Different colours make them easy to tell apart.</p>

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
        <p className="footer-note">Newest rates are from {weeks.at(-1).date}. Made for learning, not for trading.</p>
      </>}
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
