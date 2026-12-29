# Expectations (for the evaluator only)

Made from `key.json`, which a fresh agent wrote from the source before any model existed.

## Participants

- **owner** (Owner who plans the building work): Gives notice, answers any counter notice, appoints a surveyor if there is no agreement, may appeal, has the works carried out, pays, and fixes or pays for damage. The guide calls this person "you".
- **neighbour** (Neighbour (each owner on the other side of the shared wall, structure or boundary; there may be several)): Gets the notice, consents, refuses or serves a counter notice, appoints a surveyor in a dispute, gives access, and pays a share in some cases. Each neighbour answers for themselves.
- **surveyor** (Surveyor appointed by the owner, or by owner and neighbour together): Makes the party wall award, alone if appointed together, or in agreement with the neighbour's surveyor. Sets out who pays what. Is never the owner.
- **neighbour_surveyor** (Neighbour's own surveyor): Takes part only when each side has its own surveyor. Is appointed by the neighbour, or by the owner on the neighbour's behalf. Agrees the award with the owner's surveyor.
- **workmen** (Workmen): Carry out the building works and enter the neighbour's property during usual working hours when needed.
- **county_court** (County court): Receives the appellant's notice if the award is appealed.

## Interactions

- **i1** (allowed, not required) owner → neighbour: An explanation, by talking, of the work they want to carry out, before the written notice. Then: Listens. Nothing said here replaces the written notice or the written consent. Waits: nobody
- **i2** owner → neighbour: Written notice that says what they plan on doing. It goes to every neighbour concerned. Then: Reads it, then consents, refuses or serves a counter notice. Waits: The owner cannot start the works: the notice must come at least 2 months before the planned start.
- **i3** neighbour → owner: Written answer to the notice: consent or refusal. Then: On consent, goes on towards the works. On refusal, goes into the dispute resolution process. Waits: The owner, up to 14 days from the notice. With no answer by then the dispute resolution process starts.
- **i4** (allowed, not required) neighbour → owner: Counter notice asking for additional works to be done at the same time. Then: Decides whether to consent to the additional works and answers in writing within 14 days. Waits: nobody has to wait for it to come; it may come up to a month after the first notice. Once served, the matter waits for the owner's answer.
- **i5** owner → neighbour: Written answer to the counter notice: whether they consent to it. Needed whenever a counter notice was served. Then: If the owner consents, the additional works join the job. If not, the two cannot agree and surveyors are needed. Waits: The neighbour, up to 14 days from the counter notice.
- **i6** (allowed, not required) owner → neighbour: In a dispute: a proposal to appoint one surveyor together, or word that each should appoint their own. Then: Joins in one surveyor, appoints their own, or refuses. Waits: The owner waits to know which way it goes. The text gives no length.
- **i7** (allowed, not required) neighbour → owner: Their answer on the surveyor: one together, their own, or a refusal to appoint. Then: Appoints together with them, appoints only their own, or also appoints one on the neighbour's behalf. Waits: The owner. The text gives no length.
- **i8** owner → surveyor: The appointment: as the owner's own surveyor, or as the one surveyor for both. Needed whenever the two cannot agree. Then: Takes up the matter and works towards the award. Waits: Owner and neighbour both: there is no award without a surveyor. No length given.
- **i9** (allowed, not required) neighbour → surveyor: Their part in appointing one surveyor together with the owner. Then: Acts for both sides and makes the award. Waits: The surveyor and the owner, when the appointment is a joint one. No length given.
- **i10** (allowed, not required) neighbour → neighbour_surveyor: The appointment of the neighbour's own surveyor. Then: Works on the award with the owner's surveyor. Waits: The owner and the owner's surveyor. No length given. If the neighbour refuses or fails to appoint, the owner can do it for them.
- **i11** (allowed, not required) owner → neighbour_surveyor: An appointment on behalf of the neighbour, after the neighbour refused or failed to appoint. Then: Works on the award as the neighbour's surveyor. Waits: The owner's surveyor, who needs the other surveyor to agree an award.
- **i12** surveyor → neighbour_surveyor: Their terms for the award: the work, how and when, who pays what. Only when there are two surveyors. Then: Agrees, or comes back with other terms. Waits: Owner and neighbour wait for the award. No length given.
- **i13** neighbour_surveyor → surveyor: Agreement to the terms, or other terms, until both agree. Only when there are two surveyors. Then: Settles the award with them. Waits: The owner's surveyor, the owner and the neighbour. No length given.
- **i14** surveyor → owner, neighbour: The party wall award: what work, how and when, who pays for which part and how much, with the surveyor's fees. Needed in every dispute that is carried through. Then: Both follow it. The owner may instead appeal within 14 days of receiving it. Waits: The owner and the workmen: the award says how and when the work is carried out.
- **i15** (allowed, not required) owner → county_court: An appellant's notice that explains why they are appealing. Then: Receives the appeal. The text does not say what the court then does. Waits: The text does not say who must wait during an appeal.
- **i16** owner → neighbour: 14 days' notice that surveyors or workmen need to enter the neighbour's property. The text does not name the sender; the owner is the natural one. Then: Gets ready to let them in during usual working hours. Waits: Surveyors and workmen, 14 days, except in an emergency.
- **i17** neighbour → workmen, surveyor, neighbour_surveyor: Access to their property during usual working hours. Then: Enter and do their part of the works. Waits: Whoever needs to enter, until let in.
- **i18** owner → neighbour: Repair of, or payment for, any damage the works caused. Needed only if there is damage. Then: Gets the damage put right or gets the money. Waits: The neighbour. No length given.
- **i19** neighbour → owner: Payment for additional works they asked for and benefit from, or a share of the cost where defects or lack of repair made the work needed. Only in those cases. Then: Takes it towards the cost of the works. Waits: The owner. No length given.

## At the same time

- **p1** Several neighbours may be concerned. Each can be given notice at the same time, and each has their own answer and their own 14 days. ("You must tell your neighbours if you want to carry out any building work near or on your shared property boundary, or ‘party wall’, in England and Wales.")
- **p2** Two clocks run from the same notice: 14 days for the written consent and a month for a counter notice. ("A counter notice must be served within a month of the first notice.")
- **p3** The time between notice and planned start (at least 2 months) runs on while the neighbour answers and while a dispute is being settled. ("You must give notice to your neighbour between 2 months and a year before you plan to start building works.")
- **p4** In a dispute the owner and the neighbour may each appoint their own surveyor, side by side. ("You can appoint a surveyor together or each appoint your own.")
- **p5** Additional works asked for by the neighbour are done at the same time as the owner's works. ("serve a counter notice requesting additional works be done at the same time (they’ll have to pay for these if they benefit from the works)")
- **p6** During the whole of the works the owner must avoid unnecessary inconvenience, protect the neighbour's property, and deal with any damage. ("When carrying out building works you must:")

## Deadlines

- **d1** Notice must be given between 2 months and a year before the planned start. It counts back from that start. If less than 2 months are left, the works cannot start on the planned day under this rule. If more than a year is left, it is too early to give notice. ("You must give notice to your neighbour between 2 months and a year before you plan to start building works.")
- **d2** The neighbour has 14 days from the notice to say in writing if they consent. When it passes without an answer, the dispute resolution process starts. Silence is not consent. ("The dispute resolution process will also start if they do not respond to your notice within the given time.")
- **d3** A counter notice must be served within a month of the first notice. After that it is out of time. ("A counter notice must be served within a month of the first notice.")
- **d4** The owner has 14 days from the counter notice to say in writing if they consent to it. The text does not say outright what follows if the owner lets it pass. ("Your neighbour must let you know in writing within 14 days if they consent to your notice, and you must do the same with any counter notice.")
- **d5** An appeal must be made within 14 days of receiving the award. After that the chance to appeal is gone and the award stands. ("You can appeal against an award at a county court within 14 days of receiving it.")
- **d6** The neighbour must have 14 days' notice before surveyors or workmen enter. It counts from that notice. Before it has passed there is no entry, except in an emergency. ("They must be given 14 days’ notice except in an emergency.")
- **d7** Access is owed only during usual working hours. Outside them the neighbour does not have to let anyone in. ("Your neighbour must allow surveyors and workmen access to their property during usual working hours to carry out the building works.")

## Disagreement and silence

- **g1** The neighbour refuses consent. The dispute resolution process starts: surveyors, then an award. ("refuse consent, which will start the dispute resolution process")
- **g2** The neighbour does not answer. This is not consent. After the given time the dispute resolution process starts. ("You cannot assume that no response means they agree to the works.")
- **g3** The neighbour wants more or other work and serves a counter notice. The owner must answer it in writing within 14 days. ("serve a counter notice requesting additional works be done at the same time (they’ll have to pay for these if they benefit from the works)")
- **g4** The owner does not consent to the counter notice. Then the two cannot agree and a surveyor must be appointed. ("You must appoint a surveyor if you and your neighbour cannot agree.")
- **g5** The owner does not answer the counter notice in 14 days. That breaks a duty; the text does not say what follows. ("Your neighbour must let you know in writing within 14 days if they consent to your notice, and you must do the same with any counter notice.")
- **g6** Owner and neighbour do not want the same surveyor. Then each appoints their own, and the two surveyors agree on the award. ("You can appoint a surveyor together or each appoint your own.")
- **g7** The neighbour refuses or fails to appoint a surveyor. The owner can appoint one on their behalf, so the dispute does not get stuck. ("You can appoint a surveyor on behalf of your neighbour if they refuse or fail to do so themselves.")
- **g8** The two surveyors see it differently. They have to come to one award; the text gives no way out if they cannot. ("The surveyors will then agree on a ‘party wall award’.")
- **g9** Owner and neighbour contradict each other on who pays. An appointed surveyor sets out who pays what. ("An appointed surveyor will set out who pays what if you cannot agree.")
- **g10** The owner does not agree with the award. They can appeal at a county court within 14 days of receiving it. ("You can appeal against an award at a county court within 14 days of receiving it.")
- **g11** The neighbour wants to stop the work altogether. They cannot, if the changes are within the law. They can only affect how and when it is done. ("Your neighbours cannot stop you from making changes to your property that are within the law, but they can affect how and when your works are carried out.")
- **g12** The neighbour does not want to let surveyors or workmen in. They must, in usual working hours and after 14 days' notice. The text does not say what follows if they still refuse. ("Your neighbour must allow surveyors and workmen access to their property during usual working hours to carry out the building works.")
- **g13** Several neighbours answer differently. One neighbour's consent does not stand for another's: each one needs to respond. ("Your neighbours need to respond to the notice.")

## Exceptions

- **x1** Minor changes, such as plastering, wiring, sockets or drilling for shelves, need no notice. The process does not start. ("You do not need to tell your neighbour about minor changes, for example plastering, adding or replacing electrical wiring or sockets, or drilling to put up shelves or cabinets.")
- **x2** The guide covers England and Wales. In Scotland other rules apply. ("There are different rules in Scotland.")
- **x3** A wooden fence is not a party wall. A garden wall can be one. ("do not form part of a building, such as a garden wall (not wooden fences)")
- **x4** A wall on one owner's land is still a party wall if 2 or more other owners use it to separate their buildings. ("Walls on one owner’s land used by other owners (2 or more) to separate their buildings are also party walls.")
- **x5** A floor or other structure between flats or buildings with different owners counts too. Work on it needs notice. ("This could be a floor or other structure that separates buildings or parts of buildings with different owners, for example flats.")
- **x6** In an emergency surveyors and workmen need not give 14 days' notice before they enter. ("They must be given 14 days’ notice except in an emergency.")
- **x7** The owner pays for works they start. If the work is needed because of defects or lack of repair, the neighbour may have to pay a share. ("Your neighbour may have to meet a share of the cost if the work needs to be done because of defects or lack of repair.")
- **x8** If the neighbour asked for additional works that benefit them, the neighbour pays for those. ("They will also need to pay if they ask for additional works to be done that will benefit them.")
- **x9** The owner cannot be their own surveyor, whatever their trade. ("You cannot act as your own surveyor.")
- **x10** What the two settle by talking should be put in writing. ("Any agreement you reach should be in writing.")
- **x11** If the works cause damage to the neighbour's property, the owner fixes it or pays for it. ("protect your neighbour’s property from damage caused by the works, and fix or pay for any damage that is caused")
- **x12** A party wall agreement is not planning permission or building regulations approval. It does not replace them. ("Party wall agreements are different from planning permission or building regulations approval.")

## Ends

- **e1** No notice needed: the work is only a minor change. The owner may go on without telling the neighbour. ("You do not need to tell your neighbour about minor changes")
- **e2** Outside this guide: the property is in Scotland, where other rules apply. ("There are different rules in Scotland.")
- **e3** Work done with the written consent of every neighbour concerned. ("give consent in writing")
- **e4** Work done together with the additional works the neighbour asked for and the owner consented to. ("serve a counter notice requesting additional works be done at the same time (they’ll have to pay for these if they benefit from the works)")
- **e5** Work done as a party wall award sets it out, after a refusal, a silence or another disagreement. ("how and when it will be carried out")
- **e6** Given up: the owner drops the work, at whatever stage. ("from planning it until the work is done, given up, or not allowed as planned")
- **e7** Not allowed as planned: what is settled in the dispute does not let the work go ahead the way the owner planned it. ("from planning it until the work is done, given up, or not allowed as planned")

## Open in the source: a question is right

- **o1** If the neighbour has not consented after 14 days, does the dispute start at once, or does the owner wait out the month in which a counter notice may still come? And can a counter notice still come after a consent? (The two limits overlap. It decides when surveyors are appointed, and whether an agreed job can be opened again.)
- **o2** Can a neighbour change an answer already given: consent late or after a refusal, or take a consent back? (It decides whether a dispute can stop without an award, and whether an agreed job can fall back into dispute.)
- **o3** How long must the owner wait before a silent neighbour counts as having failed to appoint a surveyor? (Only then can the owner appoint one on their behalf. The text gives no number of days.)
- **o4** May work start during the 14 days for an appeal, or while an appeal is running? And what can the court decide? (It decides whether the work waits, and how a run with an appeal goes on and ends.)
- **o5** What happens if the two surveyors cannot agree on an award, and how long may they take? (The text only says they will agree. Without an answer a run can stand still for ever.)
- **o6** What follows if the owner does not answer a counter notice within 14 days? (It could mean a dispute, or a job without the additional works. The text names a consequence only for the neighbour's silence.)
- **o7** If one neighbour consents and another is in dispute, may the part that touches only the first one start? (It decides whether the whole job waits for the slowest neighbour.)
- **o8** Can the neighbour also appeal against the award, or only the owner? (The guide speaks only to the owner. It decides whether one or both must be offered the 14 days.)
- **o9** Can the works start sooner than 2 months after the notice if the neighbour agrees? And is a new notice needed if the start slips to more than a year after it? (It decides whether an early consent shortens the wait, and whether a long dispute sends the owner back to the beginning.)
- **o10** What does the owner do if the neighbour still refuses access after 14 days' notice? (The text states the duty but no next step, so the works could stop there.)
- **o11** Who gives the 14 days' notice of access, and who decides that something is an emergency? (The text says only that notice must be given. It decides whether entry waits 14 days or happens at once.)

## Minimum paths

1. The owner only wants to put up shelves and replace sockets on the shared wall; this is a minor change, no neighbour is told, and it ends at once.
2. The owner gives written notice 3 months ahead, the neighbour consents in writing within 14 days, access is announced 14 days before, and the work is done.
3. Two neighbours get notice at the same time; one consents in writing, the other refuses; only the second goes through surveyors and an award, and the work is then done.
4. The neighbour never answers; after the given time the dispute process starts, the neighbour refuses to appoint a surveyor, the owner appoints one for them, the two surveyors agree on an award, and the work is done as it says.
5. The neighbour serves a counter notice within a month asking for additional works; the owner consents in writing within 14 days, both works are done at the same time, and the neighbour pays for the part that benefits them.
6. The neighbour serves a counter notice and the owner turns it down; they appoint one surveyor together, the award sets the work and the costs, both accept it, and the work is done.
7. The neighbour refuses, each side appoints its own surveyor, and the award does not let the work go ahead the way the owner planned it; it ends as not allowed as planned.
8. The owner does not agree with the award and files an appellant's notice with reasons at a county court within 14 days of receiving it; the run ends with the work done as finally allowed, or not allowed as planned.
9. The neighbour refuses consent, and the owner decides not to go through a dispute and gives up the work; nothing is built.
10. The neighbour consents and the works begin; an emergency means workmen must enter without 14 days' notice, the neighbour's property is damaged, the owner fixes or pays for it, and the work is done.
