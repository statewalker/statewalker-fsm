// Generates the four process.json / process.fsm.json files of the work folder.
import fs from "node:fs";
const W = process.argv[2];
const v = (name, description, required) => ({ name, description, ...(required === false ? { required: false } : {}) });
const f = (path, description, required) => ({ path, description, ...(required === false ? { required: false } : {}) });
const out = (vars = [], files = []) => ({ ...(files.length ? { files } : {}), ...(vars.length ? { variables: vars } : {}) });
const withdraw = (id) => ({
  [id]: { kind: "questions", message: "Has the offer been withdrawn? Answer to cancel the onboarding (before day one).",
    addressee: { kinds: ["person"], roles: ["peopleOps", "manager"] },
    schema: { type: "object", properties: { reason: { type: "string", title: "Why the offer was withdrawn" } } } },
});
const status = v("status", "Why the onboarding ended other than completed (withdrawn, requestDeclined, teamDeclined, headCancelled, notCompleted).", false);
const clockIn = [v("startDate", "The start date (YYYY-MM-DD)."), v("t0", "Run time (epoch ms) the request was completed."), v("today", "The date the request counts from (optional).", false), v("workingDayMs", "Length of a working day in run time.")];

const root = {
  key: "Onboarding",
  description: "Onboard a new hire from the signed offer to the end of their first week.",
  outcome: "The onboarding is completed (the survey is in, the follow-up held when the rating is 2 or below, the welcome email in outbox/welcome.md), or it is cancelled before day one with status saying why, or it ends notCompleted with missing naming the survey or the follow-up.",
  transitions: [
    ["", "*", "Request"],
    ["Request", "complete", "BeforeStart"],
    ["Request", "incomplete", "Request"],
    ["Request", "declined", "Cancelled"],
    ["BeforeStart", "dayOne", "FirstWeek"],
    ["BeforeStart", "withdrawn", "Cancelled"],
    ["BeforeStart", "teamDeclined", "Cancelled"],
    ["BeforeStart", "cancel", "Cancelled"],
    ["BeforeStart", "checkFailed", ""],
    ["BeforeStart", "failed", ""],
    ["BeforeStart", "timedOut", ""],
    ["Cancelled", "cancelled", ""],
    ["FirstWeek", "completed", ""],
    ["FirstWeek", "notCompleted", ""],
  ],
  states: [
    {
      key: "Request",
      description: "Ask the hiring manager for the onboarding request; return it with a note naming what is missing until name, role, team, start date and laptop are all given.",
      outcome: "request holds the new hire's name, role, team, a start date (YYYY-MM-DD) and a laptop (mac or linux), and optionally a buddy and a contract file; or note names what is missing.",
      events: { complete: "The request names the new hire, role, team, start date and laptop.", incomplete: "The request lacks one of name, role, team, start date or laptop.", declined: "The manager declined to fill in the request." },
      outputs: out([v("request", "The request as answered.", false), v("startDate", "The start date.", false), v("t0", "Run time the request was completed.", false), v("note", "What is missing, for the next form.", false), status]),
      asks: {
        request: {
          kind: "questions", message: "Fill in the onboarding request for the new hire.",
          addressee: { kinds: ["person"], roles: ["manager"] },
          schema: { type: "object", properties: {
            name: { type: "string", title: "New hire's name" },
            role: { type: "string", title: "Role" },
            team: { type: "string", title: "Team" },
            startDate: { type: "string", format: "date", title: "Start date" },
            laptop: { type: "string", enum: ["mac", "linux"], title: "Laptop (Mac or Linux)" },
            buddy: { type: "string", title: "Buddy (optional)" },
            contract: { type: "string", title: "Signed contract file (optional: a file name or link)" },
          } },
        },
      },
    },
    {
      key: "BeforeStart",
      description: "Prepare everything before the start date: the three teams, the welcome email, then wait for day one.",
      outcome: "The welcome email is in outbox/welcome.md and day one has come; or the offer was withdrawn, a team declined or the Head of People cancelled (status says which); or the welcome email failed its checks.",
      transitions: [
        ["", "*", "Prepare"],
        ["Prepare", "confirmed", "Collect"],
        ["Prepare", "late", "Escalate"],
        ["Prepare", "teamDeclined", ""],
        ["Prepare", "withdrawn", ""],
        ["Escalate", "move", "Prepare"],
        ["Escalate", "unclear", "Escalate"],
        ["Escalate", "cancel", ""],
        ["Collect", "collected", "WriteWelcome"],
        ["WriteWelcome", "drafted", "ReviewWelcome"],
        ["WriteWelcome", "fix", "WriteWelcome"],
        ["WriteWelcome", "checkFailed", ""],
        ["WriteWelcome", "failed", ""],
        ["WriteWelcome", "timedOut", ""],
        ["WriteWelcome", "withdrawn", ""],
        ["ReviewWelcome", "approve", "AwaitSend"],
        ["ReviewWelcome", "changes", "WriteWelcome"],
        ["ReviewWelcome", "unclear", "ReviewWelcome"],
        ["ReviewWelcome", "asIs", "AwaitSend"],
        ["ReviewWelcome", "withdrawn", ""],
        ["AwaitSend", "sendTime", "SendWelcome"],
        ["AwaitSend", "withdrawn", ""],
        ["SendWelcome", "sent", "AwaitDayOne"],
        ["AwaitDayOne", "dayOne", ""],
        ["AwaitDayOne", "withdrawn", ""],
      ],
      states: [
        {
          key: "Prepare",
          description: "Start IT, Facilities and Payroll at once (only the teams not yet confirmed) and wait until all three confirm, a team declines, or five working days before the start date pass.",
          outcome: "confirmations/it.json, confirmations/facilities.json and confirmations/payroll.json exist in the shared data; or a team declined (declinedTeam names it), or the deadline five working days before startDate passed, or the offer was withdrawn.",
          inputs: out([v("request", "The request."), ...clockIn]),
          spawns: ["ItSetup", "FacilitiesSetup", "PayrollSetup"],
          events: { confirmed: "All three teams confirmed.", late: "Five working days before the start date passed with a team not confirmed.", teamDeclined: "A team declined its part.", withdrawn: "The offer was withdrawn." },
          outputs: out([v("pending", "The spawn keys of the three teams."), v("declinedTeam", "The team that declined.", false), status]),
          asks: withdraw("withdrawPrepare"),
        },
        {
          key: "Escalate",
          description: "Ask the Head of People to move the start date or cancel the onboarding, since a team has not confirmed five working days before the start.",
          outcome: "startDate holds a new date later than the old one, or status is headCancelled.",
          inputs: out([v("startDate", "The current start date.")]),
          events: { move: "The Head of People moved the start date to a valid later date.", unclear: "The Head of People chose to move without a valid later date.", cancel: "The Head of People cancelled the onboarding or declined to decide." },
          outputs: out([v("startDate", "The new start date.", false), v("note", "Why the answer was asked again.", false), v("previousStartDate", "The start date before the move.", false), status]),
          asks: {
            escalate: {
              kind: "questions", message: "A team has not confirmed five working days before the start date. Move the start date or cancel the onboarding.",
              addressee: { kinds: ["person"], roles: ["headOfPeople"] },
              schema: { type: "object", required: ["decision"], properties: {
                decision: { type: "string", enum: ["move", "cancel"], title: "Decision" },
                newStartDate: { type: "string", format: "date", title: "New start date (when moving)" },
              } },
            },
          },
        },
        {
          key: "Collect",
          description: "Read the three teams' confirmations from the shared data.",
          outcome: "assetTag, laptopOrdered, deskNumber and contract hold the teams' confirmed values.",
          events: { collected: "The confirmations are read." },
          outputs: out([v("assetTag", "The laptop's asset tag."), v("laptopOrdered", "The laptop model IT ordered."), v("deskNumber", "The desk number."), v("contract", "The registered contract file."), v("tries", "Failed welcome checks so far (reset).", false)]),
        },
        {
          key: "WriteWelcome",
          description: "Write the welcome email to the new hire: start date and time, desk number, who to ask for at reception, and the first-week schedule; apply the manager's requested changes when there are any.",
          outcome: "welcome.md names the start date, the start time, the desk number and the reception contact, and has a `## First week` schedule; after a send-back it differs from the previous draft.",
          inputs: out([v("request", "The new hire's name, role and team."), v("startDate", "The start date."), v("startTime", "The start time."), v("deskNumber", "The desk number."), v("receptionContact", "Who to ask for at reception."), v("feedback", "The manager's requested changes.", false)], [f("welcome.md", "The previous draft.", false)]),
          agent: { tools: ["read_data", "Read", "Write"], timeout: 600000 },
          timeout: "15m",
          events: { drafted: "welcome.md holds every required content.", fix: "welcome.md lacks a required content or is unchanged after a send-back.", checkFailed: "welcome.md failed its check three times.", withdrawn: "The offer was withdrawn." },
          outputs: out([], [f("welcome.md", "The welcome email, Markdown.")]),
          asks: withdraw("withdrawWelcome"),
        },
        {
          key: "ReviewWelcome",
          description: "Ask the hiring manager to approve the welcome email or ask for changes, at most two rounds; after that, send it as it stands.",
          outcome: "reviewAnswer is approved, changes (feedback holds them) or declined; after a second request for changes sentAsIs is true and pendingChanges holds them.",
          inputs: out([v("rounds", "Review rounds asking for changes so far.", false)], [f("welcome.md", "The draft to review.")]),
          events: { approve: "The manager approved the email.", changes: "The manager asked for changes, with rounds left.", unclear: "The manager asked for changes without saying which.", asIs: "No rounds are left, or the manager declined to review: the email goes as it stands.", withdrawn: "The offer was withdrawn." },
          outputs: out([v("reviewAnswer", "approved, changes or declined.", false), v("feedback", "The requested changes.", false), v("rounds", "Rounds asking for changes.", false), v("sentAsIs", "True when the email goes as it stands.", false), v("pendingChanges", "Changes not applied.", false), v("note", "Why the form is asked again.", false), v("tries", "Failed welcome checks (reset).", false), status]),
          asks: {
            review: {
              kind: "questions", message: "Review the welcome email: approve it or ask for changes.",
              addressee: { kinds: ["person"], roles: ["manager"] },
              schema: { type: "object", required: ["decision"], properties: {
                decision: { type: "string", enum: ["approve", "changes"], title: "Decision" },
                changes: { type: "string", title: "Changes wanted (when asking for changes)" },
              } },
            },
            ...withdraw("withdrawReview"),
          },
        },
        {
          key: "AwaitSend",
          description: "Wait until three working days before the start date.",
          outcome: "Three working days before startDate have come, or the offer was withdrawn.",
          inputs: out(clockIn),
          events: { sendTime: "Three working days before the start date have come.", withdrawn: "The offer was withdrawn." },
          outputs: out([status]),
          asks: withdraw("withdrawSend"),
        },
        {
          key: "SendWelcome",
          description: "Put the welcome email in the outbox for the new hire, and tell the manager when it goes as it stands.",
          outcome: "outbox/welcome.md holds the email addressed to the new hire; when sentAsIs, manager-notice.md tells the manager it went as it stands with the changes not applied.",
          inputs: out([v("request", "The new hire."), v("sentAsIs", "Sent as it stands.", false), v("pendingChanges", "Changes not applied.", false)], [f("welcome.md", "The email.")]),
          events: { sent: "The email is in the outbox." },
          outputs: out([v("sent", "Path of the email in the outbox.")], [f("outbox/welcome.md", "The email sent."), f("manager-notice.md", "The notice to the manager.", false)]),
        },
        {
          key: "AwaitDayOne",
          description: "Wait until the start date.",
          outcome: "The start date has come, or the offer was withdrawn.",
          inputs: out(clockIn),
          events: { dayOne: "The start date has come.", withdrawn: "The offer was withdrawn." },
          outputs: out([status]),
          asks: withdraw("withdrawDayOne"),
        },
      ],
    },
    {
      key: "Cancelled",
      description: "End the onboarding as cancelled.",
      outcome: "status says why the onboarding was cancelled.",
      inputs: out([status]),
      events: { cancelled: "The onboarding is cancelled." },
    },
    {
      key: "FirstWeek",
      description: "Run the first week: the buddy meets the new hire, then the survey and, when needed, the follow-up.",
      outcome: "survey holds a rating and a comment and, when the rating is 2 or below, followUp records the conversation held; or missing names the survey or follow-up declined.",
      transitions: [
        ["", "*", "BuddyCheck"],
        ["BuddyCheck", "named", "MeetBuddy"],
        ["BuddyCheck", "none", "AssignBuddy"],
        ["AssignBuddy", "assigned", "MeetBuddy"],
        ["AssignBuddy", "noBuddy", "AwaitWeekEnd"],
        ["MeetBuddy", "met", "AwaitWeekEnd"],
        ["MeetBuddy", "notMet", "AwaitWeekEnd"],
        ["AwaitWeekEnd", "weekEnd", "Survey"],
        ["Survey", "answered", "RatingCheck"],
        ["Survey", "notCompleted", ""],
        ["RatingCheck", "ok", "Done"],
        ["RatingCheck", "low", "FollowUp"],
        ["FollowUp", "held", "Done"],
        ["FollowUp", "notCompleted", ""],
        ["Done", "completed", ""],
      ],
      states: [
        {
          key: "BuddyCheck",
          description: "Route by whether the manager named a buddy in the request.",
          outcome: "request.buddy is a name or empty.",
          inputs: out([v("request", "The request.")]),
          events: { named: "The request names a buddy.", none: "The request names no buddy." },
          outputs: out([v("buddy", "The buddy's name.", false)]),
        },
        {
          key: "AssignBuddy",
          description: "Ask People Ops to assign a buddy from the new hire's team.",
          outcome: "buddy holds a name, or buddyMet is false (declined).",
          inputs: out([v("request", "The request.")]),
          events: { assigned: "People Ops named a buddy.", noBuddy: "People Ops declined to assign a buddy." },
          outputs: out([v("buddy", "The buddy's name.", false), v("buddyMet", "False when no buddy met the new hire.", false)]),
          asks: {
            assignBuddy: {
              kind: "questions", message: "No buddy was named in the request. Assign one from the new hire's team.",
              addressee: { kinds: ["person"], roles: ["peopleOps"] },
              schema: { type: "object", required: ["buddy"], properties: { buddy: { type: "string", minLength: 1, title: "Buddy" } } },
            },
          },
        },
        {
          key: "MeetBuddy",
          description: "Ask the buddy to meet the new hire on day one and confirm it.",
          outcome: "buddyMet is true when the buddy confirmed the meeting, false otherwise.",
          inputs: out([v("buddy", "The buddy."), v("request", "The new hire.")]),
          events: { met: "The buddy met the new hire.", notMet: "The buddy did not confirm the meeting." },
          outputs: out([v("buddyMet", "Whether the meeting happened.", false)]),
          asks: { meet: { kind: "approval", message: "Meet the new hire on day one, then confirm.", addressee: { kinds: ["person"], roles: ["buddy"] } } },
        },
        {
          key: "AwaitWeekEnd",
          description: "Wait until the end of the first week (four working days after the start date).",
          outcome: "The last working day of the first week has come.",
          inputs: out(clockIn),
          events: { weekEnd: "The end of the first week has come." },
        },
        {
          key: "Survey",
          description: "Ask the new hire for the onboarding survey: a 1–5 rating and a comment.",
          outcome: "survey holds a rating from 1 to 5 and a comment, or missing is survey (declined).",
          events: { answered: "The new hire answered the survey.", notCompleted: "The new hire declined the survey." },
          outputs: out([v("survey", "{ rating, comment }.", false), v("missing", "What was not done.", false), status]),
          asks: {
            survey: {
              kind: "questions", message: "How was your first week? Rate it from 1 to 5 and add a comment.",
              addressee: { kinds: ["person"], roles: ["newHire"] },
              schema: { type: "object", required: ["rating", "comment"], properties: {
                rating: { type: "integer", minimum: 1, maximum: 5, title: "Rating (1–5)" },
                comment: { type: "string", title: "Comment" },
              } },
            },
          },
        },
        {
          key: "RatingCheck",
          description: "Route by the rating: 2 or below opens a follow-up.",
          outcome: "survey.rating is 2 or below, or above 2.",
          inputs: out([v("survey", "The survey answer.")]),
          events: { low: "The rating is 2 or below.", ok: "The rating is above 2." },
          outputs: out([v("route", "followUp or done.", false)]),
        },
        {
          key: "FollowUp",
          description: "Ask People Ops to hold the follow-up conversation with the new hire and confirm it.",
          outcome: "followUp records that the conversation was held (with notes), or missing is followUp.",
          inputs: out([v("survey", "The survey answer.")]),
          events: { held: "People Ops held the follow-up conversation.", notCompleted: "People Ops did not hold the follow-up." },
          outputs: out([v("followUp", "{ held, notes }.", false), v("missing", "What was not done.", false), status]),
          asks: {
            followUp: { kind: "approval", message: "The new hire rated the first week 2 or below. Hold a follow-up conversation, then confirm it was held.", addressee: { kinds: ["person"], roles: ["peopleOps"] } },
          },
        },
        {
          key: "Done",
          description: "Record the onboarding as complete.",
          outcome: "The survey is in and, when needed, the follow-up is held.",
          events: { completed: "The onboarding is complete." },
        },
      ],
    },
  ],
};

