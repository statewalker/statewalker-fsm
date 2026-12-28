-- TeamPart keeps its contract, from its own chart alone; Onboarding is not looked at.
import Contract
import TeamPart
open Fsm
namespace TeamPart

/-- What is assumed of CEL's `trim` (JavaScript's): a line end added is taken away. -/
structure TrimLaws : Prop where
  line : ∀ s, trim (s ++ "\n") = trim s
  twice : ∀ s, trim (trim s) = trim s
  registered : trim "registered" ≠ ""

def Inv (p : Params) (sh0 : Shared) (c : Cfg) : Prop :=
  match c.at_ with
  | .ShareConfirmation => c.shared = sh0 ∧ ∃ s, c.v.confirmation = some s ∧ trim s ≠ ""
  | .end_confirmed => TeamPromise p.owner "confirmed" sh0 c.shared
  | .end_notConfirmed => TeamPromise p.owner "notConfirmed" sh0 c.shared
  | _ => c.shared = sh0

theorem put_other {sh : Shared} {a b : Option String} {q : String} (h : a ≠ some q) : put sh a b q = sh q := by
  cases a <;> cases b <;> simp_all [put] <;> grind

theorem inv_step (t : TrimLaws) (p : Params) (hp : p.owner ∈ teams) (sh0 : Shared) (b c : Cfg)
    (hb : Inv p sh0 b) (h : Step p b c) : Inv p sh0 c := by
  have o : p.owner = "it" ∨ p.owner = "facilities" ∨ p.owner = "payroll" := by simpa [teams] using hp
  cases h <;> first | assumption | skip
  -- what is left: the three steps that confirm, and the two that write the files
  case OrderLaptop_teamConfirmed v g sh i _ hw => exact ⟨hb, by
    cases h : i.orderLaptop_assetTag <;> simp_all [differ, t.twice]⟩
  case PrepareDesk_teamConfirmed v g sh i _ hw => exact ⟨hb, by
    cases h : i.prepareDesk_deskNumber <;> simp_all [differ, t.twice]⟩
  case RegisterContract_teamConfirmed v g sh i _ hw => exact ⟨hb, _, rfl, t.registered⟩
  case ShareConfirmation_confirmed v g sh =>
    obtain ⟨rfl, s, hs, hb⟩ := hb
    refine ⟨.inl rfl, fun _ => ⟨s ++ "\n", ?_, by rw [t.line]; exact hb⟩, by simp, ?_⟩
    · rcases o with o | o | o <;> dsimp only <;> rw [put_other, put_other] <;> simp_all [put, cat, conf]
    · intro q hq
      rcases o with o | o | o <;> dsimp only <;> rw [put_other, put_other, put_other] <;>
        simp [own, conf, o] at hq <;> simp [cat, o] <;> grind
  case ShareOpen_notConfirmed v g sh =>
    have hb : sh = sh0 := hb
    subst hb
    refine ⟨.inr rfl, by simp, fun _ => ?_, ?_⟩
    · rcases o with o | o | o <;> dsimp only <;> rw [put_other, put_other] <;> simp_all [cat, conf]
    · intro q hq
      rcases o with o | o | o <;> dsimp only <;> rw [put_other, put_other] <;>
        simp [own, conf, o] at hq <;> simp [cat, o] <;> grind

theorem inv (t : TrimLaws) (p) (hp : p.owner ∈ teams) (sh0) (c) (h : Reach p sh0 c) : Inv p sh0 c :=
  h.invariant (Inv p sh0) (by simp [Inv, start]) (inv_step t p hp sh0)

/-- Whichever way a team's part ends, the promise is kept. -/
theorem keeps_promise (t : TrimLaws) (p : Params) (hp : p.owner ∈ teams) (sh0 : Shared) (c : Cfg)
    (h : Reach p sh0 c) :
    (c.at_ = .end_confirmed → TeamPromise p.owner "confirmed" sh0 c.shared) ∧
    (c.at_ = .end_notConfirmed → TeamPromise p.owner "notConfirmed" sh0 c.shared) := by
  have := inv t p hp sh0 c h
  constructor <;> intro e <;> simpa [Inv, e] using this

#print axioms keeps_promise
end TeamPart
