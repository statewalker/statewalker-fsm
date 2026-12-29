| shared fact | written by | question | who reacts: event, from → to |
| --- | --- | --- | --- |
| assembly | Assembly (Invited); Assembly (Between); Assembly (Over) | meetingCalled | Assembly **called** Quiet → Called |
|  |  | invitationDue | Assembly **invitationDue** Called → Sorting |
|  |  | motionsSorted | Assembly **sorted** Sorting → Agenda |
|  |  | meetingOpened | Assembly **meetingOpened** Invited → First; Between → Second · Motion **meetingOpened** Withdrawn → Rest |
|  |  | meetingClosed | Assembly **meetingClosed** First → Counting; Second → Over · Motion **firstClosed** On, Voting → Carry · Motion **secondClosed** On, Voting → Rest |
|  |  | motionsLeft | Assembly **someLeft** Counting → Between · Assembly **noneLeft** Counting → Over |
|  |  | somethingToTell | Member **somethingToTell** Here → Tell |
|  |  | isClosing | Minutes **held** New → Results |
|  |  | motionsDealtWith | Minutes **known** Results → Make |
|  |  | corrected | Minutes **corrected** Unsigned → Make |
|  |  | signed | Minutes **signed** Unsigned → Signed |
|  |  | laterMeetingClosed | Minutes **superseded** Unsigned → end |
|  |  | cameLate | Motion **late** New → TellLate · Motion **inTime** New → Sent |
|  |  | makerWithdraws | Motion **withdrawn** Sent → Rest; On → Withdraw |
|  |  | makerLeft | Motion **makerLeft** Sent → Rest; On → Withdraw |
|  |  | isSupported | Motion **supported** Sent → Listed · Motion **unsupported** Sent → TellUnsupported |
|  |  | textChanged | Motion **changed** On → NewAgenda · Motion **changedLate** On → TellTooLate |
|  |  | voteOpened | Motion **voteOpened** On → Voting · Motion **noQuorum** On → TellNoQuorum |
|  |  | ballotRefused | Motion **ballotRefused** On → Refuse; Voting → RefuseBallot; Rest → RefuseLater |
|  |  | takenOver | Motion **takenOver** Withdrawn → TakeOver |
|  |  | voteClosed | Motion **closed** Voting → Result · Motion **noQuorum** Voting → TellNoQuorum |
|  |  | proxyGiven | Proxy **given** None, Held → Deciding |
|  |  | proxyTakenBack | Proxy **takenBack** Held → TakeBack |
|  |  | holderLeft | Proxy **holderLeft** Held → Void |
| minutes | Minutes (Make); Minutes (Signed) | somethingToTell | Member **somethingToTell** Here → Tell |
|  |  | signed | Minutes **noted** Signed → end |
|  |  | motionPassed | Task **passed** Waiting → Passed |
|  |  | motionFell | Task **fell** Waiting → end |
|  |  | taskDone | Task **done** Passed, Working, Overdue → end |
|  |  | responsibleLeft | Task **responsibleLeft** Passed, Working, Overdue → FindOther |
|  |  | minutesSigned | Task **minutesSigned** Passed → TellResponsible |
|  |  | sixtyDaysOver | Task **sixtyDaysOver** Working → TellOverdue |
| motions | Motion (Listed: on); Motion (Changed); Motion (Withdraw: withdrawn); Motion (TakeOver: on); Motion (Result: dead, late, gone, out, passed, failed); Motion (Carry); Motion (Rest: dead, late, gone, out, passed, failed) | motionsSorted | Assembly **sorted** Sorting → Agenda |
|  |  | motionsLeft | Assembly **someLeft** Counting → Between · Assembly **noneLeft** Counting → Over |
|  |  | somethingToTell | Member **somethingToTell** Here → Tell |
|  |  | motionsDealtWith | Minutes **known** Results → Make |
|  |  | motionNoted | Motion **noted** Listed, Changed, TakeOver, Carry → On; Withdraw → Withdrawn |
|  |  | textChanged | Motion **changed** On → NewAgenda · Motion **changedLate** On → TellTooLate |
|  |  | motionPassed | Task **passed** Waiting → Passed |
|  |  | motionFell | Task **fell** Waiting → end |
|  |  | taskDone | Task **done** Passed, Working, Overdue → end |
|  |  | responsibleLeft | Task **responsibleLeft** Passed, Working, Overdue → FindOther |
|  |  | minutesSigned | Task **minutesSigned** Passed → TellResponsible |
|  |  | sixtyDaysOver | Task **sixtyDaysOver** Working → TellOverdue |
| proxies | Proxy (Deciding); Proxy (TakeBack); Proxy (Void); Proxy (Leave) | somethingToTell | Member **somethingToTell** Here → Tell |
|  |  | voteOpened | Motion **voteOpened** On → Voting · Motion **noQuorum** On → TellNoQuorum |
|  |  | ballotRefused | Motion **ballotRefused** On → Refuse; Voting → RefuseBallot; Rest → RefuseLater |
|  |  | voteClosed | Motion **closed** Voting → Result · Motion **noQuorum** Voting → TellNoQuorum |
|  |  | proxyIs | Proxy **accepted** Deciding → TellAccepted · Proxy **refused** Deciding → TellRefused |
|  |  | proxyEnded | Proxy **holds** TellRefused → Held · Proxy **ended** TakeBack → None; Leave → end |
| said-ballots | Assembly (Year) | voteOpened | Motion **voteOpened** On → Voting · Motion **noQuorum** On → TellNoQuorum |
|  |  | ballotRefused | Motion **ballotRefused** On → Refuse; Voting → RefuseBallot; Rest → RefuseLater |
|  |  | voteClosed | Motion **closed** Voting → Result · Motion **noQuorum** Voting → TellNoQuorum |
| said-meeting | Assembly (Year) | meetingCalled | Assembly **called** Quiet → Called |
|  |  | invitationDue | Assembly **invitationDue** Called → Sorting |
|  |  | motionsSorted | Assembly **sorted** Sorting → Agenda |
|  |  | meetingOpened | Assembly **meetingOpened** Invited → First; Between → Second · Motion **meetingOpened** Withdrawn → Rest |
|  |  | meetingClosed | Assembly **meetingClosed** First → Counting; Second → Over · Motion **firstClosed** On, Voting → Carry · Motion **secondClosed** On, Voting → Rest |
|  |  | motionsLeft | Assembly **someLeft** Counting → Between · Assembly **noneLeft** Counting → Over |
|  |  | somethingToTell | Member **somethingToTell** Here → Tell |
|  |  | isClosing | Minutes **held** New → Results |
|  |  | motionsDealtWith | Minutes **known** Results → Make |
|  |  | corrected | Minutes **corrected** Unsigned → Make |
|  |  | signed | Minutes **signed** Unsigned → Signed |
|  |  | laterMeetingClosed | Minutes **superseded** Unsigned → end |
|  |  | cameLate | Motion **late** New → TellLate · Motion **inTime** New → Sent |
|  |  | makerWithdraws | Motion **withdrawn** Sent → Rest; On → Withdraw |
|  |  | makerLeft | Motion **makerLeft** Sent → Rest; On → Withdraw |
|  |  | isSupported | Motion **supported** Sent → Listed · Motion **unsupported** Sent → TellUnsupported |
|  |  | textChanged | Motion **changed** On → NewAgenda · Motion **changedLate** On → TellTooLate |
|  |  | voteOpened | Motion **voteOpened** On → Voting · Motion **noQuorum** On → TellNoQuorum |
|  |  | ballotRefused | Motion **ballotRefused** On → Refuse; Voting → RefuseBallot; Rest → RefuseLater |
|  |  | takenOver | Motion **takenOver** Withdrawn → TakeOver |
|  |  | voteClosed | Motion **closed** Voting → Result · Motion **noQuorum** Voting → TellNoQuorum |
|  |  | proxyGiven | Proxy **given** None, Held → Deciding |
|  |  | proxyTakenBack | Proxy **takenBack** Held → TakeBack |
|  |  | holderLeft | Proxy **holderLeft** Held → Void |
| said-members | Assembly (Year) | iLeft | Member **left** Here, Tell, Telephone → end · Proxy **left** None → end; Held → Leave |
|  |  | mailCameBack | Member **mailCameBack** Here → Telephone |
|  |  | somethingToTell | Member **somethingToTell** Here → Tell |
|  |  | makerLeft | Motion **makerLeft** Sent → Rest; On → Withdraw |
|  |  | isSupported | Motion **supported** Sent → Listed · Motion **unsupported** Sent → TellUnsupported |
|  |  | voteOpened | Motion **voteOpened** On → Voting · Motion **noQuorum** On → TellNoQuorum |
|  |  | ballotRefused | Motion **ballotRefused** On → Refuse; Voting → RefuseBallot; Rest → RefuseLater |
|  |  | takenOver | Motion **takenOver** Withdrawn → TakeOver |
|  |  | voteClosed | Motion **closed** Voting → Result · Motion **noQuorum** Voting → TellNoQuorum |
|  |  | proxyGiven | Proxy **given** None, Held → Deciding |
|  |  | holderLeft | Proxy **holderLeft** Held → Void |
|  |  | responsibleLeft | Task **responsibleLeft** Passed, Working, Overdue → FindOther |
| said-motions | Assembly (Year) | motionsSorted | Assembly **sorted** Sorting → Agenda |
|  |  | cameLate | Motion **late** New → TellLate · Motion **inTime** New → Sent |
|  |  | makerWithdraws | Motion **withdrawn** Sent → Rest; On → Withdraw |
|  |  | makerLeft | Motion **makerLeft** Sent → Rest; On → Withdraw |
|  |  | isSupported | Motion **supported** Sent → Listed · Motion **unsupported** Sent → TellUnsupported |
|  |  | textChanged | Motion **changed** On → NewAgenda · Motion **changedLate** On → TellTooLate |
|  |  | voteOpened | Motion **voteOpened** On → Voting · Motion **noQuorum** On → TellNoQuorum |
|  |  | ballotRefused | Motion **ballotRefused** On → Refuse; Voting → RefuseBallot; Rest → RefuseLater |
|  |  | takenOver | Motion **takenOver** Withdrawn → TakeOver |
|  |  | voteClosed | Motion **closed** Voting → Result · Motion **noQuorum** Voting → TellNoQuorum |
|  |  | motionPassed | Task **passed** Waiting → Passed |
|  |  | motionFell | Task **fell** Waiting → end |
|  |  | taskDone | Task **done** Passed, Working, Overdue → end |
|  |  | responsibleLeft | Task **responsibleLeft** Passed, Working, Overdue → FindOther |
|  |  | minutesSigned | Task **minutesSigned** Passed → TellResponsible |
|  |  | sixtyDaysOver | Task **sixtyDaysOver** Working → TellOverdue |
| said-proxies | Assembly (Year) | voteOpened | Motion **voteOpened** On → Voting · Motion **noQuorum** On → TellNoQuorum |
|  |  | ballotRefused | Motion **ballotRefused** On → Refuse; Voting → RefuseBallot; Rest → RefuseLater |
|  |  | voteClosed | Motion **closed** Voting → Result · Motion **noQuorum** Voting → TellNoQuorum |
|  |  | proxyGiven | Proxy **given** None, Held → Deciding |
|  |  | proxyTakenBack | Proxy **takenBack** Held → TakeBack |