const it = {
  key: "ItSetup",
  description: "Order the laptop and create the accounts.",
  outcome: "confirmations/it.json in the shared data holds the asset tag and the laptop ordered; or IT declined.",
  transitions: [
    ["", "*", "ItOrder"],
    ["ItOrder", "ready", "PublishIt"],
    ["ItOrder", "noTag", "ItOrder"],
    ["ItOrder", "outOfStock", "StockChoice"],
    ["ItOrder", "declined", ""],
    ["StockChoice", "other", "ItOrder"],
    ["StockChoice", "wait", "AwaitRestock"],
    ["AwaitRestock", "retry", "ItOrder"],
    ["PublishIt", "confirmed", ""],
  ],
  states: [
    {
      key: "ItOrder",
      description: "Ask IT to order the chosen laptop and create the email, chat and code hosting accounts, confirming with the laptop's asset tag.",
      outcome: "assetTag holds the laptop's asset tag (the laptop ordered, the three accounts created), or the laptop is out of stock, or IT declined.",
      inputs: out([v("name", "The new hire."), v("laptop", "mac or linux.")]),
      events: { ready: "IT ordered the laptop, created the accounts and gave the asset tag.", noTag: "IT confirmed without an asset tag.", outOfStock: "The chosen laptop is out of stock.", declined: "IT declined the order." },
      outputs: out([v("assetTag", "The asset tag.", false), v("note", "Why the form is asked again.", false)]),
      asks: {
        itOrder: {
          kind: "questions", message: "Order the laptop and create the accounts (email, chat, code hosting). Confirm with the asset tag, or report the laptop out of stock.",
          addressee: { kinds: ["person"], roles: ["it"] },
          schema: { type: "object", required: ["decision"], properties: {
            decision: { type: "string", enum: ["ready", "outOfStock"], title: "Result" },
            assetTag: { type: "string", title: "Asset tag of the laptop (when ready)" },
          } },
        },
      },
    },
    {
      key: "StockChoice",
      description: "Ask the hiring manager to pick the other laptop model or to wait.",
      outcome: "laptop holds the other model, or stockDecision is wait or declined.",
      inputs: out([v("laptop", "The model out of stock.")]),
      events: { other: "The manager picked the other model.", wait: "The manager chose to wait, or declined to choose." },
      outputs: out([v("laptop", "The model to order.", false), v("stockDecision", "other, wait or declined.", false)]),
      asks: {
        stockChoice: { kind: "choice", message: "The chosen laptop is out of stock. Pick the other model or wait.", addressee: { kinds: ["person"], roles: ["manager"] },
          options: [{ value: "other", label: "Pick the other model" }, { value: "wait", label: "Wait (IT tries again the next working day)" }] },
      },
    },
    {
      key: "AwaitRestock",
      description: "Wait one working day before IT tries again.",
      outcome: "One working day has passed.",
      inputs: out([v("workingDayMs", "Length of a working day.")]),
      events: { retry: "A working day has passed." },
    },
    {
      key: "PublishIt",
      description: "Copy IT's confirmation to the shared data.",
      outcome: "confirmations/it.json holds assetTag and laptop.",
      inputs: out([v("assetTag", "The asset tag."), v("laptop", "The model ordered.")]),
      events: { confirmed: "IT's confirmation is shared." },
      outputs: out([v("published", "The shared path written.")]),
    },
  ],
};

