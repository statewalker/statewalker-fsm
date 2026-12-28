const DAY = 86400_000;
/** n working days after (or, below zero, before) a day in ms */
export const wd = (t, n) => {
  let x = t;
  for (let left = Math.abs(n); left > 0; ) {
    x += Math.sign(n) * DAY;
    if (new Date(x).getUTCDay() % 6 !== 0) left--;
  }
  return x;
};
