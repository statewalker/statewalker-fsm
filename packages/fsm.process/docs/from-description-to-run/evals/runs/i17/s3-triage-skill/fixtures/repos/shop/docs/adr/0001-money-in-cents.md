# ADR 0001: money is integer cents

Status: accepted

All amounts are integer cents. Any fractional result (a line total, a discount) is rounded to whole cents in one place (`src/round.js`).