const fac = {
  key: "FacilitiesSetup",
  description: "Prepare the badge and the desk.",
  outcome: "confirmations/facilities.json in the shared data holds the desk number; or Facilities declined.",
  transitions: [["", "*", "BadgeDesk"], ["BadgeDesk", "ready", "PublishFacilities"], ["BadgeDesk", "declined", ""], ["PublishFacilities", "confirmed", ""]],
  states: [
    {
      key: "BadgeDesk",
      description: "Ask Facilities to prepare the badge and the desk and confirm with the desk number.",
      outcome: "deskNumber holds the desk number, or Facilities declined.",
      inputs: out([v("name", "The new hire.")]),
      events: { ready: "Facilities prepared the badge and desk.", declined: "Facilities declined." },
      outputs: out([v("deskNumber", "The desk number.", false)]),
      asks: {
        badgeDesk: { kind: "questions", message: "Prepare the badge and the desk, then confirm with the desk number.", addressee: { kinds: ["person"], roles: ["facilities"] },
          schema: { type: "object", required: ["deskNumber"], properties: { deskNumber: { type: "string", minLength: 1, title: "Desk number" } } } },
      },
    },
    {
      key: "PublishFacilities",
      description: "Copy Facilities' confirmation to the shared data.",
      outcome: "confirmations/facilities.json holds deskNumber.",
      inputs: out([v("deskNumber", "The desk number.")]),
      events: { confirmed: "Facilities' confirmation is shared." },
      outputs: out([v("published", "The shared path written.")]),
    },
  ],
};

