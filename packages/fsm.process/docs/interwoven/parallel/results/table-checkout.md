| shared fact | written by | question | who reacts: event, from → to |
| --- | --- | --- | --- |
| accounts | Account (Proven); Account (TellClosed) | nothingOpen | Account **nothingOpen** Leaving → Erase |
|  |  | mayGo | Order **goes** Wished → Take |
| baskets | Basket (ThrowAway: thrown); Order (Take: taken); Order (GiveBack) | threeDaysOver | Basket **expires** Open → ThrowAway |
|  |  | basketIs | Basket **thrown** ThrowAway → end · Basket **taken** ThrowAway → Open · Order **basketGone** NotWished, Wished, Take → end · Order **taken** Take → Hold |
|  |  | (its own) | Order **givenBack** GiveBack → NotWished |
| orders | Order (Wished: wished); Order (NotWished: none); Order (Paying: paying); Order (LastCall); Order (CallOff: cancelled); Order (Drop: dropped); Order (Bought); Order (Over); Order (Revive: paid); Order (NoGoods: dropped); Parcel (Recalled); Parcel (Failed); Payment (Money: paid, reviving) | staysAfterAll | Account **stays** Leaving → Proven |
|  |  | nothingOpen | Account **nothingOpen** Leaving → Erase |
|  |  | orderSold | Basket **sold** Open → end |
|  |  | orderPaid | Order **paid** Paying, LastCall, CallOff, Drop, Revive → Write |
|  |  | newestRequestIs | Order **rejected** Paying → Paying; LastCall → Drop · Order **rejectedThrice** Paying → Drop · Order **stopped** LastCall → Drop |
|  |  | orderCancelled | Order **orderCancelled** CallOff, Bought → Undo · Parcel **orderCancelled** Recalled → end |
|  |  | orderDropped | Order **orderDropped** Drop → Undo; NoGoods → Over |
|  |  | orderReturned | Order **orderReturned** Bought → Over · Parcel **orderReturned** Failed → end |
|  |  | orderReviving | Order **revives** Over → HoldAgain |
|  |  | orderWritten | Parcel **written** NoOrder → Book |
|  |  | requestWanted | Payment **wanted** NotAsked → Ask |
|  |  | requestUnwanted | Payment **unwanted** NotAsked → end; Open → Stop |
|  |  | moneyIsOurs | Payment **ours** Money → Taken |
|  |  | moneyMayRevive | Payment **mayRevive** Money → Money |
|  |  | moneyGoesBack | Payment **goesBack** Money, Taken → Refund |
| parcels | Parcel (Booked); Parcel (Delivered); Parcel (Kept) | nothingOpen | Account **nothingOpen** Leaving → Erase |
| payments | Payment (Open); Payment (Rejected); Payment (Stopped); Payment (Money: paid, reviving); Payment (Taken); Payment (Returned) | nothingOpen | Account **nothingOpen** Leaving → Erase |
|  |  | newestRequestIs | Order **rejected** Paying → Paying; LastCall → Drop · Order **rejectedThrice** Paying → Drop · Order **stopped** LastCall → Drop |
|  |  | fourDaysOver | Order **tooLong** Paying → LastCall |
|  |  | (its own) | Payment **noted** Returned → end |
| said-baskets | Shop (Serve) | nothingOpen | Account **nothingOpen** Leaving → Erase |
|  |  | threeDaysOver | Basket **expires** Open → ThrowAway |
|  |  | newWish | Order **wished** NotWished, Wished → Wished |
|  |  | cancelled | Order **cancelled** Wished → NotWished; Paying, LastCall → CallOff |
|  |  | mayGo | Order **goes** Wished → Take |
|  |  | goodsBack | Parcel **goodsBack** Booked, Collected, Delivered → Failed; Kept → RefuseReturn |
|  |  | cancelledAnew | Parcel **cancelled** Booked → Recall; Collected, Delivered, Kept → TellTooLate |
| said-links | Shop (Serve) | clickedInTime | Account **proves** Unproven → Proven |
|  |  | clickedLate | Account **tooLate** Unproven → SendLink |
| said-parcels | Shop (Serve) | courierSays | Parcel **undeliverable** Booked, Collected → Failed · Parcel **delivered** Booked, Collected → Delivered · Parcel **collected** Booked → TellOnItsWay |
| said-payments | Shop (Serve) | moneyConfirmed | Payment **confirmed** Open, Rejected, Stopped → Money |
|  |  | moneyRejected | Payment **rejected** Open → TellRejected · Payment **rejectedLast** Open → Rejected |
| said-people | Shop (Serve) | registers | Account **registers** Nobody, Unproven → SendLink; Proven, Leaving → TellAlready |
|  |  | wantsToLeave | Account **leaves** Proven → Leaving |
|  |  | staysAfterAll | Account **stays** Leaving → Proven |
|  |  | nothingOpen | Account **nothingOpen** Leaving → Erase |
|  |  | mayGo | Order **goes** Wished → Take |
|  |  | (its own) | Shop **shopClosed** Trading → end |

