-- The two contracts of s8, apart: what TeamPart promises whoever starts it, and what Onboarding promises given that.
import TeamPart
import Onboarding
open Fsm

def teams : List String := ["it", "facilities", "payroll"]
def conf (t : String) : String := "confirmations/" ++ t ++ ".txt"
def own (t : String) : List String := [conf t, "laptop/" ++ t ++ ".txt", "contract/" ++ t ++ ".txt"]
/-- The file is there and is not blank. -/
def Held (sh : Shared) (path : String) : Prop := ∃ s, sh path = some s ∧ trim s ≠ ""

/-- TeamPart's contract: what the shared files are after it ended, and that it touches no other team's files. -/
structure TeamPromise (owner ended : String) (before after : Shared) : Prop where
  ends : ended = "confirmed" ∨ ended = "notConfirmed"
  confirmed : ended = "confirmed" → Held after (conf owner)
  notConfirmed : ended = "notConfirmed" → after (conf owner) = before (conf owner)
  frame : ∀ q, q ∉ own owner → after q = before q

/-- What Onboarding assumes of the children it starts: TeamPart's contract, and what the engine's `spawn` does (a child
for each team, but where `skipIf` holds: the team's confirmation is there). Nothing of TeamPart's chart. -/
structure Children (_ : Onboarding.Params) (_ : Onboarding.Vars) (before : Shared) (kids : List Kid) (after : Shared) : Prop where
  started : ∀ t ∈ teams, before (conf t) = none → ∃ k ∈ kids, k.item = t
  done : ∀ k ∈ kids, k.status = "done" → k.ended = "confirmed" → Held after (conf k.item)
  /-- whatever else happened (a child still at work, or withdrawn): a confirmation is not blank, and none is lost -/
  kept : ∀ t ∈ teams, after (conf t) = before (conf t) ∨ Held after (conf t)

namespace Onboarding
abbrev Run (p : Params) (sh : Shared) := Reach Children p sh
def Fresh (sh : Shared) : Prop := ∀ t ∈ teams, sh (conf t) = none

/-- "When all three have confirmed, People Ops writes the welcome email": it is never written, nor sent, before. -/
def AllConfirmedFirst (p : Params) (sh : Shared) : Prop :=
  ∀ c, Run p sh c → c.at_ ∈ [.WriteEmail, .ReviewEmail, .SendEmail, .MeetBuddy, .end_complete] →
    ∀ t ∈ teams, Held c.shared (conf t)

/-- The email that goes out has a desk number. -/
def DeskNumber (p : Params) (sh : Shared) : Prop :=
  ∀ c, Run p sh c → c.at_ = .SendEmail → differ c.v.deskNumber (some "")

/-- A cancelled onboarding told the teams, when any had confirmed. -/
def TeamsTold (p : Params) (sh : Shared) : Prop :=
  ∀ c, Run p sh c → c.at_ = .end_cancelled → (∃ t ∈ teams, c.shared (conf t) ≠ none) → c.v.teamsTold = some true

/-- "At most two rounds" of changes to the email. -/
def TwoRounds (p : Params) (sh : Shared) : Prop :=
  ∀ c, Run p sh c → ∀ n, c.v.emailRounds = some n → n ≤ 2
end Onboarding
