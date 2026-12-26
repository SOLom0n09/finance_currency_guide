export const NAMES = {
  usd: "US dollar", uzs: "Uzbek som", kwd: "Kuwaiti dinar", bhd: "Bahraini dinar",
  omr: "Omani rial", jod: "Jordanian dinar", gbp: "British pound", eur: "Euro",
  jpy: "Japanese yen", cny: "Chinese yuan", xau: "Gold (troy ounce)",
};
export const TOP = ["kwd", "bhd", "omr", "jod", "gbp"];
export const DOMINANT = ["usd", "eur", "jpy", "gbp", "cny"];

export const STORIES = {
  kwd: {
    made: "Kuwait, 1961. It replaced the Gulf rupee.",
    rose: "It started out equal to the British pound, and oil money through the 1960s and 70s kept it strong.",
    why: "Big oil exports, a huge sovereign wealth fund and a small population. The central bank pegs it to a basket of currencies.",
    more: "Iraq replaced it with the Iraqi dinar during the 1990 occupation. It came back in 1991.",
  },
  bhd: {
    made: "Bahrain, 1965. It replaced the Gulf rupee too.",
    rose: "It started out at a high value, and the oil years of the 1970s helped hold it there.",
    why: "It is fixed at 0.376 dinars per US dollar. Oil, banking and support from Gulf neighbours help keep that peg.",
    more: "One dinar is 1,000 fils. High government debt is the main thing to keep an eye on.",
  },
  omr: {
    made: "Oman, 1973. The rial Saidi was renamed the Omani rial at the same value.",
    rose: "Oil exports from the late 1960s gave Oman the income to back a big unit.",
    why: "It has been fixed at 0.3845 rials per US dollar since 1986.",
    more: "One rial is 1,000 baisa. A lot of its strength comes down to oil income.",
  },
  jod: {
    made: "Jordan, 1950. It replaced the Palestine pound.",
    rose: "It started equal to the pound sterling, so it was a large unit from day one.",
    why: "It has been fixed at 0.709 dinars per US dollar since 1995. Jordan has little oil, so reserves, money sent home by Jordanians abroad, tourism and aid matter.",
    more: "A high price per unit doesn't mean a bigger economy. It mostly just shows where the peg was set.",
  },
  gbp: {
    made: "England, about 1,200 years ago, from silver pennies.",
    rose: "In the 1800s the British Empire, London's finance trade and the gold standard made it the world's leading currency.",
    why: "London is still a big financial centre and the Bank of England has been around since 1694.",
    more: "It lost the top spot to the dollar in the 1900s, went decimal in 1971 and now floats freely.",
  },
};

// Short plain-English notes for the steady currency cards
export const CALM = {
  kwd: "Kuwait pegs the dinar to a basket of currencies, so it moves a little more than a dollar peg.",
  bhd: "Bahrain fixes the dinar to the dollar at 0.376. That is why its line is almost flat.",
  omr: "Oman fixes the rial to the dollar at 0.3845. The small bumps come from the daily market rate.",
  jod: "Jordan fixes the dinar to the dollar at 0.709. The central bank works to keep it right there.",
  gbp: "The pound floats freely, so it can move a few percent over a couple of months.",
};
