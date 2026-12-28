import Contract
open Fsm
namespace PurchaseRequest

def Filled (v : Vars) : Prop :=
  differ v.item (some "") ∧ differ v.purpose (some "") ∧ v.amount ≠ none
def Manager (c : Cfg) : Prop := ∃ a, c.seen.Review_approved = some a ∧ SameRequest a c.v
def Finance (p : Params) (c : Cfg) : Prop :=
  lt (some p.financeThreshold) c.v.amount →
    ∃ a, c.seen.Finance_financeApproved = some a ∧ SameRequest a c.v

/-- What holds in each state: the one thing here that is not mechanical. -/
def Inv (p : Params) (c : Cfg) : Prop :=
  match c.at_ with
  | .Request => True
  | .Review | .Edit => Filled c.v
  | .Amount | .Finance => Filled c.v ∧ Manager c
  | .Order => Filled c.v ∧ Manager c ∧ Finance p c
  | .end_ordered => Filled c.v ∧ Manager c ∧ Finance p c ∧ differ c.v.orderNumber (some "")
  | .end_rejected => c.v.stoppedBy ∈ [some "requester", some "manager", some "finance", some "buyer"]

theorem inv_step (p : Params) (b c : Cfg) (hb : Inv p b) (h : Step p b c) : Inv p c := by
  cases h <;> simp_all [Inv, Filled, Manager, Finance, SameRequest, differ]

theorem inv (p : Params) (sh : Shared) (c : Cfg) (h : Reach p sh c) : Inv p c :=
  h.invariant (Inv p) (by simp [Inv, start]) (inv_step p)

theorem manager_approved (p sh) : ManagerApproved p sh := by
  intro c h e; have := inv p sh c h; simp_all [Inv, Manager]
theorem finance_approved (p sh) : FinanceApproved p sh := by
  intro c h e; have := inv p sh c h; simp_all [Inv, Finance]
theorem order_recorded (p sh) : OrderRecorded p sh := by
  intro c h e; have := inv p sh c h; simp_all [Inv, Filled]
theorem stopped_by (p sh) : StoppedBy p sh := by
  intro c h e; have := inv p sh c h; simp_all [Inv]

/-- Everybody declines what they are asked. -/
def declined : In := ⟨"declined", none, none, none, "declined", none, none, "declined", none, none, none,
  "declined", none, none, "declined", none⟩
theorem declined_ok : declined.Ok := by simp [declined, In.Ok]

theorem can_end (p sh) : CanEnd p sh := by
  intro c _
  obtain ⟨l, v, g, sh⟩ := c
  have one {l' : Loc} {v' g'} (h : Step p ⟨l, v, g, sh⟩ ⟨l', v', g', sh⟩)
      (e : l' = .end_ordered ∨ l' = .end_rejected) :
      ∃ d, Star (Step p) ⟨l, v, g, sh⟩ d ∧ (d.at_ = .end_ordered ∨ d.at_ = .end_rejected) :=
    ⟨_, .tail .refl h, e⟩
  cases l with
  | end_ordered => exact ⟨_, .refl, .inl rfl⟩
  | end_rejected => exact ⟨_, .refl, .inr rfl⟩
  | Request => exact one (.Request_rejected v g sh declined declined_ok rfl (by simp [declined])) (.inr rfl)
  | Review => exact one (.Review_rejected' v g sh declined declined_ok rfl (by simp [declined])
      (by simp [declined]) (by simp [declined])) (.inr rfl)
  | Edit => exact one (.Edit_rejected v g sh declined declined_ok rfl (by simp [declined])) (.inr rfl)
  | Finance => exact one (.Finance_rejected' v g sh declined declined_ok rfl (by simp [declined])
      (by simp [declined])) (.inr rfl)
  | Order => exact one (.Order_rejected v g sh declined declined_ok rfl (by simp [declined])) (.inr rfl)
  | Amount =>
    by_cases h : lt (some p.financeThreshold) v.amount
    · exact ⟨_, .tail (.tail .refl (.Amount_large v g sh h)) (.Finance_rejected' v g sh declined declined_ok rfl
        (by simp [declined]) (by simp [declined])), .inr rfl⟩
    · exact ⟨_, .tail (.tail .refl (.Amount_small v g sh h)) (.Order_rejected v g sh declined declined_ok rfl
        (by simp [declined])), .inr rfl⟩

#print axioms finance_approved
#print axioms can_end
end PurchaseRequest