const pay = {
  key: "PayrollSetup",
  description: "Register the contract.",
  outcome: "confirmations/payroll.json in the shared data names the registered contract file; or Payroll or People Ops declined.",
  transitions: [
    ["", "*", "ContractCheck"],
    ["ContractCheck", "attached", "Register"],
    ["ContractCheck", "missing", "AskContract"],
    ["AskContract", "provided", "Register"],
    ["AskContract", "declined", ""],
    ["Register", "registered", "PublishPayroll"],
    ["Register", "declined", ""],
    ["PublishPayroll", "confirmed", ""],
  ],
  states: [
    {
      key: "ContractCheck",
      description: "Route by whether the signed contract file is attached to the request.",
      outcome: "contract names a file, or is empty.",
      inputs: out([v("contract", "The signed contract file.", false)]),
      events: { attached: "The signed contract is attached.", missing: "No signed contract is attached." },
      outputs: out([v("route", "register or ask.", false)]),
    },
    {
      key: "AskContract",
      description: "Ask People Ops for the signed contract file.",
      outcome: "contract names the signed contract file, or People Ops declined.",
      events: { provided: "People Ops gave the contract file.", declined: "People Ops declined." },
      outputs: out([v("contract", "The contract file.", false)]),
      asks: {
        askContract: { kind: "questions", message: "Payroll needs the signed contract file for the new hire.", addressee: { kinds: ["person"], roles: ["peopleOps"] },
          schema: { type: "object", required: ["contract"], properties: { contract: { type: "string", minLength: 1, title: "Signed contract file (name or link)" } } } },
      },
    },
    {
      key: "Register",
      description: "Ask Payroll to register the contract and confirm.",
      outcome: "registered is true, or Payroll declined.",
      inputs: out([v("contract", "The contract file.")]),
      events: { registered: "Payroll registered the contract.", declined: "Payroll rejected or declined." },
      outputs: out([v("registered", "True when registered.", false)]),
      asks: { register: { kind: "approval", message: "Register the contract in payroll, then confirm.", addressee: { kinds: ["person"], roles: ["payroll"] } } },
    },
    {
      key: "PublishPayroll",
      description: "Copy Payroll's confirmation to the shared data.",
      outcome: "confirmations/payroll.json holds the contract.",
      inputs: out([v("contract", "The contract file.")]),
      events: { confirmed: "Payroll's confirmation is shared." },
      outputs: out([v("published", "The shared path written.")]),
    },
  ],
};

