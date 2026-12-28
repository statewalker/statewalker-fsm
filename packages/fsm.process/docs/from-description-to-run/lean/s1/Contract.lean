-- The purchase request's contract: four of its acceptance criteria, and what its two ends mean, as propositions.
-- This is the file a person reads and agrees to; the proofs are in Proof.lean.
import PurchaseRequest
open Fsm
namespace PurchaseRequest

/-- `seen` is the approval as it was given: the same item, purpose and amount as `now`. -/
def SameRequest (seen now : Vars) : Prop :=
  seen.item = now.item ∧ seen.purpose = now.purpose ∧ seen.amount = now.amount

/-- "The manager approved the request as it was ordered, the requester's last edit included." -/
def ManagerApproved (p : Params) (sh : Shared) : Prop :=
  ∀ c, Reach p sh c → c.at_ = .end_ordered →
    ∃ a, c.seen.Review_approved = some a ∧ SameRequest a c.v

/-- "The finance team approved the request", when the amount is above financeThreshold. -/
def FinanceApproved (p : Params) (sh : Shared) : Prop :=
  ∀ c, Reach p sh c → c.at_ = .end_ordered → lt (some p.financeThreshold) c.v.amount →
    ∃ a, c.seen.Finance_financeApproved = some a ∧ SameRequest a c.v

/-- The request ordered has an item, a purpose and an amount, and its order number is not blank. -/
def OrderRecorded (p : Params) (sh : Shared) : Prop :=
  ∀ c, Reach p sh c → c.at_ = .end_ordered →
    differ c.v.item (some "") ∧ differ c.v.purpose (some "") ∧ c.v.amount ≠ none ∧
      differ c.v.orderNumber (some "")

/-- A request that is not ordered says who stopped it. -/
def StoppedBy (p : Params) (sh : Shared) : Prop :=
  ∀ c, Reach p sh c → c.at_ = .end_rejected →
    c.v.stoppedBy ∈ [some "requester", some "manager", some "finance", some "buyer"]

/-- Wherever a run stands, an end can still be reached: nobody is ever locked in. -/
def CanEnd (p : Params) (sh : Shared) : Prop :=
  ∀ c, Reach p sh c → ∃ d, Star (Step p) c d ∧ (d.at_ = .end_ordered ∨ d.at_ = .end_rejected)

end PurchaseRequest
