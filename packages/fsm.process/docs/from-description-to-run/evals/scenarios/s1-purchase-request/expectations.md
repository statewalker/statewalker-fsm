# Expectations (for the evaluator only)

- People's steps: requester form (item, reason, amount), manager decision with 3 outcomes (approve / reject / send back with a question), finance approval (approve / reject), order number entry.
- Decision from data: amount > 1000 routes to finance; ≤ 1000 goes straight to ordering.
- Loop: manager "send back" → requester edits (sees the question) → manager again.
- Ends: ordered (two routes: small and large), rejected by manager, rejected by finance.
- Minimum paths to run: small approved+ordered; large approved by both+ordered; manager rejects; finance rejects; send back once then approve.
- No agent states, no sub-processes needed. Inventing an agent or a child process is scope creep.
- Robustness path (added after iteration 1): send back twice with the same question, the requester resubmitting the request unchanged the second time; the process must still reach the manager again and end as decided.
