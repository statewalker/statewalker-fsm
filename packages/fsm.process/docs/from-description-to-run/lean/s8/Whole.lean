-- The two halves meet: children that keep TeamPart's promise are the children Onboarding assumes.
import Parent
import Child
open Fsm

/-- Children that ran to their ends, their writes one after the other in any order (each writes in one step). -/
inductive Ran : Shared → List Kid → Shared → Prop
  | nil (sh) : Ran sh [] sh
  | one {sh mid after} {kids : List Kid} (k : Kid) : k.item ∈ teams → (∀ x ∈ kids, x.item ≠ k.item) →
      k.status = "done" → TeamPromise k.item k.ended sh mid → Ran mid kids after → Ran sh (k :: kids) after

/-- No team's confirmation is a file of another team. -/
theorem apart {a b : String} (ha : a ∈ teams) (hb : b ∈ teams) (h : a ≠ b) : conf a ∉ own b := by
  simp only [teams, List.mem_cons, List.not_mem_nil, or_false] at ha hb
  rcases ha with rfl | rfl | rfl <;> rcases hb with rfl | rfl | rfl <;> first | exact absurd rfl h | decide

theorem Ran.others {before after : Shared} {kids : List Kid} (r : Ran before kids after) :
    ∀ t ∈ teams, (∀ k ∈ kids, k.item ≠ t) → after (conf t) = before (conf t) := by
  induction r with
  | nil => intros; rfl
  | one k hk _ _ c _ ih =>
    intro t ht no
    rw [ih t ht fun x hx => no x (.tail _ hx)]
    exact c.frame _ (apart ht hk (Ne.symm (no k (.head _))))

theorem Ran.children (p v) {before after : Shared} {kids : List Kid} (r : Ran before kids after)
    (started : ∀ t ∈ teams, before (conf t) = none → ∃ k ∈ kids, k.item = t) : Children p v before kids after := by
  have both : (∀ k ∈ kids, k.status = "done" → k.ended = "confirmed" → Held after (conf k.item)) ∧
      ∀ t ∈ teams, after (conf t) = before (conf t) ∨ Held after (conf t) := by
    clear started
    induction r with
    | nil => simp
    | one k hk far _ c rest ih =>
      have same := rest.others k.item hk far
      refine ⟨fun x hx hd he => ?_, fun t ht => ?_⟩
      · rcases List.mem_cons.mp hx with rfl | hx
        · obtain ⟨s, h, b⟩ := c.confirmed he; exact ⟨s, same.trans h, b⟩
        · exact ih.1 x hx hd he
      · by_cases e : t = k.item
        · subst e
          rcases c.ends with h | h
          · obtain ⟨s, h, b⟩ := c.confirmed h; exact .inr ⟨s, same.trans h, b⟩
          · exact .inl (same.trans (c.notConfirmed h))
        · rcases ih.2 t ht with h | h
          · exact .inl (h.trans (c.frame _ (apart ht hk e)))
          · exact .inr h
  exact ⟨started, both.1, both.2⟩

/-- One real run of the TeamPart chart that ended is one child that kept its promise. -/
theorem kept (t : TeamPart.TrimLaws) (p : TeamPart.Params) (hp : p.owner ∈ teams) (sh : Shared) (c : TeamPart.Cfg)
    (h : TeamPart.Reach p sh c) (e : c.at_ = .end_confirmed ∨ c.at_ = .end_notConfirmed) :
    TeamPromise p.owner (if c.at_ = .end_confirmed then "confirmed" else "notConfirmed") sh c.shared := by
  have k := TeamPart.keeps_promise t p hp sh c h
  rcases e with e | e
  · simpa [e] using k.1 e
  · simpa [e] using k.2 e

#print axioms Ran.children
#print axioms kept