**Looks forgotten** (1)
- nobody asks for "none"

**Waiting states that do not take an event which another state of the same process takes** (187 pairs)
- Account, clickedInTime: not in Nobody, Proven, Leaving
- Account, clickedLate: not in Nobody, Proven, Leaving
- Account, wantsToLeave: not in Nobody, Unproven, Leaving
- Account, staysAfterAll: not in Nobody, Unproven, Proven
- Account, nothingOpen: not in Nobody, Unproven, Proven
- Basket, orderSold: not in ThrowAway
- Basket, threeDaysOver: not in ThrowAway
- Basket, basketIs: not in Open
- Order, basketIs: not in GiveBack, Paying, LastCall, CallOff, Drop, Bought, Over, Revive, NoGoods
- Order, newWish: not in Take, GiveBack, Paying, LastCall, CallOff, Drop, Bought, Over, Revive, NoGoods
- Order, cancelled: not in NotWished, Take, GiveBack, CallOff, Drop, Bought, Over, Revive, NoGoods
- Order, mayGo: not in NotWished, Take, GiveBack, Paying, LastCall, CallOff, Drop, Bought, Over, Revive, NoGoods
- Order, orderPaid: not in NotWished, Wished, Take, GiveBack, Bought, Over, NoGoods
- Order, newestRequestIs: not in NotWished, Wished, Take, GiveBack, CallOff, Drop, Bought, Over, Revive, NoGoods
- Order, fourDaysOver: not in NotWished, Wished, Take, GiveBack, LastCall, CallOff, Drop, Bought, Over, Revive, NoGoods
- Order, orderCancelled: not in NotWished, Wished, Take, GiveBack, Paying, LastCall, Drop, Over, Revive, NoGoods
- Order, orderDropped: not in NotWished, Wished, Take, GiveBack, Paying, LastCall, CallOff, Bought, Over, Revive
- Order, orderReturned: not in NotWished, Wished, Take, GiveBack, Paying, LastCall, CallOff, Drop, Over, Revive, NoGoods
- Order, orderReviving: not in NotWished, Wished, Take, GiveBack, Paying, LastCall, CallOff, Drop, Bought, Revive, NoGoods
- Parcel, orderWritten: not in Booked, Collected, Delivered, Kept, Recalled, Failed
- Parcel, courierSays: not in NoOrder, Delivered, Kept, Recalled, Failed
- Parcel, goodsBack: not in NoOrder, Recalled, Failed
- Parcel, cancelledAnew: not in NoOrder, Recalled, Failed
- Parcel, orderCancelled: not in NoOrder, Booked, Collected, Delivered, Kept, Failed
- Parcel, orderReturned: not in NoOrder, Booked, Collected, Delivered, Kept, Recalled
- Payment, requestWanted: not in Open, Rejected, Stopped, Money, Taken
- Payment, requestUnwanted: not in Rejected, Stopped, Money, Taken
- Payment, moneyConfirmed: not in NotAsked, Money, Taken
- Payment, moneyRejected: not in NotAsked, Rejected, Stopped, Money, Taken
- Payment, moneyIsOurs: not in NotAsked, Open, Rejected, Stopped, Taken
- Payment, moneyMayRevive: not in NotAsked, Open, Rejected, Stopped, Taken
- Payment, moneyGoesBack: not in NotAsked, Open, Rejected, Stopped
