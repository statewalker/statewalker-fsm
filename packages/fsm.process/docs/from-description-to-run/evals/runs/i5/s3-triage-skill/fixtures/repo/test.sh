#!/bin/sh
# Tests: node assertions on src/.
set -e
node -e 'import("./src/dates.js").then(({parseDate})=>{const d=parseDate("2026-01-02T10:00:00+02:00");if(d.toISOString()!=="2026-01-02T08:00:00.000Z"){console.error("FAIL dates: got "+d.toISOString());process.exit(1)}console.log("ok dates")})'
node -e 'import("./src/totals.js").then(({total})=>{const t=total([1,2]);if(t!==3){console.error("FAIL totals");process.exit(1)}console.log("ok totals")})'
