-- What every generated chart uses: runs, CEL's partial values, the shared files.
namespace Fsm

/-- Any number of steps. -/
inductive Star {α : Type} (R : α → α → Prop) (a : α) : α → Prop
  | refl : Star R a a
  | tail {b c} : Star R a b → R b c → Star R a c

/-- What holds at the start and is kept by every step holds in every run. -/
theorem Star.invariant {α : Type} {R : α → α → Prop} {a c : α} (Inv : α → Prop)
    (h0 : Inv a) (hs : ∀ b c, Inv b → R b c → Inv c) (h : Star R a c) : Inv c := by
  induction h with
  | refl => exact h0
  | tail _ r ih => exact hs _ _ ih r

/-- CEL's `trim`: nothing is assumed of it but what a theorem states. -/
opaque trim : String → String

section
variable {α : Type}
def same (a b : Option α) : Prop := a = b ∧ a ≠ none
def differ (a b : Option α) : Prop := a ≠ none ∧ b ≠ none ∧ a ≠ b
def lt [LT α] : Option α → Option α → Prop
  | some x, some y => x < y
  | _, _ => False
def le [LE α] : Option α → Option α → Prop
  | some x, some y => x ≤ y
  | _, _ => False
def add [Add α] : Option α → Option α → Option α
  | some x, some y => some (x + y)
  | _, _ => none
def cat [Append α] : Option α → Option α → Option α
  | some x, some y => some (x ++ y)
  | _, _ => none
end

/-- The run's shared files: a path's text. -/
abbrev Shared := String → Option String
def put (sh : Shared) : Option String → Option String → Shared
  | some path, some text => fun q => if q = path then some text else sh q
  | _, _ => sh

/-- A child as its parent sees it: the item it was started for, its status and its end. -/
structure Kid where
  item : String
  status : String
  ended : String

end Fsm
