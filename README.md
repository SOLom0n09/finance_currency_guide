# Money notebook

A small React + Node app I made for looking at currency rates week by week. You can convert between currencies, read short notes on some of the highest-valued ones, and see a few simple charts.

![Money notebook screenshot](docs/screenshot.png)

## What it does

- Pulls 13 weekly snapshots of exchange rates against the US dollar from the fawazahmed0 currency API.
- Converter for 11 currencies (including gold). Pick a start week and an end week to see how the price changed, plus the lowest, highest and swing for that time.
- A ranking of five high-value currencies first, then a short card for each one.
- A clearer look at the steady, pegged currencies with mini charts and plain-English notes on how to read them.
- One combined chart showing five big currencies against the Uzbek som in different colours, with a hover readout and a table underneath.
- The server keeps the rates in memory for 6 hours so reloading the page does not refetch everything.

## How to run it

You need Node.js 18 or newer and an internet connection for the rates.

On Windows, double click `run.bat`. The first time it installs the packages, builds the app and opens http://localhost:3001. Next time it starts faster.

Or in a terminal:

```
npm install
npm run build
npm start
```

Then open http://localhost:3001.

If you want to edit the code and see changes live:

```
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` requests to the Node server on port 3001.

No accounts, keys or setup files needed. The server uses port 3001 by default; set the `PORT` environment variable if you need a different one.

## About the numbers

- Rates are daily snapshots, not live trading prices. Your bank or a currency exchange will give you a different rate and add fees.
- "Swing" is the highest value minus the lowest value, divided by the first value, over the 13 snapshots. It is shown as a percentage.
- The data prices gold by the troy ounce, so the table multiplies by 31.1035 to show grams.
- A high value per unit does not mean the country has a strong economy. Several currencies are just pegged at a high number per dollar.
- I wrote the notes by hand from general history, they are not meant to be complete.

## Files

```
money-site/
├── server.js          Node server: rate snapshots, cache, serves the built app
├── run.bat            One-click launcher for Windows
├── index.html         Vite HTML entry
├── vite.config.js     Vite config with the /api proxy
├── src/
│   ├── main.jsx       React app, converter and charts
│   ├── data.js        Currency names and the short stories
│   └── style.css      Styles
├── docs/screenshot.png
└── .gitignore
```

It's a learning project, not financial advice.