**Looks forgotten** (0)


**Waiting states that do not take an event which another state of the same process takes** (200 pairs)
- Assembly, meetingCalled: not in Called, Sorting, Invited, First, Counting, Between, Second
- Assembly, invitationDue: not in Quiet, Sorting, Invited, First, Counting, Between, Second
- Assembly, motionsSorted: not in Quiet, Called, Invited, First, Counting, Between, Second
- Assembly, meetingOpened: not in Quiet, Called, Sorting, First, Counting, Second
- Assembly, meetingClosed: not in Quiet, Called, Sorting, Invited, Counting, Between
- Assembly, motionsLeft: not in Quiet, Called, Sorting, Invited, First, Between, Second
- Member, mailCameBack: not in Tell, Telephone
- Member, somethingToTell: not in Tell, Telephone
- Minutes, isClosing: not in Results, Unsigned
- Minutes, motionsDealtWith: not in New, Unsigned
- Minutes, corrected: not in New, Results
- Minutes, signed: not in New, Results
- Minutes, laterMeetingClosed: not in New, Results
- Motion, cameLate: not in Sent, Listed, On, Changed, Withdraw, Withdrawn, TakeOver, Voting, Carry, Rest
- Motion, makerWithdraws: not in New, Listed, Changed, Withdraw, Withdrawn, TakeOver, Voting, Carry, Rest
- Motion, makerLeft: not in New, Listed, Changed, Withdraw, Withdrawn, TakeOver, Voting, Carry, Rest
- Motion, isSupported: not in New, Listed, On, Changed, Withdraw, Withdrawn, TakeOver, Voting, Carry, Rest
- Motion, motionNoted: not in New, Sent, On, Withdrawn, Voting, Rest
- Motion, textChanged: not in New, Sent, Listed, Changed, Withdraw, Withdrawn, TakeOver, Voting, Carry, Rest
- Motion, voteOpened: not in New, Sent, Listed, Changed, Withdraw, Withdrawn, TakeOver, Voting, Carry, Rest
- Motion, ballotRefused: not in New, Sent, Listed, Changed, Withdraw, Withdrawn, TakeOver, Carry
- Motion, meetingClosed: not in New, Sent, Listed, Changed, Withdraw, Withdrawn, TakeOver, Carry, Rest
- Motion, takenOver: not in New, Sent, Listed, On, Changed, Withdraw, TakeOver, Voting, Carry, Rest
- Motion, meetingOpened: not in New, Sent, Listed, On, Changed, Withdraw, TakeOver, Voting, Carry, Rest
- Motion, voteClosed: not in New, Sent, Listed, On, Changed, Withdraw, Withdrawn, TakeOver, Carry, Rest
- Proxy, proxyGiven: not in Deciding, TakeBack, Leave
- Proxy, iLeft: not in Deciding, TakeBack, Leave
- Proxy, proxyIs: not in None, Held, TakeBack, Leave
- Proxy, proxyEnded: not in None, Deciding, Held
- Proxy, proxyTakenBack: not in None, Deciding, TakeBack, Leave
- Proxy, holderLeft: not in None, Deciding, TakeBack, Leave
- Task, motionPassed: not in Passed, Working, Overdue
- Task, motionFell: not in Passed, Working, Overdue
- Task, taskDone: not in Waiting
- Task, responsibleLeft: not in Waiting
- Task, minutesSigned: not in Waiting, Working, Overdue
- Task, sixtyDaysOver: not in Waiting, Passed, Overdue
