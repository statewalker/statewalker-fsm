import { total, formatTotal } from "../src/cart.js";
const check = (name, ok) => { console.log(`${ok ? "ok  " : "FAIL"} ${name}`); if (!ok) process.exitCode = 1; };
check("single item", total([{ price: 5 }]) === 5);
check("two decimals", formatTotal(15) === "15.00");
