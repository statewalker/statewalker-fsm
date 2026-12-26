┌─ root/OwnerForm/1/answers
▌ 12 open question(s) about the process being formalized.
Answer in the field answers, as JSON text of a list: [{ "id": string, "answer": string, "kind": "fact" | "assume" }]. kind fact: you know it; kind assume: your best choice. An id left out counts as assume, with the choice shown under "if unanswered". Declining the form means: no answers, assume for all.
Example value: { "answers": "[{\"id\": \"<id>\", \"answer\": \"<answer>\", \"kind\": \"fact\"}]" }

- id: cast:who-reports-withdrawal
  about: I68
  source: "The onboarding is cancelled if the offer is withdrawn at any point before day one."
  question: Who records that the offer has been withdrawn, so that the onboarding is cancelled?
  options: People Ops / hiring manager / Head of People
  if unanswered: assume People Ops
- id: data:contract-source
  about: I33
  source: "the signed contract file"
  question: What is the signed contract file expected to be attached to, and who attaches it?
  options: it may be given when the onboarding starts; otherwise People Ops supplies it when Payroll asks / the hiring manager attaches it to the onboarding request / People Ops always supplies it when Payroll asks
  if unanswered: assume it may be given when the onboarding starts; otherwise People Ops supplies it when Payroll asks
- id: data:welcome-details
  about: I38
  source: "the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule"
  question: Where do the start time, the reception contact and the first-week schedule come from?
  options: People Ops fills them in when writing the email / the hiring manager gives them in the onboarding request / they are standard values given when the onboarding starts
  if unanswered: assume People Ops fills them in when writing the email
- id: data:welcome-recipient
  about: I46
  source: "The welcome email goes out"
  question: The request holds no contact address for the new hire. Where does the address the welcome email is sent to come from?
  options: People Ops has it from the signed offer and adds it when sending / the hiring manager gives it in the onboarding request / it is given when the onboarding starts
  if unanswered: assume People Ops has it from the signed offer and adds it when sending
- id: outside:accounts-access
  about: I18
  source: "email, chat, code hosting"
  question: How are the email, chat and code hosting accounts created: by IT by hand from a request the run writes, or by the run itself through each system's command-line tool?
  options: IT creates them by hand and confirms; the run only writes the request / an agent step creates them with each system's command-line tool
  if unanswered: assume IT creates them by hand and confirms; the run only writes the request
- id: outside:welcome-email-delivery
  about: I46
  source: "The welcome email goes out"
  question: How does the welcome email go out: does the run write it as a file for People Ops (or a mail system) to send, or does the run send it itself with a mail command-line tool?
  options: the run writes the email as a file and People Ops sends it / an agent step sends it with a mail command-line tool
  if unanswered: assume the run writes the email as a file and People Ops sends it
- id: states:condition:ReviewWelcomeEmail
  about: ReviewWelcomeEmail
  source: "The manager reviews it" … "either approves it or asks for changes"
  question: After People Ops has made the second round of changes, does the manager review the email once more before it is sent?
  options: Yes: the manager reviews it a third time; if they ask for changes again, it is sent as it stands and they are told / No: after the second round of changes it is sent as it stands, without another review, and the manager is told
  if unanswered: assume Yes: the manager reviews it a third time; if they ask for changes again, it is sent as it stands and they are told
- id: states:late:AwaitSendDay
  about: AwaitSendDay
  source: "three working days before the start date"
  question: What happens when the manager's review of the welcome email is not finished three working days before the start date?
  options: The email goes out as soon as the review is finished / The email goes out that day as it stands, and the manager is told
  if unanswered: assume The email goes out as soon as the review is finished
- id: states:decline-after:OrderLaptop
  about: OrderLaptop
  source: "orders the laptop" … "If the chosen laptop is out of stock"
  question: What happens when IT, Facilities or Payroll declines its task, instead of only being late?
  options: The onboarding ends as cancelled / People Ops escalates to the Head of People at once, who moves the start date or cancels
  if unanswered: assume People Ops escalates to the Head of People at once, who moves the start date or cancels
- id: states:decline-after:AnswerSurvey
  about: AnswerSurvey
  source: "the new hire answers a short survey"
  question: How does the onboarding end when a step is declined after the welcome email is ready: its sending, the choice of a buddy, the buddy's meeting, the survey or the follow-up?
  options: It ends as cancelled / It has an end of its own, notCompleted, that names the declined step
  if unanswered: assume It has an end of its own, notCompleted, that names the declined step
- id: states:when:AssignBuddy
  about: AssignBuddy
  source: "People Ops assigns one from the team"
  question: When does People Ops assign a buddy if the request names none?
  options: Before day one, once the welcome email is sent / On day one
  if unanswered: assume Before day one, once the welcome email is sent
- id: gap:decline-after-approval:HoldFollowUp
  about: HoldFollowUp
  source: "opens a follow-up conversation with People Ops"
  question: A decline at "Hold the follow-up conversation with the new hire." ends the work as cancelled, the end of FillRequest's refusal, though FillRequest and every step after it let the work through. Is that cancelled, or another end (the work stopped after its approvals)?
  options: cancelled / another end: stopped after approval
  if unanswered: assume keep the source's nearest end, the one the decline names (as States does for states:decline-after)
answers*: []
