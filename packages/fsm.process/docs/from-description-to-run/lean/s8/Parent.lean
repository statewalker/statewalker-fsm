-- Onboarding keeps its contract, from TeamPart's contract alone.
import Contract
open Fsm
namespace Onboarding

def Whole (c : Cfg) : Prop := ∀ t ∈ teams, c.shared (conf t) = none ∨ Held c.shared (conf t)
def All (c : Cfg) : Prop := ∀ t ∈ teams, Held c.shared (conf t)
def Rounds (c : Cfg) : Prop := ∀ n, c.v.emailRounds = some n → n ≤ 2

def Inv (c : Cfg) : Prop :=
  Whole c ∧ Rounds c ∧
  match c.at_ with
  | .WriteEmail | .ComposeEmail | .ReviewEmail | .ReviewEmailLate | .WaitEmailDay | .SendEmail =>
      All c ∧ differ c.v.deskNumber (some "")
  | .EmailApproved | .TellManager | .BuddyNamed | .AssignBuddy | .WaitDayOne | .MeetBuddy | .WaitWeekEnd
  | .AnswerSurvey | .ReadRating | .FollowUp | .end_complete => All c
  | .end_cancelled => (∃ t ∈ teams, c.shared (conf t) ≠ none) → c.v.teamsTold = some true
  | _ => True

theorem whole_after {p v before kids after} (h : Children p v before kids after)
    (w : ∀ t ∈ teams, before (conf t) = none ∨ Held before (conf t)) :
    ∀ t ∈ teams, after (conf t) = none ∨ Held after (conf t) := by
  intro t ht
  have := h.kept t ht; have := w t ht
  grind [Held]

theorem all_after {p v before kids after} (h : Children p v before kids after)
    (w : ∀ t ∈ teams, before (conf t) = none ∨ Held before (conf t))
    (d : ∀ c ∈ kids, some c.status = some "done" ∧ some c.ended = some "confirmed") :
    ∀ t ∈ teams, Held after (conf t) := by
  intro t ht
  have := h.kept t ht; have := w t ht; have := h.started t ht; have := h.done
  grind [Held]

theorem inv_step (p : Params) (b c : Cfg) (hb : Inv b) (h : Step Children p b c) : Inv c := by
  obtain ⟨w, r, a⟩ := hb
  have e1 : conf "it" = "confirmations/it.txt" := rfl
  have e2 : conf "facilities" = "confirmations/facilities.txt" := rfl
  have e3 : conf "payroll" = "confirmations/payroll.txt" := rfl
  cases h <;> refine ⟨?_, ?_, ?_⟩ <;>
    first
      | assumption
      | trivial
      | exact whole_after ‹_› w
      | skip
  -- what is left is what the contract is about: 5 of the 64 steps
  case Prepare_allConfirmed.refine_3 v g sh i sh0 kids _ hc hw =>
    have all := all_after hc w hw.1
    refine ⟨all, ?_⟩
    obtain ⟨s, hs, hb⟩ := all "facilities" (by simp [teams])
    rw [e2] at hs
    simp [hs, differ, hb]
  case ReviewEmail_changesAsked.refine_2 v g sh i _ hw _ _ =>
    have r' : ∀ n, v.emailRounds = some n → n ≤ 2 := r
    intro n hn
    cases hv : v.emailRounds <;> simp_all [add, lt] <;> omega
  case SendEmail_sent.refine_3 => exact a.1
  case ConfirmedSoFar_cancelled.refine_3 v g sh hn =>
    rintro ⟨t, ht, h⟩
    simp only [teams, List.mem_cons, List.not_mem_nil, or_false] at ht
    exfalso; apply hn
    rcases ht with rfl | rfl | rfl <;> simp_all [cat] <;> grind
  case TellTeams_cancelled.refine_3 => exact fun _ => rfl

theorem inv (p : Params) (sh : Shared) (fresh : Fresh sh) (c : Cfg) (h : Run p sh c) : Inv c :=
  h.invariant Inv ⟨fun t ht => .inl (fresh t ht), by simp [Rounds, start], trivial⟩ (inv_step p)

theorem all_confirmed_first (p sh) (f : Fresh sh) : AllConfirmedFirst p sh := by
  intro c h e
  have a := (inv p sh f c h).2.2
  obtain ⟨l, v, g, s⟩ := c
  cases l <;> simp at e <;> first | exact a | exact a.1
theorem desk_number (p sh) (f : Fresh sh) : DeskNumber p sh := by
  intro c h e
  have a := (inv p sh f c h).2.2
  rw [e] at a; exact a.2
theorem teams_told (p sh) (f : Fresh sh) : TeamsTold p sh := by
  intro c h e
  have a := (inv p sh f c h).2.2
  rw [e] at a; exact a
theorem two_rounds (p sh) (f : Fresh sh) : TwoRounds p sh := fun c h => (inv p sh f c h).2.1

#print axioms all_confirmed_first
end Onboarding
