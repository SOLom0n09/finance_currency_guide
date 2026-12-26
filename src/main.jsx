import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { NAMES, TOP, DOMINANT, STORIES } from "./data.js";
import "./style.css";

const fmt = n => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", {
  maximumFractionDigits: n >= 100 ? 0 : n >= 1 ? 3 : 6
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

function Line({ values, label }) {
  const min = Math.min(...values);
  const range = Math.max(...values) - min;
  const pts = values.length > 1
    ? values.map((v, i) =>
        `${(i / (values.length - 1)) * 200},${range ? 55 - ((v - min) / range) * 50 : 30}`).join(" ")
    : "";
  return <svg viewBox="0 0 200 60" role="img" aria-label={label}><polyline points={pts} /></svg>;
}

function Converter({ weeks }) {
  const [amount, setAmount] = useState("100");
  const [from, setFrom] = useState("usd");
  const [to, setTo] = useState("uzs");
  const [weekIndex, setWeekIndex] = useState(weeks.length - 1);
  const amountValue = Math.max(0, Number(amount) || 0);
  const week = weeks[weekIndex];

  const select = (value, set, label) => (
    <label>{label}
      <select value={value} onChange={e => set(e.target.value)}>
        {Object.keys(NAMES).map(c => <option key={c} value={c}>{NAMES[c]}</option>)}
      </select>
    </label>
  );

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
      <p className="result">{fmt(amountValue * price(week, from, to))} {NAMES[to]}</p>
      <label>Rates from the week of {week.date}
        <input type="range" min="0" max={weeks.length - 1} value={weekIndex} onChange={e => setWeekIndex(+e.target.value)} />
      </label>
      <p className="note">Quick heads up: this won't match your bank exactly. Rates move during the day and banks add their own fees or markups. Check with your bank before you actually exchange money.</p>
    </section>
  );
}

function Stories() {
  return (
    <section>
      <h2>2. Currencies worth a lot per unit</h2>
      <p>These are some of the most expensive currencies in the world. It means one unit buys a lot of dollars, not that the country is richer or stronger. Click one to open its story.</p>
      {TOP.map((c, n) => (
        <details key={c} open={n === 0}>
          <summary>{NAMES[c]}</summary>
          <p><b>Where and when:</b> {STORIES[c].made}</p>
          <p><b>How it got strong:</b> {STORIES[c].rose}</p>
          <p><b>Why it stays high:</b> {STORIES[c].why}</p>
          <p><b>Worth knowing:</b> {STORIES[c].more}</p>
        </details>
      ))}
    </section>
  );
}

function Steady({ weeks }) {
  // worth more than a dollar and moved less than 1% over these weeks
  const list = TOP.map(c => ({ c, values: series(weeks, c, "usd") }))
    .filter(x => x.values.at(-1) > 1 && swing(x.values) < 1)
    .sort((a, b) => b.values.at(-1) - a.values.at(-1));

  return (
    <section>
      <h2>3. High value, barely moves</h2>
      <p>Worth more than a dollar and moved less than 1% against the dollar during these weeks.</p>
      {list.length === 0 && <p>Nothing fits that rule in this batch of data.</p>}
      {list.map(({ c, values }) => (
        <div className="steady" key={c}>
          <div>
            <h3>{NAMES[c]}</h3>
            1 = {fmt(values.at(-1))} USD<br />widest swing {swing(values).toFixed(2)}%
          </div>
          <Line values={values} label={`${NAMES[c]} in dollars, week by week`} />
        </div>
      ))}
      <p className="note">Steady against the dollar doesn't mean safe for you. If you think in som, these move whenever the dollar moves, pegs can break, and fees or interest on som deposits can matter more. Not financial advice.</p>
    </section>
  );
}

function Compare({ weeks }) {
  const now = weeks.at(-1);
  return (
    <section>
      <h2>4. Compare them</h2>
      <p>Five widely used currencies, priced in Uzbek som. Each graph has its own scale, so look at the percentages instead of the line height.</p>
      <div className="graphs">
        {DOMINANT.map(c => {
          const values = series(weeks, c, "uzs");
          return (
            <figure key={c}>
              <figcaption><b>{NAMES[c]}</b><br />{fmt(values.at(-1))} som, <Change values={values} /></figcaption>
              <Line values={values} label={`${NAMES[c]} in som`} />
            </figure>
          );
        })}
      </div>

      <h3>The five from part 2, in one table</h3>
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
                  <th>{NAMES[c]}</th>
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
      <p className="note">The gold column shows how many grams of gold one unit of each currency buys right now (1 troy ounce = 31.1035 grams).</p>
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
      <h1>Money notebook</h1>
      <p>What your money is worth in other currencies, week by week.</p>
      {!weeks ? <p>{error || "Loading rates..."}</p> : <>
        <Converter weeks={weeks} />
        <Stories />
        <Steady weeks={weeks} />
        <Compare weeks={weeks} />
        <p>Newest rates are from {weeks.at(-1).date}.</p>
      </>}
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