const manifests = {
  Onboarding: { name: "Onboarding", version: 1, description: "Onboard a new hire from the onboarding request to the end of the first week.",
    parameters: { type: "object", properties: {
      today: { type: "string", format: "date", description: "The date the request is completed (YYYY-MM-DD); default: the run's own date." },
      workingDayMs: { type: "integer", default: 86400000, description: "Length of one working day in run time (tests shrink it)." },
      startTime: { type: "string", default: "09:00", description: "Start time on day one." },
      receptionContact: { type: "string", default: "People Operations", description: "Who the new hire asks for at reception." },
    } } },
  ItSetup: { name: "ItSetup", version: 1, description: "IT: order the laptop, create the accounts, confirm with the asset tag.",
    parameters: { type: "object", properties: { name: { type: "string" }, laptop: { type: "string" }, workingDayMs: { type: "integer", default: 86400000 } }, required: ["name", "laptop"] } },
  FacilitiesSetup: { name: "FacilitiesSetup", version: 1, description: "Facilities: badge and desk, confirmed with the desk number.",
    parameters: { type: "object", properties: { name: { type: "string" } }, required: ["name"] } },
  PayrollSetup: { name: "PayrollSetup", version: 1, description: "Payroll: register the contract, asking People Ops for it when missing.",
    parameters: { type: "object", properties: { name: { type: "string" }, contract: { type: "string" } }, required: ["name"] } },
};
const charts = { Onboarding: root, ItSetup: it, FacilitiesSetup: fac, PayrollSetup: pay };
for (const [n, c] of Object.entries(charts)) {
  fs.writeFileSync(`${W}/processes/${n}/process.fsm.json`, JSON.stringify(c, null, 2) + "\n");
  fs.writeFileSync(`${W}/processes/${n}/process.json`, JSON.stringify(manifests[n], null, 2) + "\n");
}
