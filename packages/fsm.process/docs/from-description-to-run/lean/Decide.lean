@[export needs_finance] def needsFinance (amount threshold : Float) : Bool := amount > threshold
theorem gate (a t : Float) (h : a > t) : needsFinance a t = true := by simp [needsFinance, h]
inductive Verdict | small | large
@[export route] def route (amount threshold : UInt32) : Verdict := if amount > threshold then .large else .small
theorem route_large (a t : UInt32) (h : a > t) : route a t = .large := by simp [route, h]
@[export blank] def blank (s : String) : Bool := s.trimAscii.isEmpty
