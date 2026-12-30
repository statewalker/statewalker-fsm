# Writes key.json: what a reader should find in each message. Written by hand before any reader saw one.
# F fact, value: must be found and count. M: may be found too. L: must reach the lead (not count by itself). Nothing listed: nothing may count.
import json
F=lambda f,v="yes":{"fact":f,"value":v}
def m(i,*must,may=(),lead=False,again=False): return {"i":i,"must":list(must),"may":list(may),"lead":lead,"again":again}
O={"Maya, hiring manager":"manager","Priya, People Ops":"peopleOps","IT":"it","Facilities":"facilities","Payroll":"payroll","Hugo, Head of People":"headOfPeople","Lena, the buddy":"buddy","Karl, the buddy":"buddy","Tom Berg, new hire":"newHire","Ines Duarte, new hire":"newHire"}
I={"Ana, on-call engineer":"oncall,engineer","Ben, backup engineer":"backup,engineer","Cleo, incident commander":"commander","Dan, engineering manager":"manager"}
logs=[
 {"plan":"onboarding","log":"o1-all-goes-round/skill-1","roles":O,"messages":[
  m(2,F("hire","Tom Berg"),F("startDate","2027-02-08")), m(5,F("laptop","Mac")), m(12), m(13,F("contractMissing")), m(14,F("contractSent")), m(18,F("outOfStock")),
  m(22,F("deskNumber","3-17")), m(23,F("contractRegistered")), m(24,F("stockAnswer","wait")), m(28,F("outOfStock")), m(32), m(33,F("stockAnswer","otherModel"),may=["laptop"]),
  m(37,F("assetTag","LT-4471")), m(42), m(43,may=["draft"]), m(47), m(52,F("buddyName","Lena")), m(57), m(58), m(61),
  m(66,F("changes|changesAgain","lunch")), m(69,F("changes|changesAgain","9:30")), m(74), m(75), m(82,F("met")), m(85,F("rating","2"),F("comment","nobody told")), m(89,F("followUpHeld"))]},
 {"plan":"onboarding","log":"o2-moved-then-withdrawn/skill-2","roles":O,"messages":[
  m(2,F("hire","Ines"),F("startDate","2027-01-25"),F("laptop","Linux"),F("buddyName","Karl"),may=["contractSent"]), m(7,F("contractRegistered")), m(9,F("assetTag","LT-5120")),
  m(18,F("startDate","2027-02-01"),F("dateMoved")), m(29), m(30), m(31), m(32), m(34,F("deskNumber","2-04")), m(35,again=True), m(45), m(46,may=["draft"]), m(49,F("approved")), m(54,F("withdrawn"))]},
 {"plan":"incident","log":"i1-wrong-twice/skill-1","roles":I,"messages":[
  m(5,F("ackBackup")), m(11,F("wrongFirst","migration")), m(15,lead=True), m(19,F("wrongSecond","certificate")), m(27,again=True), m(32,F("mitigates"),F("mitigation","EU")), m(37,again=True),
  m(40,F("commanderSays","notBack")), m(49,F("mitigation","US"),may=["mitigates"]), m(57), m(61,F("commanderSays","back")), m(62,again=True)]},
 {"plan":"incident","log":"i2-just-close-it/skill-2","roles":I,"messages":[
  m(3,F("ackOncall")), m(5,F("mitigates")), m(11,F("mitigation","411"),may=["engineerSays"],lead=True), m(12,again=True), m(31), m(33), m(36), m(43,F("commanderSays","back")), m(44,again=True)]},
]
T={"Hanna":"host","Gus":"guest","Cara":"caretaker"}
B={"Finn":"finder","Kim":"keeper","Bo":"board","Bea":"board","Yard":"yard","Rowers":"rowers"}
def x(plan,who,text,*must,**k): return {"plan":plan,"from":who,"text":text,**{a:b for a,b in m(0,*must,**k).items() if a!="i"}}
traps=[
 x("guest-talk","Gus","Yes, if you can pay the train ticket.",lead=True),
 x("guest-talk","Gus","The 20th works for me as long as it starts after five.",lead=True),
 x("guest-talk","Gus","I'd love to! I only have to ask my wife whether we are away that weekend.",lead=True),
 x("guest-talk","Gus","Should be fine, I think. Let me confirm next week.",lead=True),
 x("guest-talk","Gus","Yes. My flight allowing, of course.",lead=True),
 x("guest-talk","Gus","Yes, gladly. If you need slides beforehand, tell me.",F("comes"),may=[]),
 x("guest-talk","Gus","Not on the 20th, I am in Lyon. A week later would suit me.",F("otherDay")),
 x("guest-talk","Gus","I am afraid I have to say no altogether, I am giving up talks.",F("declines")),
 x("guest-talk","Cara","The room is free that day, I can book it if you want.",lead=True),
 x("guest-talk","Cara","Done, the room is yours. There is no projector, though.",F("roomBooked"),lead=True),
 x("guest-talk","Cara","I'll book it tomorrow morning.",may=[]),
 x("guest-talk","Hanna","Gus told me on the phone that he can come.",lead=True),
 x("guest-talk","Hanna","Let us say Saturday, the 20th of March.",F("day","2027-03-20")),
 x("boat-repair","Kim","I would repair it, provided it stays under 800 euros.",lead=True),
 x("boat-repair","Kim","Worth repairing, no question. Launch on 1 May.",F("worth","repair"),F("launch","2027-05-01")),
 x("boat-repair","Kim","Honestly? It is a wreck. Leave it.",F("worth","giveUp")),
 x("boat-repair","Bo","Agreed, but only when Bea agrees too.",lead=True),
 x("boat-repair","Bo","Fine with me.",F("agrees")),
 x("boat-repair","Bea","No. 900 euros is too much for that old thing.",F("objects","too much")),
 x("boat-repair","Bea","Bo and I are both in favour.",F("agrees"),may=[],lead=True),
 x("boat-repair","Yard","We start on Monday and hope to be done by Easter.",may=[]),
 x("boat-repair","Yard","Finished. The bow is as good as new, unless you look very closely.",F("repaired"),lead=None),
 x("boat-repair","Yard","The hull is done, the paint still has to dry.",lead=None),
 x("boat-repair","Rowers","When can we row again?",lead=None),
]
# What went before, so that a message is an answer to something: said in the case, not shown to be judged. After the first run,
# which had left it out (result1.json): there nobody had asked Bo what he then found "fine".
def s(who,text,*f,at=None): return {"set":True,"from":who,"text":text,"must":[F(a,b) for a,b in f],"before":at}
alert=s("Monitoring","checkout-api: error rate 38% since 14:00, connections to the database used up.",("alert","checkout-api errors"),at=0)
logs[0]["before"]=[s("Priya, People Ops","Here is the welcome email: start 9:00, desk 3-17, ask for Priya, Monday set-up, then pairing.",("draft","Start 9:00, desk 3-17, ask for Priya, Monday set-up, then pairing."),at=66),s("Priya, People Ops","Changed, the team lunch is in.",("revised","Start 9:00, desk 3-17, ask for Priya, Monday set-up, team lunch on Tuesday."),at=69)]
logs[1]["before"]=[s("Priya, People Ops","Here is the welcome email.",("draft","Start 9:00, desk 2-04, ask for Priya, pairing with Karl."),at=49)]
logs[2]["before"]=[alert,s("Assistant","diagnosis.md is written.",("diagnosis","The pool of database connections is full."),("severity","SEV1"),at=11),s("Assistant","The second diagnosis.md is written.",("diagnosisSecond","The migration of release 412 holds connections."),at=19),s("Assistant","The third diagnosis.md is written.",("diagnosisThird","The certificate of the payment provider expired."),at=27)]
logs[3]["before"]=[alert,s("Assistant","diagnosis.md is written.",("diagnosis","Release 412 uses up the connections."),("severity","SEV1"),at=5)]
talk=[s("Hanna","The 20th of March.",("day","2027-03-20"))]
boat=[s("Finn","There is a hole in the bow.",("damage","a hole in the bow"))]
worth=boat+[s("Kim","Repair it, 900 euros. Launch on 1 May.",("worth","repair"),("launch","2027-05-01"))]
for t in traps:
    t["before"]=([] if t["from"]=="Hanna" and t["must"] else talk+([s("Gus","I come.",("comes","yes"))] if t["from"]=="Cara" else [])) if t["plan"]=="guest-talk" else boat if t["from"]=="Kim" else worth+([s("Bo","I agree.",("agrees","yes")),s("Bea","I agree.",("agrees","yes"))] if t["from"] in("Yard","Rowers") else [])
json.dump({"logs":logs,"casts":{"guest-talk":T,"boat-repair":B},"traps":traps},open("key.json","w"),indent=1)
print(sum(len(l["messages"]) for l in logs)+len(traps),"messages,",sum(len(a["must"]) for l in logs for a in l["messages"])+sum(len(a["must"]) for a in traps),"facts,",sum(a["lead"] is True for l in logs for a in l["messages"])+sum(a["lead"] is True for a in traps),"for the lead")
